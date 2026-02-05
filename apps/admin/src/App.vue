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
        <div class="nav-section">
          <a :class="['nav-item', { active: active === 'dashboard' }]" @click="go('dashboard')">
            <LayoutDashboardIcon class="nav-icon" />
            <span class="nav-text">概览</span>
          </a>
        </div>

        <div class="nav-section">
          <div v-show="!sidebarCollapsed" class="nav-section-title">用户管理</div>
          <a :class="['nav-item', { active: active === 'users' }]" @click="go('users')">
            <UsersIcon class="nav-icon" />
            <span class="nav-text">用户列表</span>
          </a>
          <a :class="['nav-item', { active: active === 'organizations' }]" @click="go('organizations')">
            <Building2Icon class="nav-icon" />
            <span class="nav-text">组织架构</span>
          </a>
          <a :class="['nav-item', { active: active === 'user-groups' }]" @click="go('user-groups')">
            <ShieldIcon class="nav-icon" />
            <span class="nav-text">角色管理</span>
          </a>
        </div>

        <div class="nav-section">
          <div v-show="!sidebarCollapsed" class="nav-section-title">门户管理</div>
          <a :class="['nav-item', { active: active === 'portal-config' }]" @click="go('portal-config')">
            <GlobeIcon class="nav-icon" />
            <span class="nav-text">门户配置</span>
          </a>
          <a :class="['nav-item', { active: active === 'menus' }]" @click="go('menus')">
            <MenuIcon class="nav-icon" />
            <span class="nav-text">导航菜单</span>
          </a>
          <a :class="['nav-item', { active: active === 'docs-manage' }]" @click="go('docs-manage')">
            <FileTextIcon class="nav-icon" />
            <span class="nav-text">文档管理</span>
          </a>
        </div>

        <div class="nav-section">
          <div v-show="!sidebarCollapsed" class="nav-section-title">应用管理</div>
          <a :class="['nav-item', { active: active === 'app-config' }]" @click="go('app-config')">
            <SmartphoneIcon class="nav-icon" />
            <span class="nav-text">应用配置</span>
          </a>
          <a :class="['nav-item', { active: active === 'releases' }]" @click="go('releases')">
            <PackageIcon class="nav-icon" />
            <span class="nav-text">版本管理</span>
          </a>
        </div>

        <div class="nav-section">
          <div v-show="!sidebarCollapsed" class="nav-section-title">系统设置</div>
          <a :class="['nav-item', { active: active === 'site-settings' }]" @click="go('site-settings')">
            <SettingsIcon class="nav-icon" />
            <span class="nav-text">站点设置</span>
          </a>
        </div>
      </nav>
    </aside>

    <!-- 主内容区 -->
    <div class="main-wrapper">
      <!-- 顶部栏 -->
      <header class="topbar">
        <div class="topbar-left">
          <h1 class="page-title">{{ pageTitle }}</h1>
        </div>
        
        <div class="topbar-right">
          <!-- 访问门户 -->
          <button class="topbar-btn" @click="openPortal">
            <ExternalLinkIcon />
            <span>访问门户</span>
          </button>
          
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
              <span v-show="!isMobile" class="user-name">{{ currentUser?.name || currentUser?.email || '用户' }}</span>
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
import { computed, onMounted, ref, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  LayoutDashboard, Users, Settings, Globe, Smartphone, Package, FileText, Menu,
  Building2, Shield, ChevronLeft, ChevronDown, Sun, Moon, Monitor, Palette,
  ExternalLink, LogOut, User, Check
} from 'lucide-vue-next';
import {
  themeMode, themeColor, themeColors, sidebarCollapsed,
  setThemeMode, setThemeColor, toggleSidebar, initTheme
} from './stores/theme';
import { currentUser, fetchCurrentUser, logout as userLogout, getUserInitials } from './stores/user';
import { getAccessToken } from './api/auth';

