import { defineAdminModule } from '@product/core/admin';

export default defineAdminModule({
  routes: [
    {
      path: '/mail',
      name: 'MailInbox',
      component: () => import('./views/MailInboxPage.vue'),
      meta: { title: '收件箱', requiresAuth: true },
    },
    {
      path: '/mail/compose',
      name: 'MailCompose',
      component: () => import('./views/MailComposePage.vue'),
      meta: { title: '发消息', requiresAuth: true },
    },
    {
      path: '/mail/conversations/:id',
      name: 'MailConversation',
      component: () => import('./views/MailConversationPage.vue'),
      meta: { title: '会话详情', requiresAuth: true },
    },
  ],
  menus: [
    {
      name: '站内信',
      icon: 'Mail',
      path: '/mail',
      children: [
        { name: '收件箱', path: '/mail' },
        { name: '发消息', path: '/mail/compose' },
      ],
    },
  ],
});
