import { defineServerModule, ATTENDANCE_SERVICE } from '@product/core';
import { AttendanceServerModule } from './attendance.module';

export default defineServerModule({
  name: 'attendance',
  module: AttendanceServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [ATTENDANCE_SERVICE],
  dependencies: [],
});

export { AttendanceServerModule } from './attendance.module';
export { AttendanceRuleService } from './services/attendance-rule.service';
export { AttendanceRecordService } from './services/attendance-record.service';
