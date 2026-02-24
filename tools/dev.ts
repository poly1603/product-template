import { existsPath, loadWorkspaceConfig, resolvePath } from './_config';
import { bin, run, spawnLogged } from './_proc';
import { execSync } from 'child_process';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');

// Parse arguments
const envIndex = args.indexOf('--env');
const envName = envIndex >= 0 ? args[envIndex + 1] : 'local';

const projectIndex = args.indexOf('--project');
const projectFilter = projectIndex >= 0 ? args[projectIndex + 1]?.split(',') : null;

const noDocker = args.includes('--no-docker');
const noMigrate = args.includes('--no-migrate');
const openAll = args.includes('--open');
const openNone = args.includes('--no-open');
const verbose = args.includes('--verbose') || args.includes('-v');
const withStudio = args.includes('--studio') || args.includes('-s');

if (helpFlag) {
  console.log(`
Usage: pnpm dev [options]

Start development servers for all or specific projects.

Options:
  --env <name>         Environment to use (default: local)
                       Available: local, docker, staging, prod
  --project <names>    Start only specific project(s), comma-separated
                       Available: api, portal, admin, flutter
  --no-docker          Don't start Docker containers (MySQL, Redis)
  --no-migrate         Don't run database migrations on startup
  --studio, -s         Start Prisma Studio (database browser)
  --open               Open all apps in browser
  --no-open            Don't auto-open any apps
  --verbose, -v        Show verbose output
  --help, -h           Show this help message

Examples:
  pnpm dev                          # Start all projects
  pnpm dev --project api            # Start only API
  pnpm dev --project api,portal     # Start API and Portal
  pnpm dev --env docker             # Use docker environment config
  pnpm dev --no-docker              # Skip Docker, use external DB
  pnpm dev --open                   # Open all in browser
`);
  process.exit(0);
}

const cfg: any = loadWorkspaceConfig();
const ports = cfg.ports ?? {};
const envCfg = cfg.envs?.[envName] ?? cfg.envs?.local ?? {};
const devCfg = cfg.dev ?? {};

function log(msg: string) {
  process.stdout.write(`[dev] ${msg}\n`);
}

function shouldStart(project: string): boolean {
  if (!projectFilter) return true;
  return projectFilter.includes(project);
}

// Kill process occupying a port
async function killPort(port: number): Promise<boolean> {
  try {
    if (process.platform === 'win32') {
      // Windows: find PID and kill
      const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] });
      const lines = result.trim().split('\n');
      const pids = new Set<string>();
      for (const line of lines) {
        const match = line.match(/LISTENING\s+(\d+)/);
        if (match) pids.add(match[1]);
      }
      for (const pid of pids) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'pipe' });
          log(`Killed process ${pid} on port ${port}`);
        } catch {}
      }
      return pids.size > 0;
    } else {
      // Unix/Mac: use lsof and kill
      const result = execSync(`lsof -ti:${port}`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] });
      const pids = result.trim().split('\n').filter(Boolean);
      for (const pid of pids) {
        try {
          execSync(`kill -9 ${pid}`, { stdio: 'pipe' });
          log(`Killed process ${pid} on port ${port}`);
        } catch {}
      }
      return pids.length > 0;
    }
  } catch {
    // No process on port
    return false;
  }
}

async function buildServerPackages() {
  log('Building server packages (product modules)...');
  try {
    await run(bin('pnpm'), ['-r', '--filter', '@product/*-module', '--filter', '@product/core', '--filter', '@product/server-common', 'build'], {
      cwd: resolvePath('.'),
    });
    log('Server packages build completed');
  } catch (e: any) {
    log(`Server packages build warning: ${e.message}`);
  }
}

// Check if port is in use
function isPortInUse(port: number): boolean {
  try {
    if (process.platform === 'win32') {
      const result = execSync(`netstat -ano | findstr :${port} | findstr LISTENING`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] });
      return result.trim().length > 0;
    } else {
      execSync(`lsof -ti:${port}`, { stdio: 'pipe' });
      return true;
    }
  } catch {
    return false;
  }
}

// Ensure port is free, kill if occupied
async function ensurePortFree(port: number, name: string): Promise<void> {
  if (isPortInUse(port)) {
    log(`Port ${port} (${name}) is in use, killing...`);
    await killPort(port);
    // Wait a moment for port to be released
    await new Promise(r => setTimeout(r, 500));
  }
}

