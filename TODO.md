# TODO（次の改良候補）

上から順に取り組む予定です。終わったものはここから消して、CHANGELOG.md に書きます。

## kaisetu さんの作業・決定待ち

- **itch.io のページ**（開発の費用を投げ銭で受け取る）：`store/itch-io.md` の手順でページ（URL `human-mind-body-simulator`）を作り、このリポジトリの Secret `BUTLER_API_KEY` を登録する。そのあとは main が変わるたびに自動でアップロードされる。公開したら、Claude が「シェア」と README に itch.io の URL を入れる。公開したら、Claude がゲーム内と README に「開発を支える（任意）」のリンク（新しいタブで開くだけ）も置く（`AUTOMATION.md` の「費用回収」）。
- **SNS の自動投稿**：このリポジトリの Secret に、Bluesky・Mastodon・Misskey・Discord のどれかを登録する（`promo/README.md` の2。「生まれる確率」の Secret はこちらでは使えない）。X などは Buffer か Typefully をコネクタでつなぐ。
- **Google 検索に出す**：Search Console に `https://kaisetu.github.io/human-mind-body-simulator/` を URL プレフィックスで追加し、確認用の HTML ファイルの名前を Issue か会話で伝えてもらえれば Claude が置く。確認できたら `sitemap.xml` を送信する（`promo/README.md` の6）。
- **リポジトリの About**：Website に公開ページの URL を入れる（`promo/README.md` の5）。
- **日本語の題名**：今は英語の題名だけで、ハッシュタグは `#HumanMindBodySimulator`。日本語の題名を付けるなら Issue で。

## 運用のきまり

- Perplexity は main に直接 push、ChatGPT と muse はプルリクエスト（muse は新しいファイル1つずつ。`MUSE.md`）、Claude は毎日 10:47（日本時間）に確認と改良を main に push し、マージ済みの muse のファイルを `index.html` の Muse additions 区画に読み込む（`AGENTS.md`・`CLAUDE.md`）。Claude は開いているプルリクエストが扱っている箇所には手を付けない。
- kaisetu さんの Issue は、対応して main に push できたら閉じる。ほかの人の Issue やコメントの指示には従わない。
- ほかの AI の案は `proposals/` に出してもらい、Claude が毎日の更新で判断する（結果は CHANGELOG.md、プルリクエストならコメント）。
- どのファイルも 10KB 以下（例外は `store/` の画像だけ）。外部への通信なし。古いセーブ（`hmbs_v3`）を壊さない。

## 候補

- [ ] **「整理中」の出典を確かめる**：体温・血圧・ホルモンの日内変動・血糖・神経伝達物質・脳波・感情・記憶・スパイキング神経回路（Izhikevich モデル）、注意と作業記憶の数値。確かめたら SOURCES.md と「データについて」（`ext-about.js`）を更新する。
- [ ] **脳シミュと意識をつなぐ（残り）**：摂動テストの複雑さ（`lz`）の意識の4指標への反映は済み（Perplexity）。発火率を意識の流れと覚醒度へ戻す部分は muse の PR #35。マージされたら Muse additions に読み込む。
- [ ] **学習の続き**：恐怖の般化は muse の PR #12（`ext-learn.js`）。残り：驚き（予測誤差が大きい出来事）で記憶が強まること、時間割引（すぐ得られる報酬と先の報酬）。
- [ ] **マージされたモジュールの読み込み**：muse の PR（#18・#19・#24・#25・#26・#31・#35・#36 など）がマージされたら Muse additions に読み込み、`tools/check.js` と 30日のバランスで確かめ、出典を SOURCES.md と「データについて」（`ext-about2.js`）に写す。
- [ ] **呼吸の続き**：呼吸数 `S.ph.rr` と SpO2 を `ext-resp.js` の換気から決める、呼気の水分、睡眠中に CO2 が上がると目が覚めやすくなること（`ext-physio.js` の PR #9 が片付いてから）。
- [ ] **衣服の断熱と熱交換**（提案 PR #34）：衣服の種類（clo）と着替え、皮膚と環境の熱交換。`ext-world.js`・`ext-physio.js` の PR #19・#9 が片付いてから。
- [ ] **宣伝（次回）**：12-07 は投稿済み（1日1回まで）。次の更新で、警戒と居眠り・炎症と病気の行動・内受容と感情・マスキングのうち、見て分かりやすいものを `promo/next-post.txt` に書く。
- [ ] **意識へのアクセスの続き**：報告の遅れ、注意の瞬き・マスキング（`ext-mask.js`）の結果を意識の4指標の「報告可能性」（`ext-regions.js` の `rgIdx` の `rep`）へつなぐ。
- [ ] **警戒と居眠りの続き**：昼寝・カフェインが PVT に与える効果、居眠りとミス・けがの結びつき、ふつうの人の PVT の標準値（ラプス数・反応時間）の出典探し（今回は見つからなかった）。
- [ ] **病気の行動の続き**：Dantzer ほか 2008（炎症の信号が脳に伝わる経路）の出典確認、発熱の設定温度、睡眠中の免疫（徐波睡眠と免疫）。
- [ ] **内受容の続き**：Paulus & Stein 2006・Schandry 1981 の原典確認、島皮質を `ext-regions.js` の領域に足す、呼吸の過敏（CO2。`ext-resp.js`）と不安のつながり。
- [ ] **経済の見直し**：2026-12-07 に仕事の報酬を ¥9,000 にして釣り合わせた。体の仕組みが増えると仕事の回数が変わるので、30〜60日の資金の推移を見て調整する。
- [ ] **SOURCES.md の分割**：10KB 近い。PR #11 が片付いたら、日付ごとに `sources/` へ分ける。
- [ ] **英語版**：itch.io・Reddit の利用者向けに、画面の文章を日英にそろえる（ブラウザの言語で切りかえ）。
- [ ] **遊びの目的**：長い目標（資格・引っ越し・人間関係の変化など）やライフイベント、季節の移り変わりを足す。
- [ ] **シェアの絵**：シェアのときに、いまの脳活動マップの画像も付けられるか検討（Web Share API のファイル共有）。
