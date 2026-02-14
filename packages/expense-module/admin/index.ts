import { defineAdminModule } from '@product/core/admin';
import { Receipt } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'expense',
  order: 63,
  routes: [
    { path: '/expense', name: 'expense-home', component: () => import('./views/ExpenseHomePage.vue'), meta: { title: '报销管理' } },
    { path: '/expense/create', name: 'expense-create', component: () => import('./views/ExpenseCreatePage.vue'), meta: { title: '新建报销' } },
    { path: '/expense/list', name: 'expense-list', component: () => import('./views/ExpenseListPage.vue'), meta: { title: '我的报销' } },
    { path: '/expense/categories', name: 'expense-categories', component: () => import('./views/ExpenseCategoryPage.vue'), meta: { title: '费用类别' } },
  ],
  menus: [
    {
      title: '报销管理',
      order: 63,
      icon: Receipt,
      items: [
        { label: '报销管理', path: '/expense', icon: Receipt },
      ],
    },
  ],
});