const children: any[] = [];

function startIfExists(tag: string, relCwd: string, command: string, cmdArgs: string[], options: any = {}) {
  if (!existsPath(relCwd)) return;
  const child = spawnLogged(tag, command, cmdArgs, { cwd: resolvePath(relCwd), ...options });
  children.push(child);
}

async function waitForUrl(url: string, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function openUrl(url: string) {
  if (process.platform === 'win32') {
    await run('cmd', ['/c', 'start', '', url], { shell: false });
    return;
  }
  if (process.platform === 'darwin') {
    await run('open', [url], { shell: false });
    return;
  }
  await run('xdg-open', [url], { shell: false });
}

async function runMigrations(databaseUrl: string) {
  if (!existsPath('apps/api/prisma')) return;

  log('Merging Prisma schemas...');
  try {
    await run(bin('pnpm'), ['-w', 'prisma:merge'], {
      cwd: resolvePath('.'),
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
  } catch (e: any) {
    log(`Prisma merge warning: ${e.message}`);
  }

  log('Generating Prisma client...');
  try {
    await run(bin('pnpm'), ['prisma', 'generate'], {
      cwd: resolvePath('apps/api'),
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
  } catch (e: any) {
    log(`Prisma generate warning: ${e.message}`);
  }

  const hasMigrations = existsPath('apps/api/prisma/migrations');
  if (hasMigrations) {
    log('Running database migrations...');
    try {
      await run(bin('pnpm'), ['prisma', 'migrate', 'deploy'], {
        cwd: resolvePath('apps/api'),
        env: { ...process.env, DATABASE_URL: databaseUrl }
      });
      log('Migrations completed');
    } catch (e: any) {
      log(`Migration warning: ${e.message}`);
    }
    return;
  }

  log('No migrations found. Pushing Prisma schema to database...');
  try {
    await run(bin('pnpm'), ['prisma', 'db', 'push', '--skip-generate'], {
      cwd: resolvePath('apps/api'),
      env: { ...process.env, DATABASE_URL: databaseUrl }
    });
    log('Schema push completed');
  } catch (e: any) {
    log(`Schema push warning: ${e.message}`);
  }
}

async function main() {
  log(`env=${envName}${projectFilter ? ` projects=${projectFilter.join(',')}` : ''}`);

  // Start Docker if needed
  if (!noDocker && cfg.infra?.useDockerForDev && existsPath('infra/dev/docker-compose.yml')) {
    log('Starting Docker containers...');
    try {
      await run('docker', ['compose', '-f', resolvePath('infra/dev/docker-compose.yml'), 'up', '-d']);
      // Wait a bit for containers to be ready
      await new Promise((r) => setTimeout(r, 2000));
    } catch (e: any) {
      if (e?.code === 'ENOENT') {
        log('docker not found. Install Docker Desktop or run: pnpm dev --no-docker');
      } else {
        log(`docker compose failed: ${e.message}`);
      }
    }
  }

  // Environment variables for API
  const apiPort = Number(ports.api ?? 3000);
  const portalPort = Number(ports.portal ?? 5173);
  const adminPort = Number(ports.admin ?? 5174);
  const databaseUrl = envCfg.databaseUrl ?? 'mysql://app:app@localhost:3306/app';
  const redisUrl = envCfg.redisUrl ?? 'redis://localhost:6379';
  const jwtAccessSecret = envCfg.jwtAccessSecret ?? 'dev-access-secret';
  const jwtRefreshSecret = envCfg.jwtRefreshSecret ?? 'dev-refresh-secret';

  // Kill any processes occupying our ports
  log('Checking ports...');
  if (shouldStart('api')) await ensurePortFree(apiPort, 'API');
  if (shouldStart('portal')) await ensurePortFree(portalPort, 'Portal');
  if (shouldStart('admin')) await ensurePortFree(adminPort, 'Admin');

  // Run migrations if needed
  if (!noMigrate && shouldStart('api')) {
    await runMigrations(databaseUrl);
  }

  // Ensure product modules are built so API can load them via package exports
  if (shouldStart('api')) {
    await buildServerPackages();
  }

  // Start API
  let apiReady = false;
  if (shouldStart('api') && existsPath('apps/api/package.json')) {
    await ensurePortFree(apiPort, 'API');
    log(`Starting API on port ${apiPort}...`);
    startIfExists('api', 'apps/api', bin('pnpm'), ['dev'], {
      env: {
        ...process.env,
        PORT: String(apiPort),
        DATABASE_URL: databaseUrl,
        REDIS_URL: redisUrl,
        JWT_ACCESS_SECRET: jwtAccessSecret,
        JWT_REFRESH_SECRET: jwtRefreshSecret
      }
    });

    // Wait for API to be ready before starting other services
    log('Waiting for API to be ready...');
    const baseUrl = `http://localhost:${apiPort}`;
    apiReady = await waitForUrl(`${baseUrl}/health`, 60_000);
    
    if (apiReady) {
      log('API is ready!');
      const openApiDocs = !openNone && (openAll || devCfg?.open?.apiDocs === true);
      if (openApiDocs) {
        void openUrl(`${baseUrl}/docs`);
      }
    } else {
      log('Warning: API did not start in time, continuing anyway...');
    }
  }

  // Start Portal (wait for API if it was started)
  if (shouldStart('portal') && existsPath('apps/portal/package.json')) {
    log(`Starting Portal on port ${portalPort}...`);
    await ensurePortFree(portalPort, 'Portal');
    const portalArgs: string[] = ['run', 'dev', '--'];
    if ((devCfg.host ?? true) !== false) portalArgs.push('--host');
    portalArgs.push('--port', String(portalPort));
    portalArgs.push('--strictPort');
    startIfExists('portal', 'apps/portal', bin('pnpm'), portalArgs);

    const openPortal = !openNone && (openAll || devCfg?.open?.portal === true);
    if (openPortal) {
      const url = `http://localhost:${portalPort}/`;
      void waitForUrl(url).then((ok) => {
        if (ok) return openUrl(url);
      });
    }
  }

  // Start Admin
  if (shouldStart('admin') && existsPath('apps/admin/package.json')) {
    log(`Starting Admin on port ${adminPort}...`);
    await ensurePortFree(adminPort, 'Admin');
    const adminArgs: string[] = ['run', 'dev', '--'];
    if ((devCfg.host ?? true) !== false) adminArgs.push('--host');
    adminArgs.push('--port', String(adminPort));
    adminArgs.push('--strictPort');
    startIfExists('admin', 'apps/admin', bin('pnpm'), adminArgs);

    const openAdmin = !openNone && (openAll || devCfg?.open?.admin === true);
    if (openAdmin) {
      const url = `http://localhost:${adminPort}/`;
      void waitForUrl(url).then((ok) => {
        if (ok) return openUrl(url);
      });
    }
  }

  // Start Flutter
  if (shouldStart('flutter') && existsPath('apps/app_flutter/pubspec.yaml')) {
    const platform = cfg.flutter?.defaultDevice?.platform ?? 'web';
    const deviceId = cfg.flutter?.defaultDevice?.deviceId ?? 'chrome';
    log(`Starting Flutter (${platform})...`);

    startIfExists('flutter', '.', bin('pnpm'), [
      'tsx',
      resolvePath('tools/flutter-auto-reload.ts'),
      '--env',
      envName,
      '--platform',
      platform,
      '--device',
      deviceId
    ]);
  }

  // Start Prisma Studio
  if (withStudio && existsPath('apps/api/prisma/schema.prisma')) {
    const studioPort = 5555;
    await ensurePortFree(studioPort, 'Prisma Studio');
    log(`Starting Prisma Studio on port ${studioPort}...`);
    startIfExists('studio', 'apps/api', bin('npx'), ['prisma', 'studio', '--port', String(studioPort)], {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      }
    });
    // 自动打开 Prisma Studio
    setTimeout(() => {
      void openUrl(`http://localhost:${studioPort}`);
    }, 2000);
  }

  if (children.length === 0) {
    log('No apps found or none selected. Create apps under apps/* or check --project filter.');
  } else {
    log(`Started ${children.length} process(es). Press Ctrl+C to stop.`);
  }
}

function shutdown() {
  for (const c of children) {
    try {
      c.kill('SIGINT');
    } catch {}
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((e: any) => {
  process.stderr.write(`[dev] failed: ${e.stack ?? e.message}\n`);
  process.exit(1);
});
