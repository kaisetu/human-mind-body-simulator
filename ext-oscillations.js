/* 脳波・神経振動（視床―皮質ループのリズム）：大脳皮質と視床が生み出す
   巨視的な電気的リズムを、δ・θ・α・β・γ帯域の相対パワー、大域的な
   同期度、睡眠紡錘波の出現目安としてモデル化する。睡眠段階・睡眠圧の
   判定は睡眠系、覚醒トーンは脳幹・覚醒系、注意資源は注意系が担当する
   ため、ここでは上流の生理状態を「リズムの表現層」に換算するだけで、
   ほかのモジュールの状態へは書き込まない（表示と記録だけ。配線は将来、
   係数を調整して別PRで）。
   出典：Buzsáki 2006, Rhythms of the Brain（帯域と神経集団同期の枠組み）；
   Steriade・McCormick・Sejnowski 1993, Science（視床皮質細胞は覚醒時の
   トニック発火と睡眠時のバースト発火を切り替え、紡錘波・徐波を生む）；
   Iber ほか 2007, AASM Manual（N2の睡眠紡錘波、N3の徐波活動、覚醒時の
   α波などの判定基準）；Kandel ほか編 Principles of Neural Science
   第6版 2021（注意集中に伴うα抑制＝事象関連脱同期、徐波活動量は
   睡眠圧の指標になる）；Klimesch 1999, Brain Research Reviews（α波は
   安静覚醒で優勢になり、課題・注意で減衰する）。
   係数・しきい値・時間圧縮はゲーム用。簡略化したモデル。診断や助言では
   ありません。index.html への読み込みと CHANGELOG／出典記録は統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復し、
   5帯域の合計を100%へ正規化する。 */
function oscNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function oscDefaults(){return{delta:10,theta:15,alpha:40,beta:28,gamma:7,sync:35,spindle:0,logDay:0}}
function oscRepair(){
 if(!S.osc||typeof S.osc!=='object'||Array.isArray(S.osc))S.osc=oscDefaults();
 const Y=S.osc,D=oscDefaults();
 for(const k of['delta','theta','alpha','beta','gamma'])Y[k]=oscNum(Y[k],D[k],0,100);
 const sum=Y.delta+Y.theta+Y.alpha+Y.beta+Y.gamma;
 if(sum<=0){Object.assign(Y,{delta:D.delta,theta:D.theta,alpha:D.alpha,beta:D.beta,gamma:D.gamma})}
 else for(const k of['delta','theta','alpha','beta','gamma'])Y[k]*=100/sum;
 Y.sync=oscNum(Y.sync,D.sync,0,100);Y.spindle=oscNum(Y.spindle,0,0,100);
 Y.logDay=oscNum(Y.logDay,0,0,1e9);
 return Y;
}
/* 優位周波数の目安（Hz）：各帯域の中心周波数で加重した重心。 */
function oscPeakHz(){
 const Y=oscRepair();
 return (2*Y.delta+6*Y.theta+10.5*Y.alpha+20*Y.beta+45*Y.gamma)/100;
}
extReg({name:'osc',defaults:oscDefaults,
step(dt){
 const Y=oscRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60;
 const asleep=!!S.asleep;
 const pressure=oscNum(S.sleepPressure,30,0,100),arousal=oscNum(S.arousal,50,0,100);
 const focus=oscNum(S.focus,50,0,100),stress=oscNum(S.stress,25,0,100);
 const caffeine=oscNum(S.caffeine,0,0,1000),glucose=oscNum(S.glucose,90,40,250);
 /* 帯域の目標配分。上流の状態から決め、合計100へ正規化してから近づける */
 let t;
 if(asleep){
  /* 徐波活動（δ）は睡眠圧が高いほど大きく、圧の解消とともに減る。
     紡錘波は圧が中程度（N2らしい眠り）で最も出やすい山型にする */
  t={delta:25+0.55*pressure,theta:22,alpha:6,beta:7,gamma:2};
  const bell=Math.exp(-Math.pow((pressure-55)/28,2));
  Y.spindle+=(85*bell-Y.spindle)*(1-Math.exp(-h/1.5));
 }else{
  /* 安静覚醒はα優勢。注意集中でαが抑制されβ・γへ移り（ERD）、
     睡眠圧が高いとうとうとθが混入する。カフェインはα・θを少し抑え
     βを上げるが頭打ち。低血糖・強いストレスでは徐波側へ傾く */
  const caf=Math.min(1,caffeine/200);
  t={delta:8+0.25*Math.max(0,80-glucose),
     theta:12+0.55*Math.max(0,pressure-55)-4*caf,
     alpha:42-0.35*Math.max(0,focus-40)-8*caf-0.25*Math.max(0,pressure-60),
     beta:24+0.3*Math.max(0,focus-40)+0.2*Math.max(0,arousal-50)
      +0.25*Math.max(0,stress-60)+6*caf,
     gamma:5+0.12*Math.max(0,focus-50)};
  Y.spindle+=(0-Y.spindle)*(1-Math.exp(-h/0.5));
 }
 const sum=t.delta+t.theta+t.alpha+t.beta+t.gamma;
 const k=1-Math.exp(-h/(asleep?1:0.5));
 for(const key of['delta','theta','alpha','beta','gamma'])
  Y[key]+=(100*t[key]/sum-Y[key])*k;
 oscRepair(); /* 合計100%を保つ */
 /* 大域同期：深い睡眠と安静αで高く、集中した覚醒（脱同期）で低い */
 const syncT=asleep?clamp(45+0.5*pressure,5,100)
  :clamp(20+0.7*Y.alpha-0.3*Math.max(0,focus-50),5,100);
 Y.sync+=(syncT-Y.sync)*(1-Math.exp(-h/1));
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:Y.logDay;
 if(!asleep&&Y.theta>30&&Y.logDay!==d&&typeof lg==='function'){
  Y.logDay=d;
  lg('warn','覚醒中でもθ波の混入が多く、眠気が強い状態の目安です（睡眠圧の影響です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const Y=oscRepair();
 const cards='<div class="cards">'
  +xcard('δ波（0.5〜4Hz）',Math.round(Y.delta)+'%','深い眠りの徐波活動')
  +xcard('θ波（4〜8Hz）',Math.round(Y.theta)+'%','まどろみ・眠気の混入')
  +xcard('α波（8〜13Hz）',Math.round(Y.alpha)+'%','安静覚醒で優勢、集中で抑制')
  +xcard('β波（13〜30Hz）',Math.round(Y.beta)+'%','能動的な思考・覚醒維持')
  +xcard('γ波（30Hz〜）',Math.round(Y.gamma)+'%','情報統合の局所活動')
  +xcard('優位周波数の目安',oscPeakHz().toFixed(1)+' Hz','同期度 '+Math.round(Y.sync)+'／紡錘波 '+Math.round(Y.spindle))
  +'</div>';
 const note='<div class="li sub">脳波は視床と大脳皮質のループが生む神経集団のリズムで、覚醒時は速く脱同期した波、深い眠りでは大きく同期した徐波が優勢になります（Steriade ほか 1993；Buzsáki 2006）。注意を集中するとα波が抑制されてβ・γへ移り、睡眠圧が高いと覚醒中でもθ波が混入します。睡眠段階や覚醒そのものの判定は睡眠・覚醒のパネルが担当し、ここではリズムへの換算だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('脳波・神経振動（帯域パワーと同期）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、集中のしやすさ・皮質代謝需要
   への配線に使う）。いまは表示と記録だけ。 */
function oscWaves(){const Y=oscRepair();return{delta:Y.delta,theta:Y.theta,alpha:Y.alpha,beta:Y.beta,gamma:Y.gamma,sync:Y.sync,spindle:Y.spindle,peakHz:oscPeakHz()}}
