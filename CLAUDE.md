# CLAUDE.md（Claude の作業メモ）

毎日の自動更新は、スケジュールタスク「Human Mind-Body Simulator の改良（毎日）」（10:47、日本時間）の指示に従う。ここは枠を節約するための地図とこつ。ほかの AI の決まりは AGENTS.md（全ファイル 10KB 以下）。

## 開発のしかた

- Perplexity は調べものと新しい仕組みを main に直接 push、ChatGPT はテスト・修正・組み込みをプルリクエストで出し、チェック後にマージ、muse は新しいファイル1つずつのプルリクエスト（`MUSE.md`）。Claude は毎日の更新で、前回からの push の確認、提案の取り込み、マージ済みの muse のファイルの読み込み（Muse additions 区画）と出典の記録、自分で考えた改良を行う。目標は「人体と意識の完全な再現をめざし、脳の再現を試みることで意識の再現にいたる」こと。
- 作業の前に必ず `git fetch` で最新の main を取り込み、push の直前にもう一度取り込んで rebase する。ぶつかったら、ほかの AI の変更を残して自分の変更を合わせる。
- コミットの作者が `kaisetu` のものは Perplexity・ChatGPT・muse（ブランチ `ai/名前-…` でわかる）、`Claude` のものは Claude。毎日の更新の件名は「毎日の更新：」で始める。Perplexity も同じ件名を使うので、前回の毎日の更新は `git log --author=Claude` で探し、そのあとの作者が Claude でないコミットを確認する。
- ほかの AI が `index.html` を書きかえると、共有カード・構造化データ・`ext-share.js`・`ext-check.js` の script タグ・Claude additions の区画が消えることがある。`node tools/check.js` の `mechanisms`（`sections`・`claudeScripts` も）に false があれば戻す（AGENTS.md の4・8）。
- 開いているプルリクエスト（ChatGPT など）が扱っている箇所には手を付けない。
- `ROADMAP.md` は Perplexity の計画（次にやること・出典・わかっている問題）。Claude が項目に取り組んだら「終わったこと」に移す。

## 公開先と CI

- GitHub Pages（https://kaisetu.github.io/human-mind-body-simulator/）：main に push すると `deploy.yml` がリポジトリ全体を公開する。
- itch.io：ゲームのファイル（`tools/game-files.sh`）が変わると `itch.yml` がアップロード（Secret `BUTLER_API_KEY` が未登録のあいだは何もしない。`store/itch-io.md`）。
- CI：`quality.yml`（一番上の `*.js` の文法、`index.html` が読み込むファイルの有無）、`playwright.yml`（全ファイル 10KB 以下〈`store/` の画像は除く〉、`tests/playwright-smoke.cjs`、`tools/check.js`）。

## 宣伝（くわしくは promo/README.md）

- 自動：共有カード（`store/og-1200x630.jpg`、`index.html` の head）、ヘッダーの「シェア」（`ext-share.js`）、IndexNow（`indexnow.yml`、毎日 13:37）、SNS 投稿（`promo/next-post.txt` が main で変わると `announce.yml` が Secret のあるサービスに投稿）。
- 毎日の更新ですること：遊ぶ人に見える変更があった日だけ `promo/next-post.txt` を書きかえる（promo/README.md の7）。ゲームのファイルが変わった日は `sitemap.xml` の lastmod をその日に。
- 画面の見た目が大きく変わったら `node tools/store-images.js` で共有カードと itch.io 用の画像を作り直し、必ず開いて見てからコミットする。
- itch.io のページ（https://kaisetu.itch.io/human-mind-body-simulator）が公開されたら、`ext-share.js` の `SHARE_ITCH`、構造化データの `sameAs`、README.md にその URL を入れる。
- できないこと：itch.io のページの文章・タグ、リポジトリの About（どちらも API・プロキシで不可）、Reddit・Hacker News への投稿（本人が出す決まり）。

## ファイルの決まり

- ゲームは一番上の `index.html`・`*.js`・`*.css`。新しいファイルは `index.html` から `<script src>`・`<link>` で読み込む（Claude のものは「Claude additions」区画。`fetch`・外部サイトの読み込みは使わない）。
- 1ファイル 10KB 以下。超えそうなら、関数ごとに別のファイルへ分け、`tools/check.js` で前後を比べる。
- 新しい仕組みは `extReg({name, defaults, init, step, onAction, onTalk, onRemember, onSleep, onWake, render})` の拡張として足す（`S[name]` に入り、`defaults()` は古いセーブにも補われる）。新しいタブは `EXT_TABS` と `#tab_…`。
- 保存のキー `hmbs_v3` の名前と形は変えない（古いセーブは `tests/playwright-smoke.cjs` も確かめる）。

## 確認と節約のこつ

