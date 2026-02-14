import type { UserBasic, UserWithCredentials, UserProfile } from './shared-types';

/**
 * 用户服务接口
 *
 * 由 @product/user-module 实现，通过 USER_SERVICE Token 注入。
 * 其他模块（如 auth-module）通过此接口解耦对用户模块的直接依赖。
 */
export interface IUserService {
  /** 通过 ID 查找用户 */
  findById(id: string): Promise<UserBasic | null>;

  /** 通过邮箱查找用户（含密码哈希，仅内部使用） */
  findByEmail(email: string): Promise<UserWithCredentials | null>;

  /** 通过账号查找用户（用户名/邮箱/手机号，含密码哈希） */
  findByAccount(account: string): Promise<UserWithCredentials | null>;

  /** 获取用户个人信息（包含组织、分组、权限） */
  getProfile(userId: string): Promise<UserProfile | null>;

  /** 更新用户个人信息 */
  updateProfile(userId: string, data: Record<string, any>): Promise<Partial<UserBasic> | { success: boolean }>;

  /** 更新用户登录信息（最后登录时间、IP、次数） */
  updateLoginInfo(userId: string, ip?: string): Promise<void>;

  /** 更新密码 */
  updatePassword(userId: string, oldPassword: string, newPassword: string): Promise<{ success: boolean }>;
}
