/** フロントエンドをビルドしてから Cloudflare Workers にデプロイする。 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const dryRun = args.length === 1 && args[0] === '--dry-run';
if (args.length && !dryRun) {
  console.error('使い方: npm run cloud:deploy -- [--dry-run]');
  process.exit(1);
}

function run(command, args) {
  const options = { cwd, stdio: 'inherit' };
  // Windows の npm/npx は .cmd ランチャー。ここで使う引数は固定値のみ。
  const result = process.platform === 'win32'
    ? spawnSync([command, ...args].join(' '), { ...options, shell: true })
    : spawnSync(command, args, options);
  if (result.error) console.error(`${command} を起動できませんでした。`, result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('npm', ['run', 'build']);
run('npx', ['--yes', 'wrangler', 'deploy', ...(dryRun ? ['--dry-run'] : [])]);
