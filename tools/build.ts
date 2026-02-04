import { existsPath, loadWorkspaceConfig, resolvePath } from './_config';
import { bin, run } from './_proc';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');

// Parse arguments
const envIndex = args.indexOf('--env');
const envName = envIndex >= 0 ? args[envIndex + 1] : 'prod';

const projectIndex = args.indexOf('--project');
const projectFilter = projectIndex >= 0 ? args[projectIndex + 1]?.split(',') : null;

const parallel = args.includes('--parallel');
const skipApi = args.includes('--skip-api');
const verbose = args.includes('--verbose') || args.includes('-v');

if (helpFlag) {
  console.log(`
Usage: pnpm build [options]

Build all or specific projects for deployment.

Options:
  --env <name>         Environment to build for (default: prod)
                       Available: local, docker, staging, prod
  --project <names>    Build only specific project(s), comma-separated
                       Available: api, portal, admin, flutter
  --parallel           Build frontend projects in parallel
  --skip-api           Skip API build (useful when only rebuilding frontend)
  --verbose, -v        Show verbose output
  --help, -h           Show this help message

Examples:
  pnpm build                          # Build all for production
  pnpm build --env staging            # Build for staging
  pnpm build --project portal,admin   # Build only frontend
  pnpm build --parallel               # Parallel frontend builds
  pnpm build --skip-api               # Skip API, build frontends only
`);
  process.exit(0);
}

const cfg: any = loadWorkspaceConfig();
const envCfg = cfg.envs?.[envName] ?? cfg.envs?.prod ?? {};
const apiBaseUrl = envCfg.apiBaseUrl ?? '';

function log(msg: string) {
  process.stdout.write(`[build] ${msg}\n`);
}

function shouldBuild(project: string): boolean {
  if (!projectFilter) return true;
  return projectFilter.includes(project);
}

async function runIfExists(relCwd: string, command: string, cmdArgs: string[], env?: Record<string, string>) {
  if (!existsPath(relCwd)) return false;
  await run(command, cmdArgs, { 
    cwd: resolvePath(relCwd),
    env: env ? { ...process.env, ...env } : undefined
  });
  return true;
}

function writeWebRuntimeConfig(distDir: string, apiBaseUrl: string) {
  try {
    fs.mkdirSync(distDir, { recursive: true });
  } catch {}

  const p = path.join(distDir, 'runtime-config.json');
  fs.writeFileSync(p, JSON.stringify({ apiBaseUrl }, null, 2), 'utf8');
}

async function buildApi(): Promise<boolean> {
  if (!shouldBuild('api') || skipApi) return false;
  if (!existsPath('apps/api/package.json')) return false;
  
  log('Building API...');
  await runIfExists('apps/api', bin('pnpm'), ['build']);
  log('API build complete');
  return true;
}

async function buildPortal(): Promise<boolean> {
  if (!shouldBuild('portal')) return false;
  if (!existsPath('apps/portal/package.json')) return false;
  
  log('Building Portal...');
  await runIfExists('apps/portal', bin('pnpm'), ['build', '--', '--mode', envName], {
    VITE_API_BASE_URL: apiBaseUrl
  });
  
  if (existsPath('apps/portal/dist')) {
    writeWebRuntimeConfig(resolvePath('apps/portal/dist'), apiBaseUrl);
  }
  log('Portal build complete');
  return true;
}

async function buildAdmin(): Promise<boolean> {
  if (!shouldBuild('admin')) return false;
  if (!existsPath('apps/admin/package.json')) return false;
  
  log('Building Admin...');
  await runIfExists('apps/admin', bin('pnpm'), ['build', '--', '--mode', envName], {
    VITE_API_BASE_URL: apiBaseUrl
  });
  
  if (existsPath('apps/admin/dist')) {
    writeWebRuntimeConfig(resolvePath('apps/admin/dist'), apiBaseUrl);
  }
  log('Admin build complete');
  return true;
}

async function buildFlutter(): Promise<boolean> {
  if (!shouldBuild('flutter')) return false;
  if (!existsPath('apps/app_flutter/pubspec.yaml')) return false;
  
  log('Building Flutter...');
  await run(
    'flutter',
    ['build', 'web', '--dart-define', `APP_ENV=${envName}`, '--dart-define', `API_BASE_URL=${apiBaseUrl}`],
    { cwd: resolvePath('apps/app_flutter') }
  );
  log('Flutter build complete');
  return true;
}

async function main() {
  const startTime = Date.now();
  log(`env=${envName} apiBaseUrl=${apiBaseUrl || '(not set)'}`);
  
  let buildCount = 0;

  // Build API first (needs to be sequential)
  if (await buildApi()) buildCount++;

  // Build frontends (can be parallel)
  if (parallel) {
    log('Building frontends in parallel...');
    const results = await Promise.all([
      buildPortal(),
      buildAdmin(),
      buildFlutter()
    ]);
    buildCount += results.filter(Boolean).length;
  } else {
    if (await buildPortal()) buildCount++;
    if (await buildAdmin()) buildCount++;
    if (await buildFlutter()) buildCount++;
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  
  if (buildCount === 0) {
    log('No projects were built. Check --project filter or create apps under apps/*');
  } else {
    log(`Build complete! ${buildCount} project(s) built in ${elapsed}s`);
  }
}

main().catch((e: any) => {
  process.stderr.write(`[build] failed: ${e.stack ?? e.message}\n`);
  process.exit(1);
});
