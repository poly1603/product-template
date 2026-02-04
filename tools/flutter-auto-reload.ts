import chokidar from 'chokidar';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { loadWorkspaceConfig, resolvePath } from './_config';

const argv = process.argv.slice(2);
const envIndex = argv.indexOf('--env');
const envName = envIndex >= 0 ? argv[envIndex + 1] : 'local';
const platformIndex = argv.indexOf('--platform');
const platform = platformIndex >= 0 ? argv[platformIndex + 1] : 'web';
const deviceIndex = argv.indexOf('--device');
const deviceId = deviceIndex >= 0 ? argv[deviceIndex + 1] : 'chrome';

const cfg: any = loadWorkspaceConfig();
const envCfg = cfg.envs?.[envName] ?? cfg.envs?.local ?? {};
const apiBaseUrl = envCfg.apiBaseUrl ?? '';

const projectCwd = resolvePath('apps/app_flutter');

const flutterArgs = [
  'run',
  '-d',
  deviceId,
  '--dart-define',
  `APP_ENV=${envName}`,
  '--dart-define',
  `API_BASE_URL=${apiBaseUrl}`
];

let writeToFlutter: null | ((text: string) => void) = null;
let killFlutter: null | (() => void) = null;

async function startFlutter() {
  try {
    const mod: any = await import('node-pty');
    const pty = mod.default ?? mod;

    const shell = process.platform === 'win32' ? 'cmd.exe' : 'bash';
    const shellArgs = process.platform === 'win32' ? ['/c'] : ['-lc'];
    const cmd = ['flutter', ...flutterArgs].join(' ');

    const p = pty.spawn(shell, [...shellArgs, cmd], {
      cwd: projectCwd,
      cols: 120,
      rows: 30
    });

    p.onData((d: string) => process.stdout.write(d));
    writeToFlutter = (text) => p.write(text);
    killFlutter = () => p.kill();
    return;
  } catch {
    const child = spawn('flutter', flutterArgs, {
      cwd: projectCwd,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    child.stdout.on('data', (d) => process.stdout.write(d));
    child.stderr.on('data', (d) => process.stderr.write(d));
    writeToFlutter = (text) => child.stdin.write(text);
    killFlutter = () => child.kill('SIGINT');
  }
}

let lastSentAt = 0;
let pending: any = null;

function scheduleSend(ch: string) {
  const debounceMs = cfg.flutter?.watch?.debounceMs ?? 250;
  const now = Date.now();
  if (now - lastSentAt < debounceMs) {
    clearTimeout(pending);
    pending = setTimeout(() => {
      lastSentAt = Date.now();
      writeToFlutter?.(ch);
    }, debounceMs);
    return;
  }

  lastSentAt = now;
  writeToFlutter?.(ch);
}

const watcher = chokidar.watch(
  [
    path.join(projectCwd, 'lib'),
    path.join(projectCwd, 'assets'),
    path.join(projectCwd, 'pubspec.yaml')
  ],
  { ignoreInitial: true }
);

watcher.on('change', (file) => {
  if (file.endsWith('pubspec.yaml')) scheduleSend('R\n');
  else scheduleSend('r\n');
});

function shutdown() {
  try {
    watcher.close();
  } catch {}

  try {
    killFlutter?.();
  } catch {}

  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await startFlutter();
