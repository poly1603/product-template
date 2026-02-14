import { Injectable } from '@nestjs/common';
import type { IHrService, ApprovedLeaveRecord, ApprovedOvertimeRecord, ApprovedTripRecord } from '@product/core';
import { LeaveService } from './leave.service';
import { OvertimeService } from './overtime.service';
import { TripService } from './trip.service';

/**
 * 人事模块门面服务
 *
 * 实现 IHrService 接口，将跨 Service 的查询聚合起来，
 * 供考勤、薪资等外部模块通过 HR_SERVICE token 调用。
 */
@Injectable()
export class HrFacadeService implements IHrService {
  constructor(
    private readonly leaveService: LeaveService,
    private readonly overtimeService: OvertimeService,
    private readonly tripService: TripService,
  ) {}

  async getApprovedLeaveByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedLeaveRecord[]> {
    const rows = await this.leaveService.getApprovedByDateRange(userIds, startDate, endDate);
    return rows.map((r: any) => ({
      id: r.id,
      userId: r.userId,
      typeCode: r.type?.code || '',
      typeName: r.type?.name || '',
      startTime: r.startTime,
      endTime: r.endTime,
      duration: r.duration,
      isPaid: r.type?.isPaid ?? true,
      affectsAttendance: r.type?.affectsAttendance ?? true,
    }));
  }

  async getApprovedOvertimeByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedOvertimeRecord[]> {
    const rows = await this.overtimeService.getApprovedByDateRange(userIds, startDate, endDate);
    return rows.map((r: any) => ({
      id: r.id,
      userId: r.userId,
      startTime: r.startTime,
      endTime: r.endTime,
      duration: r.duration,
      compType: r.compType,
    }));
  }

  async getApprovedBusinessTripByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedTripRecord[]> {
    const rows = await this.tripService.getApprovedBusinessTripsByDateRange(userIds, startDate, endDate);
    return rows.map((r: any) => ({
      id: r.id,
      userId: r.userId,
      destination: r.destination,
      startTime: r.startTime,
      endTime: r.endTime,
      duration: r.duration,
    }));
  }

  async getApprovedGoingOutByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedTripRecord[]> {
    const rows = await this.tripService.getApprovedGoingOutsByDateRange(userIds, startDate, endDate);
    return rows.map((r: any) => ({
      id: r.id,
      userId: r.userId,
      destination: r.destination,
      startTime: r.startTime,
      endTime: r.endTime,
      duration: r.duration,
    }));
  }
}
