import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import { WorkflowEngineService } from './workflow-engine.service';

@Injectable()
export class WorkflowTaskService {
  private readonly logger = new Logger('WorkflowTaskService');

  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: WorkflowEngineService,
  ) {}

  /** 查询用户待办任务 */
  async findPendingTasks(userId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where = { assigneeId: userId, status: 'PENDING' as const };

    const [items, total] = await Promise.all([
      this.prisma.workflowTask.findMany({
        where,
        include: { instance: { include: { definition: { select: { id: true, key: true, name: true, icon: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workflowTask.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  /** 查询用户已处理的任务 */
  async findHandledTasks(userId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where = { assigneeId: userId, status: { not: 'PENDING' as const } };

    const [items, total] = await Promise.all([
      this.prisma.workflowTask.findMany({
        where,
        include: { instance: { include: { definition: { select: { id: true, key: true, name: true, icon: true } } } } },
        orderBy: { handledAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workflowTask.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  /** 审批通过 */
  async approve(taskId: string, userId: string, comment?: string) {
    const task = await this.validateTask(taskId, userId);

    await this.prisma.workflowTask.update({
      where: { id: taskId },
      data: { status: 'APPROVED', action: 'APPROVE', comment, handledAt: new Date() },
    });

    // 推进流程
    const instance = await this.prisma.workflowInstance.findUnique({ where: { id: task.instanceId } });
    if (instance && instance.status === 'RUNNING') {
      await this.engine.advanceFromNode(instance.id, instance.definitionId, task.nodeKey);
    }

    return { success: true };
  }

  /** 审批驳回 */
  async reject(taskId: string, userId: string, comment?: string) {
    const task = await this.validateTask(taskId, userId);

    await this.prisma.workflowTask.update({
      where: { id: taskId },
      data: { status: 'REJECTED', action: 'REJECT', comment, handledAt: new Date() },
    });

    // 驳回整个流程
    await this.prisma.workflowInstance.update({
      where: { id: task.instanceId },
      data: { status: 'REJECTED', currentNodeKey: null, completedAt: new Date() },
    });

    return { success: true };
  }

  /** 转交 */
  async transfer(taskId: string, userId: string, targetUserId: string, comment?: string) {
    await this.validateTask(taskId, userId);

    await this.prisma.workflowTask.update({
      where: { id: taskId },
      data: { status: 'TRANSFERRED', action: 'TRANSFER', comment: comment || `转交给 ${targetUserId}`, handledAt: new Date() },
    });

    // 为新审批人创建任务
    const oldTask = await this.prisma.workflowTask.findUnique({ where: { id: taskId } });
    if (oldTask) {
      await this.prisma.workflowTask.create({
        data: {
          instanceId: oldTask.instanceId,
          nodeKey: oldTask.nodeKey,
          nodeName: oldTask.nodeName,
          assigneeId: targetUserId,
          status: 'PENDING',
        },
      });
    }

    return { success: true };
  }

  /** 查询流程实例详情 */
  async getInstanceDetail(instanceId: string) {
    const instance = await this.prisma.workflowInstance.findUnique({
      where: { id: instanceId },
      include: {
        definition: { include: { nodes: { orderBy: { sortOrder: 'asc' } }, edges: { orderBy: { sortOrder: 'asc' } } } },
        tasks: { orderBy: { createdAt: 'asc' } },
        ccRecords: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!instance) throw BusinessException.notFound('流程实例不存在');
    return instance;
  }

  /** 查询用户发起的流程 */
  async findMyInstances(userId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const where: any = { initiatorId: userId };
    if (query.status) where.status = query.status;

    const [items, total] = await Promise.all([
      this.prisma.workflowInstance.findMany({
        where,
        include: { definition: { select: { id: true, key: true, name: true, icon: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workflowInstance.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  /** 查询抄送给我的流程 */
  async findMyCcRecords(userId: string, query: { page?: number; pageSize?: number }) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    const [items, total] = await Promise.all([
      this.prisma.workflowCc.findMany({
        where: { userId },
        include: { instance: { include: { definition: { select: { id: true, key: true, name: true } } } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workflowCc.count({ where: { userId } }),
    ]);

    return { items, total, page, pageSize };
  }

  private async validateTask(taskId: string, userId: string) {
    const task = await this.prisma.workflowTask.findUnique({ where: { id: taskId } });
    if (!task) throw BusinessException.notFound('任务不存在');
    if (task.assigneeId !== userId) throw BusinessException.forbidden('您不是该任务的审批人');
    if (task.status !== 'PENDING') throw BusinessException.badRequest('该任务已处理');
    return task;
  }
}
