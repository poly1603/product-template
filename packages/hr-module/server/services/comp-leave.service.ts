import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { HrApprovalService } from './hr-approval.service';
import { LeaveBalanceService } from './leave-balance.service';

const MODEL = 'compLeaveRequest';
const TYPE = 'COMP_LEAVE';

@Injectable()
export class CompLeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: HrApprovalService,
    private readonly balance: LeaveBalanceService,
  ) {}

  async create(userId: string, dto: {
    startTime: string; endTime: string; duration: number; reason: string;
  }) {
    const year = new Date(dto.startTime).getFullYear();
    // 校验并冻结加班余额
    await this.balance.freezeOvertime(userId, year, dto.duration);

    const request = await this.prisma.compLeaveRequest.create({
      data: {
        userId,
        startTime: new Date(dto.startTime), endTime: new Date(dto.endTime),
        duration: dto.duration, reason: dto.reason,
      },
    });

    const approver = await this.approval.submitForApproval(TYPE, request.id, userId, MODEL);
    if (!approver) {
      await this.prisma.compLeaveRequest.update({
        where: { id: request.id },
        data: { status: 'APPROVED', approvedAt: new Date() },
      });
      await this.balance.deductOvertimeFromFrozen(userId, year, dto.duration);
    }
    return request;
  }

  async onApproved(requestId: string) {
    const req = await this.prisma.compLeaveRequest.findUnique({ where: { id: requestId } });
    if (!req) return;
    const year = req.startTime.getFullYear();
    await this.balance.deductOvertimeFromFrozen(req.userId, year, req.duration);
  }

  async onRejectedOrCancelled(requestId: string) {
    const req = await this.prisma.compLeaveRequest.findUnique({ where: { id: requestId } });
    if (!req) return;
    const year = req.startTime.getFullYear();
    await this.balance.unfreezeOvertime(req.userId, year, req.duration);
  }

  async cancel(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, MODEL);
    await this.onRejectedOrCancelled(requestId);
  }

  async getMyRequests(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;

    const [total, items] = await Promise.all([
      this.prisma.compLeaveRequest.count({ where }),
      this.prisma.compLeaveRequest.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async getDetail(id: string) {
    const req = await this.prisma.compLeaveRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals(TYPE, id);
    return { ...req, approvals };
  }
}
