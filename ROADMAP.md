# ROADMAP

## 現状
- ブラウザで動く Human Mind-Body Simulator v0.5 の基本構成がある。
- 体・脳・意識・社会・世界などを扱う拡張モジュールと、UI・可視化が分かれている。
- 外部ライブラリ・画像・通信は使わない方針。
- 体・脳・意識の数値は模擬値であり、医学的な値ではない。
- 開発の中心方向は、脳の仕組みをできるだけ詳しく再現し、意識の再現に近づけること。

## 終わったこと
- リポジトリの主要ファイル構成と、index.html のスクリプト読み込み順序を確認した。
- engine.js の状態初期化、時間・睡眠・気分・実績・日次まとめの基本構造を確認した。
- engine-sim.js の 5 分単位の step、睡眠・覚醒処理、ホルモン風指標、気分・ストレス・不安・意欲、ランダムイベントを確認した。
- セーブキーが hmbs_v3 であることを確認した。
- PR #3（マージ済み）により、GitHub Actions の Playwright 検査を導入した。
- GitHub Actions が、push のたびに 14日分の自動実行、全タブ表示、コンソールエラー、現在のセーブと古いセーブの読み込み、外部通信がないことを確認する。
- ファイル読み取りは、各機能追加・改善の作業内で必要な範囲で行う。
- ext-snn.js を、計算部の ext-snn-core.js と UI部の ext-snn.js に分割し、index.html の読み込み順を更新した。既存の動作は変えていない。

## 次にやること
1. 脳領域間の接続を状態に応じて可塑化し、学習・習慣・疲労を脳シミュに反映する。
   - 対象：ext-snn-core.js、ext-neuro.js、ext-memory.js、必要なら新規ファイル。
   - 内容：使用頻度・報酬・疲労に応じて接続の強さを変え、脳活動マップと行動へ反映する。
   - 出典：W. Gerstner, W. M. Kistler, R. Naud, L. Paninski, *Neuronal Dynamics* (2014)；G.-q. Bi, M.-m. Poo, “Synaptic modification by correlated activity” (2001)。

2. 脳領域モデルを役割別に整理し、前頭前野・帯状回・扁桃体・海馬・視床の模擬役割を追加する。
   - 対象：ext-neuro.js、ext-conscious.js、ext-ui.js、必要なら新規ファイル。
   - 内容：各領域の活動・接続・役割を模擬し、脳活動マップへ反映する。
   - 出典：E. R. Kandel et al., *Principles of Neural Science* (2021)。

3. 注意と作業記憶を追加し、複数の情報が競合するときの選択と保持を模擬する。
   - 対象：ext-conscious.js、ext-neuro.js、ext-actions.js、ui.js。
   - 内容：注意の容量、作業記憶、注意転換、割り込みによる性能低下を追加する。
   - 出典：S. Dehaene, J.-P. Changeux, “Experimental and theoretical approaches to conscious processing” (2011)；A. Baddeley, “Working memory” (2012)。

4. 意識の状態を、覚醒・注意・自己モデル・報告可能性に分けて評価できるようにする。
   - 対象：ext-conscious.js、ext-neuro.js、ext-data.js、ext-ui.js。
   - 内容：意識レベルを単一値ではなく複数指標で表し、状態診断とログに反映する。
   - 出典：S. Dehaene, J.-P. Changeux (2011)；A. K. Seth, *Being You* (2021)。

5. 報酬予測誤差と恐怖条件づけを追加し、行動選択・感情・記憶をつなげる。
   - 対象：ext-actions.js、ext-memory.js、ext-neuro.js、ext-conscious.js。
   - 内容：予測と結果の差から学習し、恐怖・安心・報酬の記憶を形成する。
   - 出典：W. Schultz, P. Dayan, P. R. Montague, “A neural substrate of prediction and reward” (1997)；J. E. LeDoux, *The Emotional Brain* (1996)。

6. 睡眠と概日リズムを詳しくし、REM・深い睡眠・睡眠圧・記憶固定の関係を強化する。
   - 対象：engine-sim.js、ext-physio.js、ext-memory.js、ext-ui.js。
   - 内容：睡眠段階、睡眠圧、概日リズム、記憶の安定化を連動させる。
   - 出典：A. A. Borbély, “A two process model of sleep regulation” (1982)；M. P. Walker, *Why We Sleep* (2017)。

7. 自己モデルとメタ認識を追加し、自分の状態や判断の確からしさを評価できるようにする。
   - 対象：ext-conscious.js、ext-memory.js、ext-actions.js、ext-ui.js。
   - 内容：自己状態の推定、自信、誤りの検出、内省ログを追加する。
   - 出典：S. M. Fleming, N. D. Lau, “How to measure metacognition” (2014)。

8. 予測と世界モデルを追加し、身体状態・外界・他者の予測誤差を意識や感情へ反映する。
   - 対象：ext-world.js、ext-conscious.js、ext-neuro.js、ext-actions.js。
   - 内容：予測、予測誤差、驚き、学習、注意の優先度を追加する。
   - 出典：K. Friston, “The free-energy principle: a unified brain theory?” (2010)。

9. 社会的意識を強化し、他者の意図・感情・信頼を推定して行動へ反映する。
   - 対象：ext-social.js、ext-conscious.js、ext-memory.js、engine-dialogue.js。
   - 内容：心の理論、共感、信頼、社会的評価、会話による関係変化を追加する。
   - 出典：C. D. Frith, U. Frith, “The social brain” (2007)。

10. 意識へのアクセスを検証する課題を追加し、注意競合・気づき・報告の遅れを模擬する。
   - 対象：ext-conscious.js、ext-actions.js、ext-data.js、ext-ui.js。
   - 内容：気づいた内容、報告できた内容、注意競合、気づきの遅れを記録・可視化する。
   - 出典：S. Dehaene, J.-P. Changeux (2011)；B. J. Baars, *A Cognitive Theory of Consciousness* (1988)。

## わかっている問題
- README.md が空で、利用者向けの説明がない。
- 各模擬数値の出典が、実装とともに ROADMAP へ記録される必要がある。
- 意識の再現は模擬であり、実際の意識や脳機能を完全に再現するものではない。
