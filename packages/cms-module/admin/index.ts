import { defineAdminModule } from '@product/core/admin';
import { Globe, FileText, Menu } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'cms',
  order: 50,
  routes: [
    {
      path: '/settings/portal',
      name: 'portal-config',
      component: () => import('./views/PortalConfigPage.vue'),
      meta: { title: '门户配置' },
    },
    {
      path: '/docs',
      name: 'docs-manage',
      component: () => import('./views/DocsManagePage.vue'),
      meta: { title: '文档管理' },
    },
    {
      path: '/menus',
      name: 'menus',
      component: () => import('./views/MenusPage.vue'),
      meta: { title: '导航菜单' },
    },
  ],
  menus: [
    {
      title: '门户管理',
      order: 50,
      items: [
        { label: '门户配置', path: '/settings/portal', icon: Globe },
        { label: '导航菜单', path: '/menus', icon: Menu },
        { label: '文档管理', path: '/docs', icon: FileText },
      ],
    },
  ],
});
