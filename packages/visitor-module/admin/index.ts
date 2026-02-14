import { defineAdminModule } from '@product/core/admin';

export default defineAdminModule({
  routes: [
    {
      path: '/visitor',
      name: 'VisitorHome',
      component: () => import('./views/VisitorHomePage.vue'),
      meta: { title: '访客管理', requiresAuth: true },
    },
    {
      path: '/visitor/registrations',
      name: 'VisitorRegistrations',
      component: () => import('./views/VisitorRegistrationPage.vue'),
      meta: { title: '预约管理', requiresAuth: true },
    },
    {
      path: '/visitor/records',
      name: 'VisitorRecords',
      component: () => import('./views/VisitorRecordPage.vue'),
      meta: { title: '到访记录', requiresAuth: true },
    },
    {
      path: '/visitor/blacklist',
      name: 'VisitorBlacklist',
      component: () => import('./views/VisitorBlacklistPage.vue'),
      meta: { title: '黑名单', requiresAuth: true },
    },
  ],
  menus: [
    {
      name: '访客管理',
      icon: 'UserCheck',
      path: '/visitor',
      children: [
        { name: '访客总览', path: '/visitor' },
        { name: '预约管理', path: '/visitor/registrations' },
        { name: '到访记录', path: '/visitor/records' },
        { name: '黑名单', path: '/visitor/blacklist' },
      ],
    },
  ],
});
