# 宣伝（promo/）

ゲームを知ってもらうための仕組みと、貼り付けて使える文面です（しくみは「生まれる確率」（kaisetu/rebirth-odds）と同じ）。パスワード・アプリパスワード・トークンは、チャットには貼らず、GitHub の Secret にだけ入れてください。

## 1. 自動でしていること（設定は要らない）

- **共有したときのカード**：URL を X・LINE・Bluesky・Discord などに貼ると、大きな画像（`store/og-1200x630.jpg`）つきで表示されます。検索エンジン向けの説明（構造化データ）も `index.html` の head に入れてあります。画像はゲームの実際の画面から `node tools/store-images.js` で作っています。
- **ヘッダーの「シェア」**：いまの心と体の様子（日時・気分・健康・睡眠の質・実績・いま考えていること）を短い文にして共有します。スマホでは共有メニュー、PC では X・Bluesky・LINE・Misskey へのリンクとコピーを出します。itch.io の中で遊んでいるときは itch.io のページ（`ext-share.js` の `SHARE_ITCH` に入れたとき）、それ以外では公開ページを共有します。
- **検索エンジンへの知らせ（IndexNow）**：毎日 13:37（日本時間）に、前の日からゲームが変わっていれば Bing などに知らせます（`.github/workflows/indexnow.yml`。鍵はリポジトリの一番上の `880c44b3fdcd862bdf18e72a8c26d739.txt`）。
- **SNS への投稿**：`promo/next-post.txt` が main で変わると、下の2で Secret を登録したサービスに投稿します（`.github/workflows/announce.yml`、`tools/announce.mjs`）。毎日の更新で、遊ぶ人に見える変更があった日にだけ Claude がこのファイルを書きかえます。

## 2. SNS の自動投稿を始める（サービスごとに1回だけ）

Secret はリポジトリごとなので、「生まれる確率」に登録した Secret はこのリポジトリでは使えません。同じアカウントで投稿するときも、このリポジトリに同じ値を登録してください。ゲーム用のアカウントを作り、自動で投稿していることがわかるようにしておくと安心です（Mastodon・Misskey はプロフィールの「Bot」の設定をオンにする）。

Secret の登録場所は https://github.com/kaisetu/human-mind-body-simulator/settings/secrets/actions の「New repository secret」です（スマホではブラウザをデスクトップ表示にすると操作しやすい）。

| サービス | 作るもの（各サービスの設定画面で） | Secret の名前 |
|---|---|---|
| Bluesky | 設定 → プライバシーとセキュリティ → アプリパスワード → 追加 | `BLUESKY_HANDLE`（例 `xxx.bsky.social`）と `BLUESKY_APP_PASSWORD` |
| Mastodon | 設定 → 開発 → 新規アプリ（権限は `write:statuses` だけ）→ アクセストークン | `MASTODON_URL`（例 `https://mastodon.social`）と `MASTODON_TOKEN` |
| Misskey | 設定 → API → アクセストークンの発行（「ノートを作成・削除する」だけ） | `MISSKEY_URL`（例 `https://misskey.io`）と `MISSKEY_TOKEN` |
| Discord | サーバー設定 → 連携サービス → ウェブフック → 新しいウェブフック → URL をコピー | `DISCORD_WEBHOOK_URL` |

登録したら、GitHub の Actions →「SNS に投稿する」→「Run workflow」で、今の `next-post.txt`（紹介文）を投稿できます（しなくても、次に更新があった日に投稿されます）。投稿の結果は、その実行のログに出ます。やめたいときは Secret を消すか、各サービスでアプリパスワードやトークンを取り消してください。

## 3. X・Threads・Instagram など

X の API は投稿ごとに料金がかかるので、GitHub からは投稿しません。予約投稿サービスの **Buffer** か **Typefully** に X などのアカウントをつなぎ、そのサービスを Claude のコネクタとしてつなぐと、毎日の更新で同じ文をそこから投稿します（Bluesky・Mastodon は2の仕組みで投稿するので、二重にならないよう除きます）。つないだら会話で知らせてください。スケジュールタスクからそのコネクタが使えるか確かめます。

## 4. 1回だけ手で出すところ

自動の投稿が禁止されている場所や、作った本人が出す決まりの場所です。出す前に、それぞれのルールを読んでください。今は画面が日本語だけなので、英語圏の場所は英語版ができてからのほうが反応を得やすいです（TODO.md）。

**Reddit（r/WebGames、r/simulationgames など）** — タイトル：

```
Human Mind-Body Simulator: a browser sim where sleep, hormones, brain waves, emotions and memory all affect each other (free, Japanese UI)
```

