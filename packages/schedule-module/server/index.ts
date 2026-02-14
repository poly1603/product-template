import { defineServerModule, SCHEDULE_SERVICE } from '@product/core';
import { ScheduleServerModule } from './schedule.module';

export default defineServerModule({
  name: 'schedule',
  module: ScheduleServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [SCHEDULE_SERVICE],
  dependencies: [],
});

export { ScheduleServerModule } from './schedule.module';
export { ScheduleService } from './schedule.service';
