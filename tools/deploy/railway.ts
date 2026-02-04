import { spawn } from 'node:child_process';
import { bin } from '../_proc';

interface RailwayConfig {
  tokenEnv: string;
  projectId?: string;
  projectName?: string;
  environmentName?: string;
  services?: {
    api?: string;
    web?: string;
  };
  plugins?: {
    mysql?: boolean;
    redis?: boolean;
  };
}

interface DeployOptions {
  dryRun?: boolean;
  serviceOnly?: 'api' | 'web';
}

function getToken(tokenEnv: string): string {
  const token = process.env[tokenEnv];
  if (!token) {
    throw new Error(`Missing environment variable: ${tokenEnv}`);
  }
  return token;
}

async function railway(args: string[], token: string, options: { cwd?: string } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin('npx'), ['railway', ...args], {
      cwd: options.cwd ?? process.cwd(),
      shell: process.platform === 'win32',
      env: { ...process.env, RAILWAY_TOKEN: token },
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
        reject(new Error(`railway exited with code ${code}: ${stderr}`));
      }
    });
  });
}

async function railwayJson(args: string[], token: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin('npx'), ['railway', ...args, '--json'], {
      shell: process.platform === 'win32',
      env: { ...process.env, RAILWAY_TOKEN: token },
      stdio: ['inherit', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    child.stdout?.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr?.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        try {
          resolve(JSON.parse(stdout.trim()));
        } catch {
          resolve(stdout.trim());
        }
      } else {
        reject(new Error(`railway exited with code ${code}: ${stderr}`));
      }
    });
  });
}

