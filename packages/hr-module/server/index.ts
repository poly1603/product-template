import { defineServerModule, HR_SERVICE } from '@product/core';
import { HrServerModule } from './hr.module';

export default defineServerModule({
  name: 'hr',
  module: HrServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [HR_SERVICE],
  dependencies: [],
});

export { HrServerModule } from './hr.module';
export { HrApprovalService } from './services/hr-approval.service';
export { LeaveTypeService } from './services/leave-type.service';
export { LeaveBalanceService } from './services/leave-balance.service';
export { LeaveService } from './services/leave.service';
export { OvertimeService } from './services/overtime.service';
export { CompLeaveService } from './services/comp-leave.service';
export { TripService } from './services/trip.service';
export { HrAffairsService } from './services/hr-affairs.service';
export { HrFacadeService } from './services/hr-facade.service';
