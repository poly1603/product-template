<template>
  <div v-if="showNav" :class="['admin-layout', { 'sidebar-collapsed': sidebarCollapsed }]">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo-wrapper">
          <div class="logo-icon">
            <LayoutDashboardIcon />
          </div>
          <span v-show="!sidebarCollapsed" class="logo-text">Admin</span>
        </div>
        <button class="collapse-btn" @click="toggleSidebar">
          <ChevronLeftIcon :class="{ rotated: sidebarCollapsed }" />
        </button>
      </div>

      <nav class="sidebar-nav">
        <div v-for="section in normalizedMenuSections" :key="section.title" class="nav-section">
          <div v-show="!sidebarCollapsed && section.title" class="nav-section-title">
            {{ section.title }}
          </div>
          <a
            v-for="item in visibleItems(section.items)"
            :key="item.path"
            :class="['nav-item', { active: isMenuActive(item.path) }]"
            @click="router.push(item.path)"
          >
            <component :is="item.icon" class="nav-icon" v-if="item.icon" />
            <span class="nav-text">{{ item.label }}</span>
          </a>
        </div>
      </nav>
    </aside>

    <!-- 主内容区 -->
    <div class="main-wrapper">
      <!-- 顶部栏 -->
      <header class="topbar">
        <div class="topbar-left">
          <div v-if="breadcrumbs.length > 1" class="breadcrumbs">
            <template v-for="(crumb, i) in breadcrumbs" :key="crumb.path">
              <span v-if="i > 0" class="breadcrumb-sep">/</span>
              <a v-if="i < breadcrumbs.length - 1" class="breadcrumb-link" @click="router.push(crumb.path)">{{ crumb.label }}</a>
              <span v-else class="breadcrumb-current">{{ crumb.label }}</span>
            </template>
          </div>
          <h1 class="page-title">{{ pageTitle }}</h1>
        </div>

        <div class="topbar-right">
          <!-- 主题切换 -->
          <t-dropdown :options="themeOptions" @click="onThemeChange">
            <button class="topbar-icon-btn">
              <SunIcon v-if="currentThemeIcon === 'sun'" />
              <MoonIcon v-else-if="currentThemeIcon === 'moon'" />
              <MonitorIcon v-else />
            </button>
          </t-dropdown>

          <!-- 主题色 -->
          <t-popup trigger="click" placement="bottom-right">
            <button class="topbar-icon-btn color-btn">
              <PaletteIcon />
            </button>
            <template #content>
              <div class="color-picker">
                <div class="color-picker-title">主题色</div>
                <div class="color-options">
                  <button
                    v-for="color in themeColors"
                    :key="color.value"
                    :class="['color-option', { active: themeColor === color.value }]"
                    :style="{ backgroundColor: color.value }"
                    :title="color.name"
                    @click="setThemeColor(color.value)"
                  >
                    <CheckIcon v-if="themeColor === color.value" />
                  </button>
                </div>
              </div>
            </template>
          </t-popup>

          <!-- 用户菜单 -->
          <t-dropdown :options="userOptions" @click="onUserMenuClick">
            <div class="user-info">
              <t-avatar size="small" :style="{ background: 'var(--admin-primary-color)' }">
                {{ userInitials }}
              </t-avatar>
              <span v-show="!isMobile" class="user-name">
                {{ currentUser?.name || currentUser?.email || '用户' }}
              </span>
              <ChevronDownIcon class="user-arrow" />
            </div>
          </t-dropdown>
        </div>
      </header>

      <!-- 页面内容 -->
      <main class="page-content">
        <router-view />
      </main>
    </div>
  </div>
  <router-view v-else />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, onUnmounted, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  LayoutDashboard, ChevronLeft, ChevronDown,
  Sun, Moon, Monitor, Palette, Check,
} from 'lucide-vue-next';
import type { AdminMenuSection, AdminMenuItem } from '@product/core/admin';
import {
  themeMode, themeColor, themeColors, sidebarCollapsed,
  setThemeMode, setThemeColor, toggleSidebar, initTheme,
} from '../stores/theme';
import {
  currentUser, fetchCurrentUser, logout as userLogout,
  getUserInitials, hasPermission,
} from '../stores/user';
import { getAccessToken } from '../auth';