export async function listProjects(token: string): Promise<any[]> {
  try {
    const result = await railwayJson(['project', 'list'], token);
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

export async function createProject(token: string, name: string): Promise<string> {
  process.stdout.write(`[railway] Creating project: ${name}\n`);
  const result = await railway(['project', 'create', '-n', name], token);
  // Extract project ID from output or use project list
  const projects = await listProjects(token);
  const project = projects.find((p: any) => p.name === name);
  if (!project) {
    throw new Error(`Failed to find created project: ${name}`);
  }
  return project.id;
}

export async function linkProject(token: string, projectId: string): Promise<void> {
  process.stdout.write(`[railway] Linking project: ${projectId}\n`);
  await railway(['link', projectId], token);
}

export async function getProjectServices(token: string, projectId: string): Promise<any[]> {
  try {
    await railway(['link', projectId], token);
    const result = await railwayJson(['service', 'list'], token);
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

export async function addMySQLPlugin(token: string, projectId: string): Promise<void> {
  process.stdout.write(`[railway] Adding MySQL plugin...\n`);
  await railway(['link', projectId], token);
  await railway(['add', '--plugin', 'mysql'], token);
}

export async function addRedisPlugin(token: string, projectId: string): Promise<void> {
  process.stdout.write(`[railway] Adding Redis plugin...\n`);
  await railway(['link', projectId], token);
  await railway(['add', '--plugin', 'redis'], token);
}

export async function createService(token: string, projectId: string, serviceName: string): Promise<void> {
  process.stdout.write(`[railway] Creating service: ${serviceName}\n`);
  await railway(['link', projectId], token);
  await railway(['service', 'create', serviceName], token);
}

export async function setServiceVariables(
  token: string,
  projectId: string,
  serviceName: string,
  variables: Record<string, string>
): Promise<void> {
  process.stdout.write(`[railway] Setting variables for service: ${serviceName}\n`);
  await railway(['link', projectId], token);
  await railway(['service', serviceName], token);
  
  for (const [key, value] of Object.entries(variables)) {
    await railway(['variables', 'set', `${key}=${value}`], token);
  }
}

export async function deployService(
  token: string,
  projectId: string,
  serviceName: string,
  dockerfile?: string
): Promise<void> {
  process.stdout.write(`[railway] Deploying service: ${serviceName}\n`);
  await railway(['link', projectId], token);
  await railway(['service', serviceName], token);
  
  const args = ['up'];
  if (dockerfile) {
    args.push('-d', dockerfile);
  }
  
  await railway(args, token);
}

export async function getServiceDomain(token: string, projectId: string, serviceName: string): Promise<string | null> {
  try {
    await railway(['link', projectId], token);
    await railway(['service', serviceName], token);
    const result = await railwayJson(['domain'], token);
    return result?.domain || null;
  } catch {
    return null;
  }
}

export async function generateDomain(token: string, projectId: string, serviceName: string): Promise<string> {
  process.stdout.write(`[railway] Generating domain for service: ${serviceName}\n`);
  await railway(['link', projectId], token);
  await railway(['service', serviceName], token);
  await railway(['domain'], token);
  
  const domain = await getServiceDomain(token, projectId, serviceName);
  if (!domain) {
    throw new Error(`Failed to generate domain for service: ${serviceName}`);
  }
  return domain;
}

export async function deployFullStack(config: RailwayConfig, options: DeployOptions = {}): Promise<void> {
  const { dryRun = false, serviceOnly } = options;
  const token = getToken(config.tokenEnv);
  
  let projectId = config.projectId;
  
  // Create project if no projectId
  if (!projectId && config.projectName) {
    if (dryRun) {
      process.stdout.write(`[railway] dry-run: would create project "${config.projectName}"\n`);
      return;
    }
    projectId = await createProject(token, config.projectName);
    process.stdout.write(`[railway] Created project with ID: ${projectId}\n`);
    process.stdout.write(`[railway] Please update config/deploy.config.yaml with this projectId\n`);
  }
  
  if (!projectId) {
    throw new Error('projectId or projectName is required');
  }
  
  await linkProject(token, projectId);
  
  // Get existing services
  const existingServices = await getProjectServices(token, projectId);
  const serviceNames = existingServices.map((s: any) => s.name);
  
  // Add plugins if needed
  if (config.plugins?.mysql && !serviceNames.some(n => n.toLowerCase().includes('mysql'))) {
    if (dryRun) {
      process.stdout.write(`[railway] dry-run: would add MySQL plugin\n`);
    } else {
      await addMySQLPlugin(token, projectId);
    }
  }
  
  if (config.plugins?.redis && !serviceNames.some(n => n.toLowerCase().includes('redis'))) {
    if (dryRun) {
      process.stdout.write(`[railway] dry-run: would add Redis plugin\n`);
    } else {
      await addRedisPlugin(token, projectId);
    }
  }
  
  // Deploy API service
  const apiServiceName = config.services?.api || 'api';
  if (!serviceOnly || serviceOnly === 'api') {
    if (!serviceNames.includes(apiServiceName)) {
      if (dryRun) {
        process.stdout.write(`[railway] dry-run: would create service "${apiServiceName}"\n`);
      } else {
        await createService(token, projectId, apiServiceName);
      }
    }
    
    if (dryRun) {
      process.stdout.write(`[railway] dry-run: would deploy API service\n`);
    } else {
      // Set default environment variables for API
      await setServiceVariables(token, projectId, apiServiceName, {
        PORT: '3000',
        // DATABASE_URL and REDIS_URL will be auto-injected by Railway plugins
      });
      
      await deployService(token, projectId, apiServiceName, 'apps/api/Dockerfile');
      
      // Generate domain for API
      const apiDomain = await generateDomain(token, projectId, apiServiceName);
      process.stdout.write(`[railway] API deployed at: https://${apiDomain}\n`);
    }
  }
  
  // Deploy Web service (optional - for full-stack deployment mode)
  const webServiceName = config.services?.web || 'web';
  if (!serviceOnly || serviceOnly === 'web') {
    if (config.services?.web) {
      if (!serviceNames.includes(webServiceName)) {
        if (dryRun) {
          process.stdout.write(`[railway] dry-run: would create service "${webServiceName}"\n`);
        } else {
          await createService(token, projectId, webServiceName);
        }
      }
      
      if (dryRun) {
        process.stdout.write(`[railway] dry-run: would deploy Web service\n`);
      } else {
        await deployService(token, projectId, webServiceName, 'infra/prod/web.Dockerfile');
        
        // Generate domain for Web
        const webDomain = await generateDomain(token, projectId, webServiceName);
        process.stdout.write(`[railway] Web deployed at: https://${webDomain}\n`);
      }
    }
  }
  
  process.stdout.write(`[railway] Deployment complete!\n`);
}

export async function deployApiOnly(config: RailwayConfig, options: DeployOptions = {}): Promise<string> {
  const { dryRun = false } = options;
  const token = getToken(config.tokenEnv);
  
  let projectId = config.projectId;
  
  if (!projectId && config.projectName) {
    if (dryRun) {
      process.stdout.write(`[railway] dry-run: would create project "${config.projectName}"\n`);
      return 'dry-run-api-url';
    }
    projectId = await createProject(token, config.projectName);
    process.stdout.write(`[railway] Created project with ID: ${projectId}\n`);
  }
  
  if (!projectId) {
    throw new Error('projectId or projectName is required');
  }
  
  await linkProject(token, projectId);
  
  const existingServices = await getProjectServices(token, projectId);
  const serviceNames = existingServices.map((s: any) => s.name);
  
  // Add plugins
  if (config.plugins?.mysql && !serviceNames.some(n => n.toLowerCase().includes('mysql'))) {
    if (!dryRun) {
      await addMySQLPlugin(token, projectId);
    }
  }
  
  if (config.plugins?.redis && !serviceNames.some(n => n.toLowerCase().includes('redis'))) {
    if (!dryRun) {
      await addRedisPlugin(token, projectId);
    }
  }
  
  // Deploy API only
  const apiServiceName = config.services?.api || 'api';
  if (!serviceNames.includes(apiServiceName)) {
    if (!dryRun) {
      await createService(token, projectId, apiServiceName);
    }
  }
  
  if (!dryRun) {
    await setServiceVariables(token, projectId, apiServiceName, {
      PORT: '3000',
    });
    
    await deployService(token, projectId, apiServiceName, 'apps/api/Dockerfile');
    
    const apiDomain = await generateDomain(token, projectId, apiServiceName);
    const apiUrl = `https://${apiDomain}`;
    process.stdout.write(`[railway] API deployed at: ${apiUrl}\n`);
    return apiUrl;
  }
  
  return 'dry-run-api-url';
}

export async function getApiUrl(config: RailwayConfig): Promise<string | null> {
  const token = getToken(config.tokenEnv);
  
  if (!config.projectId) {
    return null;
  }
  
  const apiServiceName = config.services?.api || 'api';
  const domain = await getServiceDomain(token, config.projectId, apiServiceName);
  
  return domain ? `https://${domain}` : null;
}
