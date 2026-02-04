import fs from 'node:fs';
import path from 'node:path';
import { existsPath, resolvePath } from './_config';

const args = process.argv.slice(2);
const helpFlag = args.includes('--help') || args.includes('-h');
const all = args.includes('--all');
const dryRun = args.includes('--dry-run');
const verbose = args.includes('--verbose') || args.includes('-v');

if (helpFlag) {
  console.log(`
Usage: pnpm clean [options]

Clean build artifacts and caches.

Options:
  --all                Clean everything including node_modules
  --dry-run            Show what would be deleted without deleting
  --verbose, -v        Show detailed output
  --help, -h           Show this help message

What gets cleaned:
  Default:
    - apps/*/dist/           Build output
    - .turbo/                Turbo cache
    - logs/                  Dev logs
    - *.tsbuildinfo          TypeScript build info

  With --all:
    - node_modules/          All dependencies (run pnpm install after)
    - .pnpm-store/           PNPM store

Examples:
  pnpm clean                  # Clean build artifacts
  pnpm clean --all            # Clean everything
  pnpm clean --dry-run        # Preview what would be deleted
`);
  process.exit(0);
}

function log(msg: string) {
  process.stdout.write(`[clean] ${msg}\n`);
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function getDirSize(dirPath: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  
  let totalSize = 0;
  try {
    const items = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dirPath, item.name);
      if (item.isDirectory()) {
        totalSize += getDirSize(fullPath);
      } else {
        try {
          totalSize += fs.statSync(fullPath).size;
        } catch {}
      }
    }
  } catch {}
  return totalSize;
}

function removeDir(dirPath: string): boolean {
  const fullPath = resolvePath(dirPath);
  if (!fs.existsSync(fullPath)) return false;
  
  const size = getDirSize(fullPath);
  
  if (dryRun) {
    log(`Would delete: ${dirPath} (${formatSize(size)})`);
    return true;
  }
  
  try {
    fs.rmSync(fullPath, { recursive: true, force: true });
    if (verbose) {
      log(`Deleted: ${dirPath} (${formatSize(size)})`);
    }
    return true;
  } catch (e: any) {
    log(`Failed to delete ${dirPath}: ${e.message}`);
    return false;
  }
}

function removeFile(filePath: string): boolean {
  const fullPath = resolvePath(filePath);
  if (!fs.existsSync(fullPath)) return false;
  
  if (dryRun) {
    log(`Would delete: ${filePath}`);
    return true;
  }
  
  try {
    fs.unlinkSync(fullPath);
    if (verbose) {
      log(`Deleted: ${filePath}`);
    }
    return true;
  } catch (e: any) {
    log(`Failed to delete ${filePath}: ${e.message}`);
    return false;
  }
}

function findFiles(dir: string, pattern: RegExp, results: string[] = []): string[] {
  const fullDir = resolvePath(dir);
  if (!fs.existsSync(fullDir)) return results;
  
  try {
    const items = fs.readdirSync(fullDir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory() && !item.name.startsWith('.') && item.name !== 'node_modules') {
        findFiles(fullPath, pattern, results);
      } else if (item.isFile() && pattern.test(item.name)) {
        results.push(fullPath);
      }
    }
  } catch {}
  return results;
}

async function main() {
  log(dryRun ? 'Dry run - showing what would be deleted:' : 'Cleaning...');
  
  let cleaned = 0;
  let totalSize = 0;

  // Build outputs
  const distDirs = [
    'apps/api/dist',
    'apps/portal/dist',
    'apps/admin/dist',
    'apps/app_flutter/build',
  ];
  
  for (const dir of distDirs) {
    if (existsPath(dir)) {
      totalSize += getDirSize(resolvePath(dir));
      if (removeDir(dir)) cleaned++;
    }
  }

  // Turbo cache
  if (removeDir('.turbo')) cleaned++;

  // Dev logs
  if (removeDir('logs')) cleaned++;

  // TypeScript build info files
  const tsBuildInfoFiles = findFiles('.', /\.tsbuildinfo$/);
  for (const file of tsBuildInfoFiles) {
    if (removeFile(file)) cleaned++;
  }

  // With --all: clean node_modules and pnpm store
  if (all) {
    log('Cleaning node_modules (this may take a while)...');
    
    // Root node_modules
    if (existsPath('node_modules')) {
      totalSize += getDirSize(resolvePath('node_modules'));
      if (removeDir('node_modules')) cleaned++;
    }
    
    // App node_modules
    const appNodeModules = [
      'apps/api/node_modules',
      'apps/portal/node_modules',
      'apps/admin/node_modules',
    ];
    
    for (const dir of appNodeModules) {
      if (existsPath(dir)) {
        totalSize += getDirSize(resolvePath(dir));
        if (removeDir(dir)) cleaned++;
      }
    }
    
    // PNPM store
    if (removeDir('.pnpm-store')) cleaned++;
  }

  if (dryRun) {
    log(`Would clean ${cleaned} item(s), freeing ~${formatSize(totalSize)}`);
  } else {
    log(`Cleaned ${cleaned} item(s)`);
    if (all) {
      log('Run "pnpm install" to reinstall dependencies');
    }
  }
}

main().catch((e: any) => {
  process.stderr.write(`[clean] failed: ${e.stack ?? e.message}\n`);
  process.exit(1);
});
