import { defineAdminModule } from '@product/core/admin';
import { Package } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'asset',
  order: 68,
  routes: [
    { path: '/assets', name: 'asset-home', component: () => import('./views/AssetHomePage.vue'), meta: { title: '资产管理' } },
    { path: '/assets/list', name: 'asset-list', component: () => import('./views/AssetListPage.vue'), meta: { title: '资产列表' } },
    { path: '/assets/allocation', name: 'asset-alloc', component: () => import('./views/AssetAllocPage.vue'), meta: { title: '领用归还' } },
    { path: '/assets/categories', name: 'asset-categories', component: () => import('./views/AssetCategoryPage.vue'), meta: { title: '资产分类' } },
  ],
  menus: [
    {
      title: '资产管理',
      order: 68,
      icon: Package,
      items: [{ label: '资产管理', path: '/assets', icon: Package }],
    },
  ],
});
