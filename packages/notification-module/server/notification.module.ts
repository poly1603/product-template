import { Module } from '@nestjs/common';
import { NOTIFICATION_SERVICE } from '@product/core';
import { NotificationService } from './notification.service';
import { NotificationGateway } from './notification.gateway';
import {
  AdminNotificationController,
  UserNotificationController,
} from './notification.controller';

@Module({
  controllers: [AdminNotificationController, UserNotificationController],
  providers: [
    NotificationGateway,
    NotificationService,
    { provide: NOTIFICATION_SERVICE, useExisting: NotificationService },
  ],
  exports: [NotificationService, NotificationGateway, NOTIFICATION_SERVICE],
})
export class NotificationServerModule {}
