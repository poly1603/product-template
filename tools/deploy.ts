import { loadDeployConfig, loadWorkspaceConfig } from './_config';
import { run } from './_proc';
import * as railway from './deploy/railway';
import * as vercel from './deploy/vercel';
import * as netlify from './deploy/netlify';
import * as cloudflare from './deploy/cloudflare';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');
const dryRun = args.includes('--dry-run');
const noGitPull = args.includes('--no-git-pull');
const prodFlag = args.includes('--prod') || args.includes('--production');

// Parse --env argument (environment: local, staging, prod, etc.)
const envIndex = args.indexOf('--env');
const envFromArgs = envIndex >= 0 ? args[envIndex + 1] : undefined;

// Parse --mode argument
const modeIndex = args.indexOf('--mode');
const modeFromArgs = modeIndex >= 0 ? args[modeIndex + 1] : undefined;

// Parse --target argument
const targetIndex = args.indexOf('--target');
const targetFromArgs = targetIndex >= 0 ? args[targetIndex + 1] : undefined;

// Parse --project argument (for deploying specific project: api, admin, portal)
const projectIndex = args.indexOf('--project');
const projectFromArgs = projectIndex >= 0 ? args[projectIndex + 1] : undefined;

// Parse --static-platform argument
const staticPlatformIndex = args.indexOf('--static-platform');
const staticPlatformFromArgs = staticPlatformIndex >= 0 ? args[staticPlatformIndex + 1] : undefined;

if (helpFlag) {
  console.log(`
Usage: pnpm deploy:run [options]

Deployment Modes:
  --mode private-server     Deploy to private server(s) using Docker
  --mode railway-full       Deploy full stack (API + Web) to Railway
  --mode hybrid             Deploy API to Railway, static assets to Vercel/Netlify/Cloudflare

Environments:
  --env <name>              Environment to deploy (staging, prod, etc.)
                            Affects which config section is used and API URLs

Options:
  --target <name>           Target configuration name from deploy.config.yaml
  --project <name>          Deploy specific project: api, admin, portal, or web (admin+portal)
  --static-platform <name>  Static hosting platform: vercel, netlify, cloudflare (for hybrid mode)
  --dry-run                 Show what would be deployed without actually deploying
  --prod, --production      Shortcut for --env prod
  --no-git-pull             Skip git pull on remote server (for private-server mode)
  --help, -h                Show this help message

Examples:
  # Deploy to staging environment
  pnpm deploy:run --mode railway-full --env staging

  # Deploy to production
  pnpm deploy:run --mode railway-full --env prod
  pnpm deploy:run --mode railway-full --prod

  # Deploy API to Railway, frontend to Vercel (staging)
  pnpm deploy:run --mode hybrid --static-platform vercel --env staging

  # Deploy only API to private server (prod)
  pnpm deploy:run --mode private-server --project api --env prod

  # Dry run to see what would happen
  pnpm deploy:run --mode railway-full --env staging --dry-run
`);
  process.exit(0);
}

const deployCfg: any = loadDeployConfig();
const workspaceCfg: any = loadWorkspaceConfig();

// Determine environment
const envName = envFromArgs ?? (prodFlag ? 'prod' : deployCfg.defaultEnv ?? 'prod');
const envConfig = deployCfg.environments?.[envName] ?? {};
const workspaceEnvConfig = workspaceCfg.envs?.[envName] ?? workspaceCfg.envs?.prod ?? {};

// Merge environment-specific config with base config
const cfg = {
  ...deployCfg,
  ...envConfig,
  targets: { ...deployCfg.targets, ...envConfig.targets },
};

const mode = modeFromArgs ?? envConfig.mode ?? deployCfg.mode ?? 'private-server';
const activeTarget = targetFromArgs ?? envConfig.activeTarget ?? deployCfg.activeTarget;

interface SshTarget {
  type: 'ssh';
  host: string;
  port: number;
  user: string;
  path: string;
  docker?: boolean;
  composeFile?: string;
  gitPull?: boolean;
}

function log(msg: string) {
  process.stdout.write(`[deploy] ${msg}\n`);
}

function requireField(obj: any, key: string, prefix: string): boolean {
  if (obj?.[key] === undefined || obj?.[key] === null || obj?.[key] === '') {
    process.stderr.write(`[deploy] missing field: ${prefix}.${key}\n`);
    return false;
  }
  return true;
}

function requireTokenEnv(tokenEnv: string): boolean {
  if (!tokenEnv) return true;
  if (!process.env[tokenEnv]) {
    process.stderr.write(`[deploy] missing env: ${tokenEnv}\n`);
    return false;
  }
  return true;
}

