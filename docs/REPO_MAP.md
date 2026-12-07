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
|   |   |-- APP_FOUNDATION.md
|   |   \-- MODULE_SPEC.md
|   |-- 02_ui_ux/
|   |   |-- README.md
|   |   \-- UI_UX_SPEC.md
|   |-- 03_decisions/
|   |   |-- ADR-001_tech_stack_and_harness.md
|   |   \-- ADR-002_ai_advisor_and_barcode.md
|   |-- REPO_MAP.md
|   \-- STATUS.md
|-- index.html
|-- package-lock.json
|-- package.json
|-- scratch/
|   \-- README.md
|-- scripts/
|   |-- compat/
|   |   \-- fsevents/
|   |       |-- index.mjs
|   |       \-- package.json
|   |-- dev.mjs
|   |-- generate-repo-map.mjs
|   |-- harness-check.mjs
|   \-- verify.mjs
|-- src/
|   |-- App.tsx
|   |-- core/
|   |   |-- __tests__/
|   |   |   |-- api-client.test.ts
|   |   |   |-- demo-data.test.ts
|   |   |   \-- module-registry.test.ts
|   |   |-- ai-evaluation.ts
|   |   |-- api-client.ts
|   |   |-- api-types.ts
|   |   |-- browser-storage.ts
|   |   |-- demo-data.ts
|   |   |-- module-registry.ts
|   |   |-- module-types.ts
|   |   |-- settings.ts
|   |   |-- theme.ts
|   |   \-- ui/
|   |       |-- AiEvaluationAction.tsx
|   |       |-- AiEvaluationCard.tsx
|   |       |-- AiProviderSelector.tsx
|   |       |-- AppShell.tsx
|   |       |-- ModuleLifecycle.tsx
|   |       |-- PluginManagerView.tsx
|   |       |-- ProductDetails.tsx
|   |       \-- SettingsView.tsx
|   |-- index.css
|   |-- main.tsx
|   |-- modules/
|   |   |-- _template/
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   |-- ai-advisor/
|   |   |   |-- ModuleView.tsx
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   |-- barcode-research/
|   |   |   |-- ModuleView.tsx
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   |-- mini-keepa/
|   |   |   |-- HistoryCharts.tsx
|   |   |   |-- ModuleView.tsx
|   |   |   |-- README.md
|   |   |   |-- index.ts
|   |   |   \-- module.json
|   |   \-- sp-api-enricher/
|   |       |-- ModuleView.tsx
|   |       |-- README.md
|   |       |-- index.ts
|   |       \-- module.json
|   \-- server/
|       |-- __tests__/
|       |   \-- app.test.ts
|       |-- ai-provider.ts
|       |-- app.ts
|       \-- index.ts
|-- tsconfig.json
|-- vite.config.ts
\-- vitest.config.ts
```

## ゾーン別ファイル一覧

### ルート設定（Root config）

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `.editorconfig` | 12 | — |
| `.env.example` | 24 | コミュニティ独自「AIせどりツール」環境変数テンプレート |
| `.gitattributes` | 24 | Enforce LF line endings across Windows and macOS for cross-platform consistency |
| `.gitignore` | 34 | Dependencies |
| `AGENTS.md` | 70 | AGENTS.md — プロジェクト共通ルール（ハーネス憲法） |
| `README.md` | 51 | コミュニティ独自「AIせどりツール」（仮称） |
| `index.html` | 12 | — |
| `package-lock.json` | 3680 | — |
| `package.json` | 42 | — |
| `tsconfig.json` | 18 | — |
| `vite.config.ts` | 26 | Web開発サーバーとCSSの設定。 |
| `vitest.config.ts` | 9 | ブラウザー起動不要で共通ロジックとHonoのルートを検証する。 |

### docs/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `docs/00_concept/CONCEPT.md` | 49 | コンセプト・背景整理（CONCEPT.md） |
| `docs/00_concept/images/01_keepa_feasibility.jpg` | - (binary) | — |
| `docs/00_concept/images/02_community_tool_concept.jpg` | - (binary) | — |
| `docs/01_architecture/APP_FOUNDATION.md` | 69 | アプリ基盤アーキテクチャ（APP_FOUNDATION.md） |
| `docs/01_architecture/MODULE_SPEC.md` | 81 | オプション（プラグイン）標準規格（MODULE_SPEC.md） |
| `docs/02_ui_ux/README.md` | 13 | UI/UX設計エリア（docs/02_ui_ux/） |
| `docs/02_ui_ux/UI_UX_SPEC.md` | 121 | UI/UX 設計仕様書（UI_UX_SPEC.md） |
| `docs/03_decisions/ADR-001_tech_stack_and_harness.md` | 54 | ADR-001: 技術スタック・クロスプラットフォーム方針・ハーネス構成 |
| `docs/03_decisions/ADR-002_ai_advisor_and_barcode.md` | 41 | ADR-002: AI仕入れ参謀のアプリ内完結方式とバーコード（JAN）リサーチ標準搭載 |
| `docs/REPO_MAP.md` | - (auto) | 自動生成されるリポジトリ地図 |
| `docs/STATUS.md` | 36 | プロジェクト進捗・ステータス（STATUS.md） |

### src/（アプリ入口）

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/App.tsx` | 140 | 画面切替、モジュール設定、商品データをまとめる。 |
| `src/index.css` | 277 | SedoriPulse の配色・レイアウト・共通コントロール。 |
| `src/main.tsx` | 9 | ブラウザーでReactアプリを起動する。 |

