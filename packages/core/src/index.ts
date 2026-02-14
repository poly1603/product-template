// ===== 产品包协议 =====
export {
  defineServerModule,
  defineServerConfig,
  type ProductServerModule,
  type ProductServerConfig,
  type HookContext,
  type Type,
} from './server-module';

// 前端协议类型通过 '@product/core/admin' 子路径导入
// import { defineAdminModule, ... } from '@product/core/admin'

// ===== DI Tokens =====
export {
  USER_SERVICE,
  AUTH_SERVICE,
  SESSION_SERVICE,
  LOGIN_LOG_SERVICE,
  CONFIG_SERVICE,
  AUDIT_SERVICE,
  UPLOAD_SERVICE,
  NOTIFICATION_SERVICE,
  SYSTEM_LOG_SERVICE,
  SCHEDULE_SERVICE,
  HR_SERVICE,
  WORKFLOW_SERVICE,
  ATTENDANCE_SERVICE,
  EXPENSE_SERVICE,
  MEETING_SERVICE,
  DOCUMENT_SERVICE,
  PROJECT_SERVICE,
  CONTRACT_SERVICE,
  ASSET_SERVICE,
  SEAL_SERVICE,
  VEHICLE_SERVICE,
  TASK_SERVICE,
  ADDRESSBOOK_SERVICE,
  REPORT_SERVICE,
  KNOWLEDGE_SERVICE,
  PROCUREMENT_SERVICE,
  VISITOR_SERVICE,
  TRAINING_SERVICE,
  PERFORMANCE_SERVICE,
  MAIL_SERVICE,
} from './tokens';

// ===== 服务接口（契约） =====
export type { IUserService } from './interfaces/user.interface';
export type { IConfigService, LoginConfig } from './interfaces/config.interface';
export type { ISessionService, CreateSessionDto } from './interfaces/session.interface';
export type { ILoginLogService, DeviceInfo, CreateLoginLogDto, LoginLogQueryParams } from './interfaces/login-log.interface';
export type { IAuditService, AuditLogData, AuditContext } from './interfaces/audit.interface';
export type { ISystemLogService, SystemLogEntry } from './interfaces/system-log.interface';
export type { IScheduleService } from './interfaces/schedule.interface';
export type { IHrService, ApprovedLeaveRecord, ApprovedOvertimeRecord, ApprovedTripRecord } from './interfaces/hr.interface';
export type { IWorkflowService, WorkflowInstanceInfo } from './interfaces/workflow.interface';

// ===== 共享类型 =====
export type {
  UserBasic,
  UserWithCredentials,
  UserProfile,
  SessionInfo,
  LoginLogEntry,
  PaginatedResult,
} from './interfaces/shared-types';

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
