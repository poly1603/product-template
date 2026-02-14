import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@product/server-common';
import { BusinessException } from '@product/core';

@Injectable()
export class WorkflowDefinitionService {
  private readonly logger = new Logger('WorkflowDefinitionService');

  constructor(private readonly prisma: PrismaService) {}

  /** 创建流程定义 */
  async create(data: {
    key: string;
    name: string;
    description?: string;
    category?: string;
    icon?: string;
    createdBy?: string;
    nodes?: Array<{ nodeKey: string; name: string; type: string; assigneeType?: string; assigneeId?: string; config?: string; posX?: number; posY?: number; sortOrder?: number }>;
    edges?: Array<{ sourceNodeKey: string; targetNodeKey: string; conditionExpr?: string; label?: string; sortOrder?: number }>;
  }) {
    const existing = await this.prisma.workflowDefinition.findUnique({ where: { key: data.key } });
    if (existing) throw BusinessException.badRequest(`流程定义 key "${data.key}" 已存在`);

    return this.prisma.workflowDefinition.create({
      data: {
        key: data.key,
        name: data.name,
        description: data.description,
        category: data.category,
        icon: data.icon,
        createdBy: data.createdBy,
        nodes: data.nodes?.length ? {
          create: data.nodes.map((n) => ({
            nodeKey: n.nodeKey,
            name: n.name,
            type: n.type as any,
            assigneeType: n.assigneeType,
            assigneeId: n.assigneeId,
            config: n.config,
            posX: n.posX ?? 0,
            posY: n.posY ?? 0,
            sortOrder: n.sortOrder ?? 0,
          })),
        } : undefined,
        edges: data.edges?.length ? {
          create: data.edges.map((e) => ({
            sourceNodeKey: e.sourceNodeKey,
            targetNodeKey: e.targetNodeKey,
            conditionExpr: e.conditionExpr,
            label: e.label,
            sortOrder: e.sortOrder ?? 0,
          })),
        } : undefined,
      },
      include: { nodes: true, edges: true },
    });
  }

  /** 更新流程定义（含节点和连线） */
  async update(id: string, data: {
    name?: string;
    description?: string;
    category?: string;
    icon?: string;
    isEnabled?: boolean;
    nodes?: Array<{ nodeKey: string; name: string; type: string; assigneeType?: string; assigneeId?: string; config?: string; posX?: number; posY?: number; sortOrder?: number }>;
    edges?: Array<{ sourceNodeKey: string; targetNodeKey: string; conditionExpr?: string; label?: string; sortOrder?: number }>;
  }) {
    const def = await this.prisma.workflowDefinition.findUnique({ where: { id } });
    if (!def) throw BusinessException.notFound('流程定义不存在');

    return this.prisma.$transaction(async (tx) => {
      // 更新基本信息
      await tx.workflowDefinition.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          category: data.category,
          icon: data.icon,
          isEnabled: data.isEnabled,
          version: { increment: 1 },
        },
      });

      // 重建节点
      if (data.nodes) {
        await tx.workflowNode.deleteMany({ where: { definitionId: id } });
        if (data.nodes.length > 0) {
          await tx.workflowNode.createMany({
            data: data.nodes.map((n) => ({
              definitionId: id,
              nodeKey: n.nodeKey,
              name: n.name,
              type: n.type as any,
              assigneeType: n.assigneeType,
              assigneeId: n.assigneeId,
              config: n.config,
              posX: n.posX ?? 0,
              posY: n.posY ?? 0,
              sortOrder: n.sortOrder ?? 0,
            })),
          });
        }
      }

      // 重建连线
      if (data.edges) {
        await tx.workflowEdge.deleteMany({ where: { definitionId: id } });
        if (data.edges.length > 0) {
          await tx.workflowEdge.createMany({
            data: data.edges.map((e) => ({
              definitionId: id,
              sourceNodeKey: e.sourceNodeKey,
              targetNodeKey: e.targetNodeKey,
              conditionExpr: e.conditionExpr,
              label: e.label,
              sortOrder: e.sortOrder ?? 0,
            })),
          });
        }
      }

      return tx.workflowDefinition.findUnique({
        where: { id },
        include: { nodes: { orderBy: { sortOrder: 'asc' } }, edges: { orderBy: { sortOrder: 'asc' } } },
      });
    });
  }

  /** 查询流程定义列表 */
  async findAll(query: { category?: string; isEnabled?: boolean; page?: number; pageSize?: number }) {
    const where: any = {};
    if (query.category) where.category = query.category;
    if (query.isEnabled !== undefined) where.isEnabled = query.isEnabled;
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    const [items, total] = await Promise.all([
      this.prisma.workflowDefinition.findMany({
        where,
        include: { _count: { select: { instances: true } } },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workflowDefinition.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  /** 根据 ID 查询流程定义详情 */
  async findById(id: string) {
    const def = await this.prisma.workflowDefinition.findUnique({
      where: { id },
      include: {
        nodes: { orderBy: { sortOrder: 'asc' } },
        edges: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!def) throw BusinessException.notFound('流程定义不存在');
    return def;
  }

  /** 根据 key 查询流程定义 */
  async findByKey(key: string) {
    const def = await this.prisma.workflowDefinition.findUnique({
      where: { key },
      include: {
        nodes: { orderBy: { sortOrder: 'asc' } },
        edges: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!def) throw BusinessException.notFound(`流程定义 "${key}" 不存在`);
    return def;
  }

  /** 删除流程定义 */
  async remove(id: string) {
    const def = await this.prisma.workflowDefinition.findUnique({
      where: { id },
      include: { _count: { select: { instances: true } } },
    });
    if (!def) throw BusinessException.notFound('流程定义不存在');
    if ((def as any)._count.instances > 0) {
      throw BusinessException.badRequest('该流程已有实例，无法删除，请先禁用');
    }
    await this.prisma.workflowDefinition.delete({ where: { id } });
  }
}
