/**
 * DI Token 常量
 *
 * 产品包之间通过 Token 进行依赖注入解耦。
 * 提供方通过 { provide: TOKEN, useExisting: Service } 注册，
 * 消费方通过 @Inject(TOKEN) 获取。
 */

// ===== 用户模块 =====
/** 用户服务 Token — 提供 findById, findByEmail, findByAccount 等能力 */
export const USER_SERVICE = Symbol('USER_SERVICE');

// ===== 认证模块 =====
/** 认证服务 Token — 提供 validateUser, login, logout 等能力 */
export const AUTH_SERVICE = Symbol('AUTH_SERVICE');

/** 会话服务 Token — 提供 create, validate, revoke 等会话管理能力 */
export const SESSION_SERVICE = Symbol('SESSION_SERVICE');

/** 登录日志服务 Token — 提供 create, findAll, countRecentFailures 等能力 */
export const LOGIN_LOG_SERVICE = Symbol('LOGIN_LOG_SERVICE');

// ===== 配置模块 =====
/** 配置服务 Token — 提供 getLoginConfig, getSystemConfig, setSystemConfig 等能力 */
export const CONFIG_SERVICE = Symbol('CONFIG_SERVICE');

// ===== 审计模块 =====
/** 审计服务 Token — 提供 log, logCreate, logUpdate 等能力 */
export const AUDIT_SERVICE = Symbol('AUDIT_SERVICE');

// ===== 上传模块 =====
/** 上传服务 Token — 提供文件上传能力 */
export const UPLOAD_SERVICE = Symbol('UPLOAD_SERVICE');
