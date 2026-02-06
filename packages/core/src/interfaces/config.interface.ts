/**
 * 配置服务接口
 *
 * 由 @product/config-module 实现，通过 CONFIG_SERVICE Token 注入。
 * 其他模块（如 auth-module 获取登录配置）通过此接口解耦。
 */
export interface IConfigService {
  /** 获取登录相关配置（验证码、Token 过期时间等） */
  getLoginConfig(): Promise<LoginConfig>;

  /** 获取系统配置单项 */
  getSystemConfig(category: string, key: string): Promise<string | null>;

  /** 设置系统配置单项 */
  setSystemConfig(category: string, key: string, value: string, options?: {
    type?: string;
    label?: string;
    description?: string;
  }): Promise<any>;

  /** 获取某分类下所有配置 */
  getSystemConfigsByCategory(category: string): Promise<any[]>;
}

/**
 * 登录配置
 */
export interface LoginConfig {
  /** 登录模式: single(单点) | multi(多点) | limited(限制数量) */
  mode: 'single' | 'multi' | 'limited';
  /** 最大同时登录数（limited 模式） */
  maxSessions: number;
  /** Access Token 有效期（秒） */
  tokenExpiry: number;
  /** Refresh Token 有效期（秒） */
  refreshExpiry: number;
  /** 是否启用验证码 */
  captchaEnabled: boolean;
  /** 验证码类型 */
  captchaType: string;
  /** 最大连续失败次数 */
  maxFailures: number;
  /** 锁定时长（秒） */
  lockDuration: number;
  /** 允许额外的配置字段 */
  [key: string]: any;
}
