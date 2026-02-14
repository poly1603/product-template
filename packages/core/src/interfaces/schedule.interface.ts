/**
 * 日程服务接口
 *
 * 由 @product/schedule-module 实现，通过 SCHEDULE_SERVICE Token 注入。
 */
export interface IScheduleService {
  /** 获取用户今日事件 */
  getTodayEvents(userId: string): Promise<any[]>;
  /** 获取用户即将到来的事件 */
  getUpcomingEvents(userId: string, limit?: number): Promise<any[]>;
  /** 获取用户待回复邀请数 */
  getPendingInvitationCount(userId: string): Promise<number>;
}
