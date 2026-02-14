/**
 * 统一错误码定义
 *
 * 错误码规则：
 * - 0: 成功
 * - 1xxx: 通用错误
 * - 2xxx: 认证/授权错误
 * - 3xxx: 用户相关错误
 * - 4xxx: 资源相关错误
 * - 5xxx: 业务逻辑错误
 * - 9xxx: 系统错误
 */
export const ErrorCodes = {
  // 成功
  SUCCESS: 0,

  // 通用错误 1xxx
  BAD_REQUEST: 1000,
  VALIDATION_ERROR: 1001,
  INVALID_PARAMS: 1002,
  RATE_LIMIT_EXCEEDED: 1003,

  // 认证/授权错误 2xxx
  UNAUTHORIZED: 2000,
  INVALID_CREDENTIALS: 2001,
  TOKEN_EXPIRED: 2002,
  TOKEN_INVALID: 2003,
  FORBIDDEN: 2004,
  ACCOUNT_LOCKED: 2005,
  ACCOUNT_BANNED: 2006,
  ACCOUNT_INACTIVE: 2007,
  CAPTCHA_REQUIRED: 2008,
  CAPTCHA_INVALID: 2009,
  SESSION_EXPIRED: 2010,
  SESSION_REVOKED: 2011,

  // 用户相关错误 3xxx
  USER_NOT_FOUND: 3000,
  USER_ALREADY_EXISTS: 3001,
  EMAIL_ALREADY_EXISTS: 3002,
  PASSWORD_TOO_WEAK: 3003,
  PASSWORD_INCORRECT: 3004,
  PHONE_ALREADY_EXISTS: 3005,

  // 资源相关错误 4xxx
  RESOURCE_NOT_FOUND: 4000,
  RESOURCE_ALREADY_EXISTS: 4001,
  RESOURCE_CONFLICT: 4002,
  RESOURCE_DELETED: 4003,

  // 业务逻辑错误 5xxx
  OPERATION_FAILED: 5000,
  CANNOT_DELETE_WITH_CHILDREN: 5001,
  CANNOT_DELETE_WITH_USERS: 5002,
  INVALID_OPERATION: 5003,
  DATA_INTEGRITY_ERROR: 5004,

  // 系统错误 9xxx
  INTERNAL_ERROR: 9000,
  DATABASE_ERROR: 9001,
  EXTERNAL_SERVICE_ERROR: 9002,
  FILE_UPLOAD_ERROR: 9003,
  CONFIG_ERROR: 9004,
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

/**
 * 错误码对应的默认消息
 */
export const ErrorMessages: Record<number, string> = {
  [ErrorCodes.SUCCESS]: '操作成功',

  // 通用错误
  [ErrorCodes.BAD_REQUEST]: '请求参数错误',
  [ErrorCodes.VALIDATION_ERROR]: '数据验证失败',
  [ErrorCodes.INVALID_PARAMS]: '参数无效',
  [ErrorCodes.RATE_LIMIT_EXCEEDED]: '请求过于频繁，请稍后再试',

  // 认证/授权错误
  [ErrorCodes.UNAUTHORIZED]: '未登录或登录已过期',
  [ErrorCodes.INVALID_CREDENTIALS]: '用户名或密码错误',
  [ErrorCodes.TOKEN_EXPIRED]: '登录已过期，请重新登录',
  [ErrorCodes.TOKEN_INVALID]: '无效的登录凭证',
  [ErrorCodes.FORBIDDEN]: '没有权限执行此操作',
  [ErrorCodes.ACCOUNT_LOCKED]: '账号已被锁定，请稍后再试',
  [ErrorCodes.ACCOUNT_BANNED]: '账号已被禁用',
  [ErrorCodes.ACCOUNT_INACTIVE]: '账号未激活',
  [ErrorCodes.CAPTCHA_REQUIRED]: '请完成验证码验证',
  [ErrorCodes.CAPTCHA_INVALID]: '验证码错误',
  [ErrorCodes.SESSION_EXPIRED]: '会话已过期',
  [ErrorCodes.SESSION_REVOKED]: '会话已被管理员终止',

  // 用户相关错误
  [ErrorCodes.USER_NOT_FOUND]: '用户不存在',
  [ErrorCodes.USER_ALREADY_EXISTS]: '用户已存在',
  [ErrorCodes.EMAIL_ALREADY_EXISTS]: '邮箱已被注册',
  [ErrorCodes.PASSWORD_TOO_WEAK]: '密码强度不足',
  [ErrorCodes.PASSWORD_INCORRECT]: '当前密码错误',
  [ErrorCodes.PHONE_ALREADY_EXISTS]: '手机号已被注册',

  // 资源相关错误
  [ErrorCodes.RESOURCE_NOT_FOUND]: '资源不存在',
  [ErrorCodes.RESOURCE_ALREADY_EXISTS]: '资源已存在',
  [ErrorCodes.RESOURCE_CONFLICT]: '资源冲突',
  [ErrorCodes.RESOURCE_DELETED]: '资源已被删除',

  // 业务逻辑错误
  [ErrorCodes.OPERATION_FAILED]: '操作失败',
  [ErrorCodes.CANNOT_DELETE_WITH_CHILDREN]: '存在子级数据，无法删除',
  [ErrorCodes.CANNOT_DELETE_WITH_USERS]: '存在关联用户，无法删除',
  [ErrorCodes.INVALID_OPERATION]: '无效的操作',
  [ErrorCodes.DATA_INTEGRITY_ERROR]: '数据完整性错误',

  // 系统错误
  [ErrorCodes.INTERNAL_ERROR]: '服务器内部错误',
  [ErrorCodes.DATABASE_ERROR]: '数据库错误',
  [ErrorCodes.EXTERNAL_SERVICE_ERROR]: '外部服务异常',
  [ErrorCodes.FILE_UPLOAD_ERROR]: '文件上传失败',
  [ErrorCodes.CONFIG_ERROR]: '配置错误',
};

/**
 * 获取错误消息
 */
export function getErrorMessage(code: number): string {
  return ErrorMessages[code] || '未知错误';
}
