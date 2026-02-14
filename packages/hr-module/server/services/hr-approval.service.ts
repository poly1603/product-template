import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

/**
 * 统一审批引擎
 *
 * 所有申请类型共享此引擎，通过 requestType + requestId 多态关联。
 * 审批链沿 User.managerId 逐级向上。
 */
@Injectable()
export class HrApprovalService {
  private readonly logger = new Logger('HrApprovalService');

  constructor(private readonly prisma: PrismaService) {}

  // ═══════════════════ 审批链查询 ═══════════════════

  /** 沿 managerId 链找下一个审批人 */
  async findNextApprover(userId: string): Promise<{ id: string; name: string | null } | null> {
    if (!this.prisma.isConnected) return null;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { managerId: true },
    });
    if (!user?.managerId) return null;
    const manager = await this.prisma.user.findUnique({
      where: { id: user.managerId },
      select: { id: true, name: true, status: true },
    });
    if (!manager || manager.status !== 'ACTIVE') return null;
    return { id: manager.id, name: manager.name };
  }

  /** 获取某个申请的全部审批记录（按 level 升序） */
  async findApprovals(requestType: string, requestId: string) {
    return this.prisma.hrApproval.findMany({
      where: { requestType: requestType as any, requestId },
      orderBy: { level: 'asc' },
    });
  }

  /** 获取某用户所有待审批的申请ID（跨类型） */
  async findPendingRequestIds(approverId: string): Promise<Array<{ type: string; id: string; userId: string; createdAt: Date }>> {
    const results: Array<{ type: string; id: string; userId: string; createdAt: Date }> = [];

    const tables = [
      { type: 'LEAVE', model: 'leaveRequest' },
      { type: 'OVERTIME', model: 'overtimeRequest' },
      { type: 'COMP_LEAVE', model: 'compLeaveRequest' },
      { type: 'BUSINESS_TRIP', model: 'businessTripRequest' },
      { type: 'GOING_OUT', model: 'goingOutRequest' },
      { type: 'CONFIRMATION', model: 'confirmationRequest' },
      { type: 'RESIGNATION', model: 'resignationRequest' },
    ] as const;

    for (const t of tables) {
      const items = await (this.prisma as any)[t.model].findMany({
        where: { currentApproverId: approverId, status: 'PENDING' },
        select: { id: true, userId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });
      for (const item of items) {
        results.push({ type: t.type, id: item.id, userId: item.userId, createdAt: item.createdAt });
      }
    }

    results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return results;
  }

  // ═══════════════════ 审批处理 ═══════════════════

  /**
   * 提交审批 — 找到第一个审批人并设置 currentApproverId
   * @returns 审批人信息，null 表示无审批人（自动通过）
   */
  async submitForApproval(
    requestType: string,
    requestId: string,
    applicantId: string,
    modelName: string,
  ): Promise<{ id: string; name: string | null } | null> {
    const approver = await this.findNextApprover(applicantId);
    if (approver) {
      await (this.prisma as any)[modelName].update({
        where: { id: requestId },
        data: { currentApproverId: approver.id },
      });
    }
    return approver;
  }

  /**
   * 通用审批处理
   * @returns { done: boolean, nextApprover } done=true 表示最终审批通过
   */
  async processApproval(
    approverId: string,
    requestType: string,
    requestId: string,
    action: 'APPROVE' | 'REJECT',
    comment: string | undefined,
    modelName: string,
  ): Promise<{ done: boolean; nextApprover: { id: string; name: string | null } | null }> {
    // 验证该申请确实待此人审批
    const request = await (this.prisma as any)[modelName].findUnique({
      where: { id: requestId },
      select: { id: true, userId: true, status: true, currentApproverId: true },
    });
    if (!request) throw BusinessException.notFound('申请不存在');
    if (request.status !== 'PENDING') throw BusinessException.badRequest('该申请已不在待审批状态');
    if (request.currentApproverId !== approverId) throw BusinessException.forbidden('您不是当前审批人');

    // 获取当前审批层级
    const existingCount = await this.prisma.hrApproval.count({
      where: { requestType: requestType as any, requestId },
    });
    const level = existingCount + 1;

    // 创建审批记录
    await this.prisma.hrApproval.create({
      data: {
        requestType: requestType as any,
        requestId,
        approverId,
        action: action as any,
        comment,
        level,
      },
    });

    if (action === 'REJECT') {
      // 驳回 — 直接终止
      await (this.prisma as any)[modelName].update({
        where: { id: requestId },
        data: { status: 'REJECTED', currentApproverId: null },
      });
      return { done: false, nextApprover: null };
    }

    // 通过 — 查找下一级审批人
    const nextApprover = await this.findNextApprover(approverId);
    if (nextApprover) {
      // 还有上级，流转
      await (this.prisma as any)[modelName].update({
        where: { id: requestId },
        data: { currentApproverId: nextApprover.id },
      });
      return { done: false, nextApprover };
    }

    // 无上级，最终通过
    await (this.prisma as any)[modelName].update({
      where: { id: requestId },
      data: { status: 'APPROVED', currentApproverId: null, approvedAt: new Date() },
    });
    return { done: true, nextApprover: null };
  }

  /** 取消审批（仅 PENDING 状态） */
  async cancelRequest(userId: string, requestId: string, modelName: string) {
    const request = await (this.prisma as any)[modelName].findUnique({
      where: { id: requestId },
      select: { id: true, userId: true, status: true },
    });
    if (!request) throw BusinessException.notFound('申请不存在');
    if (request.userId !== userId) throw BusinessException.forbidden('只能取消自己的申请');
    if (request.status !== 'PENDING') throw BusinessException.badRequest('只能取消待审批的申请');

    await (this.prisma as any)[modelName].update({
      where: { id: requestId },
      data: { status: 'CANCELLED', currentApproverId: null },
    });
  }

  // ═══════════════════ 统计 ═══════════════════

  async getStats(userId: string, year: number) {
    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year + 1, 0, 1);

    const [pendingCount, leaveCount, overtimeCount] = await Promise.all([
      this.countPendingForApprover(userId),
      this.prisma.leaveRequest.count({ where: { userId, status: 'APPROVED', approvedAt: { gte: yearStart, lt: yearEnd } } }),
      this.prisma.overtimeRequest.count({ where: { userId, status: 'APPROVED', approvedAt: { gte: yearStart, lt: yearEnd } } }),
    ]);

    return { pendingCount, leaveCount, overtimeCount };
  }

  private async countPendingForApprover(approverId: string): Promise<number> {
    const tables = [
      'leaveRequest', 'overtimeRequest', 'compLeaveRequest',
      'businessTripRequest', 'goingOutRequest', 'confirmationRequest', 'resignationRequest',
    ];
    let total = 0;
    for (const t of tables) {
      total += await (this.prisma as any)[t].count({
        where: { currentApproverId: approverId, status: 'PENDING' },
      });
    }
    return total;
  }
}
