import { defineAdminModule } from '@product/core/admin';
import { ListTodo } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'task',
  order: 71,
  routes: [
    { path: '/tasks', name: 'task-home', component: () => import('./views/TaskHomePage.vue'), meta: { title: '任务协作' } },
    { path: '/tasks/board/:id', name: 'task-board', component: () => import('./views/TaskBoardPage.vue'), meta: { title: '任务看板' } },
    { path: '/tasks/mine', name: 'task-mine', component: () => import('./views/TaskMyPage.vue'), meta: { title: '我的任务' } },
  ],
  menus: [
    {
      title: '任务协作',
      order: 71,
      icon: ListTodo,
      items: [{ label: '任务协作', path: '/tasks', icon: ListTodo }],
    },
  ],
});
