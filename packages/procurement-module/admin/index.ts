import { defineAdminModule } from '@product/core/admin';

export default defineAdminModule({
  routes: [
    {
      path: '/procurement',
      name: 'ProcurementHome',
      component: () => import('./views/ProcurementHomePage.vue'),
      meta: { title: '采购管理', requiresAuth: true },
    },
    {
      path: '/procurement/suppliers',
      name: 'ProcurementSuppliers',
      component: () => import('./views/ProcurementSupplierPage.vue'),
      meta: { title: '供应商管理', requiresAuth: true },
    },
    {
      path: '/procurement/requests',
      name: 'ProcurementRequests',
      component: () => import('./views/ProcurementRequestPage.vue'),
      meta: { title: '采购申请', requiresAuth: true },
    },
    {
      path: '/procurement/orders',
      name: 'ProcurementOrders',
      component: () => import('./views/ProcurementOrderPage.vue'),
      meta: { title: '采购订单', requiresAuth: true },
    },
  ],
  menus: [
    {
      name: '采购管理',
      icon: 'ShoppingCart',
      path: '/procurement',
      children: [
        { name: '采购总览', path: '/procurement' },
        { name: '供应商管理', path: '/procurement/suppliers' },
        { name: '采购申请', path: '/procurement/requests' },
        { name: '采购订单', path: '/procurement/orders' },
      ],
    },
  ],
});
