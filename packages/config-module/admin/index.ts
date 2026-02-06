import { defineAdminModule } from '@product/core/admin';
import { Settings } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'config',
  order: 90,
  routes: [
    {
      path: '/settings/site',
      name: 'site-settings',
      component: () => import('./views/SiteSettingsPage.vue'),
      meta: { title: '站点设置' },
    },
  ],
  menus: [
    {
      title: '系统设置',
      order: 90,
      items: [
        { label: '站点设置', path: '/settings/site', icon: Settings },
      ],
    },
  ],
});
