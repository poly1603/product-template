import { Module } from '@nestjs/common';
import { ATTENDANCE_SERVICE } from '@product/core';
import { AttendanceRuleService } from './services/attendance-rule.service';
import { AttendanceRecordService } from './services/attendance-record.service';
import { AttendanceController } from './controllers/attendance.controller';

@Module({
  controllers: [AttendanceController],
  providers: [
    AttendanceRuleService,
    AttendanceRecordService,
    { provide: ATTENDANCE_SERVICE, useExisting: AttendanceRecordService },
  ],
  exports: [
    AttendanceRuleService,
    AttendanceRecordService,
    ATTENDANCE_SERVICE,
  ],
})
export class AttendanceServerModule {}
