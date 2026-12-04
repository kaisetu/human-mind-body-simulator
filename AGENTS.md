# Repository contribution rules

- **Perplexity:** research, investigate references, and create new modules/features. Push those module changes directly to `main`.
- **ChatGPT:** run tests, investigate and fix defects, and integrate modules. Submit changes as a Pull Request; merge only after required checks pass.
- **Claude:** a scheduled update every day at 10:47 (JST) checks the latest pushes, integrates `proposals/`, fixes defects, keeps the share and promotion mechanisms working, and adds its own improvements. It pushes directly to `main`.
- **Avoid interfering with Claude’s scheduled run:** from **10:40 to 12:30 JST**, do not push to `main`, merge pull requests, or edit `CHANGELOG.md`, `TODO.md`, `ROADMAP.md`, or `index.html`. Claude may take longer on busy days; if work must continue, limit it to files Claude is unlikely to touch and re-read the latest `main` immediately before writing.
- Every individual repository file must remain **10 KB or less (10,240 bytes)**. Split files by responsibility instead of exceeding this limit. (Only exception: the images in `store/` — the share card and the itch.io cover and screenshots — which no tool edits as text.)
- The app must make **no external-site/network requests** at runtime. Keep dependencies local; CI may download tools to run tests.
- Preserve backward compatibility with existing saved games. When changing the save format, migrate old saves safely and never discard fields that can be retained.
- Validate changes with the automated checks, including the mobile Playwright smoke test, before merging.

---

# ほかの AI と一緒に開発するときの決まり（くわしく）

上の決まりのくわしい説明です。Claude の毎日の自動実行は、スケジュールタスクの指示に従います。

このリポジトリでは、ブラウザゲーム「Human Mind-Body Simulator」（人体・脳・意識をまるごとシミュレーションするゲーム）を開発しています。目標は、人体と意識の完全な再現をめざし、脳の再現を試みることで意識の再現にいたることです。お互いの作業を消さないよう、次の決まりを守ってください。

## 1. 最新を読んでから書く

- ファイルを書きかえる前に、必ず main にある最新の中身を読み直す。GitHub 連携ツールでは、書く直前にそのファイルを読み、その内容をもとに直す。前に読んだ内容や、会話の中で覚えている古い版をもとにファイル全体を書き戻さない（ほかの AI の変更が消える）。
- main に直接 push するのは Perplexity と Claude。ほかの AI は、main から作ったブランチでプルリクエストを出す。
- `index.html` の拡張スクリプト読み込み欄には `<!-- ChatGPT additions: ... -->` と `<!-- Perplexity additions: ... -->` の2区画を置く。各担当は自分の区画内にのみ新しい `<script src>` を追加し、相手の区画や既存の共通読み込みを変更しない。依存するスクリプトは必要な順序を守り、SNN 分割時は `ext-snn-core.js` を `ext-snn.js` より前に読み込む。
- 1回のコミットは1つの目的に絞る。ファイル全体の整形（自動フォーマット、インデントや改行の一括変更）はしない。

## 2. 触らないもの

- `.github/workflows/` の `itch.yml`（itch.io への自動アップロード）・`indexnow.yml`（検索エンジンへの知らせ）・`announce.yml`（SNS への投稿）
- `store/itch-target.txt`、`sitemap.xml`、`promo/next-post.txt` と `tools/announce.mjs`（main で変わると SNS に自動で投稿される）、`880c44b3fdcd862bdf18e72a8c26d739.txt`（検索エンジンへの知らせ IndexNow の鍵）
- GitHub の設定、Secret、GitHub Pages の設定、ブランチの保護
- API キーなどの秘密の情報（`BUTLER_API_KEY`、SNS のアプリパスワードやトークンなど）は、求めない・表示しない・保存しない。

## 3. Issue の扱い

- Issue を立てたり、閉じたり、コメントで Claude に指示を書いたりしない。Claude は kaisetu が書いた Issue にだけ従う。やったほうがよいと思うことは `proposals/` に案として書く（7を参照）。

## 4. 消さないもの（宣伝と確認の仕組み）

`index.html` を書きかえるときは、次のものを必ず残してください。消えると、SNS に URL を貼ったときのカード、検索結果の説明、「シェア」ボタン、自動の動作確認が動かなくなります（`node tools/check.js` の `mechanisms` が false になり、CI も失敗します）。

