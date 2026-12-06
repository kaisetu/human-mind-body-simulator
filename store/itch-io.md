# itch.io のページの設定シート

itch.io にこのゲームのページを作り、開発の費用を投げ銭で受け取れるようにするための手順です（「生まれる確率」の https://kaisetu.itch.io/odds-of-being-born と同じしくみ）。ページを一度作れば、そのあとはゲーム本体（`bash tools/game-files.sh` が出すファイル。`index.html`・`*.js`・`*.css`）が、main が変わるたびに GitHub から itch.io へ自動でアップロードされます（`.github/workflows/itch.yml`、送り先は `store/itch-target.txt` の `kaisetu/human-mind-body-simulator`）。

ページの文章・タグ・画像・埋め込みの設定は、itch.io に変えるための API がないため（butler で送れるのはファイルだけ）、自動では変えられません。次のどちらかで、1回だけ設定してください。

- **A. 貼り付ける（15分ほど）**：下の 0〜6 の順に進める。GitHub でこのファイルを開くと、枠の右上にコピーのボタンが出ます。
- **B. Claude に操作してもらう**：パソコンで Claude デスクトップアプリ（Mac・Windows）を開いたまま、新しいタスクを始めて下の文を送る（スマホの Claude から送っても、デスクトップアプリが開いていれば動く）。itch.io が内蔵ブラウザに開いたら、自分でログインする（Chrome などで itch.io にログイン済みなら「Import cookies」で取り込める）。パスワードはチャットに書かない。GitHub の Secret の登録（下の1）は、自分で行う。毎日の自動更新（クラウドで動くスケジュールタスク）からは、このブラウザは使えない。

```
https://github.com/kaisetu/human-mind-body-simulator/blob/main/store/itch-io.md を読んで、そのとおりに itch.io に「Human Mind-Body Simulator」のページ（URL は https://kaisetu.itch.io/human-mind-body-simulator）を作って設定してください。支払い・受け取り・税の設定には触らないでください。保存する前に、変える項目を一覧で見せてください。作業のあと、手順書の8のとおりに、収益を受け取れる状態かを見て確かめ（設定は変えない）、結果を教えてください。
```

## 0. ページを作る（下書き）

- https://itch.io/game/new を開く（右上のメニュー → Upload new project）。
- Title：`Human Mind-Body Simulator`
- Project URL：`human-mind-body-simulator`（必ずこの名前にする。変えたときは `store/itch-target.txt` も同じに直す）
- Short description or tagline（一覧や検索に出る短い説明。itch.io は英語の利用者が多いので英語を先に）：

```
Sleep, hormones, brain waves, emotions and memory, simulated together. 人体・脳・意識のシミュレーター
```

- Classification：Games、Kind of project：**HTML**
- Release status：**In development**（毎日更新しているため）
- Pricing：**$0 or donate**（無料＋投げ銭。「生まれる確率」と同じ）
- Uploads：ここでは何も上げなくてよい（2で自動で入る）
- Visibility & access：いったん **Draft** のまま「Save & view page」

## 1. GitHub に itch.io の API キーを登録する（1回だけ）

- https://itch.io/user/settings/api-keys で API キーを作る（「生まれる確率」のときに作ったキーをそのまま使ってもよい）。
- https://github.com/kaisetu/human-mind-body-simulator/settings/secrets/actions の「New repository secret」で、Name に `BUTLER_API_KEY`、Secret に API キーを入れて保存する（Secret はリポジトリごとなので、「生まれる確率」に登録したものはこちらでは使えない）。

## 2. 最初のアップロード

- https://github.com/kaisetu/human-mind-body-simulator/actions/workflows/itch.yml を開き、「Run workflow」→「Run workflow」を押す（または、次に main が変わるのを待つ）。1分ほどで緑のチェックになれば成功。
- itch.io の「Edit game」をもう一度開くと、Uploads に `html` のファイルが入っている。

## 3. アップロードと埋め込み

- Uploads：`html` のファイルの「**This file will be played in the browser**」にチェックを入れる。
- Embed options：**Embed in page**、Viewport dimensions は **960 × 720**
- **Mobile friendly** にチェック、Orientation は **Default**
- Frame options：**Fullscreen button** をオン、**Enable scrollbars** もオン（画面が縦に長いため）

## 4. 説明文（Description）

