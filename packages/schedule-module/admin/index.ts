import { defineAdminModule } from '@product/core/admin';
import { CalendarDays, CalendarPlus } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'schedule',
  order: 50,
  routes: [
    {
      path: '/schedule',
      name: 'schedule',
      component: () => import('./views/SchedulePage.vue'),
      meta: { title: '日程管理' },
    },
    {
      path: '/schedule/events/create',
      name: 'schedule-event-create',
      component: () => import('./views/EventFormPage.vue'),
      meta: { title: '创建日程' },
    },
    {
      path: '/schedule/events/:id',
      name: 'schedule-event-edit',
      component: () => import('./views/EventFormPage.vue'),
      meta: { title: '编辑日程' },
    },
  ],
  menus: [
    {
      title: '日程管理',
      order: 50,
      items: [
        { label: '日程日历', path: '/schedule', icon: CalendarDays },
        { label: '新建日程', path: '/schedule/events/create', icon: CalendarPlus },
      ],
    },
  ],
});
