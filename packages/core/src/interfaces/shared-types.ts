/**
 * 跨模块共享类型
 *
 * 这些类型用于 DI 接口契约，不依赖 Prisma 或任何 ORM。
 * 产品包实现接口时负责将 ORM 实体映射到这些类型。
 */

// ===== 用户 =====

/** 用户基础信息（跨模块最小子集） */
export interface UserBasic {
  id: string;
  email: string;
  username?: string | null;
  name?: string | null;
  avatar?: string | null;
  role: string;
  status: string;
}

/** 用户完整信息（含密码哈希，仅内部使用） */
export interface UserWithCredentials extends UserBasic {
  passwordHash: string;
  phone?: string | null;
}

/** 用户个人资料 */
export interface UserProfile extends UserBasic {
  phone?: string | null;
  gender?: string;
  birthday?: Date | null;
  bio?: string | null;
  lastLoginAt?: Date | null;
  lastLoginIp?: string | null;
  loginCount?: number;
  organization?: { id: string; name: string } | null;
  group?: { id: string; name: string; code: string; permissions?: string | null } | null;
  permissions?: string[];
}

// ===== 会话 =====

/** 会话信息 */
export interface SessionInfo {
  id: string;
  userId: string;
  token: string;
  device?: string | null;
  deviceName?: string | null;
  os?: string | null;
  browser?: string | null;
  ip?: string | null;
  location?: string | null;
  isActive: boolean;
  lastActiveAt: Date;
  expiresAt: Date;
  createdAt: Date;
}

// ===== 登录日志 =====

/** 登录日志条目 */
export interface LoginLogEntry {
  id: string;
  userId?: string | null;
  email: string;
  loginType: string;
  status: string;
  failReason?: string | null;
  ip?: string | null;
  device?: string | null;
  os?: string | null;
  browser?: string | null;
  location?: string | null;
  loginAt: Date;
}

// ===== 分页 =====

/** 通用分页结果 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
