/**
 * 用户服务接口
 *
 * 由 @product/user-module 实现，通过 USER_SERVICE Token 注入。
 * 其他模块（如 auth-module）通过此接口解耦对用户模块的直接依赖。
 */
export interface IUserService {
  /** 通过 ID 查找用户 */
  findById(id: string): Promise<any>;

  /** 通过邮箱查找用户 */
  findByEmail(email: string): Promise<any>;

  /** 通过账号查找用户（用户名/邮箱/手机号） */
  findByAccount(account: string): Promise<any>;

  /** 获取用户个人信息（包含组织、分组、权限） */
  getProfile(userId: string): Promise<any>;

  /** 更新用户个人信息 */
  updateProfile(userId: string, data: Record<string, any>): Promise<any>;

  /** 更新用户登录信息（最后登录时间、IP、次数） */
  updateLoginInfo(userId: string, ip?: string): Promise<void>;

  /** 更新密码 */
  updatePassword(userId: string, oldPassword: string, newPassword: string): Promise<any>;
}
