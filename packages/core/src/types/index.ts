/**
 * 审计操作类型
 */
export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  EXPORT = 'EXPORT',
  IMPORT = 'IMPORT',
  VIEW = 'VIEW',
  BATCH_DELETE = 'BATCH_DELETE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  CONFIG_CHANGE = 'CONFIG_CHANGE',
}

/**
 * 审计目标类型
 */
export enum AuditTarget {
  USER = 'user',
  ORGANIZATION = 'organization',
  USER_GROUP = 'user_group',
  SITE_CONFIG = 'site_config',
  PORTAL_CONFIG = 'portal_config',
  APP_CONFIG = 'app_config',
  APP_RELEASE = 'app_release',
  DOC_PAGE = 'doc_page',
  NAV_MENU = 'nav_menu',
  SYSTEM_CONFIG = 'system_config',
}
