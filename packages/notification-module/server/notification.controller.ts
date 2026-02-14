import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '@product/server-common';
import { CurrentUser } from '@product/core';
import {
  NotificationService,
  CreateNotificationDto,
  UpdateNotificationDto,
  NotificationQueryDto,
  UserNotificationQueryDto,
} from './notification.service';
import { NotificationGateway } from './notification.gateway';

// ===== Admin Controller (管理端) =====

@Controller('admin/notifications')
@UseGuards(JwtAuthGuard)
export class AdminNotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  /** 创建通知 */
  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateNotificationDto,
  ) {
    return this.notificationService.create(userId, dto);
  }

  /** 获取通知列表 */
  @Get()
  async findAll(@Query() query: NotificationQueryDto) {
    return this.notificationService.findAll(query);
  }

  /** 获取通知统计 */
  @Get('stats')
  async getStats() {
    return this.notificationService.getStats();
  }

  /** 获取通知详情 */
  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.notificationService.findById(id);
  }

  /** 更新通知 */
  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateNotificationDto) {
    return this.notificationService.update(id, dto);
  }

  /** 删除通知 */
  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.notificationService.delete(id);
  }

  /** 发布通知 */
  @Post(':id/publish')
  async publish(@Param('id') id: string) {
    return this.notificationService.publish(id);
  }

  /** 撤回通知 */
  @Post(':id/unpublish')
  async unpublish(@Param('id') id: string) {
    return this.notificationService.unpublish(id);
  }
}

// ===== User Controller (用户端) =====

@Controller('user/notifications')
@UseGuards(JwtAuthGuard)
export class UserNotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly gateway: NotificationGateway,
  ) {}

  /** 获取用户通知列表 */
  @Get()
  async getUserNotifications(
    @CurrentUser('id') userId: string,
    @Query() query: UserNotificationQueryDto,
  ) {
    return this.notificationService.getUserNotifications(userId, query);
  }

  /** 获取未读数 */
  @Get('unread-count')
  async getUnreadCount(@CurrentUser('id') userId: string) {
    return this.notificationService.getUserUnreadCount(userId);
  }

  /**
   * SSE 实时推送端点
   *
   * 客户端用法:
   * ```js
   * const es = new EventSource('/api/user/notifications/sse', {
   *   headers: { Authorization: 'Bearer xxx' }
   * });
   * es.addEventListener('notification', (e) => {
   *   console.log(JSON.parse(e.data));
   * });
   * ```
   */
  @Get('sse')
  async sse(
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // nginx
    res.flushHeaders();

    // 发送初始连接确认
    res.write(`event: connected\ndata: ${JSON.stringify({ userId, timestamp: Date.now() })}\n\n`);

    // 注册到网关
    this.gateway.addClient(userId, res);

    // 心跳保活 (每 30 秒)
    const heartbeat = setInterval(() => {
      try {
        res.write(`:heartbeat\n\n`);
      } catch {
        clearInterval(heartbeat);
      }
    }, 30000);

    res.on('close', () => {
      clearInterval(heartbeat);
    });
  }

  /** 标记单条已读 */
  @Post(':id/read')
  async markAsRead(
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return this.notificationService.markAsRead(userId, notificationId);
  }

  /** 批量标记已读 */
  @Post('batch-read')
  async batchMarkAsRead(
    @CurrentUser('id') userId: string,
    @Body() body: { ids: string[] },
  ) {
    return this.notificationService.batchMarkAsRead(userId, body.ids);
  }

  /** 全部标记已读 */
  @Post('read-all')
  async markAllAsRead(@CurrentUser('id') userId: string) {
    return this.notificationService.markAllAsRead(userId);
  }

  /** 用户删除通知 */
  @Delete(':id')
  async deleteForUser(
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return this.notificationService.deleteForUser(userId, notificationId);
  }
}
