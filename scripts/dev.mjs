/** ViteとローカルAPIを同時に起動し、終了時に両方を停止する。 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const viteCli = join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;

  for (const child of children) child.kill();
  const timeout = setTimeout(() => {
    for (const child of children) child.kill('SIGKILL');
  }, 2000);
  timeout.unref();
}

function start(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
  children.add(child);
  child.on('error', (error) => {
    children.delete(child);
    console.error(`${name}を起動できませんでした。`, error.message);
    stop(1);
  });
  child.on('exit', (code, signal) => {
    children.delete(child);
    if (stopping) return;
    if (code !== 0) console.error(`${name}が終了しました（${code ?? signal}）。`);
    stop(code ?? 1);
  });
}

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));

start('Webサーバー', [viteCli, '--strictPort']);
start('APIサーバー', ['--import', 'tsx', 'src/server/index.ts']);
