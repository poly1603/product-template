import { defineAdminModule } from '@product/core/admin';
import { FileSignature } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'contract',
  order: 67,
  routes: [
    { path: '/contracts', name: 'contract-home', component: () => import('./views/ContractHomePage.vue'), meta: { title: '合同管理' } },
    { path: '/contracts/list', name: 'contract-list', component: () => import('./views/ContractListPage.vue'), meta: { title: '合同列表' } },
    { path: '/contracts/create', name: 'contract-create', component: () => import('./views/ContractCreatePage.vue'), meta: { title: '新建合同' } },
    { path: '/contracts/templates', name: 'contract-templates', component: () => import('./views/ContractTemplatePage.vue'), meta: { title: '模板管理' } },
  ],
  menus: [
    {
      title: '合同管理',
      order: 67,
      icon: FileSignature,
      items: [{ label: '合同管理', path: '/contracts', icon: FileSignature }],
    },
  ],
});
