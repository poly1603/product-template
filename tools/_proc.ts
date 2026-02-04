import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function bin(name: string) {
  return process.platform === 'win32' ? `${name}.cmd` : name;
}

function ensureDevLogStream(tag: string) {
  const dir = path.resolve(process.cwd(), 'logs', 'dev');
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {}
  const p = path.join(dir, `${tag}.log`);
  return fs.createWriteStream(p, { flags: 'a' });
}

function attachLineLogger(
  tag: string,
  readable: NodeJS.ReadableStream,
  writeLine: (line: string) => void,
  fileStream: fs.WriteStream
) {
  let buf = '';
  readable.on('data', (chunk: Buffer | string) => {
    const s = String(chunk).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    buf += s;
    let idx = buf.indexOf('\n');
    while (idx >= 0) {
      const line = buf.slice(0, idx + 1);
      buf = buf.slice(idx + 1);
      writeLine(`[${tag}] ${line}`);
      try {
        fileStream.write(`[${new Date().toISOString()}] ${line}`);
      } catch {}
      idx = buf.indexOf('\n');
    }
  });

  readable.on('end', () => {
    if (buf.length > 0) {
      writeLine(`[${tag}] ${buf}\n`);
      try {
        fileStream.write(`[${new Date().toISOString()}] ${buf}\n`);
      } catch {}
      buf = '';
    }
  });
}

export function spawnLogged(
  tag: string,
  command: string,
  args: string[],
  options: any = {}
) {
  const useShell = options.shell ?? process.platform === 'win32';
  const child = spawn(command, args, {
    ...options,
    shell: useShell,
    stdio: ['inherit', 'pipe', 'pipe']
  });

  const fileStream = ensureDevLogStream(tag);
  attachLineLogger(tag, child.stdout, (l) => process.stdout.write(l), fileStream);
  attachLineLogger(tag, child.stderr, (l) => process.stderr.write(l), fileStream);

  child.on('exit', () => {
    try {
      fileStream.end();
    } catch {}
  });

  return child;
}

export async function run(command: string, args: string[], options: any = {}) {
  return await new Promise<void>((resolve, reject) => {
    const useShell = options.shell ?? process.platform === 'win32';
    const child = spawn(command, args, {
      ...options,
      shell: useShell,
      stdio: 'inherit'
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}
