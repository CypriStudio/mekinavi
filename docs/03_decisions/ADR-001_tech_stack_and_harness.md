# ADR-001: 技術スタック・クロスプラットフォーム方針・ハーネス構成

- **ステータス**: 採用（Accepted）
- **決定日**: 2026-12-07

---

## 背景と課題

本アプリは以下の要件を同時に満たす必要がある：
1. コミュニティメンバーの多くが**非プログラマー**であり、GitHubで無料公開して**勉強用・AI改造用**にも使ってもらう。
2. メンバー各自の **Windows / macOS** で展開した際に、OS差異やビルドエラーによる不具合が出ないこと。
3. 柱①〜③を基盤としつつ、メンバーが自由にオプションを追加・着脱・共有できる **プラグインB方式** を実現すること。
4. 開発が進んでファイルが増えても、人間もAIも迷子にならない **整理整頓ハーネス** を組み込むこと。
5. ローカルPC版から始め、将来的に24時間稼働の無料クラウド版へ発展させること。

---

## 決定事項

### 1. 技術スタック：TypeScript 単一言語（Vite + React + Tailwind CSS + Hono）
- フロントエンド・バックエンド・管理スクリプトをすべて **TypeScript / Node.js** に統一する。
- Python＋JSの2言語構成や、ブラックボックスが多い重量級メタフレームワークを避け、構造がシンプルでAI支援改造・学習に向く **Vite + React + Hono** を採用する。
- `Hono` はローカルNode.jsサーバーとしても無料クラウド（Cloudflare Workers等）としても同じ設計で動作するため、段階開発に適している。

### 2. Windows / macOS 完全互換ルール
- OS依存シェルスクリプト（`.sh` / `.ps1` / `.bat` / `.cmd`）は一切置かず、管理スクリプトはすべて **Node.js（`.mjs`）** で書く。
- `node-gyp` など C++ ネイティブコンパイルが必要なライブラリ（例：`better-sqlite3`）は禁止し、Pure JS/TS パッケージのみ採用する。
- `.gitattributes` でテキストファイルの改行コードを **LF** に固定する。
- パス操作はすべて `node:path` を使用する。

### 3. プラグインB方式のフォルダ隔離
- `src/modules/<module-id>/` に「1機能＝1フォルダ」で完結させ、`module.json` と `index.ts` でコア側へ自動登録する。
- `src/modules/_template/` を常に最新状態に保ち、コピー＆AI指示だけで新オプションを作れるようにする。

### 4. 自動整理・品質ハーネス（`scripts/`）
- `npm run map`（`scripts/generate-repo-map.mjs`）で `docs/REPO_MAP.md` を自動生成し、フォルダ全体像を常時可視化する。
- `npm run harness:check`（`scripts/harness-check.mjs`）で以下を機械検証する：
  - ルート直下の散らかり検知（許可リスト方式）
  - ファイル肥大化チェック（350行超の警告）
  - プラグイン規格チェック（`module.json`・`index.ts`・`README.md` の存在とスキーマ検証）
  - OS非互換ファイル・パスの検知
  - シークレット（APIキー等）の誤コミット防止チェック
  - `docs/REPO_MAP.md` の鮮度チェック

### 5. マルチエージェント開発体制
- **Gemini 4 Neon**：要件整理・アーキテクチャ/UI・UX設計・タスク分割・Codexへのモデル/エフォート選定付き委譲・レビュー・最終検証。
- **Codex**：コーディング実装担当（タスク難易度に応じて `gpt-6.2-sol` / `gpt-6.2-astra` と `reasoningEffort` を使い分ける）。

---

## 今後の見直しポイント
- Phase 2（アプリ基盤実装）で `package.json` に Vite / React / Hono / ESLint / TypeScript / Vitest を導入したタイミングで、`npm run verify` を統合コマンドとして整備する。
- ローカル保存層の具体方式（JSONファイルストレージ vs 組み込みSQLite等）は Phase 2 開始前に ADR-002 として確定する。
