/* 膀胱・排尿：腎臓で作られた尿を受け入れて蓄え、
   膀胱壁の伸展受容器からの信号が仙髄と橋の排尿中枢、
   大脳皮質の抑制を経て尿意を生み、排尿筋の収縮と
   尿道括約筋の弛緩の協調で排出する過程をモデル化する。
   尿の生成は腎臓（S.kd.uRate）が担当し、ここでは
   膀胱内量・尿意・内圧の目安・排尿筋と括約筋の
   トーン・残尿・排尿の発生だけを出す。蓄尿期は
   交感神経優位で排尿筋が緩み括約筋が締まり、尿意が
   強いほど括約筋が随意に締まる。睡眠中は尿意が
   抑えられる。水分・睡眠・自律神経（S.ans）は
   読むだけ。ほかの状態へは書き込まない。
   出典：Hall・Hall 2021, Guyton and Hall Textbook
   of Medical Physiology 14th ed.（排尿反射、膀胱の
   伸展と内圧、括約筋）；Fowler・Griffiths・
   de Groat 2008, Nat Rev Neurosci 9（排尿の神経
   制御、橋排尿中枢と皮質抑制）。しきい値と係数は
   ゲーム用。簡略化したモデル。診断や助言では
   ありません。
   index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。 */
function blNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;
 return Number.isFinite(n)?clamp(n,lo,hi):def}
function blDefaults(){return{volume:120,capacity:450,
 urge:0,pressure:6,detrusor:0.1,sphincter:0.4,
 residual:15,fillRate:1,voids:0,logDay:0}}
function blRepair(){
 if(!S.bl||typeof S.bl!=='object'||Array.isArray(S.bl))
  S.bl=blDefaults();
 const A=S.bl,D=blDefaults();
 A.volume=blNum(A.volume,D.volume,0,700);
 A.capacity=blNum(A.capacity,D.capacity,250,700);
 A.urge=blNum(A.urge,D.urge,0,100);
 A.pressure=blNum(A.pressure,D.pressure,0,60);
 A.detrusor=blNum(A.detrusor,D.detrusor,0,1);
 A.sphincter=blNum(A.sphincter,D.sphincter,0,1);
 A.residual=blNum(A.residual,D.residual,0,150);
 A.fillRate=blNum(A.fillRate,D.fillRate,0,5);
 A.voids=Math.floor(blNum(A.voids,0,0,1e9));
 A.logDay=Math.floor(blNum(A.logDay,0,0,1e9));
 return A;
}
extReg({name:'bladder',defaults:blDefaults,
step(dt){
 const A=blRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限。dtの単位は分 */
 const asleep=!!S.asleep;
 const hydration=blNum(S.hydration,60,0,100);
 const kd=(S.kd&&typeof S.kd==='object'
  &&!Array.isArray(S.kd))?S.kd:null;
 /* 尿の流入：腎臓の生成速度を読む。未配線時は
    水分状態からの代理で、睡眠中は夜間の尿量低下を
    見込んで弱める。 */
 A.fillRate=kd?blNum(kd.uRate,1,0.05,5)
  :(0.4+0.01*hydration)*(asleep?0.7:1);
 A.volume=clamp(A.volume+A.fillRate*dt,0,700);
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* 尿意：最初の尿意は容量の3分の1付近から生じ、
    容量に近づくほど強まる。睡眠中は皮質・橋の
    制御で抑えられる目安。 */
 const first=A.capacity/3;
 const urgeT=clamp((A.volume-first)
  /(A.capacity-first)*100,0,100)*(asleep?0.35:1);
 A.urge=lag(A.urge,urgeT,15);
 /* 内圧：膀胱のコンプライアンスで蓄尿期は低く保たれ、
    容量を超えると急に上がる目安（cmH2O換算）。 */
 const presT=clamp(5+0.01*A.volume
  +0.09*Math.max(0,A.volume-A.capacity),3,60);
 A.pressure=lag(A.pressure,presT,20);
 /* 蓄尿期の協調：排尿筋は緩み、括約筋は尿意に応じて
    締まる。排尿時は両方が反転する。 */
 A.detrusor=lag(A.detrusor,
  clamp(0.08+0.002*A.urge,0.05,0.35),20);
 A.sphincter=lag(A.sphincter,
  clamp(0.35+0.005*A.urge,0.3,0.9),15);
 if(!asleep&&A.urge>=85&&A.volume>=250){
  A.residual=clamp(8+0.04*A.volume,5,60);
  A.volume=A.residual;
  A.urge=0;A.detrusor=0.85;A.sphincter=0.1;
  A.voids++;
  const day=(typeof dayNo==='function')?dayNo():0;
  if(day!==A.logDay){
   A.logDay=day;
   lg('mind','排尿反射で膀胱の尿を排出しました');
  }
 }
 A.volume=clamp(A.volume,0,700);
 A.urge=clamp(A.urge,0,100);
 A.pressure=clamp(A.pressure,0,60);
 A.detrusor=clamp(A.detrusor,0,1);
 A.sphincter=clamp(A.sphincter,0,1);
},
panel(t){
 if(t!=='physio')return '';
 const A=blRepair();
 const urgeTag=A.urge<30?'尿意は弱い目安'
  :A.urge<65?'尿意が出てきた目安':'尿意が強い目安';
 const cards='<div class="cards">'
  +xcard('膀胱内量',Math.round(A.volume)+' mL','容量の目安 '+Math.round(A.capacity)+' mL')
  +xcard('尿意',Math.round(A.urge)+' / 100',urgeTag)
  +xcard('膀胱内圧',A.pressure.toFixed(1)+' cmH2O','蓄尿期は低く保たれる目安')
  +xcard('尿の流入',A.fillRate.toFixed(2)+' mL/分','腎臓の生成速度の目安')
  +'</div><div class="cards">'
  +xcard('排尿筋トーン',A.detrusor.toFixed(2),'蓄尿期は緩む目安')
  +xcard('尿道括約筋',A.sphincter.toFixed(2),'尿意で締まる目安')
  +xcard('残尿の目安',Math.round(A.residual)+' mL','排尿後に残る量の目安')
  +xcard('排尿の回数',String(A.voids),'排尿反射が起きた回数')
  +'</div>';
 const note='<div class="li sub">膀胱は尿を蓄え、壁の伸展信号が仙髄・橋排尿中枢と大脳皮質の抑制を経て尿意を生み、排尿筋と括約筋の協調で排出します（Hall・Hall 2021；Fowler ほか 2008）。尿の生成は腎臓が担当し、ここでは読み取るだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('膀胱・排尿',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、水分収支や
   睡眠の中断へ配線する場合に使う。blRepair 経由のため
   読み取りでも S.bl の生成・修復という副作用がある。
   いまは表示と記録だけ）。 */
function bladderCmd(){const A=blRepair();
 return{volume:A.volume,capacity:A.capacity,
  urge:A.urge,pressure:A.pressure,
  detrusor:A.detrusor,sphincter:A.sphincter,
  residual:A.residual,fillRate:A.fillRate,
  voids:A.voids}}
