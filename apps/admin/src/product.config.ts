import { defineAdminConfig } from '@product/core/admin';
import userModule from '@product/user-module/admin';
import authModule from '@product/auth-module/admin';
import configModule from '@product/config-module/admin';
import cmsModule from '@product/cms-module/admin';
import appModule from '@product/app-module/admin';

/**
 * Frontend product configuration
 *
 * Controls which admin modules (routes, menus, pages) are loaded.
 * Add or remove modules here to customize the admin panel.
 */
export default defineAdminConfig({
  modules: [
    userModule,
    authModule,
    configModule,
    cmsModule,
    appModule,
  ],
});
