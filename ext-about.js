/* 「データについて」タブ：ゲームの数値の出典と、簡略化した点（SOURCES.md を短くしたもの。出典を足したら両方に書く）。
   v 確認済み（出典のページで数値や文を確かめた）／p 一部のみ確認／i 考え方のみ／g ゲーム用（この作品の調整。研究の値ではない）／u 整理中 */
const AB_ST={v:['確認済み','#2a9d8f'],p:['一部のみ確認','#ffd166'],i:['考え方のみ','#4cc9f0'],g:['ゲーム用','#f4a261'],u:['整理中','#8a96a3']};
const AB=[
['睡眠',[
 ['眠気は「睡眠圧」で決まる。起きていると飽和しながら増え、眠ると指数的に減る（時定数 18.2 時間・4.2 時間、閾値 0.60／0.17、体内時計の振幅 0.10）','Daan, Beersma & Borbély 1984 Am J Physiol 246:R161／Beersma 1998 Sleep Med Rev 2:31','v'],
 ['深い睡眠は起きていた時間で決まり、夜の後半ほど短い','Borbély 2022 J Sleep Res 31:e13598','v'],
 ['レム睡眠は深部体温の最低の少しあとに最大になる','Dijk & Czeisler 1995 J Neurosci 15:3526（長さの式はゲーム用）','v'],
 ['睡眠段階の割合と、周期が 90〜110 分であること','StatPearls "Physiology, Sleep Stages"（周期 95 分と各段階の長さの式はゲーム用）','v'],
 ['成人は 7 時間以上の睡眠が望ましい','Watson ほか 2015 Sleep 38:843','v'],
 ['就寝 6 時間前のカフェイン 400mg でも、睡眠は 1 時間以上減る','Drake ほか 2013 J Clin Sleep Med 9:1195（乱れの係数はゲーム用）','v'],
 ['睡眠の質の式（長さ・深い睡眠・レム・効率の重み）','この作品の調整','g']]],
['暮らしのバランス',[
 ['家賃・毎日の生活費・資金への不安','実際の家計の値ではありません','g'],
 ['同じ行動をくり返すと効果が小さくなる（快楽順応）','Frederick & Loewenstein 1999 の考え方（係数はゲーム用）','i'],
 ['背景ストレスの下限','この作品の調整','g']]],
['脳と意識',[
 ['作業記憶の容量は約 4 項目（3〜5）','Cowan 2001 Behav Brain Sci 24:87','v'],
 ['意識は覚醒と気づきの 2 成分で考えられ、多次元で見る立場もある','Laureys 2005 Trends Cogn Sci 9／Bayne ほか 2016 Trends Cogn Sci 20:405','v'],
 ['報告できる内容は、脳全体で共有される「点火」で決まる','Dehaene & Changeux 2011 Neuron 70:200','v'],
 ['前頭前野と帯状回が扁桃体の反応を調節する','Ochsner & Gross 2005 Trends Cogn Sci 9:242','v'],
 ['睡眠不足で扁桃体の反応が 60% 以上強まる','Yoo ほか 2007 Curr Biol 17:R877（報道発表で確認。論文本体は未確認。係数はゲーム用）','p'],
 ['帯状回は葛藤の発生に反応する','Botvinick ほか 2001 Psychol Rev 108:624','v'],
 ['扁桃体は感情の強い記憶の獲得と保持にかかわる','McGaugh 2004 Annu Rev Neurosci 27:1','v'],
 ['徐波睡眠中に、海馬に依存する記憶が再活性化される','Diekelmann & Born 2010 Nat Rev Neurosci 11:114','v'],
 ['覚醒系は視床と大脳皮質を活性化し、視床下部のスイッチが睡眠中に止める','Saper ほか 2005 Nature 437:1257','v'],
 ['意識の 4 指標・領域の活動の式・脳シミュを 3 割混ぜること','この作品の簡略化したモデル','g']]],
['学習と恐怖',[
 ['結果と期待の差（予測誤差）で期待を更新する。ドーパミンが予測誤差を表す','Rescorla & Wagner 1972／Schultz, Dayan & Montague 1997 Science 275:1593（係数はゲーム用）','v'],
 ['嫌な結果が手がかりと結びつく恐怖条件づけ。扁桃体が必須','LeDoux 2000 Annu Rev Neurosci 23:155','v'],
 ['消去は記憶を消さず、新しい抑制の学習。時間や嫌な経験で恐怖が戻る','Quirk & Mueller 2008 Neuropsychopharmacology 33:56','v'],
 ['安心の学習の薄れる速さ、避けると消去が進まないこと、行動の点数への足し引き','この作品の簡略化したモデル（避けることの効果は未確認）','g']]],
['脳シミュ（SNN）',[
 ['神経細胞の式 v′ = 0.04v² + 5v + 140 − u + I、u′ = a(bv − u)、発火したら v ← c・u ← u + d','Izhikevich 2003 IEEE Trans Neural Netw 14:1569','v'],
 ['興奮性は a = 0.02・b = 0.2・c = −65・d = 8、抑制性は a = 0.1・b = 0.2・c = −65・d = 2','Izhikevich 2003（同上、Fig. 2）','v'],
 ['300 個・興奮性 8 割／抑制性 2 割、領域間の結合・ノイズ・0.5 ms × 2 の積分','この作品の簡略化したモデル','g']]],
['整理中',[
 ['注意の容量・注意転換コスト・割り込み（試験モデル）','Dehaene & Changeux 2011／Baddeley 2012（数値の確認は未了）','u'],
 ['体温・血圧・ホルモンの日内変動・血糖・神経伝達物質・脳波・感情・記憶','出典を整理中','u']]]
];
let AB_H=null;
function abHTML(){
 const n={};let ps='';
 for(const g of AB){let r='';for(const x of g[1]){const s=AB_ST[x[2]];n[x[2]]=(n[x[2]]||0)+1;r+='<div class="li"><span class="wm" style="margin:0 6px 0 0;padding:1px 8px;background:'+s[1]+';color:#07131a">'+s[0]+'</span>'+x[0]+'<div class="sub">'+x[1]+'</div></div>'}ps+=xpanel(g[0],r)}
 const cards='<div class="cards">'+Object.keys(AB_ST).map(k=>xcard(AB_ST[k][0],n[k]||0,'')).join('')+'</div>';
 const note=xpanel('このタブについて','<div class="li sub">このゲームの数値と動きは、人の体と心を大きく簡略化した模擬です。出典の論文やページで数値や文を確かめたものを「確認済み」、この作品の調整で研究の値ではないものを「ゲーム用」としています。診断や助言ではありません。リポジトリの SOURCES.md に、くわしい一覧があります。</div>');
 return note+cards+'<div class="cols">'+ps+'</div>';
}
EXT_TABS.push(['about','データについて']);
if(typeof document!=='undefined'&&document.createElement&&document.body){const d=document.createElement('div');d.id='tab_about';d.className='tab';d.style.display='none';document.body.appendChild(d)}
extReg({name:'ab',render(){if(EXT.tab==='about'){if(!AB_H)AB_H=abHTML();setHTML('tab_about',AB_H)}}});
