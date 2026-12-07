/** リポジトリの構成を Markdown にまとめる。 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('../', import.meta.url));
export const mapPath = 'docs/REPO_MAP.md';
export const mapUpdateMessage = 'リポジトリ地図が見つからないか、内容が古くなっています。npm run map を実行してください。';

const ignoredDirectories = new Set(['.git', 'node_modules', 'dist', 'build', '.vite', '.wrangler', 'data', '.idea']);
const localFile = /^(?:\.env(?!\.example$)(?:\..*)?|\.DS_Store|Thumbs\.db|desktop\.ini)$|\.(?:log|pem|key|tsbuildinfo)$/;

export function scanRepo(rootDir, skipEntry) {
  function scanDirectory(directory) {
    return readdirSync(join(rootDir, directory), { withFileTypes: true })
      .sort((left, right) => (left.name > right.name) - (left.name < right.name))
      .flatMap((entry) => {
        const path = directory ? `${directory}/${entry.name}` : entry.name;
        if (skipEntry(path, entry)) return [];
        if (entry.isDirectory()) return [{ path, children: scanDirectory(path) }];
        return entry.isFile() ? [{ path }] : [];
      });
  }

  return scanDirectory('');
}

export function listFiles(entries) {
  return entries.flatMap((entry) => entry.children ? listFiles(entry.children) : [entry.path]);
}

export function readTextFile(rootDir, path) {
  const bytes = readFileSync(join(rootDir, path));
  if (bytes.includes(0)) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function countLines(content) {
  if (!content) return 0;
  const lines = content.split(/\r\n|\n|\r/);
  return lines.length - Number(lines.at(-1) === '');
}

function skipMapEntry(path, entry) {
  if (ignoredDirectories.has(entry.name) || localFile.test(entry.name)) return true;
  if (path.startsWith('scratch/')) return path !== 'scratch/README.md';
  return path.startsWith('.vscode/') && !['settings.json', 'extensions.json'].includes(entry.name);
}

function treeLines(entries, prefix = '') {
  return entries.flatMap((entry, index) => {
    const last = index === entries.length - 1;
    const name = entry.path.split('/').at(-1);
    const line = `${prefix}${last ? '\\-- ' : '|-- '}${name}`;
    return entry.children
      ? [`${line}/`, ...treeLines(entry.children, prefix + (last ? '    ' : '|   '))]
      : [line];
  });
}

function parseModule(content) {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function describeFile(path, content) {
  if (path.endsWith('/module.json')) return parseModule(content)?.description;
  if (path.endsWith('.md')) return content.match(/^#{1,6}[ \t]+(.+)$/m)?.[1];

  const header = content.trimStart();
  if (header.startsWith('/*')) {
    const end = header.indexOf('*/', 2);
    if (end !== -1) {
      return header.slice(2, end).split(/\r?\n/)
        .map((line) => line.trim().replace(/^\*+\s*/, ''))
        .find((line) => line && !line.startsWith('@'));
    }
  }
  for (const line of header.split(/\r?\n/)) {
    const comment = line.match(/^\s*(?:\/\/|#(?!\!))[ \t]*(.*)$/)?.[1]?.trim();
    if (comment === undefined) break;
    if (comment && !/^[=\-#*]+$/.test(comment)) return comment;
  }
}

function cell(value) {
  return String(value ?? '—').trim().replace(/\s+/g, ' ').replaceAll('|', '&#124;') || '—';
}

function fileRow(rootDir, path) {
  const label = `\`${cell(path)}\``;
  if (path === mapPath) return `| ${label} | - (auto) | 自動生成されるリポジトリ地図 |`;
  const content = readTextFile(rootDir, path);
  if (content === null) return `| ${label} | - (binary) | — |`;
  return `| ${label} | ${countLines(content)} | ${cell(describeFile(path, content))} |`;
}

function moduleRows(rootDir, files) {
  const fields = ['id', 'name', 'category', 'defaultEnabled', 'supportsDemoMode', 'requiresSpApi'];
  return files.filter((path) => /^src\/modules\/[^/]+\/module\.json$/.test(path))
    .map((path) => {
      const manifest = parseModule(readTextFile(rootDir, path));
      return `| ${fields.map((field) => cell(manifest?.[field])).join(' | ')} |`;
    });
}

export function buildRepoMap(rootDir) {
  const tree = scanRepo(rootDir, skipMapEntry);

  // 初回生成時にも地図自身を含め、次回の生成結果と一致させる。
  const docs = tree.find((entry) => entry.path === 'docs');
  if (docs?.children && !docs.children.some((entry) => entry.path === mapPath)) {
    docs.children.push({ path: mapPath });
    docs.children.sort((left, right) => (left.path > right.path) - (left.path < right.path));
  }

  const files = listFiles(tree);
  const zones = [
    ['ルート設定（Root config）', (path) => !path.includes('/')],
    ['docs/', (path) => path.startsWith('docs/')],
    ['src/（アプリ入口）', (path) => /^src\/[^/]+$/.test(path)],
    ['src/core/', (path) => path.startsWith('src/core/')],
    ['src/server/', (path) => path.startsWith('src/server/')],
    ['src/cloud/', (path) => path.startsWith('src/cloud/')],
    ['src/modules/', (path) => path.startsWith('src/modules/')],
    ['scripts/', (path) => path.startsWith('scripts/')],
    ['scratch/', (path) => path.startsWith('scratch/')],
  ];
  const otherFiles = new Set(files.filter((path) => !zones.some(([, includes]) => includes(path))));
  if (otherFiles.size > 0) {
    zones.push(['その他', (path) => otherFiles.has(path)]);
  }

  return [
    '# リポジトリ地図',
    '',
    '> このファイルは自動生成されます。手で編集せず、更新には `npm run map` を実行してください。',
    '',
    '## ディレクトリ構成',
    '',
    '```text',
    '.',
    ...treeLines(tree),
    '```',
    '',
    '## ゾーン別ファイル一覧',
    '',
    ...zones.flatMap(([name, includes]) => [
      `### ${name}`,
      '',
      '| パス | 行数 | 概要 |',
      '| --- | ---: | --- |',
      ...files.filter(includes).map((path) => fileRow(rootDir, path)),
      '',
    ]),
    '## 登録モジュール',
    '',
    '| ID | Name | Category | Default Enabled | Demo Mode | SP-API Required |',
    '| --- | --- | --- | --- | --- | --- |',
    ...moduleRows(rootDir, files),
    '',
  ].join('\n');
}

export function repoMapIsCurrent(rootDir) {
  try {
    return readFileSync(join(rootDir, mapPath), 'utf8') === buildRepoMap(rootDir);
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    if (repoMapIsCurrent(repoRoot)) {
      console.log('リポジトリ地図は最新です。');
    } else {
      console.error(mapUpdateMessage);
      process.exitCode = 1;
    }
  } else {
    const output = join(repoRoot, mapPath);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, buildRepoMap(repoRoot), 'utf8');
    console.log(`${mapPath} を生成しました。`);
  }
}