async function runOrPrint(command: string, cmdArgs: string[], options: any = {}) {
  const rendered = [command, ...cmdArgs].join(' ');
  if (dryRun) {
    log(`dry-run: ${rendered}`);
    return;
  }
  await run(command, cmdArgs, options);
}

// ============================================
// Mode 1: Private Server Deployment
// ============================================
async function deployPrivateServer() {
  const project = projectFromArgs;
  
  if (project === 'api') {
    // Deploy API with MySQL and Redis
    const target = cfg.targets?.['private-server-api'] ?? cfg.targets?.[activeTarget];
    if (!target) {
      log('No target configured for API deployment');
      process.exit(1);
    }
    await deploySshCompose(target, 'infra/prod/docker-compose.api.yml');
  } else if (project === 'admin') {
    // Deploy Admin standalone
    const target = cfg.targets?.['private-server-admin'] ?? cfg.targets?.[activeTarget];
    if (!target) {
      log('No target configured for Admin deployment');
      process.exit(1);
    }
    await deploySshCompose(target, 'infra/prod/docker-compose.admin.yml');
  } else if (project === 'portal') {
    // Deploy Portal standalone
    const target = cfg.targets?.['private-server-portal'] ?? cfg.targets?.[activeTarget];
    if (!target) {
      log('No target configured for Portal deployment');
      process.exit(1);
    }
    await deploySshCompose(target, 'infra/prod/docker-compose.portal.yml');
  } else {
    // Deploy all-in-one (default)
    const target = cfg.targets?.[activeTarget];
    if (!target) {
      log('No target configured. Please set activeTarget in deploy.config.yaml');
      process.exit(1);
    }
    await deploySshCompose(target, target.composeFile ?? 'infra/prod/docker-compose.yml');
  }
}

async function deploySshCompose(t: SshTarget, composeFile: string) {
  const host = t.host;
  const port = String(t.port ?? 22);
  const user = t.user;
  const remote = `${user}@${host}`;
  const repoPath = t.path;

  const gitPull = !noGitPull && (t.gitPull ?? true);
  const pullCmd = gitPull ? 'git pull --ff-only' : 'true';

  const remoteCmd = [
    'set -e',
    `cd ${repoPath}`,
    pullCmd,
    `docker compose -f ${composeFile} up -d --build`
  ].join(' && ');

  log(`ssh compose: ${remote} ${composeFile}`);
  await runOrPrint('ssh', ['-p', port, remote, remoteCmd], { shell: false });
}

// ============================================
// Mode 2: Railway Full Stack Deployment
// ============================================
async function deployRailwayFull() {
  const railwayConfig = cfg.targets?.railway;
  if (!railwayConfig) {
    log('Railway target not configured in deploy.config.yaml');
    process.exit(1);
  }

  const tokenEnv = railwayConfig.tokenEnv ?? 'RAILWAY_TOKEN';
  if (!requireTokenEnv(tokenEnv)) {
    process.exit(1);
  }

  const config = {
    tokenEnv,
    projectId: railwayConfig.projectId,
    projectName: railwayConfig.projectName ?? 'product-template',
    services: {
      api: railwayConfig.services?.api ?? 'api',
      web: railwayConfig.services?.web ?? 'web',
    },
    plugins: {
      mysql: true,
      redis: true,
    },
  };

  const project = projectFromArgs;
  
  if (project === 'api') {
    await railway.deployApiOnly(config, { dryRun });
  } else {
    await railway.deployFullStack(config, { 
      dryRun,
      serviceOnly: project as 'api' | 'web' | undefined,
    });
  }
}

