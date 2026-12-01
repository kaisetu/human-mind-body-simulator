# 変更履歴

新しいものが上です。だれの作業かを「（作業：…）」で示します。

## 2026-12-02

### 宣伝・確認・自動化の仕組みを入れた（会話での依頼。「生まれる確率」と同じ仕組み）

- **ヘッダーに「シェア」ボタン**（`ext-share.js`）：いまの日時・気分・健康・睡眠の質・実績・いま考えていることを短い文にし、`#HumanMindBodySimulator` と公開ページの URL を付けて共有する。スマホでは共有メニュー、ない・使えないとき（PC や枠の中）は X・Bluesky・LINE・Misskey へのリンクとコピーを、スクロールしても見えるようヘッダーの中に出す。itch.io の中では itch.io のページを共有できるようにした（ページができたら `SHARE_ITCH` に入れる）。
- **共有したときのカード**（`store/og-1200x630.jpg`）と、head の description・canonical・og:…・twitter:card（大きな画像）・**構造化データ**（schema.org の VideoGame）。題名に「｜人体・脳・意識をまるごとシミュレーション」を足した。
- **自動チェック用のフック** `window.__hmbs`（`ext-check.js`）と、くわしい確認スクリプト `tools/check.js`：スマホ縦画面と PC の大きさで、全部のタブ・手動の行動・会話・速さ・自律モード・セーブとロード・シェア・リセットを実際に操作し、エラーと状態の NaN、共有カードなどの仕組みが残っているかを確かめる。CI（`playwright.yml`）でも動かす。
- **itch.io への自動アップロード**（`.github/workflows/itch.yml`、送り先 `store/itch-target.txt`、ゲームのファイルの一覧 `tools/game-files.sh`）と、ページの**設定シート**（`store/itch-io.md`、カバーとスクリーンショット5枚）。画像は `tools/store-images.js` がゲームの実際の画面から作る。kaisetu さんがページを作り、Secret `BUTLER_API_KEY` を登録すると動き始める。
- **IndexNow**：毎日 13:37（日本時間）、前の日からゲームのファイルが変わっていれば Bing などの検索エンジンに知らせる（`.github/workflows/indexnow.yml`、鍵 `880c44b3fdcd862bdf18e72a8c26d739.txt`）。`sitemap.xml` を追加。
- **SNS への自動投稿の仕組み**：`promo/next-post.txt` が main で変わると、Secret を登録したサービス（Bluesky・Mastodon・Misskey・Discord）に投稿する（`.github/workflows/announce.yml`、`tools/announce.mjs`）。最初の紹介文を入れた。宣伝の手順と貼り付け用の文面は `promo/README.md`。
- **AI どうしの決まり**：`AGENTS.md` に、ChatGPT が作った決まり（英語）をそのまま残し、Claude の役割と、くわしい決まり（最新を読んでから書く、触らないもの、消さないもの、案の出し方）を足した。10KB の決まりの例外は `store/` の画像だけ（`playwright.yml` の確認も合わせた）。`CLAUDE.md`（コードの地図・確認の方法）、`proposals/README.md`、README.md・TODO.md・この変更履歴を追加。
- 確認：`tools/check.js`（スマホ縦・PC、file:// と http）と `tests/playwright-smoke.cjs` がどちらも合格。itch.io に送るファイルの組だけでもゲームが動くことを確かめた。（作業：Claude）

### それまでの開発（コミットから要約）

- **CI**：スマホの大きさの Playwright の確認（`tests/playwright-smoke.cjs`。全部のタブ、14日、セーブとロード、古いセーブ、外部への通信がないこと）と、全ファイル 10KB 以下の決まり。`engine.js` と `ui.js` を役割ごとに分けた（`engine-sim.js`・`engine-actions.js`・`engine-dialogue.js`・`ui-visuals.js`）。`AGENTS.md`（英語の決まり）を追加（#3）。JavaScript の文法と、`index.html` が読み込むファイルの有無の確認（`quality.yml`、#2）。（作業：ChatGPT）
- **v0.5**：脳シミュのタブ（実験的）。300個の簡易ニューロン（Izhikevich モデル）のスパイキング神経回路と、感覚野を刺激したときの応答の広がり・持続・複雑度を測る摂動テスト（PCI に似た指標）。（作業：Perplexity）
- **v0.4**：拡張の仕組み（`extReg`）とタブ。生理（体温・血圧・HRV・呼吸・SpO2・血糖とインスリン・食欲のホルモン・体組成・免疫・ビタミンD）、神経（神経伝達物質・脳ネットワーク・脳波の帯域）、意識（意識の流れ・作業記憶・注意・メタ認知・8つの感情・フロー・夢）、記憶（エピソード記憶・スキル・習慣）、環境（暦・天気・日照）、人間関係（メッセージ・相手の視点）、データ（推移・JSON/CSV・週間レポート）。行動・出来事・実績を追加。（作業：Perplexity）
- **v0.3**：ファイルを分けた。難易度、曜日、性格、病気や締め切りの出来事、実績、日次サマリー。（作業：Perplexity）
- **v0.2**：時間の自動進行、体内時計と睡眠、ホルモン、記憶、人物との会話、自律モード、脳活動マップ、セーブとロード。（作業：Perplexity）
- GitHub Pages への自動公開（build と deploy の2つのジョブに分けて直した。#1）。（作業：Perplexity・Claude）
- **v0.1**：遊べる試作。（作業：Perplexity）
