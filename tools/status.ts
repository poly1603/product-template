import fs from 'node:fs';
import { existsPath, loadWorkspaceConfig, loadDeployConfig, resolvePath } from './_config';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');
const envIndex = args.indexOf('--env');
const envName = envIndex >= 0 ? args[envIndex + 1] : undefined;

if (helpFlag) {
  console.log(`
Usage: pnpm status [options]

Show current workspace configuration and status.

Options:
  --env <name>     Show config for specific environment
  --help, -h       Show this help message

Examples:
  pnpm status                  # Show general status
  pnpm status --env staging    # Show staging environment config
`);
  process.exit(0);
}

const workspaceCfg: any = loadWorkspaceConfig();
const deployCfg: any = loadDeployConfig();

function log(msg: string) {
  console.log(msg);
}

function section(title: string) {
  log('');
  log(`\x1b[1m\x1b[36m${title}\x1b[0m`);
  log('─'.repeat(50));
}

function row(label: string, value: string, indent = 0) {
  const prefix = '  '.repeat(indent);
  const labelPad = label.padEnd(25 - indent * 2);
  log(`${prefix}\x1b[33m${labelPad}\x1b[0m ${value}`);
}

function checkExists(path: string): string {
  return existsPath(path) ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
}

function getPackageVersion(pkgPath: string): string {
  try {
    const pkg = JSON.parse(fs.readFileSync(resolvePath(pkgPath), 'utf8'));
    return pkg.version || 'N/A';
  } catch {
    return 'N/A';
  }
}

function checkEnvVar(name: string): string {
  return process.env[name] ? '\x1b[32m✓ set\x1b[0m' : '\x1b[31m✗ not set\x1b[0m';
}

function main() {
  log('\x1b[1m\x1b[35m╔════════════════════════════════════════════════════╗\x1b[0m');
  log('\x1b[1m\x1b[35m║           Product Template Status                  ║\x1b[0m');
  log('\x1b[1m\x1b[35m╚════════════════════════════════════════════════════╝\x1b[0m');

  // Projects
  section('📦 Projects');
  row('API', `${checkExists('apps/api/package.json')} apps/api`);
  row('Portal', `${checkExists('apps/portal/package.json')} apps/portal`);
  row('Admin', `${checkExists('apps/admin/package.json')} apps/admin`);
  row('Flutter', `${checkExists('apps/app_flutter/pubspec.yaml')} apps/app_flutter`);

  // Ports
  section('🔌 Development Ports');
  const ports = workspaceCfg.ports ?? {};
  row('API', `http://localhost:${ports.api ?? 3000}`);
  row('Portal', `http://localhost:${ports.portal ?? 5173}`);
  row('Admin', `http://localhost:${ports.admin ?? 5174}`);

  // Infrastructure
  section('🐳 Infrastructure');
  row('Docker dev', `${checkExists('infra/dev/docker-compose.yml')} infra/dev/docker-compose.yml`);
  row('Docker prod', `${checkExists('infra/prod/docker-compose.yml')} infra/prod/docker-compose.yml`);
  row('Use Docker for dev', workspaceCfg.infra?.useDockerForDev ? 'Yes' : 'No');

  // Environment Configuration
  if (envName) {
    section(`🌍 Environment: ${envName}`);
    const envCfg = workspaceCfg.envs?.[envName] ?? {};
    row('API Base URL', envCfg.apiBaseUrl || '(not set)');
    row('Database URL', envCfg.databaseUrl ? '***' : '(not set)');
    row('Redis URL', envCfg.redisUrl || '(not set)');
  } else {
    section('🌍 Available Environments');
    const envs = Object.keys(workspaceCfg.envs ?? {});
    for (const env of envs) {
      const cfg = workspaceCfg.envs[env];
      row(env, cfg.apiBaseUrl || '(no apiBaseUrl)');
    }
  }

  // Deployment Configuration
  section('🚀 Deployment');
  row('Default Mode', deployCfg.mode ?? 'private-server');
  row('Default Env', deployCfg.defaultEnv ?? 'prod');
  row('Static Platform', deployCfg.staticPlatform ?? 'vercel');
  row('Active Target', deployCfg.activeTarget ?? '(not set)');

  // Environment Variables
  section('🔐 Environment Variables');
  row('RAILWAY_TOKEN', checkEnvVar('RAILWAY_TOKEN'));
  row('VERCEL_TOKEN', checkEnvVar('VERCEL_TOKEN'));
  row('NETLIFY_AUTH_TOKEN', checkEnvVar('NETLIFY_AUTH_TOKEN'));
  row('CLOUDFLARE_API_TOKEN', checkEnvVar('CLOUDFLARE_API_TOKEN'));

  // Build Status
  section('📁 Build Status');
  row('API dist', `${checkExists('apps/api/dist')} apps/api/dist`);
  row('Portal dist', `${checkExists('apps/portal/dist')} apps/portal/dist`);
  row('Admin dist', `${checkExists('apps/admin/dist')} apps/admin/dist`);

  // Quick Commands
  section('⚡ Quick Commands');
  log('  \x1b[36mpnpm dev\x1b[0m                    Start development servers');
  log('  \x1b[36mpnpm dev --project api\x1b[0m      Start only API');
  log('  \x1b[36mpnpm build\x1b[0m                  Build all for production');
  log('  \x1b[36mpnpm build --env staging\x1b[0m    Build for staging');
  log('  \x1b[36mpnpm deploy:run --help\x1b[0m      Show deployment options');
  log('  \x1b[36mpnpm db migrate\x1b[0m             Run database migrations');
  log('  \x1b[36mpnpm clean\x1b[0m                  Clean build artifacts');

  log('');
}

main();