本文：

```
A small browser simulation of one person's body and mind, minute by minute: sleep pressure and the body clock, cortisol and melatonin, blood sugar and insulin, body temperature, brain networks and EEG bands, a stream of thoughts with working memory, eight basic emotions, dreams, episodic memory and habits, and three people to talk to. Choose actions yourself, or switch on autonomous mode and watch the person decide what to do and why. There is also an experimental tab with a 300-neuron spiking network and a perturbation test inspired by PCI. Models are simplified; the UI is Japanese for now.

Play: https://kaisetu.github.io/human-mind-body-simulator/

Made with AI (Perplexity and Claude), and improved every day.
```

**Hacker News（Show HN）** — タイトルと URL：

```
Show HN: Human Mind-Body Simulator – sleep, hormones, EEG and thoughts in one browser sim
```

```
https://kaisetu.github.io/human-mind-body-simulator/
```

最初のコメント（自分で付ける）：

```
This is an attempt to simulate one person's body and mind together in the browser: the circadian clock and sleep stages, a handful of hormones, glucose and insulin, brain networks, a global-workspace style stream of thoughts, memory and social contact. Each part is a simple model, but they feed into each other, so a late coffee shows up in sleep quality, mood and the next day's thoughts. The long-term goal is to get closer to the brain itself; an experimental tab runs a small spiking network (Izhikevich neurons) and measures the complexity of its response to a perturbation in waking and sleep. It is written and updated daily by AI (Perplexity and Claude); no external libraries or network calls. The UI is Japanese for now.
```

**itch.io のコミュニティ（Release Announcements）** — itch.io のページを作ったあとで。タイトル：

```
Human Mind-Body Simulator: sleep, hormones, brain waves and thoughts in one browser sim (HTML5, free)
```

本文は Reddit の本文と同じでかまいません（URL は itch.io のページにする）。

**日本語の紹介文**（X・note・ブログなどに）：

```
人体・脳・意識をまるごとシミュレーションするブラウザゲーム「Human Mind-Body Simulator」。睡眠・ホルモン・血糖・脳波・感情・記憶・人間関係が時間とともに影響しあい、自律モードでは本人が自分で考えて行動します。300個のニューロンの脳シミュレーションも試せます。AI（Perplexity と Claude）が毎日改良中。 #HumanMindBodySimulator
https://kaisetu.github.io/human-mind-body-simulator/
```

## 5. GitHub のリポジトリの「About」

Claude からはリポジトリの設定を変えられないため、https://github.com/kaisetu/human-mind-body-simulator の右側「About」の歯車から入れてください。いまは Website が空です。

- Description：`Human Mind-Body Simulator — 人体・脳・意識をまるごとシミュレーションするブラウザゲーム。睡眠・ホルモン・脳波・感情・記憶・人間関係が時間とともに影響しあう`
- Website：`https://kaisetu.github.io/human-mind-body-simulator/`
- Topics：`browser-game` `html5-game` `simulation-game` `life-simulation` `educational-game` `neuroscience` `physiology` `consciousness` `spiking-neural-network` `javascript`

## 6. 検索エンジンに登録する（任意・手で1回）

- **Google Search Console**：https://search.google.com/search-console で「プロパティを追加」→「URL プレフィックス」に `https://kaisetu.github.io/human-mind-body-simulator/` を入れ、確認の方法で「HTML ファイル」を選びます。表示されたファイル名（`google….html`）を Issue に書くか会話で伝えてもらえれば、Claude がそのファイルをリポジトリに置きます。確認できたら「サイトマップ」に `sitemap.xml` を送信し、「URL 検査」でインデックス登録をリクエストしてください。
- **Bing Webmaster Tools**：https://www.bing.com/webmasters で「Google Search Console からインポート」を選ぶと、確認済みのサイトをそのまま登録できます（IndexNow はこれがなくても動きます）。

## 7. 毎日の更新で Claude が `next-post.txt` を書くときの決まり

- 遊ぶ人に見える変更（新しい仕組み・行動・人物・データ、見直し。Perplexity が入れたものも含む）があった日だけ書きかえる。1日1回まで。内部の変更だけの日は書きかえない。
- 日本語で120文字以内の本文、ハッシュタグは `#HumanMindBodySimulator` の1つだけ、改行して公開ページの URL。数値は出典のあるものだけを書き、大げさに書かない（「意識を再現した」のような言い過ぎをしない）。
- Buffer か Typefully のコネクタが使えるときは、同じ文を X など（Bluesky・Mastodon 以外）にも投稿する。
