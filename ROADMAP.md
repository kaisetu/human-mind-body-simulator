# ROADMAP

## 現状
- ブラウザで動く Human Mind-Body Simulator の基本構成がある。
- 体・脳・意識・社会・世界などを扱う拡張モジュールと、UI・可視化が分かれている。
- 外部ライブラリ・画像・通信は使わない方針。セーブキーは `hmbs_v3`。
- 体・脳・意識の数値は模擬値であり、医学的な値ではない。
- **開発の基本方針（kaisetu さん決定）：まず人体の物理・生理システムと脳を、できるだけ物理的・機構的に再現する。その結果として生じる状態・行動・経験から、精神や意識の再現へつなげる。**

## 終わったこと
- 基本構成・Playwright自動検査（PR #3）・`ext-snn.js`分割（#5）・注意と作業記憶（#4）。
- 睡眠の二過程モデル・脳領域モデル・意識の4指標・報酬予測誤差と恐怖条件づけ（Claude）。
- 予測と世界モデル（`ext-world.js`、Friston 2010）・社会的意識（`ext-social.js`、Frith & Frith 2007）。
- 水分・ナトリウム・血液量・発汗・体温調節・快適さ・震え・室内温度・衣服・風・湿度・痛み（`ext-physio.js`・`ext-world.js`、Sawka et al. 2007、IOM 2005、Guyton & Hall、Basbaum & Fields 1984）。
- 脱水・電解質・血糖・疲労・アデノシンの脳活動への反映（`ext-neuro.js`、Bjorness & Greene 2009）。
- 飲水行動（`water`）と渇き・ナトリウム希釈の連携、膀胱の簡易モデルと排尿反射（`ext-physio.js`、出典：Guyton & Hall *Textbook of Medical Physiology* Ch. 26 & Ch. 29）。（Perplexity）
- カフェインとアデノシンのA1/A2A受容体拮抗曲線の精緻化（`ext-neuro.js`、出典：Fredholm et al. 1999 *Pharmacol Rev* 51(1):83-133）。（Perplexity）
- 初期画面（`#mainSim`）上部への簡易まとめ・状態診断・アドバイス表示と `index.html` 読み込み追加（`ext-home.js`・`index.html`）。既存データは削除せず保持。（Perplexity）

## 次にやること
1. **人体の物理・生理システムを強化する。**
   - 対象：`engine.js`、`engine-sim.js`、`ext-physio.js`、新規ファイル。
   - 残り：腎臓の細かい調節（ADH）、衣服の種類・着替え、室内冷暖房、けが・頭痛・慢性的な痛み。
2. **脳を、身体状態と行動の結果を受け取るシステムとして強化する。**
   - 対象：`ext-neuro.js`、`ext-regions.js`、`ext-snn-core.js`、`ext-conscious.js`。
   - 残り：睡眠との結合精緻化、カフェイン離脱・個人差、SNNと身体状態のさらなる結合。
3. **精神・意識を、身体と脳の結果として再構成する。**
   - 対象：`ext-conscious.js`、`ext-attention.js`、`ext-memory.js`、`ext-learn.js`。
4. **ext-ui.js を 10KB 以下の複数ファイルへ分割する。**
5. **自己モデルとメタ認識（PR #7）**：main との競合解消は ChatGPT に依頼する。
6. **予測と世界モデル・意識へのアクセス課題・初期画面のさらなる整理（タブ整理・日英対応）**。

## わかっている問題
- `ext-ui.js` は 9.4KB で上限に近い。新しい画面は別ファイルに分ける。
- `CHANGELOG.md` が 10KB を超えているため、古い記録を `changelog/` へ移す整理が必要。
- 意識の再現は模擬であり、実際の意識や脳機能を完全に再現するものではない。
- PR #7 は main と競合している（競合解消は ChatGPT に依頼）。
