# 無料クラウド版 公開ガイド（Cloudflare Workers・24時間稼働＆スマホ対応）

メキナビ（Mekinavi）を **Cloudflare Workers の無料プラン** に公開すると、以下のメリットが得られます：

- **24時間 自動価格監視**：PCを閉じていても、自動で価格と順位を更新し、目標価格を下回ったら Discord へ通知できます。
- **スマホから店舗バーコード読取**：自動で安全な **HTTPS URL** が発行されるため、iPhone / Android のブラウザから開いて**カメラでJANバーコードをそのままスキャン**できます。
- **追加課金ほぼ0円**：Cloudflare Workers 無料枠（1日10万リクエスト・KV無料枠・Cron無料）の範囲内で個人運用が十分に収まります。
- **合言葉（パスコード）保護**：自分専用のAPIキーを載せるときは「合言葉」を設定して、URLを知っている他人からの不正利用を防げます。

---

## 事前に準備するもの

1. **Cloudflare 無料アカウント**（[Cloudflare 公式サイト](https://dash.cloudflare.com/sign-up) でメール登録のみ・無料プランでOK）
2. **GitHub に公開（またはフォーク）したメキナビのリポジトリ**

---

## 方法A：一番カンタン！PCから1コマンドで公開する

すでにローカルPC版（[初回起動ガイド](./SETUP_WIN_MAC.md)）が動いている場合は、この方法が最短です。

### STEP 1：Cloudflare にログインする（初回のみ）
ターミナルでメキナビのフォルダを開き、以下を実行します（ブラウザが開くので「Allow / 許可」をクリック）：

```bash
npx wrangler login
```

### STEP 2：データ保存場所（KV）を作成する（初回のみ）
監視リストやAI判定履歴をクラウド保存するための KV 領域を1つ作ります：

```bash
npx wrangler kv namespace create MEKINAVI_KV
```

実行後に表示される `id`（例：`xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`）をコピーし、ルートにある `wrangler.jsonc` の `kv_namespaces` コメントを外して貼り付けます：

```jsonc
  "kv_namespaces": [
    { "binding": "MEKINAVI_KV", "id": "ここにコピーしたIDを貼る" }
  ],
```

※まずはデモ体験だけで試したい場合は、KV を設定しなくてもそのままデプロイできます（再起動で初期状態に戻るデモ動作になります）。

### STEP 3：合言葉（パスコード）とAPIキーを安全に登録する
APIキーはコードに書かず、Cloudflare の暗号化保存（Secret）へ登録します。

```bash
# 自分専用にするための「合言葉」（おすすめ！デモ公開したい場合は不要）
npx wrangler secret put CLOUD_ACCESS_TOKEN

# AI仕入れ参謀で Gemini API を使う場合（任意）
npx wrangler secret put GEMINI_API_KEY

# Discord アラート通知を使う場合（任意）
npx wrangler secret put NOTIFY_DISCORD_WEBHOOK_URL
```

※Amazon SP-API の実連携もクラウドで使う場合は、同様に `SP_API_CLIENT_ID` / `SP_API_CLIENT_SECRET` / `SP_API_REFRESH_TOKEN` / `SP_API_SELLER_ID` を `npx wrangler secret put` で登録し、`wrangler.jsonc` の `"APP_MODE"` を `"live"` に変更します。

### STEP 4：デプロイ（公開）する！
以下のコマンドを実行するだけで、ビルドから公開まで自動で完了します：

```bash
npm run cloud:deploy
```

完了後に表示される **`https://mekinavi.<あなたのアカウント名>.workers.dev`** をスマホやPCのブラウザで開けば、24時間稼働のメキナビが使えます！

---

## 方法B：Cloudflare ダッシュボードから GitHub 連携で公開する

1. Cloudflare ダッシュボード → 左メニュー **「Workers & Pages」** → **「Create」** → **「Continue with GitHub」** を選びます。
2. 自分の GitHub リポジトリ（`mekinavi`）を選択します。
3. ビルド設定を入力して保存します：
   - **Build command**：`npm run build`
   - **Deploy command**：`npx wrangler deploy`
4. デプロイ後、Worker の **「Settings」→「Variables and Secrets」** から `CLOUD_ACCESS_TOKEN` や `GEMINI_API_KEY` などを Secret として登録し、**「Bindings」** で `MEKINAVI_KV` を紐づけます。

---

## スマホで店舗バーコードスキャンを使うコツ

1. 公開された **`https://...workers.dev`** をスマホの Safari（iPhone）または Chrome（Android）で開きます。
2. ブラウザの共有メニューから **「ホーム画面に追加」** をすると、普通のスマホアプリのように1タップで開けます！
3. 「📷 バーコード検索」→「カメラで読み取る」を押し、カメラの使用を許可すれば、店頭で商品のJANコードをピッとするだけで出品規制・利益・AI判定が確認できます。

---

## よくある質問（クラウド版）

- **Q. 自動価格監視（Cron）の頻度は変えられますか？**
  - はい！`wrangler.jsonc` の `"crons": ["0 */6 * * *"]` が「6時間ごと」の設定です。たとえば `"0 */2 * * *"`（2時間ごと）などに変更して再デプロイできます。
- **Q. クラウド版で「サブスクCLI連携」は使えますか？**
  - ローカルAI CLI（`codex` / `claude` / `gemini` CLI）は自分のPC上で動く仕組みのため、**ローカルPC版専用**です。クラウド版では **「Gemini API（無料枠あり）」** または **「デモ体験」** をお使いください。
- **Q. 合言葉（`CLOUD_ACCESS_TOKEN`）を忘れたときは？**
  - `npx wrangler secret put CLOUD_ACCESS_TOKEN`（またはダッシュボードの Secrets）から新しい合言葉で上書きすればすぐ復旧できます。
