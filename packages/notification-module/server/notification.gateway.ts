import { Injectable, Logger } from '@nestjs/common';
import type { Response } from 'express';

interface SseClient {
  res: Response;
  userId: string;
  connectedAt: Date;
}

/**
 * 通知 SSE 网关 — 管理实时推送连接池
 *
 * 用法:
 * - 用户连接 SSE 端点时调用 addClient()
 * - 发布通知时调用 sendToUser() / sendToAll() 推送实时事件
 */
@Injectable()
export class NotificationGateway {
  private readonly logger = new Logger(NotificationGateway.name);
  /** userId -> SseClient[] (一个用户可能打开多个标签页) */
  private readonly clients = new Map<string, SseClient[]>();

  /** 注册 SSE 客户端 */
  addClient(userId: string, res: Response): void {
    const client: SseClient = { res, userId, connectedAt: new Date() };

    const existing = this.clients.get(userId) || [];
    existing.push(client);
    this.clients.set(userId, existing);

    this.logger.log(`SSE client connected: userId=${userId}, total=${this.getClientCount()}`);

    // 客户端断开时自动清理
    res.on('close', () => {
      this.removeClient(userId, res);
    });
  }

  /** 移除 SSE 客户端 */
  private removeClient(userId: string, res: Response): void {
    const existing = this.clients.get(userId) || [];
    const filtered = existing.filter(c => c.res !== res);

    if (filtered.length === 0) {
      this.clients.delete(userId);
    } else {
      this.clients.set(userId, filtered);
    }

    this.logger.log(`SSE client disconnected: userId=${userId}, total=${this.getClientCount()}`);
  }

  /** 向指定用户推送事件 */
  sendToUser(userId: string, event: string, data: any): void {
    const clients = this.clients.get(userId);
    if (!clients || clients.length === 0) return;

    const payload = this.formatSSE(event, data);
    for (const client of clients) {
      try {
        client.res.write(payload);
      } catch {
        // 写入失败，连接可能已断开
      }
    }
  }

  /** 向多个用户推送事件 */
  sendToUsers(userIds: string[], event: string, data: any): void {
    for (const userId of userIds) {
      this.sendToUser(userId, event, data);
    }
  }

  /** 向所有在线用户推送事件 */
  sendToAll(event: string, data: any): void {
    const payload = this.formatSSE(event, data);
    for (const [, clients] of this.clients) {
      for (const client of clients) {
        try {
          client.res.write(payload);
        } catch {
          // 写入失败
        }
      }
    }
  }

  /** 获取在线用户数 */
  getOnlineUserCount(): number {
    return this.clients.size;
  }

  /** 获取总连接数 */
  getClientCount(): number {
    let count = 0;
    for (const [, clients] of this.clients) {
      count += clients.length;
    }
    return count;
  }

  /** 获取所有在线用户 ID */
  getOnlineUserIds(): string[] {
    return Array.from(this.clients.keys());
  }

  /** 格式化 SSE 消息 */
  private formatSSE(event: string, data: any): string {
    return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  }
}
