import { spawn } from 'node:child_process';
import path from 'node:path';
import { bin } from '../_proc';
import { repoRoot } from '../_config';

interface VercelProjectConfig {
  projectId?: string;
  dir: string;
  framework?: string;
}

interface VercelConfig {
  tokenEnv: string;
  orgId?: string;
  projects: {
    portal?: VercelProjectConfig;
    admin?: VercelProjectConfig;
  };
}

interface DeployOptions {
  dryRun?: boolean;
  production?: boolean;
  apiUrl?: string;
}

function getToken(tokenEnv: string): string {
  const token = process.env[tokenEnv];
  if (!token) {
    throw new Error(`Missing environment variable: ${tokenEnv}`);
  }
  return token;
}

async function vercel(args: string[], token: string, options: { cwd?: string } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin('npx'), ['vercel', ...args, '--token', token], {
      cwd: options.cwd ?? process.cwd(),
      shell: process.platform === 'win32',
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
        reject(new Error(`vercel exited with code ${code}: ${stderr}`));
      }
    });
  });
}

async function buildProject(projectDir: string, apiUrl?: string): Promise<void> {
  process.stdout.write(`[vercel] Building ${projectDir}...\n`);
  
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
  config: VercelConfig,
  projectName: 'portal' | 'admin',
  options: DeployOptions = {}
): Promise<string> {
  const { dryRun = false, production = true, apiUrl } = options;
  const token = getToken(config.tokenEnv);
  const projectConfig = config.projects[projectName];
  
  if (!projectConfig) {
    throw new Error(`Project config not found: ${projectName}`);
  }
  
  const projectDir = path.resolve(repoRoot, projectConfig.dir);
  const distDir = path.join(projectDir, 'dist');
  
  process.stdout.write(`[vercel] Deploying ${projectName}...\n`);
  
  // Build first
  if (!dryRun) {
    await buildProject(projectConfig.dir, apiUrl);
  }
  
  const args: string[] = [distDir];
  
  if (production) {
    args.push('--prod');
  }
  
  if (projectConfig.projectId) {
    args.push('--scope', config.orgId || '');
  }
  
  // Auto-confirm
  args.push('--yes');
  
  if (dryRun) {
    process.stdout.write(`[vercel] dry-run: would deploy ${projectName} to Vercel\n`);
    process.stdout.write(`[vercel] dry-run: args: ${args.join(' ')}\n`);
    return 'https://dry-run.vercel.app';
  }
  
  const output = await vercel(args, token, { cwd: repoRoot });
  
  // Extract URL from output (last line usually contains the deployment URL)
  const lines = output.split('\n').filter(Boolean);
  const deployUrl = lines[lines.length - 1]?.trim() || output;
  
  process.stdout.write(`[vercel] ${projectName} deployed at: ${deployUrl}\n`);
  return deployUrl;
}

export async function deployAll(config: VercelConfig, options: DeployOptions = {}): Promise<{ portal?: string; admin?: string }> {
  const results: { portal?: string; admin?: string } = {};
  
  if (config.projects.portal) {
    results.portal = await deployProject(config, 'portal', options);
  }
  
  if (config.projects.admin) {
    results.admin = await deployProject(config, 'admin', options);
  }
  
  return results;
}

export async function linkProject(config: VercelConfig, projectName: 'portal' | 'admin'): Promise<void> {
  const token = getToken(config.tokenEnv);
  const projectConfig = config.projects[projectName];
  
  if (!projectConfig) {
    throw new Error(`Project config not found: ${projectName}`);
  }
  
  const projectDir = path.resolve(repoRoot, projectConfig.dir);
  
  process.stdout.write(`[vercel] Linking ${projectName}...\n`);
  await vercel(['link', '--yes'], token, { cwd: projectDir });
}
