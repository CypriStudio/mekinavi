/** リポジトリ構成とモジュール規格を検証する。 */
import { existsSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import {
  countLines,
  listFiles,
  mapUpdateMessage,
  readTextFile,
  repoMapIsCurrent,
  repoRoot,
  scanRepo,
} from './generate-repo-map.mjs';

const allowedDirectories = new Set([
  '.git', 'docs', 'src', 'scripts', 'scratch', 'node_modules', 'data', 'dist', 'public', '.vscode', '.wrangler',
]);
const allowedFiles = new Set([
  'AGENTS.md', 'README.md', 'package.json', 'package-lock.json', '.gitignore', '.gitattributes',
  '.editorconfig', '.env', '.env.example', 'tsconfig.json', 'vite.config.ts', 'vitest.config.ts',
  'eslint.config.js', 'eslint.config.mjs', 'index.html', 'LICENSE', 'wrangler.jsonc',
]);
const nativePackages = ['better-sqlite3', 'sqlite3', 'node-sass', 'sharp', 'canvas', 'bcrypt', 'ffi-napi'];
const modulesDirectory = 'src/modules';
const secretPatterns = [
  ['AWS アクセスキー', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Amazon SP-API クライアント ID', /\bamzn1\.application-oa2-client\.[A-Za-z0-9_-]{20,}\b/],
  ['Amazon SP-API クライアントシークレット', /\bamzn1\.application-oa2-client-secret\.[A-Za-z0-9_-]{20,}\b/],
  ['Amazon SP-API リフレッシュトークン', /\bAtzr\|[A-Za-z0-9._~+/=-]{20,}/],
  ['OpenAI API キー', /\bsk-(?:(?:proj|svcacct|admin)-)?[A-Za-z0-9_-]{20,}\b/],
  ['GitHub トークン', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ['秘密鍵', /-{5}BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-{5}/],
];
const semverNumber = '(?:0|[1-9][0-9]*)';
const prereleasePart = '(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)';
const versionPattern = new RegExp(
  '^' + semverNumber + '(?:\\.' + semverNumber + '){2}'
  + '(?:-' + prereleasePart + '(?:\\.' + prereleasePart + ')*)?'
  + '(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$',
);

const ignoredScanDirs = new Set(['.git', 'node_modules', 'dist', 'build', '.vite', '.wrangler', 'data', '.idea']);
const localEnvFile = /^\.env(?!\.example$)(?:\..*)?$/;
const rootEntries = readdirSync(repoRoot, { withFileTypes: true });
const files = listFiles(scanRepo(repoRoot, (path, entry) => (
  ignoredScanDirs.has(entry.name)
  || (path.startsWith('scratch/') && path !== 'scratch/README.md')
)));
const textFiles = new Map();

function textAt(path) {
  if (!textFiles.has(path)) textFiles.set(path, readTextFile(repoRoot, path));
  return textFiles.get(path);
}

function checkRoot() {
  return rootEntries.filter((entry) => {
    if (entry.isDirectory()) return !allowedDirectories.has(entry.name);
    return !entry.isFile() || !allowedFiles.has(entry.name);
  }).map((entry) => '許可リストにないルート項目: ' + entry.name);
}

function checkCrossPlatform() {
  const failures = [];
  for (const path of files) {
    if (/\.(?:sh|ps1|bat|cmd)$/i.test(path)) failures.push(path + ' に OS 依存のシェルスクリプトがあります。');
    if (!/^(?:src|scripts)\//.test(path)) continue;
    const content = textAt(path);
    if (content !== null && /(?:^|[\s"'=(:,])(?:[a-z]:[\\/]+|\/(?:users|home|volumes|applications)\/)/im.test(content)) {
      failures.push(path + ' に OS やユーザーに依存する絶対パスがあります。');
    }
  }

  try {
    const manifest = JSON.parse(textAt('package.json'));
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
      return [...failures, 'package.json の内容は JSON オブジェクトにしてください。'];
    }
    for (const section of ['dependencies', 'devDependencies']) {
      for (const name of nativePackages) {
        if (Object.hasOwn(manifest[section] ?? {}, name)) {
          failures.push('package.json の ' + section + ' にネイティブパッケージ ' + name + ' があります。');
        }
      }
    }
  } catch {
    failures.push('package.json を読み取れません。ファイルの有無と JSON の書式を確認してください。');
  }
  return failures;
}

function checkManifest(path, folderName) {
  let manifest;
  try {
    manifest = JSON.parse(textAt(path));
  } catch {
    return [path + ' の JSON の書式を確認してください。'];
  }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return [path + ' の内容は JSON オブジェクトにしてください。'];
  }

  const expectedId = folderName === '_template' ? 'template-option' : folderName;
  const nonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
  const boolean = (value) => typeof value === 'boolean';
  const fields = [
    ['id', (value) => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value === expectedId,
      '英小文字・数字・ハイフンを使い、ID を ' + expectedId + ' にしてください。'],
    ['name', nonEmptyString, '表示名を指定してください。'],
    ['version', (value) => typeof value === 'string' && versionPattern.test(value), 'セマンティックバージョンを指定してください（例 0.1.0）。'],
    ['description', nonEmptyString, '機能の説明を指定してください。'],
    ['category', (value) => ['core', 'optional'].includes(value), 'core または optional を指定してください。'],
    ['defaultEnabled', boolean, 'true または false を指定してください。'],
    ['supportsDemoMode', boolean, 'true または false を指定してください。'],
    ['requiresSpApi', boolean, 'true または false を指定してください。'],
    ['navOrder', Number.isFinite, '表示順を数値で指定してください。'],
    ['icon', nonEmptyString, 'アイコンの識別子を指定してください。'],
    ['author', (value) => value === undefined || typeof value === 'string', '作成者を記入する場合は文字列を指定してください。'],
  ];
  return fields.filter(([field, valid]) => !valid(manifest[field]))
    .map(([field, , message]) => path + ' の ' + field + ' — ' + message);
}

function checkModuleImports(path, modulePath) {
  const content = textAt(path);
  if (content === null) return [];

  // 文字列リテラルを使う静的 import/export、動的 import、require を確認する。
  const imports = /(?:\b(?:from|import)\s*|\b(?:import|require)\s*\(\s*)(['"])(\.[^'"\r\n]+)\1/g;
  const failures = [];
  for (const [, , specifier] of content.matchAll(imports)) {
    const target = posix.normalize(posix.join(posix.dirname(path), specifier));
    if (target.startsWith(modulesDirectory + '/') && target !== modulePath && !target.startsWith(modulePath + '/')) {
      failures.push(path + ' が別モジュールを直接参照しています。対象 ' + specifier);
    }
  }
  return failures;
}

function checkModules() {
  const directory = join(repoRoot, modulesDirectory);
  if (!existsSync(directory)) return [modulesDirectory + ' が見つかりません。'];

  const failures = [];
  for (const folder of readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const modulePath = modulesDirectory + '/' + folder.name;
    const moduleFiles = files.filter((path) => path.startsWith(modulePath + '/'));
    for (const filename of ['module.json', 'index.ts', 'README.md']) {
      const path = modulePath + '/' + filename;
      if (!moduleFiles.includes(path)) {
        failures.push(path + ' が見つかりません。');
      } else if (filename === 'module.json') {
        failures.push(...checkManifest(path, folder.name));
      }
    }
    for (const path of moduleFiles.filter((path) => /\.(?:[cm]?[jt]s|[jt]sx)$/i.test(path))) {
      failures.push(...checkModuleImports(path, modulePath));
    }
  }
  return failures;
}

function checkFileLengths() {
  const warnings = [];
  for (const path of files) {
    if (!/^(?:src|scripts|docs)\//.test(path) || path === 'docs/REPO_MAP.md') continue;
    const content = textAt(path);
    if (content === null) continue;
    const lines = countLines(content);
    if (lines > 350) warnings.push(path + ' は ' + lines + ' 行です。責務ごとに分割してください。');
  }
  return warnings;
}

function checkSecrets() {
  const failures = [];
  for (const path of files) {
    if (localEnvFile.test(posix.basename(path))) continue;
    const content = textAt(path);
    if (content === null) continue;
    for (const [kind, pattern] of secretPatterns) {
      const match = pattern.exec(content);
      if (match) {
        const line = content.slice(0, match.index).split(/\r\n|\r|\n/).length;
        failures.push(path + ' の ' + line + ' 行目に ' + kind + ' の候補があります。');
      }
    }
  }
  return failures;
}

const checks = [
  ['ルート構成', checkRoot],
  ['Windows / macOS 互換性', checkCrossPlatform],
  ['プラグインB方式のモジュール規格', checkModules],
  ['ファイル行数', checkFileLengths, 'WARN'],
  ['シークレット混入', checkSecrets],
  ['リポジトリ地図の鮮度', () => repoMapIsCurrent(repoRoot) ? [] : [mapUpdateMessage]],
];
const totals = { PASS: 0, WARN: 0, FAIL: 0 };

for (const [label, run, issueStatus = 'FAIL'] of checks) {
  let status;
  let details;
  try {
    details = run();
    status = details.length ? issueStatus : 'PASS';
  } catch (error) {
    status = 'FAIL';
    details = ['検証を実行できませんでした。' + (error.code ? ' (' + error.code + ')' : '')];
  }
  totals[status] += 1;
  console.log('[' + status + '] ' + label);
  for (const detail of details) console.log('  - ' + detail);
}

console.log('\n検証結果 — 合格 ' + totals.PASS + ' / 警告 ' + totals.WARN + ' / 失敗 ' + totals.FAIL);
process.exitCode = totals.FAIL > 0 ? 1 : 0;
