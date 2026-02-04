import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const repoRoot = path.resolve(__dirname, '..');

export function resolvePath(relPath: string) {
  return path.resolve(repoRoot, relPath);
}

export function existsPath(relPath: string) {
  return fs.existsSync(resolvePath(relPath));
}

export function readYaml(relPath: string) {
  const p = resolvePath(relPath);
  const text = fs.readFileSync(p, 'utf8');
  return YAML.parse(text);
}

export function loadWorkspaceConfig() {
  return readYaml('config/workspace.config.yaml');
}

export function loadBuildConfig() {
  return readYaml('config/build.config.yaml');
}

export function loadDeployConfig() {
  return readYaml('config/deploy.config.yaml');
}
