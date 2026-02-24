import { defineServerConfig } from '@product/core';

function safeLoadModule(specifier: string) {
  try {
    const isProd = process.env.NODE_ENV === 'production';
    const packageName = specifier.split('/').slice(0, 2).join('/');

    void isProd;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(specifier);
    return mod?.default ?? mod;
  } catch (error: any) {
    if (error?.code === 'MODULE_NOT_FOUND') {
      const errorMessage = String(error?.message ?? '');
      const errorPath = String(error?.path ?? '').replace(/\\/g, '/');
      const normalizedMessage = errorMessage.replace(/\\/g, '/');
      const packageName = specifier.split('/').slice(0, 2).join('/');
      const missingSelf =
        normalizedMessage.includes(`Cannot find module '${specifier}'`) ||
        normalizedMessage.includes(`Cannot find module \"${specifier}\"`) ||
        normalizedMessage.includes(`${packageName}/dist/server/index.js`) ||
        normalizedMessage.includes(`${packageName}/dist/server/index.cjs`) ||
        normalizedMessage.includes(`${packageName}/dist/server`);
      if (!missingSelf) {
        throw error;
      }

      // Keep API startup resilient in dev when some workspace packages are not built yet.
      // The missing module can still be built later and re-enabled automatically on restart.
      // eslint-disable-next-line no-console
      console.warn(`[ProductConfig] Skip module ${specifier}: ${errorMessage}`);
      return null;
    }
    throw error;
  }
}

const moduleSpecifiers = [
  '@product/user-module/server',
  '@product/config-module/server',
  '@product/auth-module/server',
  '@product/upload-module/server',
  '@product/cms-module/server',
  '@product/app-module/server',
  '@product/notification-module/server',
  '@product/audit-module/server',
  '@product/schedule-module/server',
  '@product/hr-module/server',
  '@product/workflow-module/server',
  '@product/attendance-module/server',
  '@product/expense-module/server',
  '@product/meeting-module/server',
  '@product/document-module/server',
  '@product/project-module/server',
  '@product/contract-module/server',
  '@product/asset-module/server',
  '@product/seal-module/server',
  '@product/vehicle-module/server',
  '@product/task-module/server',
  '@product/addressbook-module/server',
  '@product/report-module/server',
  '@product/knowledge-module/server',
  '@product/procurement-module/server',
  '@product/visitor-module/server',
  '@product/training-module/server',
  '@product/performance-module/server',
  '@product/mail-module/server',
];

const loadedModules = moduleSpecifiers.map(safeLoadModule).filter(Boolean);

/**
 * Backend product configuration
 *
 * Controls which product modules are loaded at startup.
 * Add or remove modules here to customize the system.
 */
export default defineServerConfig({
  modules: loadedModules,
});
