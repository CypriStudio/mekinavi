/** 許可したローカル CLI の実行ファイル解決とプロセス管理。 */
import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import { delimiter, isAbsolute, join } from 'node:path';
import process from 'node:process';

export type CliName = 'codex' | 'claude' | 'gemini';
interface Command { file: string; args: string[] }

const npmEntries: Record<CliName, string[]> = {
  codex: ['@openai', 'codex', 'bin', 'codex.js'],
  claude: ['@anthropic-ai', 'claude-code', 'cli.js'],
  gemini: ['@google', 'gemini-cli', 'dist', 'index.js'],
};

async function canAccess(path: string, mode: number): Promise<boolean> {
  try {
    if (!(await stat(path)).isFile()) return false;
    await access(path, mode);
    return true;
  } catch {
    return false;
  }
}

export async function resolveCli(name: CliName, pathValue = process.env.PATH ?? ''): Promise<Command | undefined> {
  for (const directory of pathValue.split(delimiter).map((entry) => entry.replace(/^"|"$/g, ''))) {
    // 相対 PATH は、アプリや一時フォルダのカレントディレクトリに依存する。
    if (!isAbsolute(directory)) continue;
    const binary = join(directory, process.platform === 'win32' ? name + '.exe' : name);
    if (await canAccess(binary, constants.X_OK)) return { file: binary, args: [] };
    if (process.platform === 'win32') {
      if (name === 'claude') {
        const packagedBinary = join(directory, 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe');
        if (await canAccess(packagedBinary, constants.X_OK)) return { file: packagedBinary, args: [] };
      }
      const entrypoint = join(directory, 'node_modules', ...npmEntries[name]);
      if (await canAccess(entrypoint, constants.R_OK)) return { file: process.execPath, args: [entrypoint] };
    }
  }
  return undefined;
}

interface ProcessOutput { code: number | null; stdout: string; stderr: string }

export function runCliProcess(command: Command, args: string[], prompt: string, cwd: string, timeoutMs: number): Promise<ProcessOutput> {
  const windows = process.platform === 'win32';
  const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !/^(?:SP_API_|GEMINI_API_KEY$|NOTIFY_DISCORD_WEBHOOK_URL$|NODE_OPTIONS$)/i.test(name)));
  return new Promise((resolve, reject) => {
    const child = spawn(command.file, [...command.args, ...args], {
      cwd, env: environment, shell: false, windowsHide: true, detached: !windows,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let outputSize = 0;
    let stopped = false;

    function stop(reason: string) {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      const { pid } = child;
      if (pid && windows && process.env.SystemRoot) {
        const killer = spawn(join(process.env.SystemRoot, 'System32', 'taskkill.exe'), ['/pid', String(pid), '/t', '/f'], {
          shell: false, windowsHide: true, stdio: 'ignore',
        });
        killer.on('error', () => child.kill());
        killer.unref();
      } else if (pid && !windows) {
        try {
          process.kill(-pid, 'SIGKILL');
        } catch {
          child.kill();
        }
      } else child.kill();
      child.stdin.destroy();
      child.stdout.destroy();
      child.stderr.destroy();
      child.unref();
      reject(new Error(reason));
    }

    const timer = setTimeout(() => stop('timeout'), timeoutMs);
    function collect(stream: 'stdout' | 'stderr', chunk: string) {
      outputSize += Buffer.byteLength(chunk);
      if (outputSize > 256 * 1024) stop('output');
      else if (stream === 'stdout') stdout += chunk;
      else stderr += chunk;
    }

    child.stdout.setEncoding('utf8').on('data', (chunk: string) => collect('stdout', chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => collect('stderr', chunk));
    child.on('error', () => stop('spawn'));
    child.on('close', (code) => {
      clearTimeout(timer);
      if (!stopped) resolve({ code, stdout, stderr });
    });
    child.stdin.on('error', () => {}); // 起動直後の終了も close の終了コードで判定する。
    child.stdin.end(prompt);
  });
}
