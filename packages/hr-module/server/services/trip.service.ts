import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { HrApprovalService } from './hr-approval.service';

/** 出差 + 外出共用 Service，通过 kind 区分 */
@Injectable()
export class TripService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: HrApprovalService,
  ) {}

  // ═══════════════════ 出差 ═══════════════════

  async createBusinessTrip(userId: string, dto: {
    destination: string; startTime: string; endTime: string; duration: number;
    purpose: string; transportation?: string; estimatedCost?: number;
  }) {
    const request = await this.prisma.businessTripRequest.create({
      data: {
        userId, destination: dto.destination,
        startTime: new Date(dto.startTime), endTime: new Date(dto.endTime),
        duration: dto.duration, purpose: dto.purpose,
        transportation: dto.transportation, estimatedCost: dto.estimatedCost,
      },
    });
    const approver = await this.approval.submitForApproval('BUSINESS_TRIP', request.id, userId, 'businessTripRequest');
    if (!approver) {
      await this.prisma.businessTripRequest.update({
        where: { id: request.id }, data: { status: 'APPROVED', approvedAt: new Date() },
      });
    }
    return request;
  }

  async cancelBusinessTrip(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, 'businessTripRequest');
  }

  async getMyBusinessTrips(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;
    const [total, items] = await Promise.all([
      this.prisma.businessTripRequest.count({ where }),
      this.prisma.businessTripRequest.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
    ]);
    return { items, total, page, pageSize };
  }

  async getBusinessTripDetail(id: string) {
    const req = await this.prisma.businessTripRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals('BUSINESS_TRIP', id);
    return { ...req, approvals };
  }

  // ═══════════════════ 外出 ═══════════════════

  async createGoingOut(userId: string, dto: {
    destination: string; startTime: string; endTime: string; duration: number; purpose: string;
  }) {
    const request = await this.prisma.goingOutRequest.create({
      data: {
        userId, destination: dto.destination,
        startTime: new Date(dto.startTime), endTime: new Date(dto.endTime),
        duration: dto.duration, purpose: dto.purpose,
      },
    });
    const approver = await this.approval.submitForApproval('GOING_OUT', request.id, userId, 'goingOutRequest');
    if (!approver) {
      await this.prisma.goingOutRequest.update({
        where: { id: request.id }, data: { status: 'APPROVED', approvedAt: new Date() },
      });
    }
    return request;
  }

  async cancelGoingOut(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, 'goingOutRequest');
  }

  async getMyGoingOuts(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;
    const [total, items] = await Promise.all([
      this.prisma.goingOutRequest.count({ where }),
      this.prisma.goingOutRequest.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
    ]);
    return { items, total, page, pageSize };
  }

  async getGoingOutDetail(id: string) {
    const req = await this.prisma.goingOutRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals('GOING_OUT', id);
    return { ...req, approvals };
  }

  // ═══════════════════ 考勤对接 ═══════════════════

  async getApprovedBusinessTripsByDateRange(userIds: string[], start: Date, end: Date) {
    return this.prisma.businessTripRequest.findMany({
      where: { userId: { in: userIds }, status: 'APPROVED', startTime: { lt: end }, endTime: { gt: start } },
      orderBy: { startTime: 'asc' },
    });
  }

  async getApprovedGoingOutsByDateRange(userIds: string[], start: Date, end: Date) {
    return this.prisma.goingOutRequest.findMany({
      where: { userId: { in: userIds }, status: 'APPROVED', startTime: { lt: end }, endTime: { gt: start } },
      orderBy: { startTime: 'asc' },
    });
  }
}
