import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { HrApprovalService } from './hr-approval.service';
import { LeaveBalanceService } from './leave-balance.service';

const MODEL = 'overtimeRequest';
const TYPE = 'OVERTIME';

@Injectable()
export class OvertimeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: HrApprovalService,
    private readonly balance: LeaveBalanceService,
  ) {}

  async create(userId: string, dto: {
    startTime: string; endTime: string; duration: number; reason: string; compType?: string;
  }) {
    const request = await this.prisma.overtimeRequest.create({
      data: {
        userId,
        startTime: new Date(dto.startTime), endTime: new Date(dto.endTime),
        duration: dto.duration, reason: dto.reason,
        compType: (dto.compType as any) || 'COMP_LEAVE',
      },
    });

    const approver = await this.approval.submitForApproval(TYPE, request.id, userId, MODEL);
    if (!approver) {
      await this.prisma.overtimeRequest.update({
        where: { id: request.id },
        data: { status: 'APPROVED', approvedAt: new Date() },
      });
      await this.handleApproved(request);
    }
    return request;
  }

  async onApproved(requestId: string) {
    const req = await this.prisma.overtimeRequest.findUnique({ where: { id: requestId } });
    if (req) await this.handleApproved(req);
  }

  private async handleApproved(req: { userId: string; duration: number; compType: string; startTime: Date }) {
    if (req.compType === 'COMP_LEAVE') {
      const year = req.startTime.getFullYear();
      await this.balance.addOvertimeHours(req.userId, year, req.duration);
    }
  }

  async cancel(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, MODEL);
  }

  async getMyRequests(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;

    const [total, items] = await Promise.all([
      this.prisma.overtimeRequest.count({ where }),
      this.prisma.overtimeRequest.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async getDetail(id: string) {
    const req = await this.prisma.overtimeRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals(TYPE, id);
    return { ...req, approvals };
  }

  async getApprovedByDateRange(userIds: string[], startDate: Date, endDate: Date) {
    return this.prisma.overtimeRequest.findMany({
      where: {
        userId: { in: userIds }, status: 'APPROVED',
        startTime: { lt: endDate }, endTime: { gt: startDate },
      },
      orderBy: { startTime: 'asc' },
    });
  }
}
