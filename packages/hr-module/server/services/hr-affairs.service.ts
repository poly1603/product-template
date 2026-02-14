import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { HrApprovalService } from './hr-approval.service';

/** 转正 + 离职共用 Service */
@Injectable()
export class HrAffairsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: HrApprovalService,
  ) {}

  // ═══════════════════ 转正 ═══════════════════

  async createConfirmation(userId: string, dto: {
    hireDate: string; expectedDate: string; probationMonths?: number;
    selfEvaluation: string; achievements?: string;
  }) {
    const request = await this.prisma.confirmationRequest.create({
      data: {
        userId,
        hireDate: new Date(dto.hireDate), expectedDate: new Date(dto.expectedDate),
        probationMonths: dto.probationMonths ?? 3,
        selfEvaluation: dto.selfEvaluation, achievements: dto.achievements,
      },
    });
    const approver = await this.approval.submitForApproval('CONFIRMATION', request.id, userId, 'confirmationRequest');
    if (!approver) {
      await this.prisma.confirmationRequest.update({
        where: { id: request.id }, data: { status: 'APPROVED', approvedAt: new Date() },
      });
    }
    return request;
  }

  async cancelConfirmation(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, 'confirmationRequest');
  }

  async getMyConfirmations(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;
    const [total, items] = await Promise.all([
      this.prisma.confirmationRequest.count({ where }),
      this.prisma.confirmationRequest.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
    ]);
    return { items, total, page, pageSize };
  }

  async getConfirmationDetail(id: string) {
    const req = await this.prisma.confirmationRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals('CONFIRMATION', id);
    return { ...req, approvals };
  }

  // ═══════════════════ 离职 ═══════════════════

  async createResignation(userId: string, dto: {
    applyDate: string; expectedLastDay: string; reason: string; handoverPlan?: string;
  }) {
    const request = await this.prisma.resignationRequest.create({
      data: {
        userId,
        applyDate: new Date(dto.applyDate), expectedLastDay: new Date(dto.expectedLastDay),
        reason: dto.reason, handoverPlan: dto.handoverPlan,
      },
    });
    const approver = await this.approval.submitForApproval('RESIGNATION', request.id, userId, 'resignationRequest');
    if (!approver) {
      await this.prisma.resignationRequest.update({
        where: { id: request.id }, data: { status: 'APPROVED', approvedAt: new Date() },
      });
    }
    return request;
  }

  async cancelResignation(userId: string, requestId: string) {
    await this.approval.cancelRequest(userId, requestId, 'resignationRequest');
  }

  async getMyResignations(userId: string, query: { page?: number; pageSize?: number; status?: string }) {
    const page = query.page || 1;
    const pageSize = Math.min(query.pageSize || 20, 100);
    const where: any = { userId };
    if (query.status) where.status = query.status;
    const [total, items] = await Promise.all([
      this.prisma.resignationRequest.count({ where }),
      this.prisma.resignationRequest.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
    ]);
    return { items, total, page, pageSize };
  }

  async getResignationDetail(id: string) {
    const req = await this.prisma.resignationRequest.findUnique({ where: { id } });
    if (!req) throw BusinessException.notFound('申请不存在');
    const approvals = await this.approval.findApprovals('RESIGNATION', id);
    return { ...req, approvals };
  }
}