- `node tools/check.js`：スマホ縦画面で、全部のタブ・手動の行動・会話・速さ・自律モード7日・セーブとロード・シェア・リセットを操作し、エラーと状態の NaN を調べる（`ok: true` なら合格）。`--size=1280x800`・`--days=30`・`--seed=1`・`--shots=フォルダ`・`--url=` が使える。
- `node tests/playwright-smoke.cjs`（ChatGPT の CI と同じ。先に `python3 -m http.server 4173 --bind 127.0.0.1` を動かす）。
- バランスを変えたときは `node tools/check.js --seed=1 --days=30` の `auto`（気分・健康・ストレス・お金・倒れた回数など）を変更前（`git archive` で取り出す）と複数シードの平均で比べる。
- 10KB の確認：`find . -type f -size +10240c -not -path './.git/*' -not -path './store/*.png' -not -path './store/*.jpg' -not -path './store/*.webp'` が何も出さないこと。
- 調べものは、まず WebSearch で一次資料を探し、読むページを絞る（StatPearls が読めないときは PMC の論文ページ）。
- 改良を1〜3個終えるごとに確かめ、最新を取り込んでからコミットして push する（途中で枠が尽きても残る）。1回に合わせて5件以上が目標。push の確認と提案の取り込みを先にこなす。
- 新しいコンテンツ（出典つき）2件以上と設計の見直しは毎回行う。

## コードの地図（grep の目印）

- `index.html`：head の `<!-- 共有カードと検索エンジン向けの説明`、`<header>`（`#clock`・`#emo`・速さ `#sp0`〜`#sp3`・`#autoBtn`・難易度・セーブ・ロード・リセット・`#busy`）、`#tabs`、`#mainSim`（`#colA` 身体・ホルモン・脳と精神・性格、`#colC` 行動・人間関係・脳活動マップ・推移、`#colR` ログ・診断・目標・実績・日次サマリー・記憶・睡眠記録）、`#tab_…`、script タグ
- `engine.js`：`function newState`、時間 `hour`・`dayNo`・`fmt`、`circ`、`alertness`、`emotion`、睡眠の二過程モデル `slL`・`slH`・`sleepStage`・`startSleep`・`wake`（質の式）、`stFloor`、`collapse`、実績 `const ACHS`、`dailySummary`
- `engine-sim.js`：`function step`（`sleepStep`・`awakeStep`・`common`）、出来事 `const EVENTS`・`maybeEvent`、`advance`、`npcAvail`
- `engine-actions.js`：行動 `const ACT`（n 名前・dur 分・ok 条件・do 効果・sc 自律モードの点数と理由）、`MANUAL_ORDER`
- `engine-dialogue.js`：`ACT_JP`、`doAction`、会話 `REPLY`・`talk`・`autoTalk`、自律 `autoDecide`、`monologue`、`diagList`、保存 `save`・`load`・`reset`
- `ui.js`：`render`、`renderActions`、ボタンの処理 `ui…`。`ui-visuals.js`：脳活動マップ `regionLevels`・`drawBrain`、`drawEEG`、`drawChart`、`loop`（250ms ごと）、`init`
- `ext-core.js`：`extReg`、`EXT_TABS`、`uiTab`、`extInstall`、`extPanels(タブ名)`（各拡張の `panel(タブ名)` を画面の下に足す）
- 拡張（`S.名前`）：`ext-actions.js`（ax 行動・出来事・実績）、`ext-physio.js`（ph 体温・血圧・血糖・水分・腎臓・痛みなど）、`ext-neuro.js`（nm 神経伝達物質・脳ネットワーク・脳波）、`ext-conscious.js`（cs 意識の流れ・感情・夢）、`ext-memory.js`（mm 記憶・スキル・習慣）、`ext-world.js`（wd 暦・天気・日照）、`ext-social.js`（so メッセージ・相手の視点）、`ext-data.js`（dt 推移・CSV）、`ext-ui.js`（ui2 タブの表示）、`ext-snn-core.js`（SNN 本体）・`ext-snn.js`（sn 画面・摂動テスト）、`ext-attention.js`（attention 注意・作業記憶）、`ext-sleep.js`（sl 睡眠の調節の画面・乱れ）、`ext-econ.js`（ec 生活費・仕事の選び方）、`ext-adapt.js`（ad 快楽順応）、`ext-regions.js`（rg 脳領域・意識の4指標）・`ext-regions-ui.js`（画面）、`ext-learn.js`（lr 予測誤差・恐怖条件づけ・消去）、`ext-about.js`（ab データについて）・`ext-about2〜4.js`（12-07 からの出典。`sources/` と SOURCES.md にも）、`ext-resp.js`（resp 呼吸）、`ext-access.js`（ac 注意の瞬き）、`ext-pvt.js`（pv 警戒テスト・居眠り・睡眠の不足 `pvDebt`）、`ext-sickness.js`（sx 炎症→病気の行動・睡眠が短いと風邪）、`ext-intero.js`（ic 内受容・心拍課題）、`ext-mask.js`（mk マスキング）。muse：`ext-glymph.js`（gl 脳の老廃物排出）。Perplexity：`ext-snn100k.js`（10万ニューロン）、`ext-home.js`（体タブの概要。未読み込み、PR #9・#32）
- `ext-share.js`：シェア（`SHARE_PAGE`・`SHARE_ITCH`・`SHARE_TAG`・`shareText`・`uiShare`）。`ext-check.js`：フック `window.__hmbs`（`state`・`run(日数)`・`bad`・`share`・`saveSize`）

## 記録

- CHANGELOG.md に日付と変更点（10KB 以下。古い記録は `changelog/` に移す）。数値の出典は SOURCES.md（10KB 近い。続きは `sources/`）にも書く。ほかの AI の変更は、コミットから要約して「（作業：Perplexity）」などを付ける。提案の判断（取り込んだ案、見送った案と理由）も書く。TODO.md は終わった項目を消し、次の候補を足す。
