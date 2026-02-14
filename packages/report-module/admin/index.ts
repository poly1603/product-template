import { defineAdminModule } from '@product/core/admin';
import { BarChart3 } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'report',
  order: 73,
  routes: [
    { path: '/reports', name: 'report-home', component: () => import('./views/ReportHomePage.vue'), meta: { title: '报表中心' } },
    { path: '/reports/list', name: 'report-list', component: () => import('./views/ReportListPage.vue'), meta: { title: '报表列表' } },
    { path: '/reports/:id', name: 'report-view', component: () => import('./views/ReportViewPage.vue'), meta: { title: '报表详情' } },
  ],
  menus: [
    {
      title: '报表中心',
      order: 73,
      icon: BarChart3,
      items: [{ label: '报表中心', path: '/reports', icon: BarChart3 }],
    },
  ],
});
