import { defineAdminModule } from '@product/core/admin';
import { GitBranch } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'workflow',
  order: 55,
  routes: [
    { path: '/workflow', name: 'workflow-home', component: () => import('./views/WorkflowHomePage.vue'), meta: { title: '工作流引擎' } },
    { path: '/workflow/definitions', name: 'workflow-list', component: () => import('./views/WorkflowListPage.vue'), meta: { title: '流程定义' } },
    { path: '/workflow/definitions/:id', name: 'workflow-designer', component: () => import('./views/WorkflowDesignerPage.vue'), meta: { title: '流程设计' } },
    { path: '/workflow/tasks', name: 'workflow-tasks', component: () => import('./views/WorkflowMyTasksPage.vue'), meta: { title: '我的待办' } },
    { path: '/workflow/instances/:id', name: 'workflow-instance', component: () => import('./views/WorkflowInstancePage.vue'), meta: { title: '流程详情' } },
  ],
  menus: [
    {
      title: '工作流',
      order: 55,
      icon: GitBranch,
      items: [
        { label: '工作流', path: '/workflow', icon: GitBranch },
      ],
    },
  ],
});
