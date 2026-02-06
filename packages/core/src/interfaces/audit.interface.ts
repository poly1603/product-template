/**
 * 审计服务接口
 *
 * 由 @product/server-common 实现，通过 AUDIT_SERVICE Token 注入。
 */
export interface IAuditService {
  /** 创建审计日志 */
  log(data: AuditLogData): Promise<void>;
  /** 记录创建操作 */
  logCreate(target: string, targetId: string, userId?: string, details?: Record<string, any>, context?: AuditContext): Promise<void>;
  /** 记录更新操作 */
  logUpdate(target: string, targetId: string, changes: { before?: any; after?: any }, userId?: string, context?: AuditContext): Promise<void>;
  /** 记录删除操作 */
  logDelete(target: string, targetId: string, userId?: string, details?: Record<string, any>, context?: AuditContext): Promise<void>;
  /** 记录登录操作 */
  logLogin(userId: string, success: boolean, context?: AuditContext & { reason?: string }): Promise<void>;
  /** 记录配置变更 */
  logConfigChange(target: string, changes: { before?: any; after?: any }, userId?: string, context?: AuditContext): Promise<void>;
}

export interface AuditLogData {
  userId?: string;
  action: string;
  target: string;
  targetId?: string;
  details?: Record<string, any>;
  ip?: string;
  userAgent?: string;
}

export interface AuditContext {
  ip?: string;
  userAgent?: string;
}
