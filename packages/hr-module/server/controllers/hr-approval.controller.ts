import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { HrApprovalService } from '../services/hr-approval.service';
import { LeaveService } from '../services/leave.service';
import { OvertimeService } from '../services/overtime.service';
import { CompLeaveService } from '../services/comp-leave.service';

const TYPE_MODEL_MAP: Record<string, string> = {
  LEAVE: 'leaveRequest',
  OVERTIME: 'overtimeRequest',
  COMP_LEAVE: 'compLeaveRequest',
  BUSINESS_TRIP: 'businessTripRequest',
  GOING_OUT: 'goingOutRequest',
  CONFIRMATION: 'confirmationRequest',
  RESIGNATION: 'resignationRequest',
};

@Controller('hr/approvals')
@UseGuards(JwtAuthGuard)
export class HrApprovalController {
  constructor(
    private readonly approvalService: HrApprovalService,
    private readonly leaveService: LeaveService,
    private readonly overtimeService: OvertimeService,
    private readonly compLeaveService: CompLeaveService,
  ) {}

  @Get('pending')
  async getPending(@CurrentUser('id') userId: string) {
    return this.approvalService.findPendingRequestIds(userId);
  }

  @Post(':requestType/:requestId/approve')
  async approve(
    @CurrentUser('id') userId: string,
    @Param('requestType') requestType: string,
    @Param('requestId') requestId: string,
    @Body() body: { comment?: string },
  ) {
    const modelName = TYPE_MODEL_MAP[requestType];
    if (!modelName) return { error: '无效的申请类型' };

    const result = await this.approvalService.processApproval(userId, requestType, requestId, 'APPROVE', body.comment, modelName);

    // 触发业务回调
    if (result.done) {
      if (requestType === 'LEAVE') await this.leaveService.onApproved(requestId);
      if (requestType === 'OVERTIME') await this.overtimeService.onApproved(requestId);
      if (requestType === 'COMP_LEAVE') await this.compLeaveService.onApproved(requestId);
    }

    return result;
  }

  @Post(':requestType/:requestId/reject')
  async reject(
    @CurrentUser('id') userId: string,
    @Param('requestType') requestType: string,
    @Param('requestId') requestId: string,
    @Body() body: { comment?: string },
  ) {
    const modelName = TYPE_MODEL_MAP[requestType];
    if (!modelName) return { error: '无效的申请类型' };

    const result = await this.approvalService.processApproval(userId, requestType, requestId, 'REJECT', body.comment, modelName);

    // 驳回回调（解冻余额）
    if (requestType === 'LEAVE') await this.leaveService.onRejectedOrCancelled(requestId);
    if (requestType === 'COMP_LEAVE') await this.compLeaveService.onRejectedOrCancelled(requestId);

    return result;
  }

  @Get('stats')
  async getStats(@CurrentUser('id') userId: string, @Query('year') year?: string) {
    const y = year ? Number(year) : new Date().getFullYear();
    return this.approvalService.getStats(userId, y);
  }

  @Get(':requestType/:requestId')
  async getApprovalRecords(@Param('requestType') requestType: string, @Param('requestId') requestId: string) {
    return this.approvalService.findApprovals(requestType, requestId);
  }
}