// Icons
const LayoutDashboardIcon = LayoutDashboard;
const ChevronLeftIcon = ChevronLeft;
const ChevronDownIcon = ChevronDown;
const SunIcon = Sun;
const MoonIcon = Moon;
const MonitorIcon = Monitor;
const PaletteIcon = Palette;
const CheckIcon = Check;

const route = useRoute();
const router = useRouter();

// 从 createAdminApp 注入的动态菜单
const menuSections = inject<AdminMenuSection[] | undefined>('adminMenus', []);
const normalizedMenuSections = computed<AdminMenuSection[]>(() =>
  Array.isArray(menuSections) ? menuSections : [],
);

function getSectionItems(section: AdminMenuSection): AdminMenuItem[] {
  return Array.isArray(section?.items) ? section.items : [];
}

// 响应式检测
const isMobile = ref(false);
const checkMobile = () => {
  isMobile.value = window.innerWidth < 768;
};

onMounted(() => {
  initTheme();
  checkMobile();
  window.addEventListener('resize', checkMobile);

  // 加载用户信息
  if (getAccessToken() && !route.meta?.fullPage) {
    fetchCurrentUser();
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile);
});

// 全屏路由（如登录页）不显示侧边栏
const showNav = computed(() => !route.meta?.fullPage);

// 从菜单数据或路由 meta 计算页面标题
const pageTitle = computed(() => {
  if (route.meta?.title) return route.meta.title as string;
  const path = route.path;
  for (const section of normalizedMenuSections.value) {
    for (const item of getSectionItems(section)) {
      if (item.path === path) return item.label;
    }
  }
  return '管理后台';
});

// 前缀匹配：/hr 匹配 /hr 和 /hr/xxx，但不会让 /user 匹配 /user-group
function isMenuActive(itemPath: string): boolean {
  const currentPath = route.path;
  if (currentPath === itemPath) return true;
  // 前缀匹配子路由
  if (currentPath.startsWith(itemPath + '/')) return true;
  return false;
}

// 根据权限过滤可见菜单项
function visibleItems(items: AdminMenuItem[] | undefined): AdminMenuItem[] {
  const list = Array.isArray(items) ? items : [];
  return list.filter(item => {
    if (item.hidden) return false;
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });
}

// 面包屑：如果当前路径以某个菜单项路径为前缀，则生成面包屑
const breadcrumbs = computed(() => {
  const path = route.path;
  const crumbs: { label: string; path: string }[] = [];
  for (const section of normalizedMenuSections.value) {
    for (const item of getSectionItems(section)) {
      if (path !== item.path && path.startsWith(item.path + '/')) {
        crumbs.push({ label: item.label, path: item.path });
        crumbs.push({ label: (route.meta?.title as string) || '详情', path });
        return crumbs;
      }
    }
  }
  return crumbs;
});

// 主题图标
const currentThemeIcon = computed(() => {
  if (themeMode.value === 'light') return 'sun';
  if (themeMode.value === 'dark') return 'moon';
  return 'monitor';
});

// 主题下拉选项
const themeOptions = [
  { content: '浅色模式', value: 'light' },
  { content: '深色模式', value: 'dark' },
  { content: '跟随系统', value: 'system' },
];

// 用户菜单选项
const userOptions = [
  { content: '个人信息', value: 'profile' },
  { content: '退出登录', value: 'logout', theme: 'error' },
];

const userInitials = computed(() => getUserInitials(currentUser.value));

function onThemeChange(data: { value: string }) {
  setThemeMode(data.value as 'light' | 'dark' | 'system');
}

