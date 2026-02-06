import { defineServerConfig } from '@product/core';
import userModule from '@product/user-module/server';
import authModule from '@product/auth-module/server';
import configModule from '@product/config-module/server';
import cmsModule from '@product/cms-module/server';
import appModule from '@product/app-module/server';
import uploadModule from '@product/upload-module/server';

/**
 * Backend product configuration
 *
 * Controls which product modules are loaded at startup.
 * Add or remove modules here to customize the system.
 */
export default defineServerConfig({
  modules: [
    userModule,
    configModule,
    authModule,
    uploadModule,
    cmsModule,
    appModule,
  ],
});
