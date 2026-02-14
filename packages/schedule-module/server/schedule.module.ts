import { Module } from '@nestjs/common';
import { SCHEDULE_SERVICE } from '@product/core';
import { ScheduleService } from './schedule.service';
import { AdminScheduleController, UserScheduleController } from './schedule.controller';

@Module({
  controllers: [AdminScheduleController, UserScheduleController],
  providers: [
    ScheduleService,
    { provide: SCHEDULE_SERVICE, useExisting: ScheduleService },
  ],
  exports: [ScheduleService, SCHEDULE_SERVICE],
})
export class ScheduleServerModule {}
