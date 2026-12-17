/* 腸内細菌叢・腸脳軸：小腸で吸収されなかった難消化性炭水化物が
   大腸で嫌気性発酵を受け、短鎖脂肪酸（SCFA、うち酪酸は結腸上皮の
   主要エネルギー源）を生む過程と、粘液層・タイトジャンクションの
   腸管バリア、バリア低下時の微生物由来成分（LPS等）の移行負荷、
   腸から脳幹への迷走神経求心性信号、炎症時のトリプトファンの
   キヌレニン経路への傾倒をモデル化する。消化・主要栄養吸収は
   既存の代謝系、全身炎症は免疫系、コルチゾールは内分泌系が担当し、
   ここでは既存状態を読んで換算だけを行い、ほかの状態へ書き込ま
   ない。腸管で作られるセロトニンは血液脳関門を通らないため、
   脳へ直接供給する実装はせず、迷走神経信号とトリプトファン配分
   という物理的経路だけを出力する（gutCmd）。
   出典：Cummings ほか 1987, Gut（大腸SCFA濃度と酢酸:プロピオン酸:
   酪酸≒60:20:20）；Koh ほか 2016, Cell（食物繊維発酵と酪酸による
   バリア維持、繊維欠乏時の粘液分解）；Cryan ほか 2019, Physiol
   Rev（腸脳軸・迷走神経・LPS移行・キヌレニン傾倒・睡眠との双方向
   関係）。係数・しきい値はゲーム用。簡略化したモデル。診断や
   助言ではありません。index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。S.age は現行 main に無いため
   加齢項は既定30歳で無効のまま将来用に残す。S.fiberDay の契約は
   「その日の累計」ではなく日量（g/日）のレートで、無ければ
   20g/日を仮置きしパネルにもその旨を表示する。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する */
function gutNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function gutDefaults(){return{fiber:15,div:3.6,scfa:85,buty:17,barrier:85,lps:0.15,vagal:60,trp:10,logDay:0}}
function gutRepair(){
 if(!S.gut||typeof S.gut!=='object'||Array.isArray(S.gut))S.gut=gutDefaults();
 const G=S.gut,D=gutDefaults();
 G.fiber=gutNum(G.fiber,D.fiber,0,80);
 G.div=gutNum(G.div,D.div,1,5);
 G.scfa=gutNum(G.scfa,D.scfa,10,160);
 G.buty=gutNum(G.buty,D.buty,1.5,40);
 G.barrier=gutNum(G.barrier,D.barrier,0,100);
 G.lps=gutNum(G.lps,D.lps,0,10);
 G.vagal=gutNum(G.vagal,D.vagal,0,100);
 G.trp=gutNum(G.trp,D.trp,0,80);
 G.logDay=Math.floor(gutNum(G.logDay,0,0,1e9));
 return G;
}
extReg({name:'gut',defaults:gutDefaults,
step(dt){
 const G=gutRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 /* 大dtでも発酵量が古い繊維残量に張り付かないよう1日刻みで回す */
 let remain=dt/1440;
 while(remain>0){
 const d=Math.min(1,remain),h=d*24;remain-=d;
 const pressure=gutNum(S.sleepPressure,30,0,100);
 const stress=gutNum(S.stress,25,0,100);
 const cortisol=gutNum(S.cortisol,40,0,100);
 const age=gutNum(S.age,30,0,120);
 /* 食物繊維の流入：食事側が日量を出すようになれば S.fiberDay を
    読み、無ければ成人の定常目安 20g/日 を仮置きする */
 const intake=gutNum(S.fiberDay,20,0,80);
 /* 発酵消費：多様性が高いほど分解効率が上がる */
 const divF=clamp(G.div/3.6,0.5,1.3);
 const ferment=G.fiber*1.2*divF; /* g/日 相当 */
 G.fiber=clamp(G.fiber+(intake-ferment)*d,0,80);
 /* SCFA：発酵量に比例して産生され、吸収・排出で平衡する。
    酪酸は総量の約2割へ緩やかに追随する */
 const scfaT=clamp(20+ferment*3.2,10,160);
 G.scfa+=(scfaT-G.scfa)*(1-Math.exp(-d/0.5));
 G.buty+=(clamp(G.scfa*0.2,1.5,40)-G.buty)*(1-Math.exp(-d/1));
 /* 多様性：発酵基質が保たれると緩やかに回復し、基質枯渇・睡眠
    不足・加齢で上限が下がる（日単位の遅い変化） */
 const divT=clamp(3.6-0.15+0.35*clamp((G.fiber-10)/10,-1,1)
  -0.008*Math.max(0,pressure-50)
  -0.015*Math.max(0,age-65),1,5);
 G.div+=(divT-G.div)*(1-Math.exp(-d/14));
 /* バリア：酪酸が足りれば修復し、持続ストレス・高コルチゾール・
    基質枯渇時の粘液分解で緻密さが下がる */
 const barrierT=clamp(90-Math.max(0,12-G.buty)*2
  -0.25*Math.max(0,stress-55)-0.2*Math.max(0,cortisol-65)
  -15*clamp((3-G.fiber)/3,0,1)-0.15*Math.max(0,age-65),5,100);
 G.barrier+=(barrierT-G.barrier)*(1-Math.exp(-d/2));
 /* LPS移行負荷：バリアが下がるほど指数的に増え、多様性低下で増幅 */
 const lpsT=clamp(0.1+Math.pow((100-G.barrier)/100,2)*8*(3.6/G.div),0,10);
 G.lps+=(lpsT-G.lps)*(1-Math.exp(-d/0.5));
 /* 迷走神経求心性信号：SCFAとバリア健全性で高まり、LPS負荷で鈍る */
 const vagalT=clamp(35+G.scfa*0.25+G.barrier*0.2-G.lps*6,5,100);
 G.vagal+=(vagalT-G.vagal)*(1-Math.exp(-h/6));
 /* トリプトファン傾倒：腸由来炎症負荷が高いほどキヌレニン経路へ
    流れ、中枢への供給効率の目安が下がる */
 const trpT=clamp(10+G.lps*9+0.1*Math.max(0,stress-60),0,80);
 G.trp+=(trpT-G.trp)*(1-Math.exp(-d/1));
 }
 gutRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:G.logDay;
 if(G.barrier<50&&G.logDay!==day&&typeof lg==='function'){
  G.logDay=day;
  lg('warn','腸管バリアの緻密さの目安が下がっています（微生物由来成分の通過負荷が増える状態です）');
 }
},
panel(t){
 if(t!=='physio')return '';
 const G=gutRepair();
 const cards='<div class="cards">'
  +xcard('発酵基質（繊維残量）',G.fiber.toFixed(1)+' g','大腸に残る難消化性炭水化物の目安')
  +xcard('細菌叢の多様性',G.div.toFixed(1)+' / 5.0','菌種構成の豊かさと安定性の目安')
  +xcard('短鎖脂肪酸（総量）',Math.round(G.scfa)+' mM','大腸発酵で生まれる代謝産物の総量')
  +xcard('うち酪酸',Math.round(G.buty)+' mM','結腸上皮の主要エネルギー源')
  +xcard('腸管バリアの緻密さ',Math.round(G.barrier)+' %','粘液層とタイトジャンクションの目安')
  +xcard('微生物由来の炎症負荷',G.lps.toFixed(2),'バリア低下時のLPS移行の目安（相対単位）')
  +xcard('腸→脳 迷走神経信号',Math.round(G.vagal)+' %','腸から脳幹への求心性シグナルの目安')
  +xcard('トリプトファン傾倒',Math.round(G.trp)+' %','キヌレニン経路へ流れる割合の目安')
  +'</div>';
 const note='<div class="li sub">'+(Number.isFinite(S.fiberDay)?'':'食物繊維の流入は食事側の記録が無いため20g/日を仮置きしています。')+'大腸の発酵で生まれる短鎖脂肪酸のうち酪酸は結腸上皮の主要エネルギー源で、バリア維持に寄与します（Koh ほか 2016）。腸管のセロトニンは血液脳関門を通らないため、脳への経路は迷走神経信号とトリプトファン配分として表します（Cryan ほか 2019）。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('腸内細菌叢・腸脳軸',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、免疫・自律神経・
   モノアミン系への配線に使う。配線時は stress がバリア経由と
   trp 直接項で二重に入らないよう一方へ寄せること）。gutRepair
   経由のため読み取りでも S.gut の生成・修復という副作用がある。
   いまは表示と記録だけ。 */
function gutCmd(){const G=gutRepair();
 return{fiber:G.fiber,div:G.div,scfa:G.scfa,buty:G.buty,
  barrier:G.barrier,lps:G.lps,vagal:G.vagal,trp:G.trp}}
