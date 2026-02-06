// ===== 应用工厂 =====
export { createAdminApp } from './app/createAdminApp';
export { default as AppShell } from './app/AppShell.vue';

// ===== HTTP 工具 =====
export {
  apiGet,
  apiPost,
  apiPut,
  apiPatch,
  apiDelete,
  apiRequest,
  getErrorMessage,
  ErrorCodes,
} from './http';
export type { ApiResponse, HttpError } from './http';

// ===== 认证工具 =====
export {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
  setRefreshToken,
  getRefreshToken,
  setUser,
  getUser,
  clearAuth,
} from './auth';

// ===== 运行时配置 =====
export { loadRuntimeConfig, getApiBaseUrl } from './config';
export type { RuntimeConfig } from './config';

// ===== 主题 Store =====
export {
  themeMode,
  themeColor,
  themeColors,
  sidebarCollapsed,
  setThemeMode,
  setThemeColor,
  toggleSidebar,
  setSidebarCollapsed,
  initTheme,
  applyTheme,
  getActualTheme,
} from './stores/theme';
export type { ThemeMode } from './stores/theme';

// ===== 用户 Store =====
export {
  currentUser,
  userLoading,
  fetchCurrentUser,
  logout,
  getUserInitials,
  hasPermission,
  isAdmin,
} from './stores/user';
export type { CurrentUser } from './stores/user';

// ===== 基础样式（需宿主 import '@product/admin-common/style.css'） =====
import './styles/base.css';
