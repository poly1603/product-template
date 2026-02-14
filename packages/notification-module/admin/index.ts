import { defineAdminModule } from '@product/core/admin';
import { Bell, Send } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'notification',
  order: 60,
  routes: [
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('./views/NotificationsPage.vue'),
      meta: { title: '通知管理' },
    },
    {
      path: '/notifications/create',
      name: 'notification-create',
      component: () => import('./views/NotificationFormPage.vue'),
      meta: { title: '创建通知' },
    },
    {
      path: '/notifications/:id',
      name: 'notification-edit',
      component: () => import('./views/NotificationFormPage.vue'),
      meta: { title: '编辑通知' },
    },
  ],
  menus: [
    {
      title: '消息管理',
      order: 60,
      items: [
        { label: '通知管理', path: '/notifications', icon: Bell },
      ],
    },
  ],
});
