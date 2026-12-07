# アプリ基盤アーキテクチャ（APP_FOUNDATION.md）

Phase 2 で構築する **アプリ共通基盤・プラグイン自動読込コア・ローカルAPIサーバー** の設計仕様です。

---

## 1. 採用スタックと Win / Mac 完全互換ルール

- **フロントエンド**：Vite + React + TypeScript + Tailwind CSS（v3 Pure JS構成、`postcss` 設定は `vite.config.ts` 内へ集約しルート設定ファイルを最小化）+ `lucide-react`
- **バックエンド**：Hono + `@hono/node-server`（Node.js ローカル実行と将来の Cloudflare Workers 等の無料クラウド移行を両立）
- **テスト・検証**：Vitest + TypeScript (`tsc --noEmit`) + ハーネスチェッカー
- **OS 非依存の起動＆検証**：
  - `npm run dev` → `node scripts/dev.mjs`（Vite と Hono を1コマンドで並列起動・終了）
  - `npm run verify` → `node scripts/verify.mjs`（`map:check` / `harness:check` / `typecheck` / `test` / `build` を一括実行）
- **ネイティブビルド禁止**：`node-gyp` 依存パッケージは一切導入しない。

---

## 2. ディレクトリ設計

```text
src/
├─ main.tsx                  # React マウント入口
├─ index.css                 # ライト/ダーク CSS変数トークン + Tailwind
├─ App.tsx                   # アプリ全体の状態統合
├─ core/
│  ├─ module-types.ts        # プラグインB方式の共通型（manifest + UIコンポーネント等）
│  ├─ module-registry.ts     # import.meta.glob による src/modules/*/index.ts 自動検出＆ON/OFF永続化
│  ├─ demo-data.ts           # 大口アカウント不要で全画面を動かす共通デモ商品データ
│  ├─ settings.ts            # 動作モード(demo/live)・AI接続先(demo/gemini/cli)＋非エンジニア向け説明メタデータ
│  ├─ theme.ts               # ライト/ダーク任意切替（OS連動＋localStorage永続化）
│  ├─ api-client.ts          # フロント→Hono APIクライアント
│  └─ ui/
│     ├─ AppShell.tsx        # 左サイドバー＋上部クイック検索バー＆モード/テーマ切替
│     ├─ PluginManagerView.tsx # 🧩 オプション管理（ON/OFF切替・追加ガイド）
│     └─ SettingsView.tsx    # ⚙️ 設定（SP-API状態・迷わないAI接続先選択ガイド）
├─ server/
│  ├─ app.ts                 # Hono アプリ本体（クラウド移植可能な純粋ルート定義）
│  ├─ index.ts               # ローカルNode.js起動エントリ（既定ポート 8787）
│  └─ ai-provider.ts         # AI接続先アダプター抽象化（demo実装＋gemini/cli拡張口）
└─ modules/
   ├─ _template/             # コミュニティメンバー用コピーひな形（実行時メニューからは自動除外）
   ├─ mini-keepa/            # 標準モジュール①（Phase 2で骨格登録 → Phase 3で本実装）
   ├─ barcode-research/      # 標準モジュール②（Phase 2で骨格登録 → Phase 3で本実装）
   ├─ sp-api-enricher/       # 標準モジュール③（Phase 2で骨格登録 → Phase 3で本実装）
   └─ ai-advisor/            # 標準モジュール④（Phase 2で骨格登録 → Phase 3で本実装）
```

---

## 3. ローカル API 契約（Phase 2 基盤エンドポイント）

Vite 開発サーバーは `/api/*` を `http://localhost:8787` へプロキシする。

| メソッド & パス | 役割 |
| :--- | :--- |
| `GET /api/health` | サーバー稼働・現在モード（`demo` / `live`）・AI接続先状態を返す |
| `GET /api/products` | 監視中・デモ商品一覧を返す |
| `GET /api/products/lookup?code=<ASINまたはJAN>` | ASIN または JAN コードで商品を検索（出品規制・現在価格・FBA手数料・一次判定付き） |
| `POST /api/ai/evaluate` | 指定商品＋選択中プロバイダーでAI仕入れ判定を実行（デモ時は構造化JSONを即返却、API/CLI未設定時は丁寧なガイド付きステータスを返却） |

---

## 4. プラグインB方式の自動読込ルール

1. `src/core/module-registry.ts` が `src/modules/*/index.ts` を自動スキャンする。
2. フォルダ名 `_template`（または `manifest.id === 'template-option'`）はひな形として扱い、サイドバーやオプション一覧の通常利用リストからは除外する（ガイド内でのみ参照）。
3. 各モジュールの有効/無効状態は `manifest.defaultEnabled` を初期値とし、`localStorage` に保存する。
4. サイドバーは `category === 'core'`（標準機能）と `category === 'optional'`（追加オプション）に分けて `navOrder` 昇順で描画する。
