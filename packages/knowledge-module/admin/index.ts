import { defineAdminModule } from '@product/core/admin';
import { BookOpen } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'knowledge',
  order: 73,
  routes: [
    { path: '/knowledge', name: 'knowledge-home', component: () => import('./views/KnowledgeHomePage.vue'), meta: { title: '知识库' } },
    { path: '/knowledge/articles', name: 'knowledge-articles', component: () => import('./views/KnowledgeArticlePage.vue'), meta: { title: '文章列表' } },
    { path: '/knowledge/articles/:id', name: 'knowledge-detail', component: () => import('./views/KnowledgeDetailPage.vue'), meta: { title: '文章详情' } },
    { path: '/knowledge/categories', name: 'knowledge-categories', component: () => import('./views/KnowledgeCategoryPage.vue'), meta: { title: '分类管理' } },
  ],
  menus: [
    { title: '知识库', order: 73, icon: BookOpen, items: [{ label: '知识库', path: '/knowledge', icon: BookOpen }] },
  ],
});
