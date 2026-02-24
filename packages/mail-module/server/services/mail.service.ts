import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

@Injectable()
export class MailService {
  constructor(
    @Inject('PrismaService') private readonly prisma: PrismaService & Record<string, any>,
  ) {}

  /* ──── Conversations ──── */
  async findConversations(userId: string, query: any) {
    const { page = 1, pageSize = 20 } = query;
    const where = { members: { some: { userId } } };
    const [items, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where,
        include: { members: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
        skip: (page - 1) * pageSize,
        take: +pageSize,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.conversation.count({ where }),
    ]);
    return { items, total };
  }

  async createConversation(data: { subject?: string; type?: string; createdBy: string; memberIds: string[] }) {
    const { memberIds, ...rest } = data;
    return this.prisma.conversation.create({
      data: {
        ...rest,
        members: { create: memberIds.map((uid) => ({ userId: uid })) },
      },
      include: { members: true },
    });
  }

  /* ──── Messages ──── */
  async findMessages(conversationId: string, query: any) {
    const { page = 1, pageSize = 50 } = query;
    const [items, total] = await Promise.all([
      this.prisma.message.findMany({
        where: { conversationId },
        include: { attachments: true },
        skip: (page - 1) * pageSize,
        take: +pageSize,
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.message.count({ where: { conversationId } }),
    ]);
    return { items, total };
  }

  async sendMessage(data: { conversationId: string; senderId: string; senderName?: string; content: string; type?: string }) {
    const msg = await this.prisma.message.create({ data });
    await this.prisma.conversation.update({ where: { id: data.conversationId }, data: { updatedAt: new Date() } });
    return msg;
  }

  /* ──── Read ──── */
  async markRead(conversationId: string, userId: string) {
    return this.prisma.conversationMember.updateMany({
      where: { conversationId, userId },
      data: { lastReadAt: new Date() },
    });
  }
}
