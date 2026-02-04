<template>
  <div v-if="showNav" class="admin-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <span class="logo">Admin</span>
      </div>
      <nav class="sidebar-nav">
        <a :class="['nav-item', { active: active === 'dashboard' }]" @click="go('dashboard')">
          <LayoutDashboardIcon class="nav-icon" />
          <span>概览</span>
        </a>
        <a :class="['nav-item', { active: active === 'users' }]" @click="go('users')">
          <UsersIcon class="nav-icon" />
          <span>用户管理</span>
        </a>
        
        <div class="nav-group">
          <div class="nav-group-label">门户管理</div>
          <a :class="['nav-item', { active: active === 'portal-config' }]" @click="go('portal-config')">
            <GlobeIcon class="nav-icon" />
            <span>门户配置</span>
          </a>
          <a :class="['nav-item', { active: active === 'menus' }]" @click="go('menus')">
            <MenuIcon class="nav-icon" />
            <span>导航菜单</span>
          </a>
          <a :class="['nav-item', { active: active === 'docs-manage' }]" @click="go('docs-manage')">
            <FileTextIcon class="nav-icon" />
            <span>文档管理</span>
          </a>
        </div>
        
        <div class="nav-group">
          <div class="nav-group-label">App 管理</div>
          <a :class="['nav-item', { active: active === 'app-config' }]" @click="go('app-config')">
            <SmartphoneIcon class="nav-icon" />
            <span>应用配置</span>
          </a>
          <a :class="['nav-item', { active: active === 'releases' }]" @click="go('releases')">
            <PackageIcon class="nav-icon" />
            <span>版本管理</span>
          </a>
        </div>
        
        <div class="nav-group">
          <div class="nav-group-label">系统</div>
          <a :class="['nav-item', { active: active === 'site-settings' }]" @click="go('site-settings')">
            <SettingsIcon class="nav-icon" />
            <span>站点设置</span>
          </a>
        </div>
      </nav>
      <div class="sidebar-footer">
        <button class="logout-btn" @click="logout">退出登录</button>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div class="topbar-title">{{ pageTitle }}</div>
        <button class="portal-btn" @click="openPortal">访问门户 ↗</button>
      </header>
      <div class="page-content">
        <router-view />
      </div>
    </main>
  </div>
  <router-view v-else />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { LayoutDashboard, Users, Settings, Globe, Smartphone, Package, FileText, Menu } from 'lucide-vue-next';
import { clearAccessToken } from './api/auth';

const LayoutDashboardIcon = LayoutDashboard;
const UsersIcon = Users;
const SettingsIcon = Settings;
const GlobeIcon = Globe;
const SmartphoneIcon = Smartphone;
const PackageIcon = Package;
const FileTextIcon = FileText;
const MenuIcon = Menu;

const route = useRoute();
const router = useRouter();

const showNav = computed(() => route.path !== '/login');

const active = computed(() => {
  const path = route.path;
  if (path === '/') return 'dashboard';
  if (path === '/users') return 'users';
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
    'users': '用户管理',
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
  'releases': '/releases',
  'docs-manage': '/docs',
  'menus': '/menus',
  'site-settings': '/settings/site',
  'portal-config': '/settings/portal',
  'app-config': '/settings/app'
};

function go(key: string) {
  if (routes[key]) router.push(routes[key]);
}

function logout() {
  clearAccessToken();
  router.push('/login');
}

function openPortal() {
  window.open('http://localhost:5173', '_blank'); // Portal port
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 220px;
  background: #18181b;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #27272a;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #27272a;
}

.logo {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.sidebar-nav {
  flex: 1;
  padding: 12px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  color: #a1a1aa;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.15s;
  margin-bottom: 2px;
}

.nav-item:hover {
  background: #27272a;
  color: #fff;
}

.nav-item.active {
  background: #27272a;
  color: #fff;
}

.nav-icon {
  width: 18px;
  height: 18px;
}

.nav-group {
  margin-top: 16px;
}

.nav-group-label {
  padding: 8px 12px 6px;
  font-size: 11px;
  font-weight: 500;
  color: #52525b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid #27272a;
}

.logout-btn {
  width: 100%;
  padding: 10px;
  background: transparent;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  color: #a1a1aa;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s;
}

.logout-btn:hover {
  background: #27272a;
  color: #fff;
  border-color: #52525b;
}

.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fafafa;
}

.topbar {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: #fff;
  border-bottom: 1px solid #e4e4e7;
}

.topbar-title {
  font-size: 16px;
  font-weight: 500;
  color: #18181b;
}

.portal-btn {
  padding: 6px 12px;
  background: transparent;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  color: #52525b;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.portal-btn:hover {
  background: #f4f4f5;
  color: #18181b;
}

.page-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}
</style>
