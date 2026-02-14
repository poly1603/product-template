import type { LoginLogEntry, PaginatedResult } from './shared-types';

/**
 * 登录日志服务接口
 *
 * 由 @product/auth-module 实现，通过 LOGIN_LOG_SERVICE Token 注入。
 */
export interface ILoginLogService {
  /** 记录登录日志 */
  create(dto: CreateLoginLogDto): Promise<LoginLogEntry>;
  /** 查询登录日志 */
  findAll(params: LoginLogQueryParams): Promise<PaginatedResult<LoginLogEntry>>;
  /** 获取用户最近的登录记录 */
  getRecentByUser(userId: string, limit?: number): Promise<LoginLogEntry[]>;
  /** 统计最近登录失败次数 */
  countRecentFailures(email: string, minutes?: number): Promise<number>;
}

export interface DeviceInfo {
  ip?: string;
  realIp?: string;
  forwardedFor?: string;
  localIp?: string;
  userAgent?: string;
}

export interface CreateLoginLogDto {
  userId?: string;
  email: string;
  loginType?: 'PASSWORD' | 'SMS' | 'EMAIL' | 'WECHAT' | 'SSO';
  status: 'SUCCESS' | 'FAILED' | 'LOCKED' | 'CAPTCHA_FAIL';
  failReason?: string;
  deviceInfo?: DeviceInfo;
}

export interface LoginLogQueryParams {
  userId?: string;
  email?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  pageSize?: number;
}
