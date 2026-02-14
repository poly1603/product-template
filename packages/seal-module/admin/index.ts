import { defineAdminModule } from '@product/core/admin';
import { Stamp } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'seal',
  order: 69,
  routes: [
    { path: '/seals', name: 'seal-home', component: () => import('./views/SealHomePage.vue'), meta: { title: '印章管理' } },
    { path: '/seals/list', name: 'seal-list', component: () => import('./views/SealListPage.vue'), meta: { title: '印章列表' } },
    { path: '/seals/apply', name: 'seal-apply', component: () => import('./views/SealApplyPage.vue'), meta: { title: '用章申请' } },
    { path: '/seals/logs', name: 'seal-logs', component: () => import('./views/SealLogPage.vue'), meta: { title: '使用记录' } },
  ],
  menus: [
    {
      title: '印章管理',
      order: 69,
      icon: Stamp,
      items: [{ label: '印章管理', path: '/seals', icon: Stamp }],
    },
  ],
});
