import { defineAdminModule } from '@product/core/admin';
import { Clock } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'attendance',
  order: 62,
  routes: [
    { path: '/attendance', name: 'attendance-home', component: () => import('./views/AttendanceHomePage.vue'), meta: { title: '考勤管理' } },
    { path: '/attendance/records', name: 'attendance-records', component: () => import('./views/AttendanceRecordPage.vue'), meta: { title: '打卡记录' } },
    { path: '/attendance/stats', name: 'attendance-stats', component: () => import('./views/AttendanceStatsPage.vue'), meta: { title: '考勤统计' } },
    { path: '/attendance/rules', name: 'attendance-rules', component: () => import('./views/AttendanceRulePage.vue'), meta: { title: '考勤规则' } },
  ],
  menus: [
    {
      title: '考勤管理',
      order: 62,
      icon: Clock,
      items: [
        { label: '考勤管理', path: '/attendance', icon: Clock },
      ],
    },
  ],
});