### src/core/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/core/__tests__/api-client.test.ts` | 23 | サーバー切断と、APIが返した入力エラーを区別する。 |
| `src/core/__tests__/demo-data.test.ts` | 42 | 仕入れ試算、一次判定、サンプル履歴の整合性を確認する。 |
| `src/core/__tests__/module-registry.test.ts` | 53 | 自動検出順序と有効設定の読み書きを確認する。 |
| `src/core/ai-evaluation.ts` | 54 | デモ判定とAI APIの共通リクエスト・レスポンス。 |
| `src/core/api-client.ts` | 73 | ローカルAPIに接続し、切断時もサンプルで操作を続けられるようにする。 |
| `src/core/api-types.ts` | 20 | ローカルAPIとブラウザーで共有する応答型。 |
| `src/core/browser-storage.ts` | 26 | 永続化を利用できないブラウザーでもセッション中の操作を継続する。 |
| `src/core/demo-data.ts` | 119 | 共通のサンプル商品と仕入れ試算。金額はすべて円。 |
| `src/core/module-registry.ts` | 44 | フォルダからのモジュール検出と有効状態の永続化。 |
| `src/core/module-types.ts` | 66 | モジュールの登録・実行に使う共通の型。 |
| `src/core/settings.ts` | 79 | 実行モードとAI接続先の設定、画面に表示する設定ガイド。 |
| `src/core/theme.ts` | 37 | OS設定を初期値に使い、手動切替はブラウザーに保存する。 |
| `src/core/ui/AiEvaluationAction.tsx` | 44 | 商品ごとの1クリック判定と結果表示。 |
| `src/core/ui/AiEvaluationCard.tsx` | 33 | AI判定結果または接続先の準備状況。 |
| `src/core/ui/AiProviderSelector.tsx` | 48 | 設定とAI参謀で共有する接続先選択とセットアップ案内。 |
| `src/core/ui/AppShell.tsx` | 141 | アプリ共通のナビゲーションとクイック検索。 |
| `src/core/ui/ModuleLifecycle.tsx` | 35 | 有効なモジュールの準備と後片付けを順番に実行する。 |
| `src/core/ui/PluginManagerView.tsx` | 52 | モジュールのオン・オフと追加手順。 |
| `src/core/ui/ProductDetails.tsx` | 69 | 商品画面に共通の表示形式と手数料・判定バッジ。 |
| `src/core/ui/SettingsView.tsx` | 38 | SP-API動作モードとAIプロバイダーの設定。 |