function onUserMenuClick(data: { value: string }) {
  if (data.value === 'logout') {
    userLogout();
    router.push('/login');
  } else if (data.value === 'profile') {
    router.push('/profile');
  }
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg-page);
}

/* 侧边栏 */
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-sidebar);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 100;
  transition: width 0.3s ease;
}

.sidebar-collapsed .sidebar {
  width: var(--sidebar-collapsed-width);
}

.sidebar-header {
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  overflow: hidden;
}

.logo-icon {
  width: 32px;
  height: 32px;
  background: var(--admin-primary-color);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}

.logo-icon svg {
  width: 18px;
  height: 18px;
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
}

.collapse-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.collapse-btn svg {
  width: 16px;
  height: 16px;
  transition: transform 0.3s;
}

.collapse-btn .rotated {
  transform: rotate(180deg);
}

.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  overflow-y: auto;
  overflow-x: hidden;
}

.nav-section {
  margin-bottom: 8px;
}

.nav-section-title {
  padding: 8px 12px 4px;
  font-size: 11px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.35);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  color: var(--text-sidebar);
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
}

.nav-item:hover {
  background: var(--bg-sidebar-hover);
  color: #fff;
}

.nav-item.active {
  background: var(--admin-primary-color);
  color: var(--text-sidebar-active);
}

.nav-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.sidebar-collapsed .nav-text,
.sidebar-collapsed .nav-section-title {
  display: none;
}

.sidebar-collapsed .nav-item {
  justify-content: center;
  padding: 10px;
}

/* 主内容区 */
.main-wrapper {
  flex: 1;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  transition: margin-left 0.3s ease;
}

.sidebar-collapsed .main-wrapper {
  margin-left: var(--sidebar-collapsed-width);
}

/* 顶部栏 */
.topbar {
  height: var(--topbar-height);
  background: var(--bg-container);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  position: sticky;
  top: 0;
  z-index: 50;
  box-shadow: var(--shadow-sm);
}

.topbar-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}

.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  margin-right: 4px;
}

.breadcrumb-link {
  color: var(--admin-primary-color);
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 0.15s;
}

.breadcrumb-link:hover {
  opacity: 0.8;
}

.breadcrumb-sep {
  color: var(--text-secondary);
  opacity: 0.5;
}

.breadcrumb-current {
  color: var(--text-secondary);
  white-space: nowrap;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  white-space: nowrap;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar-icon-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: 8px;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.topbar-icon-btn:hover {
  background: rgba(var(--admin-primary-rgb), 0.1);
  color: var(--admin-primary-color);
}

.topbar-icon-btn svg {
  width: 18px;
  height: 18px;
}

/* 颜色选择器 */
.color-picker {
  padding: 12px;
  min-width: 180px;
}

.color-picker-title {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 10px;
}

.color-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.color-option {
  width: 28px;
  height: 28px;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  transition: all 0.2s;
}

.color-option:hover {
  transform: scale(1.1);
}

.color-option.active {
  border-color: var(--text-primary);
}

.color-option svg {
  width: 14px;
  height: 14px;
}

/* 用户信息 */
.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px 4px 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.user-info:hover {
  background: rgba(var(--admin-primary-rgb), 0.1);
}

.user-name {
  font-size: 14px;
  color: var(--text-primary);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-arrow {
  width: 14px;
  height: 14px;
  color: var(--text-secondary);
}

/* 页面内容 */
.page-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

/* 自定义滚动条 */
.sidebar-nav::-webkit-scrollbar,
.page-content::-webkit-scrollbar {
  width: 4px;
}

.sidebar-nav::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
}

.page-content::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.12);
  border-radius: 2px;
}

.page-content::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

/* 响应式 */
@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
  }

  .admin-layout.sidebar-open .sidebar {
    transform: translateX(0);
  }

  .main-wrapper {
    margin-left: 0;
  }

  .sidebar-collapsed .main-wrapper {
    margin-left: 0;
  }

  .page-content {
    padding: 16px;
  }
}
</style>
