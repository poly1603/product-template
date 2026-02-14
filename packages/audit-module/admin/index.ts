import { defineAdminModule } from '@product/core/admin';
import { ScrollText, Monitor } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'audit',
  order: 80,
  routes: [
    {
      path: '/audit-logs',
      name: 'audit-logs',
      component: () => import('./views/AuditLogsPage.vue'),
      meta: { title: '审计日志' },
    },
    {
      path: '/system-logs',
      name: 'system-logs',
      component: () => import('./views/SystemLogsPage.vue'),
      meta: { title: '系统日志' },
    },
  ],
  menus: [
    {
      title: '日志管理',
      order: 80,
      items: [
        { label: '系统日志', path: '/system-logs', icon: Monitor },
        { label: '审计日志', path: '/audit-logs', icon: ScrollText },
      ],
    },
  ],
});
