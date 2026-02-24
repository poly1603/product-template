/**
 * Vue 应用工厂
 *
 * 接收 ProductAdminConfig，自动注册所有模块的路由、菜单、setup，
 * 并安装 TDesign + auth guard。
 *
 * @example
 * ```ts
 * import { createAdminApp, loadRuntimeConfig } from '@product/admin-common';
 * import productConfig from '../product.config';
 *
 * loadRuntimeConfig()
 *   .catch(() => {})
 *   .finally(() => {
 *     createAdminApp(productConfig).mount('#app');
 *   });
 * ```
 */

import { createApp, type App } from 'vue';
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import TDesign from 'tdesign-vue-next';
import type { ProductAdminConfig, AdminMenuSection, ProductAdminModule } from '@product/core/admin';
import AppShell from './AppShell.vue';
import { getAccessToken } from '../auth';

/**
 * 创建并配置 Admin 应用实例
 *
 * @param config - 产品配置（包含启用的前端模块列表）
 * @returns Vue App 实例（已安装 router / TDesign / 模块 setup）
 */
export function createAdminApp(config: ProductAdminConfig): App {
  if (
    typeof window !== 'undefined' &&
    typeof window.getComputedStyle === 'function' &&
    !(window as any).__adminCommonPatchedGetComputedStyle
  ) {
    (window as any).__adminCommonPatchedGetComputedStyle = true;
    const original = window.getComputedStyle.bind(window);
    (window as any).getComputedStyle = ((elt: any, pseudoElt?: string | null) => {
      if (elt && (elt as any).nodeType === 1) return original(elt as Element, pseudoElt as any);

      const fallback = typeof document !== 'undefined' ? document.documentElement : null;
      const isDev = Boolean((import.meta as any)?.env?.DEV);
      if (isDev) {
        try {
          console.warn('[admin] getComputedStyle called with non-Element. Falling back.', { elt });
        } catch {}
      }
      return original((fallback ?? (elt as any)) as Element, pseudoElt as any);
    }) as any;
  }

  const app = createApp(AppShell);

  const router = createRouter({
    history: createWebHistory(),
    routes: [],
  });

  // 按 order 排序模块
  const sorted = [...config.modules].sort(
    (a, b) => (a.order ?? 50) - (b.order ?? 50),
  );

  // 注册所有模块的路由
  for (const mod of sorted) {
    for (const route of mod.routes) {
      router.addRoute(route);
    }
  }

  // 认证守卫：非 public 路由需要 token
  router.beforeEach((to) => {
    if (to.meta?.public) return true;
    if (!getAccessToken()) return { path: '/login' };
    return true;
  });

  // 收集所有菜单并按 section order 排序，提供给 AppShell
  const allMenus: AdminMenuSection[] = sorted
    .flatMap((m) => (Array.isArray(m.menus) ? m.menus : []))
    .filter((section): section is AdminMenuSection => Boolean(section) && typeof section === 'object')
    .map((section) => ({
      ...section,
      items: Array.isArray(section.items) ? section.items : [],
    }))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
  app.provide('adminMenus', allMenus);

  // 执行各模块的 setup（注册 store、全局组件等）
  for (const mod of sorted) {
    mod.setup?.(app);
  }

  // 安装插件
  app.use(router);
  app.use(TDesign);

  return app;
}
