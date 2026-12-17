/* 情動・扁桃体：基底外側核（BLA）の脅威・報酬評価、中心核（CeA）の
   情動覚醒出力、腹内側前頭前野（vmPFC）のトップダウン抑制（ブレーキ）、
   警戒・報酬の連合学習（痕跡）と消去を「評価回路の駆動目安」として
   モデル化する。入力は身体内部状態と感覚入力（痛み・急な刺激・空腹・
   低血糖・睡眠圧・ストレス・コルチゾール・カフェイン）のみで、社会・
   対人刺激は扱わない。神経伝達物質濃度、自律神経・HPA軸の実働、注意
   配分は既存モジュールが担当するため、ここでは既存状態を読んで評価値
   への換算だけを行い、ほかのモジュールの状態へは書き込まない
   （二重計上を避ける）。
   出典：Kandel ほか編 2021, Principles of Neural Science 第6版（扁桃体
   の機能分担）；Phelps・LeDoux 2005, Neuron（恐怖条件づけと消去）；
   Yoo ほか 2007, Current Biology（睡眠不足で前頭前野と扁桃体の結合が
   弱まり反応が約60%亢進）；Roozendaal ほか 2009, Nature Reviews
   Neuroscience（ストレスと情動記憶の固定化）；Janak・Tye 2015, Nature
   （報酬価への関与）。係数・しきい値・時間圧縮はゲーム用。簡略化した
   モデル。診断や助言ではありません。index.html への読み込みは
   index.html への読み込みと CHANGELOG／出典記録は統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する。 */
function amygNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function amygDefaults(){return{arousal:20,threat:10,reward:50,brake:75,fear:5,rewardTrace:10,load:10,logDay:0}}
function amygRepair(){
 if(!S.amyg||typeof S.amyg!=='object'||Array.isArray(S.amyg))S.amyg=amygDefaults();
 const A=S.amyg,D=amygDefaults();
 for(const k of['arousal','threat','reward','brake','fear','rewardTrace','load'])
  A[k]=amygNum(A[k],D[k],0,100);
 A.logDay=amygNum(A.logDay,0,0,1e9);
 return A;
}
extReg({name:'amygdala',defaults:amygDefaults,
step(dt){
 const A=amygRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,asleep=!!S.asleep;
 const pressure=amygNum(S.sleepPressure,30,0,100),stress=amygNum(S.stress,25,0,100);
 const hunger=amygNum(S.hunger,20,0,100),glucose=amygNum(S.glucose,90,40,300);
 const cortisol=amygNum(S.cortisol,40,0,100),caffeine=amygNum(S.caffeine,0,0,1000);
 const ph=(S.ph&&typeof S.ph==='object')?S.ph:null;
 const pw=(S.pw&&typeof S.pw==='object')?S.pw:null;
 const pain=ph?amygNum(ph.pain,0,0,100):0;
 const surprise=pw?amygNum(pw.surprise,0,0,100):0;
 const infl=ph?amygNum(ph.inflam,5,0,100):5;
 /* 前頭前野ブレーキ：睡眠圧・持続負荷・高コルチゾールで下がり、睡眠で回復 */
 const brakeT=clamp(82-0.45*Math.max(0,pressure-40)-0.25*A.load
  -0.2*Math.max(0,cortisol-65)+(asleep?10:0),5,95);
 A.brake+=(brakeT-A.brake)*(1-Math.exp(-h/2));
 /* 脅威評価：痛み・急な刺激・代謝ストレス・炎症を、ブレーキで割り引いて受ける。
    警戒痕跡は基礎値を底上げし、過剰カフェインは過敏化として加わる */
 const raw=0.6*pain+0.35*surprise+0.15*Math.max(0,hunger-60)
  +0.5*Math.max(0,80-glucose)+0.2*Math.max(0,infl-40)
  +0.25*Math.max(0,caffeine-300)/4+0.3*A.fear+0.15*stress;
 const threatT=clamp(raw*(1-0.55*A.brake/100),0,100);
 A.threat+=(threatT-A.threat)*(1-Math.exp(-h/0.25));
 /* 報酬感度：適度な空腹で上がり、持続負荷と極端な消耗で鈍る */
 const rewardT=clamp(50+0.2*Math.min(Math.max(0,hunger-30),40)
  -0.35*Math.max(0,A.load-50)-0.3*Math.max(0,hunger-90)
  -0.2*Math.max(0,pressure-75),5,95);
 A.reward+=(rewardT-A.reward)*(1-Math.exp(-h/3));
 /* 情動覚醒（CeA出力）：脅威側を重く、報酬の顕著さも一部受ける */
 const arousalT=clamp(0.75*A.threat+0.15*A.rewardTrace*A.reward/100
  +0.1*stress-(asleep?15:0),0,100);
 A.arousal+=(arousalT-A.arousal)*(1-Math.exp(-h/0.5));
 /* 連合学習：強い脅威・痛みで警戒痕跡が刻まれ（コルチゾール中高域で増強）、
    安全かつブレーキが高いときだけ消去としてゆっくり減る */
 const fix=1+0.5*Math.min(1,Math.max(0,cortisol-40)/40);
 if(A.threat>55)A.fear=clamp(A.fear+fix*(A.threat-55)*0.02*h,0,100);
 else if(A.threat<15&&A.brake>50)A.fear=clamp(A.fear*Math.exp(-h/72),0,100);
 /* 充足（血糖回復・空腹解消の局面）で報酬痕跡が刻まれ、緩やかに薄れる */
 if(glucose>=85&&hunger<40&&A.reward>45)
  A.rewardTrace=clamp(A.rewardTrace+(A.reward-45)*0.01*h,0,100);
 A.rewardTrace=clamp(A.rewardTrace*Math.exp(-h/240),0,100);
 /* 情動負荷：高覚醒・高脅威の持続を緩やかに蓄積する */
 const loadT=clamp(0.6*Math.max(0,A.arousal-45)+0.5*Math.max(0,A.threat-45)
  +0.2*Math.max(0,pressure-70),0,100);
 A.load+=(loadT-A.load)*(1-Math.exp(-h/12));
 amygRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:A.logDay;
 if(A.threat>=70&&A.logDay!==d&&typeof lg==='function'){
  A.logDay=d;
  lg('warn','扁桃体の警戒評価の目安が高まっています（痛み・急な刺激・負荷への評価反応）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const A=amygRepair();
 const cards='<div class="cards">'
  +xcard('情動覚醒',Math.round(A.arousal)+' %','中心核から自律・内分泌系への駆動の目安')
  +xcard('警戒・脅威評価',Math.round(A.threat)+' %','痛み・急な刺激・代謝ストレスへの評価')
  +xcard('報酬感度',Math.round(A.reward)+' %','栄養や快適さへの反応の受け取りやすさ')
  +xcard('前頭前野ブレーキ',Math.round(A.brake)+' %','過剰な警戒を抑えるトップダウン調整')
  +xcard('警戒痕跡',Math.round(A.fear)+' %','強い痛み・脅威と結びついた反応傾向')
  +xcard('報酬痕跡',Math.round(A.rewardTrace)+' %','充足と結びついた接近傾向')
  +xcard('情動負荷',Math.round(A.load)+' %','高覚醒・高警戒の持続の蓄積目安')
  +'</div>';
 const note='<div class="li sub">扁桃体は基底外側核で感覚・身体内部の信号を評価し、中心核から自律神経・内分泌系へ駆動を送ります。前頭前野のブレーキは睡眠不足で弱まり、同じ刺激でも警戒評価が高まります（Yoo ほか 2007；Phelps・LeDoux 2005）。伝達物質濃度や自律・ホルモンの実働は各モジュールが担当し、ここでは評価値への換算だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('情動・扁桃体（評価回路）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、視床下部のCRH入力や注意の
   脅威サリエンスへの配線に使う）。いまは表示と記録だけ。 */
function amygCmd(){const A=amygRepair();return{arousal:A.arousal,threat:A.threat,reward:A.reward,brake:A.brake,fear:A.fear,rewardTrace:A.rewardTrace,load:A.load}}
