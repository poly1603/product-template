import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';
import type { IWorkflowService, WorkflowInstanceInfo } from '@product/core';

/**
 * 工作流引擎服务
 *
 * 负责流程实例的启动、推进、取消。
 * 按照节点定义和连线自动流转到下一个节点，为审批节点创建任务。
 */
@Injectable()
export class WorkflowEngineService implements IWorkflowService {
  private readonly logger = new Logger('WorkflowEngineService');

  constructor(private readonly prisma: PrismaService) {}

  /** 启动流程实例 */
  async startInstance(definitionKey: string, initiatorId: string, businessKey: string, variables?: Record<string, any>): Promise<WorkflowInstanceInfo> {
    const def = await this.prisma.workflowDefinition.findUnique({
      where: { key: definitionKey },
      include: { nodes: { orderBy: { sortOrder: 'asc' } }, edges: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!def) throw BusinessException.notFound(`流程定义 "${definitionKey}" 不存在`);
    if (!def.isEnabled) throw BusinessException.badRequest('该流程已禁用');

    // 找 START 节点
    const startNode = def.nodes.find((n) => n.type === 'START');
    if (!startNode) throw BusinessException.badRequest('流程缺少开始节点');

    const instance = await this.prisma.workflowInstance.create({
      data: {
        definitionId: def.id,
        businessKey,
        initiatorId,
        currentNodeKey: startNode.nodeKey,
        status: 'RUNNING',
        variables: variables ? JSON.stringify(variables) : undefined,
      },
    });

    // 自动推进到 START 之后的下一个节点
    await this.advanceFromNode(instance.id, def.id, startNode.nodeKey);

    const updated = await this.prisma.workflowInstance.findUnique({ where: { id: instance.id } });
    return {
      id: updated!.id,
      definitionId: updated!.definitionId,
      businessKey: updated!.businessKey || '',
      status: updated!.status,
      initiatorId: updated!.initiatorId,
      createdAt: updated!.createdAt,
    };
  }

  /** 推进到下一个节点 */
  async advanceFromNode(instanceId: string, definitionId: string, fromNodeKey: string) {
    const edges = await this.prisma.workflowEdge.findMany({
      where: { definitionId, sourceNodeKey: fromNodeKey },
      orderBy: { sortOrder: 'asc' },
    });

    if (edges.length === 0) {
      // 没有后续节点，流程结束
      await this.prisma.workflowInstance.update({
        where: { id: instanceId },
        data: { status: 'COMPLETED', completedAt: new Date(), currentNodeKey: null },
      });
      return;
    }

    // 取第一条边（简单场景；条件分支可扩展）
    const nextEdge = edges[0];
    const nextNode = await this.prisma.workflowNode.findFirst({
      where: { definitionId, nodeKey: nextEdge.targetNodeKey },
    });
    if (!nextNode) {
      this.logger.warn(`Node "${nextEdge.targetNodeKey}" not found, completing instance`);
      await this.prisma.workflowInstance.update({
        where: { id: instanceId },
        data: { status: 'COMPLETED', completedAt: new Date(), currentNodeKey: null },
      });
      return;
    }

    await this.prisma.workflowInstance.update({
      where: { id: instanceId },
      data: { currentNodeKey: nextNode.nodeKey },
    });

    switch (nextNode.type) {
      case 'END':
        await this.prisma.workflowInstance.update({
          where: { id: instanceId },
          data: { status: 'COMPLETED', completedAt: new Date(), currentNodeKey: nextNode.nodeKey },
        });
        break;

      case 'APPROVAL':
      case 'COUNTERSIGN': {
        // 创建审批任务
        const assigneeId = nextNode.assigneeId || (await this.resolveAssignee(instanceId, nextNode));
        if (assigneeId) {
          await this.prisma.workflowTask.create({
            data: {
              instanceId,
              nodeKey: nextNode.nodeKey,
              nodeName: nextNode.name,
              assigneeId,
              status: 'PENDING',
            },
          });
        } else {
          this.logger.warn(`No assignee for node "${nextNode.nodeKey}", auto-advancing`);
          await this.advanceFromNode(instanceId, definitionId, nextNode.nodeKey);
        }
        break;
      }

      case 'CC': {
        // 创建抄送记录并自动推进
        if (nextNode.assigneeId) {
          await this.prisma.workflowCc.create({
            data: { instanceId, nodeKey: nextNode.nodeKey, userId: nextNode.assigneeId },
          });
        }
        await this.advanceFromNode(instanceId, definitionId, nextNode.nodeKey);
        break;
      }

      case 'CONDITION':
        // 简单处理：走第一条满足条件的边
        await this.advanceFromNode(instanceId, definitionId, nextNode.nodeKey);
        break;

      default:
        await this.advanceFromNode(instanceId, definitionId, nextNode.nodeKey);
        break;
    }
  }

  /** 解析审批人（扩展点：按发起人主管、角色等） */
  private async resolveAssignee(instanceId: string, node: any): Promise<string | null> {
    if (node.assigneeType === 'INITIATOR_MANAGER') {
      const instance = await this.prisma.workflowInstance.findUnique({ where: { id: instanceId } });
      if (!instance) return null;
      const user = await this.prisma.user.findUnique({ where: { id: instance.initiatorId }, select: { managerId: true } });
      return user?.managerId || null;
    }
    return node.assigneeId || null;
  }

  /** 查询用户的待办任务数 */
  async countPendingTasks(userId: string): Promise<number> {
    return this.prisma.workflowTask.count({
      where: { assigneeId: userId, status: 'PENDING' },
    });
  }

  /** 取消流程实例 */
  async cancelInstance(instanceId: string, reason?: string): Promise<void> {
    const instance = await this.prisma.workflowInstance.findUnique({ where: { id: instanceId } });
    if (!instance) throw BusinessException.notFound('流程实例不存在');
    if (instance.status !== 'RUNNING') throw BusinessException.badRequest('只能取消运行中的流程');

    await this.prisma.$transaction([
      this.prisma.workflowInstance.update({
        where: { id: instanceId },
        data: { status: 'CANCELLED', currentNodeKey: null, completedAt: new Date() },
      }),
      this.prisma.workflowTask.updateMany({
        where: { instanceId, status: 'PENDING' },
        data: { status: 'REJECTED', handledAt: new Date(), comment: reason || '流程已取消' },
      }),
    ]);
  }
}
