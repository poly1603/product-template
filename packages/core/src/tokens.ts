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

// ===== 通知模块 =====
/** 通知服务 Token — 提供通知创建、发布、查询等能力 */
export const NOTIFICATION_SERVICE = Symbol('NOTIFICATION_SERVICE');

// ===== 系统日志 =====
/** 系统日志服务 Token — 提供运行时日志持久化能力 */
export const SYSTEM_LOG_SERVICE = Symbol('SYSTEM_LOG_SERVICE');

// ===== 日程模块 =====
/** 日程服务 Token — 提供日历、事件、参与者管理能力 */
export const SCHEDULE_SERVICE = Symbol('SCHEDULE_SERVICE');

// ===== 人事模块 =====
/** 人事服务 Token — 提供请假、加班、调休、出差、外出、转正、离职等人事管理能力 */
export const HR_SERVICE = Symbol('HR_SERVICE');

// ===== 工作流模块 =====
/** 工作流服务 Token — 提供流程定义、流程实例、任务审批等能力 */
export const WORKFLOW_SERVICE = Symbol('WORKFLOW_SERVICE');

// ===== 考勤模块 =====
/** 考勤服务 Token — 提供打卡、排班、考勤统计等能力 */
export const ATTENDANCE_SERVICE = Symbol('ATTENDANCE_SERVICE');

// ===== 报销模块 =====
/** 报销服务 Token — 提供报销单创建、审批、费用统计等能力 */
export const EXPENSE_SERVICE = Symbol('EXPENSE_SERVICE');

// ===== 会议模块 =====
/** 会议服务 Token — 提供会议室管理、会议预约、纪要等能力 */
export const MEETING_SERVICE = Symbol('MEETING_SERVICE');

// ===== 文档模块 =====
/** 文档服务 Token — 提供文档管理、版本控制、权限共享等能力 */
export const DOCUMENT_SERVICE = Symbol('DOCUMENT_SERVICE');

// ===== 项目模块 =====
/** 项目服务 Token — 提供项目管理、任务分配、里程碑、工时等能力 */
export const PROJECT_SERVICE = Symbol('PROJECT_SERVICE');

// ===== 合同模块 =====
/** 合同服务 Token — 提供合同管理、模板、审批、归档等能力 */
export const CONTRACT_SERVICE = Symbol('CONTRACT_SERVICE');

// ===== 资产模块 =====
/** 资产服务 Token — 提供资产登记、领用、维修、盘点等能力 */
export const ASSET_SERVICE = Symbol('ASSET_SERVICE');

// ===== 印章模块 =====
/** 印章服务 Token — 提供印章管理、用章申请、审批等能力 */
export const SEAL_SERVICE = Symbol('SEAL_SERVICE');

// ===== 车辆模块 =====
/** 车辆服务 Token — 提供车辆管理、用车申请、维保等能力 */
export const VEHICLE_SERVICE = Symbol('VEHICLE_SERVICE');

// ===== 任务模块 =====
/** 任务服务 Token — 提供任务看板、任务指派、协作等能力 */
export const TASK_SERVICE = Symbol('TASK_SERVICE');

// ===== 通讯录模块 =====
/** 通讯录服务 Token — 提供组织架构、通讯录、外部联系人等能力 */
export const ADDRESSBOOK_SERVICE = Symbol('ADDRESSBOOK_SERVICE');

// ===== 报表模块 =====
/** 报表服务 Token — 提供报表模板、数据查询、可视化等能力 */
export const REPORT_SERVICE = Symbol('REPORT_SERVICE');

// ===== 知识库模块 =====
/** 知识库服务 Token — 提供文章管理、分类、评论、收藏等能力 */
export const KNOWLEDGE_SERVICE = Symbol('KNOWLEDGE_SERVICE');

// ===== 采购模块 =====
/** 采购服务 Token — 提供供应商、采购申请、订单、验收等能力 */
export const PROCUREMENT_SERVICE = Symbol('PROCUREMENT_SERVICE');

// ===== 访客模块 =====
/** 访客服务 Token — 提供预约登记、签到签退、黑名单管理等能力 */
export const VISITOR_SERVICE = Symbol('VISITOR_SERVICE');

// ===== 培训模块 =====
/** 培训服务 Token — 提供课程管理、培训计划、报名、证书等能力 */
export const TRAINING_SERVICE = Symbol('TRAINING_SERVICE');

// ===== 绩效模块 =====
/** 绩效服务 Token — 提供考核周期、KPI模板、绩效评分等能力 */
export const PERFORMANCE_SERVICE = Symbol('PERFORMANCE_SERVICE');

// ===== 站内信模块 =====
/** 站内信服务 Token — 提供会话管理、消息收发、已读标记等能力 */
export const MAIL_SERVICE = Symbol('MAIL_SERVICE');
