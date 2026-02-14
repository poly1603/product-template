import { defineAdminModule } from '@product/core/admin';
import { Video } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'meeting',
  order: 64,
  routes: [
    { path: '/meeting', name: 'meeting-home', component: () => import('./views/MeetingHomePage.vue'), meta: { title: '会议管理' } },
    { path: '/meeting/rooms', name: 'meeting-rooms', component: () => import('./views/MeetingRoomPage.vue'), meta: { title: '会议室管理' } },
    { path: '/meeting/book', name: 'meeting-book', component: () => import('./views/MeetingBookPage.vue'), meta: { title: '预约会议' } },
    { path: '/meeting/list', name: 'meeting-list', component: () => import('./views/MeetingListPage.vue'), meta: { title: '我的会议' } },
  ],
  menus: [
    {
      title: '会议管理',
      order: 64,
      icon: Video,
      items: [
        { label: '会议管理', path: '/meeting', icon: Video },
      ],
    },
  ],
});
