/** ハーネス・型チェック・テスト・ビルドを順に実行する。 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error('npm run verify で実行してください。');
  process.exit(1);
}

const root = fileURLToPath(new URL('../', import.meta.url));
const steps = [
  ['map:check', 'リポジトリ地図の鮮度'],
  ['harness:check', 'リポジトリとモジュール規格'],
  ['typecheck', 'TypeScript の型'],
  ['test', '自動テスト'],
  ['build', '本番ビルド'],
];

for (const [name, label] of steps) {
  console.log(`\n▶ ${label}（${name}）`);
  const result = spawnSync(process.execPath, [npmCli, 'run', name], {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    console.error(`\n検証失敗 — ${label}`, result.error?.message ?? '');
    process.exit(result.status ?? 1);
  }
}

console.log(`\n検証完了 — ${steps.length} 項目すべて合格しました。`);
