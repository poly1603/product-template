import { defineAdminModule } from '@product/core/admin';
import { Users, Building2, Shield, LayoutDashboard, Briefcase } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'user',
  order: 10,
  routes: [
    { path: '/', name: 'dashboard', component: () => import('./views/DashboardPage.vue'), meta: { title: '概览' } },
    { path: '/users', name: 'users', component: () => import('./views/UsersPage.vue'), meta: { title: '用户列表' } },
    { path: '/organizations', name: 'organizations', component: () => import('./views/OrganizationsPage.vue'), meta: { title: '组织架构' } },
    { path: '/user-groups', name: 'user-groups', component: () => import('./views/UserGroupsPage.vue'), meta: { title: '角色管理' } },
    { path: '/positions', name: 'positions', component: () => import('./views/PositionsPage.vue'), meta: { title: '岗位管理' } },
    { path: '/profile', name: 'profile', component: () => import('./views/ProfilePage.vue'), meta: { title: '个人信息' } },
  ],
  menus: [
    {
      title: '',
      order: 0,
      items: [
        { label: '概览', path: '/', icon: LayoutDashboard },
      ],
    },
    {
      title: '用户管理',
      order: 10,
      items: [
        { label: '用户列表', path: '/users', icon: Users },
        { label: '组织架构', path: '/organizations', icon: Building2 },
        { label: '岗位管理', path: '/positions', icon: Briefcase },
        { label: '角色管理', path: '/user-groups', icon: Shield },
      ],
    },
  ],
});
