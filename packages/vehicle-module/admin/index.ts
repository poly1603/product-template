import { defineAdminModule } from '@product/core/admin';
import { Car } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'vehicle',
  order: 70,
  routes: [
    { path: '/vehicles', name: 'vehicle-home', component: () => import('./views/VehicleHomePage.vue'), meta: { title: '车辆管理' } },
    { path: '/vehicles/list', name: 'vehicle-list', component: () => import('./views/VehicleListPage.vue'), meta: { title: '车辆列表' } },
    { path: '/vehicles/book', name: 'vehicle-book', component: () => import('./views/VehicleBookPage.vue'), meta: { title: '用车申请' } },
    { path: '/vehicles/maintenance', name: 'vehicle-maint', component: () => import('./views/VehicleMaintPage.vue'), meta: { title: '维保管理' } },
  ],
  menus: [
    {
      title: '车辆管理',
      order: 70,
      icon: Car,
      items: [{ label: '车辆管理', path: '/vehicles', icon: Car }],
    },
  ],
});
