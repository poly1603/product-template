import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { HrApprovalService } from './hr-approval.service';
import { LeaveBalanceService } from './leave-balance.service';

const MODEL = 'leaveRequest';
const TYPE = 'LEAVE';

@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: HrApprovalService,
    private readonly balance: LeaveBalanceService,
  ) {}

  async create(userId: string, dto: {
    typeId: string; startTime: string; endTime: string; duration: number; reason: string; attachments?: string;
  }) {
    const leaveType = await this.prisma.leaveType.findUnique({ where: { id: dto.typeId } });
    if (!leaveType) throw BusinessException.notFound('假期类型不存在');
    if (!leaveType.isEnabled) throw BusinessException.badRequest('该假期类型已禁用');

    const year = new Date(dto.startTime).getFullYear();

    // 需要余额的类型：校验并冻结
    if (leaveType.needBalance) {
      await this.balance.freeze(userId, dto.typeId, year, dto.duration);
    }

    // 创建申请
    const request = await this.prisma.leaveRequest.create({
      data: {
        userId, typeId: dto.typeId,
        startTime: new Date(dto.startTime), endTime: new Date(dto.endTime),
        duration: dto.duration, reason: dto.reason, attachments: dto.attachments,
      },
    });

    // 提交审批
    const approver = await this.approval.submitForApproval(TYPE, request.id, userId, MODEL);
    if (!approver) {
      // 无审批人，自动通过
      await this.prisma.leaveRequest.update({
        where: { id: request.id },
        data: { status: 'APPROVED', approvedAt: new Date() },
      });
      if (leaveType.needBalance) {
        await this.balance.deductFromFrozen(userId, dto.typeId, year, dto.duration);
      }
    }

    return request;
  }

  /** 审批通过回调 */
  async onApproved(requestId: string) {
    const req = await this.prisma.leaveRequest.findUnique({ where: { id: requestId } });
    if (!req) return;
    const leaveType = await this.prisma.leaveType.findUnique({ where: { id: req.typeId } });
    if (leaveType?.needBalance) {
      const year = req.startTime.getFullYear();
      await this.balance.deductFromFrozen(req.userId, req.typeId, year, req.duration);
    }
  }

  /** 驳回/取消回调 */
  async onRejectedOrCancelled(requestId: string) {
    const req = await this.prisma.leaveRequest.findUnique({ where: { id: requestId } });
    if (!req) return;
    const leaveType = await this.prisma.leaveType.findUnique({ where: { id: req.typeId } });
    if (leaveType?.needBalance) {
      const year = req.startTime.getFullYear();
      await this.balance.unfreeze(req.userId, req.typeId, year, req.duration);
    }
  }

  async cancel(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, MODEL);
    await this.onRejectedOrCancelled(requestId);
  }

  async getMyRequests(userId: string, query: { page?: number; pageSize?: number; status?: string; typeId?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;
    if (query.typeId) where.typeId = query.typeId;

    const [total, items] = await Promise.all([
      this.prisma.leaveRequest.count({ where }),
      this.prisma.leaveRequest.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        include: { type: { select: { id: true, name: true, code: true, unit: true, hoursPerDay: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  async getDetail(id: string) {
    const req = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: { type: { select: { id: true, name: true, code: true, unit: true, hoursPerDay: true } } },
    });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals(TYPE, id);
    return { ...req, approvals };
  }

  /** 考勤对接：查日期范围内已审批请假 */
  async getApprovedByDateRange(userIds: string[], startDate: Date, endDate: Date) {
    return this.prisma.leaveRequest.findMany({
      where: {
        userId: { in: userIds },
        status: 'APPROVED',
        startTime: { lt: endDate },
        endTime: { gt: startDate },
      },
      include: { type: { select: { code: true, name: true, isPaid: true, affectsAttendance: true } } },
      orderBy: { startTime: 'asc' },
    });
  }
}
