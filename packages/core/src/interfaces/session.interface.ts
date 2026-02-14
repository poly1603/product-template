import type { SessionInfo } from './shared-types';

/**
 * 会话服务接口
 *
 * 由 @product/auth-module 实现，通过 SESSION_SERVICE Token 注入。
 */
export interface ISessionService {
  /** 创建会话 */
  create(dto: CreateSessionDto): Promise<SessionInfo | null>;
  /** 验证会话是否有效 */
  validate(token: string): Promise<'valid' | 'not_found' | 'revoked' | 'expired'>;
  /** 获取用户的所有活跃会话 */
  getActiveSessions(userId: string): Promise<SessionInfo[]>;
  /** 注销单个会话 */
  revoke(token: string): Promise<void>;
  /** 注销用户的所有会话 */
  revokeAll(userId: string): Promise<void>;
  /** 注销用户的其他会话 */
  revokeOthers(userId: string, currentToken: string): Promise<void>;
  /** 清理过期会话 */
  cleanupExpired(): Promise<number>;
}

export interface CreateSessionDto {
  userId: string;
  token: string;
  refreshToken?: string;
  device?: string;
  deviceName?: string;
  os?: string;
  browser?: string;
  ip?: string;
  expiresAt: Date;
}