// Icons
const LayoutDashboardIcon = LayoutDashboard;
const UsersIcon = Users;
const SettingsIcon = Settings;
const GlobeIcon = Globe;
const SmartphoneIcon = Smartphone;
const PackageIcon = Package;
const FileTextIcon = FileText;
const MenuIcon = Menu;
const Building2Icon = Building2;
const ShieldIcon = Shield;
const ChevronLeftIcon = ChevronLeft;
const ChevronDownIcon = ChevronDown;
const SunIcon = Sun;
const MoonIcon = Moon;
const MonitorIcon = Monitor;
const PaletteIcon = Palette;
const ExternalLinkIcon = ExternalLink;
const CheckIcon = Check;

const route = useRoute();
const router = useRouter();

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
  if (getAccessToken() && route.path !== '/login') {
    fetchCurrentUser();
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile);
});

const showNav = computed(() => route.path !== '/login');

const active = computed(() => {
  const path = route.path;
  if (path === '/') return 'dashboard';
  if (path === '/users') return 'users';
  if (path === '/organizations') return 'organizations';
  if (path === '/user-groups') return 'user-groups';
  if (path === '/releases') return 'releases';
  if (path === '/docs') return 'docs-manage';
  if (path === '/menus') return 'menus';
  if (path === '/settings/site') return 'site-settings';
  if (path === '/settings/portal') return 'portal-config';
  if (path === '/settings/app') return 'app-config';
  return 'dashboard';
});

const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    'dashboard': '概览',
    'users': '用户列表',
    'organizations': '组织架构',
    'user-groups': '角色管理',
    'portal-config': '门户配置',
    'menus': '导航菜单',
    'docs-manage': '文档管理',
    'app-config': '应用配置',
    'releases': '版本管理',
    'site-settings': '站点设置'
  };
  return titles[active.value] || '管理后台';
});

const routes: Record<string, string> = {
  'dashboard': '/',
  'users': '/users',
  'organizations': '/organizations',
  'user-groups': '/user-groups',
  'releases': '/releases',
  'docs-manage': '/docs',
  'menus': '/menus',
  'site-settings': '/settings/site',
  'portal-config': '/settings/portal',
  'app-config': '/settings/app'
};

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
  { content: '跟随系统', value: 'system' }
];

// 用户菜单选项
const userOptions = [
  { content: '个人信息', value: 'profile' },
  { content: '退出登录', value: 'logout', theme: 'error' }
];

const userInitials = computed(() => getUserInitials(currentUser.value));

function go(key: string) {
  if (routes[key]) router.push(routes[key]);
}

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

function openPortal() {
  window.open('http://localhost:5173', '_blank');
}
</script>

<style>
/* 全局 CSS 变量 */
:root {
  --admin-primary-color: #0052d9;
  --admin-primary-rgb: 0, 82, 217;
  --sidebar-width: 240px;
  --sidebar-collapsed-width: 64px;
  --topbar-height: 56px;
  
  /* 亮色主题 */
  --bg-page: #f5f7fa;
  --bg-container: #ffffff;
  --bg-sidebar: #001529;
  --bg-sidebar-hover: rgba(255, 255, 255, 0.08);
  --bg-sidebar-active: var(--admin-primary-color);
  --text-primary: #1f2937;
  --text-secondary: #6b7280;
  --text-sidebar: rgba(255, 255, 255, 0.65);
  --text-sidebar-active: #ffffff;
  --border-color: #e5e7eb;
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}

[theme-mode="dark"] {
  --bg-page: #0d1117;
  --bg-container: #161b22;
  --bg-sidebar: #0d1117;
  --border-color: #30363d;
  --text-primary: #e6edf3;
  --text-secondary: #8b949e;
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.3);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.4);
}
</style>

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
  align-items: center;
  gap: 16px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--border-color);
  background: var(--bg-container);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.topbar-btn:hover {
  border-color: var(--admin-primary-color);
  color: var(--admin-primary-color);
}

.topbar-btn svg {
  width: 14px;
  height: 14px;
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
  
  .topbar-btn span {
    display: none;
  }
  
  .page-content {
    padding: 16px;
  }
}
</style>
