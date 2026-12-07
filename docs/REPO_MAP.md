# リポジトリ地図

> このファイルは自動生成されます。手で編集せず、更新には `npm run map` を実行してください。

## ディレクトリ構成

```text
.
|-- .editorconfig
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- AGENTS.md
|-- README.md
|-- docs/
|   |-- 00_concept/
|   |   |-- CONCEPT.md
|   |   \-- images/
|   |       |-- 01_keepa_feasibility.jpg
|   |       \-- 02_community_tool_concept.jpg
|   |-- 01_architecture/
|   |   \-- MODULE_SPEC.md
|   |-- 02_ui_ux/
|   |   |-- README.md
|   |   \-- UI_UX_SPEC.md
|   |-- 03_decisions/
|   |   |-- ADR-001_tech_stack_and_harness.md
|   |   \-- ADR-002_ai_advisor_and_barcode.md
|   |-- REPO_MAP.md
|   \-- STATUS.md
|-- package.json
|-- scratch/
|   \-- README.md
|-- scripts/
|   |-- generate-repo-map.mjs
|   \-- harness-check.mjs
\-- src/
    |-- core/
    |   \-- module-types.ts
    \-- modules/
        \-- _template/
            |-- README.md
            |-- index.ts
            \-- module.json
```

## ゾーン別ファイル一覧

### ルート設定（Root config）

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `.editorconfig` | 12 | — |
| `.env.example` | 23 | コミュニティ独自「AIせどりツール」環境変数テンプレート |
| `.gitattributes` | 24 | Enforce LF line endings across Windows and macOS for cross-platform consistency |
| `.gitignore` | 34 | Dependencies |
| `AGENTS.md` | 70 | AGENTS.md — プロジェクト共通ルール（ハーネス憲法） |
| `README.md` | 41 | コミュニティ独自「AIせどりツール」（仮称） |
| `package.json` | 15 | — |

### docs/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `docs/00_concept/CONCEPT.md` | 49 | コンセプト・背景整理（CONCEPT.md） |
| `docs/00_concept/images/01_keepa_feasibility.jpg` | - (binary) | — |
| `docs/00_concept/images/02_community_tool_concept.jpg` | - (binary) | — |
| `docs/01_architecture/MODULE_SPEC.md` | 81 | オプション（プラグイン）標準規格（MODULE_SPEC.md） |
| `docs/02_ui_ux/README.md` | 13 | UI/UX設計エリア（docs/02_ui_ux/） |
| `docs/02_ui_ux/UI_UX_SPEC.md` | 117 | UI/UX 設計仕様書（UI_UX_SPEC.md） |
| `docs/03_decisions/ADR-001_tech_stack_and_harness.md` | 54 | ADR-001: 技術スタック・クロスプラットフォーム方針・ハーネス構成 |
| `docs/03_decisions/ADR-002_ai_advisor_and_barcode.md` | 41 | ADR-002: AI仕入れ参謀のアプリ内完結方式とバーコード（JAN）リサーチ標準搭載 |
| `docs/REPO_MAP.md` | - (auto) | 自動生成されるリポジトリ地図 |
| `docs/STATUS.md` | 36 | プロジェクト進捗・ステータス（STATUS.md） |

### src/core/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/core/module-types.ts` | 42 | モジュールの登録・実行に使う共通の型。 |

### src/modules/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/modules/_template/README.md` | 12 | 追加オプションの作り方 |
| `src/modules/_template/index.ts` | 13 | 追加オプションをアプリに登録する入口。 |
| `src/modules/_template/module.json` | 13 | フォルダをコピーして、コミュニティ向けの追加機能を作るためのひな形です。 |

### scripts/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scripts/generate-repo-map.mjs` | 192 | リポジトリの構成を Markdown にまとめる。 |
| `scripts/harness-check.mjs` | 217 | リポジトリ構成とモジュール規格を検証する。 |

### scratch/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scratch/README.md` | 7 | scratch/（試作・実験用の隔離フォルダ） |

## 登録モジュール

| ID | Name | Category | Default Enabled | Demo Mode | SP-API Required |
| --- | --- | --- | --- | --- | --- |
| template-option | 追加オプションのひな形 | optional | false | true | false |
