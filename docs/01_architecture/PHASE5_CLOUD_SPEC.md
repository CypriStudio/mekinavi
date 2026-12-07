# Phase 5 クラウド版設計仕様書（PHASE5_CLOUD_SPEC.md）

Phase 5 では、メキナビ（Mekinavi）を **Cloudflare Workers（無料プラン）** にデプロイし、**24時間稼働・HTTPS配信（スマホ店舗バーコード読取対応）・定期価格監視＆Discord通知** を実現します。

---

## 1. 設計方針

1. **ローカルPC版の軽さ・Win/Mac互換を壊さない**
   - `wrangler` やネイティブバイナリを `package.json` の必須依存に追加せず、Cloudflare Workers 型は `src/cloud/types.ts` に軽量な独自インターフェースとして定義する。
   - デプロイは Cloudflare ダッシュボードの GitHub 連携、または `npx wrangler deploy`（`npm run cloud:deploy`）で行う。
2. **1 Worker 完結構成（Static Assets + Hono API + Cron Triggers）**
   - `wrangler.jsonc` で `assets: { directory: "./dist", binding: "ASSETS", not_found_handling: "single-page-application" }` を指定し、フロントエンドと `/api/*` を同一オリジンで配信する。
   - 自動発行される HTTPS URL により、スマホのカメラでの店舗バーコード（JAN）読取がそのまま動作する。
3. **永続保存層（Cloudflare KV）**
   - `src/cloud/kv-store.ts` で既存の `StoreAdapter` を実装する `KvStore` を提供し、監視リスト・価格アラート・AI判定履歴を KV（キー `mekinavi:store:v1`）へ保存する。
   - KV 未バインド時は安全に `MemoryStore`（デモ体験）へフォールバックする。
4. **パブリックURLの安全対策（任意パスコード保護）**
   - 環境変数（Secret）`CLOUD_ACCESS_TOKEN` が設定されている場合のみ、Web Crypto API（HMAC-SHA256）の署名付き `HttpOnly; SameSite=Lax` Cookie によるアクセス保護を有効化する。
   - `CLOUD_ACCESS_TOKEN` が未設定の場合はデモ公開モードとしてログイン不要でアクセス可能。
   - 認証エンドポイント：`GET /api/auth/session`, `POST /api/auth/login`, `POST /api/auth/logout`（ローカル版では常に `{ required: false, authenticated: true }`）。
5. **24時間自動価格監視（Cron Triggers）**
   - `wrangler.jsonc` の `triggers.crons`（既定：6時間ごと `0 */6 * * *`、自由に変更可能）から `worker.scheduled(event, env, ctx)` を実行。
   - 監視リストの価格・順位を更新し、目標価格を下回った商品があればアラートを保存し、`NOTIFY_DISCORD_WEBHOOK_URL` 設定時は Discord へ通知する。

---

## 2. 追加・更新ファイル構成

- `wrangler.jsonc` — Cloudflare Workers 設定（Static Assets / KV binding テンプレート / Cron Triggers）
- `src/cloud/types.ts` — 依存ゼロの Cloudflare Workers 環境・KV・Assets・Cron 型定義
- `src/cloud/kv-store.ts` — `StoreAdapter` 準拠の Cloudflare KV 保存アダプター
- `src/cloud/auth.ts` — Web Crypto API ベースの署名付き Cookie 認証ミドルウェア（タイミング安全比較付き）
- `src/cloud/worker.ts` — `fetch`（API + 静的アセット）＆ `scheduled`（Cron 自動監視）エントリポイント
- `src/server/watchlist-refresh.ts` — `app.ts`（手動更新）と `worker.ts`（Cron 定期更新）で共有する価格監視更新ロジック
- `src/core/ui/CloudAuthGate.tsx` — `CLOUD_ACCESS_TOKEN` 有効時のみ表示されるシンプルな合言葉入力画面
- `scripts/cloud-deploy.mjs` — `npm run build` 後に `npx --yes wrangler deploy` を実行する OS 非依存ヘルパー
- `docs/04_guides/CLOUD_DEPLOY_GUIDE.md` — 非エンジニア向けの無料クラウド公開＆スマホ利用手順書
