import { Module } from '@nestjs/common';
import { HR_SERVICE } from '@product/core';
import { HrApprovalService } from './services/hr-approval.service';
import { HrFacadeService } from './services/hr-facade.service';
import { LeaveTypeService } from './services/leave-type.service';
import { LeaveBalanceService } from './services/leave-balance.service';
import { LeaveService } from './services/leave.service';
import { OvertimeService } from './services/overtime.service';
import { CompLeaveService } from './services/comp-leave.service';
import { TripService } from './services/trip.service';
import { HrAffairsService } from './services/hr-affairs.service';
import { HrApprovalController } from './controllers/hr-approval.controller';
import { LeaveTypeController } from './controllers/leave-type.controller';
import { LeaveBalanceController } from './controllers/leave-balance.controller';
import { LeaveController } from './controllers/leave.controller';
import { OvertimeController } from './controllers/overtime.controller';
import { CompLeaveController } from './controllers/comp-leave.controller';
import { TripController } from './controllers/trip.controller';
import { HrAffairsController } from './controllers/hr-affairs.controller';

@Module({
  controllers: [
    HrApprovalController,
    LeaveTypeController,
    LeaveBalanceController,
    LeaveController,
    OvertimeController,
    CompLeaveController,
    TripController,
    HrAffairsController,
  ],
  providers: [
    HrApprovalService,
    LeaveTypeService,
    LeaveBalanceService,
    LeaveService,
    OvertimeService,
    CompLeaveService,
    TripService,
    HrAffairsService,
    HrFacadeService,
    { provide: HR_SERVICE, useExisting: HrFacadeService },
  ],
  exports: [
    HrApprovalService,
    HrFacadeService,
    LeaveTypeService,
    LeaveBalanceService,
    LeaveService,
    OvertimeService,
    CompLeaveService,
    TripService,
    HrAffairsService,
    HR_SERVICE,
  ],
})
export class HrServerModule {}
