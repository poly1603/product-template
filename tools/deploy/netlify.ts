import { spawn } from 'node:child_process';
import path from 'node:path';
import { bin } from '../_proc';
import { repoRoot } from '../_config';

interface NetlifyProjectConfig {
  siteId?: string;
  dir: string;
}

interface NetlifyConfig {
  tokenEnv: string;
  siteId?: string;
  projects: {
    portal?: NetlifyProjectConfig;
    admin?: NetlifyProjectConfig;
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

async function netlify(args: string[], token: string, options: { cwd?: string } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin('npx'), ['netlify', ...args], {
      cwd: options.cwd ?? process.cwd(),
      shell: process.platform === 'win32',
      env: { ...process.env, NETLIFY_AUTH_TOKEN: token },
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
        reject(new Error(`netlify exited with code ${code}: ${stderr}`));
      }
    });
  });
}

async function buildProject(projectDir: string, apiUrl?: string): Promise<void> {
  process.stdout.write(`[netlify] Building ${projectDir}...\n`);
  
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
  config: NetlifyConfig,
  projectName: 'portal' | 'admin',
  options: DeployOptions = {}
): Promise<string> {
  const { dryRun = false, production = true, apiUrl } = options;
  const token = getToken(config.tokenEnv);
  const projectConfig = config.projects[projectName];
  
  if (!projectConfig) {
    throw new Error(`Project config not found: ${projectName}`);
  }
  
  // Determine the actual directory path
  const isDistPath = projectConfig.dir.endsWith('/dist') || projectConfig.dir.endsWith('\\dist');
  const projectDir = isDistPath 
    ? path.resolve(repoRoot, projectConfig.dir.replace(/[/\\]dist$/, ''))
    : path.resolve(repoRoot, projectConfig.dir);
  const distDir = isDistPath 
    ? path.resolve(repoRoot, projectConfig.dir)
    : path.join(projectDir, 'dist');
  
  process.stdout.write(`[netlify] Deploying ${projectName}...\n`);
  
  // Build first
  if (!dryRun) {
    await buildProject(isDistPath ? projectConfig.dir.replace(/[/\\]dist$/, '') : projectConfig.dir, apiUrl);
  }
  
  const args: string[] = ['deploy', '--dir', distDir];
  
  if (production) {
    args.push('--prod');
  }
  
  if (projectConfig.siteId || config.siteId) {
    args.push('--site', projectConfig.siteId || config.siteId || '');
  }
  
  if (dryRun) {
    process.stdout.write(`[netlify] dry-run: would deploy ${projectName} to Netlify\n`);
    process.stdout.write(`[netlify] dry-run: args: ${args.join(' ')}\n`);
    return 'https://dry-run.netlify.app';
  }
  
  const output = await netlify(args, token, { cwd: repoRoot });
  
  // Extract URL from output
  const urlMatch = output.match(/https:\/\/[^\s]+\.netlify\.app/);
  const deployUrl = urlMatch ? urlMatch[0] : output;
  
  process.stdout.write(`[netlify] ${projectName} deployed at: ${deployUrl}\n`);
  return deployUrl;
}

export async function deployAll(config: NetlifyConfig, options: DeployOptions = {}): Promise<{ portal?: string; admin?: string }> {
  const results: { portal?: string; admin?: string } = {};
  
  if (config.projects.portal) {
    results.portal = await deployProject(config, 'portal', options);
  }
  
  if (config.projects.admin) {
    results.admin = await deployProject(config, 'admin', options);
  }
  
  return results;
}

export async function createSite(config: NetlifyConfig, siteName: string): Promise<string> {
  const token = getToken(config.tokenEnv);
  
  process.stdout.write(`[netlify] Creating site: ${siteName}...\n`);
  const output = await netlify(['sites:create', '--name', siteName], token);
  
  // Extract site ID from output
  const siteIdMatch = output.match(/Site ID:\s*(\S+)/);
  if (siteIdMatch) {
    process.stdout.write(`[netlify] Site created with ID: ${siteIdMatch[1]}\n`);
    return siteIdMatch[1];
  }
  
  throw new Error('Failed to extract site ID from output');
}
