import { defineAdminModule } from '@product/core/admin';
import { Smartphone, Package } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'app',
  order: 60,
  routes: [
    {
      path: '/settings/app',
      name: 'app-config',
      component: () => import('./views/AppConfigPage.vue'),
      meta: { title: '应用配置' },
    },
    {
      path: '/releases',
      name: 'releases',
      component: () => import('./views/ReleasesPage.vue'),
      meta: { title: '版本管理' },
    },
  ],
  menus: [
    {
      title: '应用管理',
      order: 60,
      items: [
        { label: '应用配置', path: '/settings/app', icon: Smartphone },
        { label: '版本管理', path: '/releases', icon: Package },
      ],
    },
  ],
});