```
A browser simulation of one person's body and mind, minute by minute.

• Sleep pressure and the body clock, sleep stages and dreams; cortisol, melatonin, adrenaline, dopamine and serotonin; blood sugar and insulin; body temperature, blood pressure, heart rate variability, immunity and colds.
• A stream of thoughts that compete for attention, working memory, eight basic emotions, flow, self-awareness that can be wrong, episodic memory, skills and habits.
• Three people to talk with and to message, each with their own view of you. Weather, daylight and weekdays.
• Choose actions yourself, or switch on autonomous mode and watch the person decide what to do and why.
• Experimental: a 300-neuron spiking network (Izhikevich model) and a perturbation test inspired by PCI. Every model is simplified; this is a game, not medical advice.
• Share the current state from the Share button in the header.

The UI is Japanese for now. Works on phones and PCs. Free, no sign-up, no ads.
Made with AI (Perplexity and Claude), and improved every day.

―――

人体・脳・意識を、まるごとシミュレーションするブラウザゲームです。

・睡眠圧と体内時計、睡眠の段階と夢、コルチゾール・メラトニン・アドレナリン・ドーパミン・セロトニン、血糖とインスリン、体温・血圧・心拍の変動・免疫と風邪。
・注意をうばいあう意識の流れ、作業記憶、8つの基本感情、フロー、ずれることもある自己認識、エピソード記憶・スキル・習慣。
・話したりメッセージを送りあったりできる3人の人物（それぞれ、あなたをどう見ているかが違う）。天気・日照・曜日。
・行動を自分で選ぶことも、自律モードで本人が考えて行動するのを見ることもできます。
・実験：300個のニューロンのスパイキング神経回路（Izhikevich モデル）と、PCI に着想を得た摂動テスト。どのモデルも簡略化したもので、医療の助言ではありません。
・ヘッダーの「シェア」で、いまの様子を共有できます。

スマホでも PC でも遊べます。無料・登録不要・広告なし。
AI（Perplexity と Claude）が作り、毎日改良しています。
```

## 5. 分類・タグ・詳しい情報

- Genre：**Simulation**
- Tags（10個まで。入力すると候補が出るので、近いものを選ぶ）：`simulation` `life-simulation` `educational` `science` `psychological` `experimental` `sandbox` `singleplayer` `idle` `biology`
- AI generation disclosure（生成 AI の使用の申告）：**Yes** を選び、Graphics・Text and dialogue・Code にチェック（画面の絵も文章もコードも、AI が書いたコードで作っているため）。ページに「AI Generated」のタグが付きます。
- Languages：Japanese（英語版ができたら English も）
- Inputs：Mouse、Touchscreen
- Average session：About a half-hour
- Links：Source code → `https://github.com/kaisetu/human-mind-body-simulator`、Homepage → `https://kaisetu.github.io/human-mind-body-simulator/`
- Community：**Comments** をオン

## 6. 画像と公開

- Cover image：`store/cover-630x500.png`
- Screenshots：`store/screen-1-sim.png` 〜 `store/screen-5-data.png`
- （任意）Edit theme の色：Background `#0b0f14`、Text `#e6edf3`、Links `#4cc9f0`、Buttons `#4cc9f0`
- 最後に Visibility & access を **Public** にして保存する。ページの「Run game」でゲームが動くことを確かめる。
- 公開したら、毎日の更新で Claude が「シェア」の itch.io の URL（`ext-share.js` の `SHARE_ITCH`）と README などのリンクを入れます（会話か Issue で知らせてもらえれば、すぐに入れます）。

## 7. 最初の devlog（任意。itch.io でフォローした人のフィードに出ます）

タイトル：

```
Human Mind-Body Simulator is out: body, brain and mind in one browser sim
```

本文：上の「説明文」の英語の部分に、続けて次の1行を足す。

```
It is updated almost every day. Ideas and corrections to the models are welcome in the comments.
```

## 8. 収益を受け取れるかの確認（見るだけ。設定は変えない）

作業のあとに、次を見て確かめる。支払い・受け取り・税の設定は変えず、足りないものは kaisetu さんに伝えるだけにする。出典：itch.io の説明「Payments」（https://itch.io/docs/creators/payments）。

- **ページ**：Visibility が Public で、Pricing が $0 or donate（投げ銭ができる）になっているか。
- **受け取りの方法（Payment mode）**：アカウントの設定で、どちらになっているか。
  - 「Collected by itch.io, paid later」（itch.io Payouts）：お金は itch.io にたまり、**自分で Payout を申し込む**と PayPal か Payoneer に払われる。申し込めるのは7日以上前の取引の分から。人が確かめるので、申し込みは月に1回ほどが勧められている。USD だけ。売り手の規約（seller terms）への同意が要る。
  - 「Direct to you」：つないだ PayPal か Stripe に、そのつど直接入る。
- **税の情報（Tax Information のタブ）**：Payouts のときは、Tax Interview を終えて、情報が確認済みになっていないと受け取れない。納税者番号がないと、30% が源泉徴収される。
- **受け取り先**：PayPal か Payoneer（Direct なら PayPal か Stripe）がつながっているか。
- **itch.io の取り分（Open Revenue Sharing）**：初めは 10%（0〜100% で変えられる）。見るだけ。
- 結果は「足りているもの」と「足りないもの」に分けて報告する。