### src/server/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/server/__tests__/app.test.ts` | 78 | HonoルートをHTTPサーバーなしで確認する。 |
| `src/server/ai-provider.ts` | 31 | AI 接続先ごとのアダプター。Phase 2 ではデモ判定を実行できる。 |
| `src/server/app.ts` | 60 | Node.jsに依存しないローカルAPIのルート。 |
| `src/server/index.ts` | 21 | .envを読み込み、PC内でHono APIを起動する。 |

### src/modules/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `src/modules/_template/README.md` | 12 | 追加オプションの作り方 |
| `src/modules/_template/index.ts` | 14 | 追加オプションをアプリに登録する入口。 |
| `src/modules/_template/module.json` | 13 | フォルダをコピーして、コミュニティ向けの追加機能を作るためのひな形です。 |
| `src/modules/ai-advisor/ModuleView.tsx` | 39 | 商品と接続先を選んでアプリ内で仕入れ判定を行う。 |
| `src/modules/ai-advisor/README.md` | 5 | AI仕入れ参謀 |
| `src/modules/ai-advisor/index.ts` | 9 | AI仕入れ参謀をアプリに登録する。 |
| `src/modules/ai-advisor/module.json` | 12 | 商品を選ぶと、仕入れランク・上限額・注意点を確認できます。 |
| `src/modules/barcode-research/ModuleView.tsx` | 108 | ASIN/JAN検索と出品可否・利益の一次判定。 |
| `src/modules/barcode-research/README.md` | 5 | バーコード検索 |
| `src/modules/barcode-research/index.ts` | 9 | バーコード検索をアプリに登録する。 |
| `src/modules/barcode-research/module.json` | 12 | ASIN・JANで商品を検索し、出品可否と仕入れの目安を確認します。 |
| `src/modules/mini-keepa/HistoryCharts.tsx` | 140 | 価格と順位・出品者数を、同じ日付軸で表示する。 |
| `src/modules/mini-keepa/ModuleView.tsx` | 95 | 監視サンプルの商品切替、価格履歴、リアルタイム利益試算。 |
| `src/modules/mini-keepa/README.md` | 5 | ミニKeepa |
| `src/modules/mini-keepa/index.ts` | 9 | ミニKeepaをアプリに登録する。 |
| `src/modules/mini-keepa/module.json` | 12 | サンプル商品の価格・順位を確認し、仕入れ額と利益を試算します。 |
| `src/modules/sp-api-enricher/ModuleView.tsx` | 60 | サンプル商品の出品規制と利益を一覧で比較する。 |
| `src/modules/sp-api-enricher/README.md` | 5 | SP-API補完 |
| `src/modules/sp-api-enricher/index.ts` | 9 | SP-API補完をアプリに登録する。 |
| `src/modules/sp-api-enricher/module.json` | 12 | 出品規制、手数料、利益率を比較して仕入れ候補を絞り込みます。 |

### scripts/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scripts/compat/fsevents/index.mjs` | 2 | 任意のネイティブ監視を無効にし、呼び出し元のNode.js監視へ切り替える。 |
| `scripts/compat/fsevents/package.json` | 7 | — |
| `scripts/dev.mjs` | 45 | ViteとローカルAPIを同時に起動し、終了時に両方を停止する。 |
| `scripts/generate-repo-map.mjs` | 194 | リポジトリの構成を Markdown にまとめる。 |
| `scripts/harness-check.mjs` | 217 | リポジトリ構成とモジュール規格を検証する。 |
| `scripts/verify.mjs` | 32 | ハーネス・型チェック・テスト・ビルドを順に実行する。 |

### scratch/

| パス | 行数 | 概要 |
| --- | ---: | --- |
| `scratch/README.md` | 7 | scratch/（試作・実験用の隔離フォルダ） |

## 登録モジュール

| ID | Name | Category | Default Enabled | Demo Mode | SP-API Required |
| --- | --- | --- | --- | --- | --- |
| template-option | 追加オプションのひな形 | optional | false | true | false |
| ai-advisor | AI仕入れ参謀 | core | true | true | false |
| barcode-research | バーコード検索 | core | true | true | true |
| mini-keepa | ミニKeepa | core | true | true | true |
| sp-api-enricher | SP-API補完 | core | true | true | true |
