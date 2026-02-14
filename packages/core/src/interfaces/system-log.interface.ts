/**
 * 系统运行日志服务接口
 *
 * 由 audit-module 实现，通过 SYSTEM_LOG_SERVICE Token 注入。
 * RequestLoggerMiddleware / GlobalExceptionFilter 可选注入后将日志持久化到数据库。
 */
export interface ISystemLogService {
  /** 写入一条系统日志（内部会缓冲批量写入） */
  write(entry: SystemLogEntry): void;
}

export interface SystemLogEntry {
  level: 'ERROR' | 'WARN' | 'INFO' | 'DEBUG';
  category: string;
  message: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  ip?: string;
  userId?: string;
  requestId?: string;
  userAgent?: string;
  stack?: string;
  errorCode?: number;
}