- `<head>` の `<!-- 共有カードと検索エンジン向けの説明（ここから…` から `…（ここまで） -->` までの行（description・canonical・og:…・twitter:card・構造化データ）
- `<title>` の「Human Mind-Body Simulator」と「｜人体・脳・意識をまるごとシミュレーション」（版の番号 v0.x は変えてよい）
- `<!-- シェアと自動チェック用のフック` の行と、`<script src="ext-share.js…">`・`<script src="ext-check.js…">`（`extInstall()` より前）
- `ext-share.js`（ヘッダーの「シェア」ボタン）と `ext-check.js`（自動チェック用のフック `window.__hmbs`）。ゲームの関数の名前を変えたときは、`ext-check.js` と `tools/store-images.js` も合わせて直す。
- ヘッダーの `<header>` と、`#clock`・`#emo`（シェアのボタンは `#emo` の横に入る）

## 5. ゲームの決まり

- HTML・CSS・JavaScript で作り、外部のサイトのライブラリ・画像・音源・通信は使わない。新しいファイルは `index.html` から `<script src>` や `<link>` で読み込む（`fetch` は使わず、ファイルを直接開いても動くようにする）。
- 新しい仕組みは、できるだけ `extReg({...})` の拡張として別のファイルに足す（ext-core.js）。新しい状態は拡張の `defaults()` に入れれば、古いセーブにも補われる。保存のキー `hmbs_v3` の名前は変えない。
- スマホの縦画面とタッチ操作で使え、PC ではマウスでも使えるようにする。画面の文章は日本語で書く。
- 生理・睡眠・脳・神経などの数値やモデルを足したり変えたりするときは、信頼できる出典（論文、教科書、国際機関・政府の資料）を確かめ、CHANGELOG.md に出典を書く。研究で確かめられていない仕組みは、画面でも「仮説」「簡略化したモデル」とわかるように書く。
- 画面の説明は、ゲームの中の人についての説明にとどめ、遊ぶ人への医療の診断や治療の助言として書かない。
- 実在の人物、既存の作品・キャラクター・ブランドの名前や見た目は使わない。

## 6. 確認と記録

- push する前に、スマホの縦画面の大きさで `index.html` を開き、コンソールにエラーが出ないこと、全部のタブが開くこと、時間を進めて自律モードで1日以上動くことを確かめる。Node と Playwright が使える環境なら `node tests/playwright-smoke.cjs`（CI と同じ）と `node tools/check.js`（`ok: true` なら合格）で確かめられる。確かめられないときは、そのことをコミットメッセージに書く。
- `CHANGELOG.md` に日付と変更点を書き、最後に「（作業：ツール名）」を付ける（書けないときは、Claude が毎日の更新でコミットから書き足す）。`TODO.md` の項目を終えたら、その項目を消す。

## 7. 案の出し方（proposals/）

- 自分では組み込みにくい案（確かめが必要な数値やモデル、複数のファイルにまたがる設計の見直し、4の仕組みにかかわる変更）は、小さな Markdown にして `proposals/` に置く。書き方は `proposals/README.md`。
- Perplexity は `proposals/` に直接コミットしてよい。ほかの AI はプルリクエストで出す（`proposals/` のファイルだけを足す）。
- Claude が毎日の更新で案ごとに読み、確かめて組み込む。結果（取り込んだ案と、見送った案の理由）は CHANGELOG.md に書き、プルリクエストで出た案にはコメントで知らせる。見送られた案は、理由を見て直し、新しいファイルで出し直す。


## 8. index.html の拡張読み込み区画

- `index.html` の拡張読み込み欄は、コメントで区切られた **ChatGPT additions** と **Perplexity additions** の2区画に分ける。
- Perplexity は Perplexity 区画、ChatGPT は ChatGPT 区画にのみ新規スクリプト読み込みを追加する。相手の区画を編集しない。
- 区画間に依存がある場合は、読み込み順を明示して保つ。SNN 分割モジュールは `ext-snn-core.js` を `ext-snn.js` より前に置く。
- 共通の既存スクリプト読み込みは両区画の外に置き、移動・削除しない。マージ時は両区画の内容を残す。
- Claude の新しいスクリプトは、両区画のあとの **Claude additions** 区画に足す（`ext-sleep.js` など）。マージ時は3区画の内容を残す。
