import { spawn } from 'node:child_process';
import path from 'node:path';
import { bin } from '../_proc';
import { repoRoot } from '../_config';

interface CloudflareProjectConfig {
  projectName: string;
  dir: string;
}

interface CloudflareConfig {
  tokenEnv: string;
  accountId: string;
  projects: {
    portal?: CloudflareProjectConfig;
    admin?: CloudflareProjectConfig;
  };
}

interface DeployOptions {
  dryRun?: boolean;
  production?: boolean;
  apiUrl?: string;
  branch?: string;
}

function getToken(tokenEnv: string): string {
  const token = process.env[tokenEnv];
  if (!token) {
    throw new Error(`Missing environment variable: ${tokenEnv}`);
  }
  return token;
}

async function wrangler(args: string[], token: string, accountId: string, options: { cwd?: string } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin('npx'), ['wrangler', ...args], {
      cwd: options.cwd ?? process.cwd(),
      shell: process.platform === 'win32',
      env: { 
        ...process.env, 
        CLOUDFLARE_API_TOKEN: token,
        CLOUDFLARE_ACCOUNT_ID: accountId
      },
      stdio: ['inherit', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    child.stdout?.on('data', (data) => {
      stdout += data.toString();
      process.stdout.write(data);
    });

    child.stderr?.on('data', (data) => {
      stderr += data.toString();
      process.stderr.write(data);
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(`wrangler exited with code ${code}: ${stderr}`));
      }
    });
  });
}

async function buildProject(projectDir: string, apiUrl?: string): Promise<void> {
  process.stdout.write(`[cloudflare] Building ${projectDir}...\n`);
  
  const fullPath = path.resolve(repoRoot, projectDir);
  
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    if (apiUrl) {
      env.VITE_API_BASE_URL = apiUrl;
    }
    
    const child = spawn(bin('pnpm'), ['build'], {
      cwd: fullPath,
      shell: process.platform === 'win32',
      env,
      stdio: 'inherit'
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Build failed with code ${code}`));
      }
    });
  });
}

export async function deployProject(
  config: CloudflareConfig,
  projectName: 'portal' | 'admin',
  options: DeployOptions = {}
): Promise<string> {
  const { dryRun = false, apiUrl, branch = 'main' } = options;
  const token = getToken(config.tokenEnv);
  const projectConfig = config.projects[projectName];
  
  if (!projectConfig) {
    throw new Error(`Project config not found: ${projectName}`);
  }
  
  // Determine the actual directory path
  const isDistPath = projectConfig.dir.endsWith('/dist') || projectConfig.dir.endsWith('\\dist');
  const projectDir = isDistPath 
    ? projectConfig.dir.replace(/[/\\]dist$/, '')
    : projectConfig.dir;
  const distDir = isDistPath 
    ? path.resolve(repoRoot, projectConfig.dir)
    : path.join(path.resolve(repoRoot, projectConfig.dir), 'dist');
  
  process.stdout.write(`[cloudflare] Deploying ${projectName} to ${projectConfig.projectName}...\n`);
  
  // Build first
  if (!dryRun) {
    await buildProject(projectDir, apiUrl);
  }
  
  const args: string[] = [
    'pages', 'deploy', distDir,
    '--project-name', projectConfig.projectName,
    '--branch', branch
  ];
  
  if (dryRun) {
    process.stdout.write(`[cloudflare] dry-run: would deploy ${projectName} to Cloudflare Pages\n`);
    process.stdout.write(`[cloudflare] dry-run: args: ${args.join(' ')}\n`);
    return 'https://dry-run.pages.dev';
  }
  
  const output = await wrangler(args, token, config.accountId, { cwd: repoRoot });
  
  // Extract URL from output
  const urlMatch = output.match(/https:\/\/[^\s]+\.pages\.dev/);
  const deployUrl = urlMatch ? urlMatch[0] : `https://${projectConfig.projectName}.pages.dev`;
  
  process.stdout.write(`[cloudflare] ${projectName} deployed at: ${deployUrl}\n`);
  return deployUrl;
}

export async function deployAll(config: CloudflareConfig, options: DeployOptions = {}): Promise<{ portal?: string; admin?: string }> {
  const results: { portal?: string; admin?: string } = {};
  
  if (config.projects.portal) {
    results.portal = await deployProject(config, 'portal', options);
  }
  
  if (config.projects.admin) {
    results.admin = await deployProject(config, 'admin', options);
  }
  
  return results;
}

export async function createProject(config: CloudflareConfig, projectName: string): Promise<void> {
  const token = getToken(config.tokenEnv);
  
  process.stdout.write(`[cloudflare] Creating Pages project: ${projectName}...\n`);
  await wrangler(['pages', 'project', 'create', projectName, '--production-branch', 'main'], token, config.accountId);
  process.stdout.write(`[cloudflare] Project created: ${projectName}\n`);
}
