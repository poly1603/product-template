import { createRouter, createWebHistory } from 'vue-router';
import LoginPage from '../views/LoginPage.vue';
import DashboardPage from '../views/DashboardPage.vue';
import UsersPage from '../views/UsersPage.vue';
import OrganizationsPage from '../views/OrganizationsPage.vue';
import UserGroupsPage from '../views/UserGroupsPage.vue';
import SiteSettingsPage from '../views/SiteSettingsPage.vue';
import PortalConfigPage from '../views/PortalConfigPage.vue';
import AppConfigPage from '../views/AppConfigPage.vue';
import ReleasesPage from '../views/ReleasesPage.vue';
import DocsManagePage from '../views/DocsManagePage.vue';
import MenusPage from '../views/MenusPage.vue';
import ProfilePage from '../views/ProfilePage.vue';
import { getAccessToken } from '../api/auth';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: LoginPage },
    { path: '/', name: 'dashboard', component: DashboardPage },
    { path: '/profile', name: 'profile', component: ProfilePage },
    { path: '/users', name: 'users', component: UsersPage },
    { path: '/organizations', name: 'organizations', component: OrganizationsPage },
    { path: '/user-groups', name: 'user-groups', component: UserGroupsPage },
    { path: '/releases', name: 'releases', component: ReleasesPage },
    { path: '/docs', name: 'docs-manage', component: DocsManagePage },
    { path: '/menus', name: 'menus', component: MenusPage },
    { path: '/settings/site', name: 'site-settings', component: SiteSettingsPage },
    { path: '/settings/portal', name: 'portal-config', component: PortalConfigPage },
    { path: '/settings/app', name: 'app-config', component: AppConfigPage }
  ]
});

router.beforeEach((to: any) => {
  if (to.path !== '/login' && !getAccessToken()) {
    return { path: '/login' };
  }
  return true;
});

export default router;