// ============================================
// Mode 3: Hybrid Deployment (Railway API + Static Frontend)
// ============================================
async function deployHybrid() {
  const railwayConfig = cfg.targets?.railway;
  const platform = staticPlatformFromArgs ?? cfg.staticPlatform ?? 'vercel';
  
  if (!railwayConfig) {
    log('Railway target not configured in deploy.config.yaml');
    process.exit(1);
  }

  const tokenEnv = railwayConfig.tokenEnv ?? 'RAILWAY_TOKEN';
  if (!requireTokenEnv(tokenEnv)) {
    process.exit(1);
  }

  // Step 1: Deploy API to Railway (if not deploying only static)
  let apiUrl: string | undefined;
  const project = projectFromArgs;
  
  if (!project || project === 'api') {
    log('Deploying API to Railway...');
    const config = {
      tokenEnv,
      projectId: railwayConfig.projectId,
      projectName: railwayConfig.projectName ?? 'product-template',
      services: { api: railwayConfig.services?.api ?? 'api' },
      plugins: { mysql: true, redis: true },
    };

    if (dryRun) {
      apiUrl = 'https://dry-run-api.railway.app';
      log(`dry-run: would deploy API to Railway`);
    } else {
      apiUrl = await railway.deployApiOnly(config, { dryRun });
    }
  } else {
    // Try to get existing API URL
    apiUrl = railwayConfig.apiUrl ?? cfg.apiUrl;
    if (!apiUrl) {
      log('Warning: No API URL configured. Static apps may not work correctly.');
      log('Set apiUrl in deploy.config.yaml or deploy API first.');
    }
  }

  // Step 2: Deploy static assets
  if (!project || project === 'admin' || project === 'portal' || project === 'static') {
    log(`Deploying static assets to ${platform}...`);
    
    const deployOptions = {
      dryRun,
      production: prodFlag,
      apiUrl,
    };

    if (platform === 'vercel') {
      const vercelConfig = cfg.targets?.vercel;
      if (!vercelConfig) {
        log('Vercel target not configured');
        process.exit(1);
      }
      if (!requireTokenEnv(vercelConfig.tokenEnv ?? 'VERCEL_TOKEN')) {
        process.exit(1);
      }
      
      if (project === 'admin') {
        await vercel.deployProject(vercelConfig, 'admin', deployOptions);
      } else if (project === 'portal') {
        await vercel.deployProject(vercelConfig, 'portal', deployOptions);
      } else {
        await vercel.deployAll(vercelConfig, deployOptions);
      }
    } else if (platform === 'netlify') {
      const netlifyConfig = cfg.targets?.netlify;
      if (!netlifyConfig) {
        log('Netlify target not configured');
        process.exit(1);
      }
      if (!requireTokenEnv(netlifyConfig.tokenEnv ?? 'NETLIFY_AUTH_TOKEN')) {
        process.exit(1);
      }
      
      if (project === 'admin') {
        await netlify.deployProject(netlifyConfig, 'admin', deployOptions);
      } else if (project === 'portal') {
        await netlify.deployProject(netlifyConfig, 'portal', deployOptions);
      } else {
        await netlify.deployAll(netlifyConfig, deployOptions);
      }
    } else if (platform === 'cloudflare') {
      const cfConfig = cfg.targets?.['cloudflare-pages'];
      if (!cfConfig) {
        log('Cloudflare Pages target not configured');
        process.exit(1);
      }
      if (!requireTokenEnv(cfConfig.tokenEnv ?? 'CLOUDFLARE_API_TOKEN')) {
        process.exit(1);
      }
      if (!requireField(cfConfig, 'accountId', 'cloudflare-pages')) {
        process.exit(1);
      }
      
      if (project === 'admin') {
        await cloudflare.deployProject(cfConfig, 'admin', deployOptions);
      } else if (project === 'portal') {
        await cloudflare.deployProject(cfConfig, 'portal', deployOptions);
      } else {
        await cloudflare.deployAll(cfConfig, deployOptions);
      }
    } else {
      log(`Unknown static platform: ${platform}`);
      process.exit(1);
    }
  }
}

// ============================================
// Main Entry Point
// ============================================
async function main() {
  log(`env=${envName} mode=${mode} target=${activeTarget || 'default'}`);

  switch (mode) {
    case 'private-server':
      await deployPrivateServer();
      break;
    
    case 'railway-full':
    case 'railway':
      await deployRailwayFull();
      break;
    
    case 'hybrid':
      await deployHybrid();
      break;
    
    default:
      // Legacy support for old deploy.ts behavior
      const target = cfg.targets?.[activeTarget];
      if (!target) {
        log(`Unknown mode: ${mode}. Use --help for available modes.`);
        process.exit(1);
      }
      
      if (target.type === 'ssh' && target.docker) {
        await deploySshCompose(target, target.composeFile ?? 'infra/prod/docker-compose.yml');
      } else if (target.type === 'railway') {
        await deployRailwayFull();
      } else {
        log(`Unsupported target type: ${target.type}`);
        process.exit(1);
      }
  }

  log('Deployment complete!');
}

main()
  .then(() => process.exit(0))
  .catch((e: any) => {
    process.stderr.write(`[deploy] failed: ${e?.stack ?? e?.message ?? String(e)}\n`);
    process.exit(1);
  });
