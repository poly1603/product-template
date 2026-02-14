import { defineAdminModule } from '@product/core/admin';
import { FileText } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'document',
  order: 65,
  routes: [
    { path: '/documents', name: 'document-home', component: () => import('./views/DocumentHomePage.vue'), meta: { title: '文档管理' } },
    { path: '/documents/browse', name: 'document-browse', component: () => import('./views/DocumentBrowsePage.vue'), meta: { title: '文件浏览' } },
    { path: '/documents/edit/:id', name: 'document-edit', component: () => import('./views/DocumentEditPage.vue'), meta: { title: '文档编辑' } },
    { path: '/documents/trash', name: 'document-trash', component: () => import('./views/DocumentTrashPage.vue'), meta: { title: '回收站' } },
  ],
  menus: [
    {
      title: '文档管理',
      order: 65,
      icon: FileText,
      items: [
        { label: '文档管理', path: '/documents', icon: FileText },
      ],
    },
  ],
});
