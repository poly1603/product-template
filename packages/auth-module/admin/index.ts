import { defineAdminModule } from '@product/core/admin';
import { ShieldCheck, Monitor, FileText, Lock } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'auth',
  order: 5,
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('./views/LoginPage.vue'),
      meta: { title: '登录', fullPage: true, public: true },
    },
    {
      path: '/security-settings',
      name: 'security-settings',
      component: () => import('./views/SecuritySettingsPage.vue'),
      meta: { title: '登录安全' },
    },
    {
      path: '/sessions',
      name: 'sessions',
      component: () => import('./views/SessionsPage.vue'),
      meta: { title: '会话管理' },
    },
    {
      path: '/login-logs',
      name: 'login-logs',
      component: () => import('./views/LoginLogsPage.vue'),
      meta: { title: '登录日志' },
    },
  ],
  menus: [
    {
      title: '安全管理',
      order: 20,
      items: [
        { label: '登录安全', path: '/security-settings', icon: Lock },
        { label: '会话管理', path: '/sessions', icon: Monitor },
        { label: '登录日志', path: '/login-logs', icon: FileText },
      ],
    },
  ],
});
