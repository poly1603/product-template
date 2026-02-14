import { defineServerModule, NOTIFICATION_SERVICE } from '@product/core';
import { NotificationServerModule } from './notification.module';

export default defineServerModule({
  name: 'notification',
  module: NotificationServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [NOTIFICATION_SERVICE],
  dependencies: [],
});

export { NotificationServerModule } from './notification.module';
export { NotificationService } from './notification.service';
export { NotificationGateway } from './notification.gateway';
