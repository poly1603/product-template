/**
 * 前端产品包协议
 *
 * 每个产品包的 admin/index.ts 通过 defineAdminModule() 导出标准结构，
 * 由 createAdminApp 在启动时自动注册路由和菜单。
 */
// 内联类型声明，避免 @product/core 依赖 vue/vue-router
// 实际使用时由消费端（admin-common / 各模块 admin）提供完整类型
type Component = abstract new (...args: any) => any;
type App = { use(...args: any[]): any; component(...args: any[]): any };
type RouteRecordRaw = { path: string; name?: string | symbol; component?: any; components?: Record<string, any>; children?: RouteRecordRaw[]; redirect?: any; meta?: Record<string, any>; [key: string]: any };

/**
 * 侧边栏菜单项
 */
export interface AdminMenuItem {
  /** 显示名称 */
  label: string;
  /** 路由路径 */
  path: string;
  /** 图标组件（例如 lucide-vue-next 图标） */
  icon?: Component;
  /** 所需权限（无则所有人可见） */
  permission?: string;
  /** 是否在菜单中隐藏（例如详情页） */
  hidden?: boolean;
}

/**
 * 侧边栏菜单分组
 */
export interface AdminMenuSection {
  /** 分组标题 */
  title: string;
  /** 分组图标 */
  icon?: any;
  /** 排序权重（越小越靠前） */
  order?: number;
  /** 菜单项 */
  items: AdminMenuItem[];
}

/**
 * 产品包前端模块定义
 */
export interface ProductAdminModule {
  /** 模块唯一名称（与后端一致） */
  name: string;
  /** 模块版本 */
  version?: string;
  /** 模块描述 */
  description?: string;
  /** Vue Router 路由定义 */
  routes: RouteRecordRaw[];
  /** 侧边栏菜单 */
  menus: AdminMenuSection[];
  /** 模块级 setup（注册 store、全局组件等） */
  setup?: (app: App) => void | Promise<void>;
  /** 排序权重（控制菜单总体顺序，越小越靠前） */
  order?: number;
}

/**
 * 产品配置（前端）
 */
export interface ProductAdminConfig {
  /** 启用的前端模块列表 */
  modules: ProductAdminModule[];
}

/**
 * 定义前端产品包模块
 *
 * @example
 * ```ts
 * export default defineAdminModule({
 *   name: 'user',
 *   order: 10,
 *   routes: [
 *     { path: '/users', component: () => import('./views/UsersPage.vue') },
 *   ],
 *   menus: [{ title: '用户管理', items: [...] }],
 * });
 * ```
 */
export function defineAdminModule(def: ProductAdminModule): ProductAdminModule {
  return def;
}

/**
 * 定义前端产品配置
 */
export function defineAdminConfig(config: ProductAdminConfig): ProductAdminConfig {
  return config;
}
