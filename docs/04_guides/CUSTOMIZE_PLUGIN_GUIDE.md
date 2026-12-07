# オプション機能追加 ＆ 勉強用カスタマイズガイド

メキナビ（Mekinavi）は **「プラグインB方式」** で作られているため、アプリの本体（`src/core/`）を壊すことなく、**`src/modules/` にフォルダを1つ足すだけで自分の欲しい機能を追加・ON/OFF・コミュニティ共有**できます。

コードが書けなくても、普段使っているAI（ChatGPT / Gemini / Claude / Cursor / Antigravity など）に指示を出すだけで新しいオプションを作れます！

---

## フォルダ構造の見方（迷子にならないコツ）

リポジトリの最新構造は、いつでも **[`docs/REPO_MAP.md`](../REPO_MAP.md)** を見れば全体像が一目で分かります。

- `src/core/` — アプリの土台（メニュー・保存・テーマ・API通信など）。通常は触らなくてOKです。
- `src/modules/` — **機能の置き場（1機能 ＝ 1フォルダ）**。標準の4機能もここに入っています。
- `src/modules/_template/` — **新しいオプションを作るためのひな形フォルダ**。

---

## 5ステップで自分のオプションを追加しよう

例として「楽天ポイント実質仕入れ計算（`rakuten-point-calc`）」を追加する場合の流れです。

### STEP 1：ひな形フォルダをコピーする
`src/modules/_template/` をコピーして、同じ `src/modules/` の中に **`rakuten-point-calc`** という名前で貼り付けます。
- フォルダ名は **半角英小文字・数字・ハイフン** のみ使います（例：`point-calc`, `profit-memo`）。

### STEP 2：普段のAIに丸ごとお願いする
お使いのAIにメキナビのフォルダを読ませ、以下のようなプロンプトを渡します：

> `docs/01_architecture/MODULE_SPEC.md` と `src/modules/rakuten-point-calc/` を読んでください。
> このフォルダの中に「購入金額とポイント還元率（%）を入れると、獲得ポイントと実質仕入れ額を計算できるオプション」を作ってください。
> `module.json` の `id` は `rakuten-point-calc`、`category` は `optional`、`defaultEnabled` は `true` にしてください。
> 作り終わったら `npm run map` と `npm run verify` を通してエラーがないことを確認してください。

### STEP 3：自動チェックで安全確認する
ターミナルで以下を実行します：

```bash
npm run map
npm run verify
```

このコマンド1つで、**フォルダ規約・Win/Mac互換性・シークレット混入・型エラー・自動テスト・ビルド**をすべて点検してくれます。
もし失敗が出たら、画面に出たメッセージをそのままAIに貼り付ければ直してもらえます。

### STEP 4：アプリを起動して確認する
`npm run dev` でアプリを開くと、**左サイドバーの「追加オプション」に自動で新しい機能が表示**されます！
不要なときは **「🧩 オプション管理」** 画面のスイッチでいつでもON/OFFできます。

### STEP 5：コミュニティのみんなに共有する
作った機能は **`src/modules/rakuten-point-calc/` の1フォルダだけ** にまとまっています。
このフォルダをZIPなどでコミュニティメンバーに共有すれば、受け取った人は自分の `src/modules/` に入れるだけで同じ機能を使えます！

---

## 勉強用としての活用ポイント

- **既存モジュールを教材にする**：たとえば [`src/modules/mini-keepa/`](../../src/modules/mini-keepa/README.md) や [`src/modules/ai-advisor/`](../../src/modules/ai-advisor/README.md) は1ファイル350行以下に整理されているため、AIに「このファイルの仕組みを初心者向けに解説して」と聞くだけで良い教材になります。
- **試作は `scratch/` フォルダで**：実験やボツ案は `scratch/` フォルダに置けば、Git管理や本番コードに混ざらず安心して試せます。
