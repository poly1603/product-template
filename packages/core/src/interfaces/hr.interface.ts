/**
 * 人事服务接口
 *
 * 由 @product/hr-module 实现，通过 HR_SERVICE Token 注入。
 * 供考勤、薪资等模块调用。
 */
export interface IHrService {
  /** 查询指定用户在日期范围内已审批通过的请假记录（考勤对接） */
  getApprovedLeaveByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedLeaveRecord[]>;
  /** 查询指定用户的加班记录（考勤/薪资对接） */
  getApprovedOvertimeByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedOvertimeRecord[]>;
  /** 查询指定用户的出差记录（考勤对接） */
  getApprovedBusinessTripByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedTripRecord[]>;
  /** 查询指定用户的外出记录（考勤对接） */
  getApprovedGoingOutByDateRange(userIds: string[], startDate: Date, endDate: Date): Promise<ApprovedTripRecord[]>;
}

export interface ApprovedLeaveRecord {
  id: string;
  userId: string;
  typeCode: string;
  typeName: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  isPaid: boolean;
  affectsAttendance: boolean;
}

export interface ApprovedOvertimeRecord {
  id: string;
  userId: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  compType: 'SALARY' | 'COMP_LEAVE';
}

export interface ApprovedTripRecord {
  id: string;
  userId: string;
  destination: string;
  startTime: Date;
  endTime: Date;
  duration: number;
}
