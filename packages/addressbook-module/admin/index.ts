import { defineAdminModule } from '@product/core/admin';
import { BookUser } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'addressbook',
  order: 72,
  routes: [
    { path: '/addressbook', name: 'addressbook-home', component: () => import('./views/AddressBookHomePage.vue'), meta: { title: '通讯录' } },
    { path: '/addressbook/org', name: 'addressbook-org', component: () => import('./views/AddressBookOrgPage.vue'), meta: { title: '组织架构' } },
    { path: '/addressbook/external', name: 'addressbook-external', component: () => import('./views/AddressBookExternalPage.vue'), meta: { title: '外部联系人' } },
  ],
  menus: [
    {
      title: '通讯录',
      order: 72,
      icon: BookUser,
      items: [{ label: '通讯录', path: '/addressbook', icon: BookUser }],
    },
  ],
});
