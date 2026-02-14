import { defineAdminModule } from '@product/core/admin';
import { FolderKanban } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'project',
  order: 66,
  routes: [
    { path: '/projects', name: 'project-home', component: () => import('./views/ProjectHomePage.vue'), meta: { title: '项目管理' } },
    { path: '/projects/:id', name: 'project-detail', component: () => import('./views/ProjectDetailPage.vue'), meta: { title: '项目详情' } },
    { path: '/projects/:id/board', name: 'project-board', component: () => import('./views/ProjectBoardPage.vue'), meta: { title: '任务看板' } },
    { path: '/projects/work-logs', name: 'project-worklogs', component: () => import('./views/ProjectWorkLogPage.vue'), meta: { title: '工时统计' } },
  ],
  menus: [
    {
      title: '项目管理',
      order: 66,
      icon: FolderKanban,
      items: [
        { label: '项目管理', path: '/projects', icon: FolderKanban },
      ],
    },
  ],
});
