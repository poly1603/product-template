// ===== 产品包协议 =====
export {
  defineServerModule,
  defineServerConfig,
  type ProductServerModule,
  type ProductServerConfig,
  type HookContext,
  type Type,
} from './server-module';

export {
  defineAdminModule,
  defineAdminConfig,
  type ProductAdminModule,
  type ProductAdminConfig,
  type AdminMenuSection,
  type AdminMenuItem,
} from './admin-module';

// ===== DI Tokens =====
export {
  USER_SERVICE,
  AUTH_SERVICE,
  SESSION_SERVICE,
  LOGIN_LOG_SERVICE,
  CONFIG_SERVICE,
  AUDIT_SERVICE,
  UPLOAD_SERVICE,
} from './tokens';

// ===== 服务接口（契约） =====
export type { IUserService } from './interfaces/user.interface';
export type { IConfigService, LoginConfig } from './interfaces/config.interface';
export type { ISessionService, CreateSessionDto } from './interfaces/session.interface';
export type { ILoginLogService, DeviceInfo, CreateLoginLogDto, LoginLogQueryParams } from './interfaces/login-log.interface';
export type { IAuditService, AuditLogData, AuditContext } from './interfaces/audit.interface';

// ===== 共享常量 =====
export { ErrorCodes, ErrorMessages, getErrorMessage, type ErrorCode } from './constants/error-codes';

// ===== 共享 DTO =====
export {
  PaginationDto,
  DateRangePaginationDto,
  IdParamDto,
  BatchIdsDto,
  ApiResponse,
  PaginatedData,
  PaginatedResponse,
  BusinessException,
} from './dto';

// ===== 共享装饰器 =====
export {
  Roles,
  ROLES_KEY,
  Public,
  IS_PUBLIC_KEY,
  CurrentUser,
  ClientIp,
  RequestId,
  RequirePermissions,
  PERMISSIONS_KEY,
} from './decorators';

// ===== 共享类型 =====
export { AuditAction, AuditTarget } from './types';
