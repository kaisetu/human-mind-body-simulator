/* 大腸・排便：小腸からの残渣を受け入れ、水分・電解質を
   吸収しながら蠕動と大転送運動（胃結腸反射で食後に
   強まる）で直腸へ送り、直腸壁の伸展が便意を生み、
   内・外肛門括約筋の協調で排便する過程をモデル化する。
   消化・吸収の本体は消化器系が担当し、ここでは大腸
   内容量・水分率・便性状の目安・直腸充填・便意・
   括約筋トーン・蠕動の目安と排便の発生だけを出す。
   脱水・滞留で水分が抜けて硬くなり、炎症・強い
   ストレスで蠕動が乱れて水分率が上がる。睡眠中は
   大転送と便意が抑えられる。運動・ストレス・水分・
   睡眠・自律神経（S.ans）・免疫（S.imm.pyro）は
   読むだけ。ほかの状態へは書き込まない。
   出典：Hall・Hall 2021, Guyton and Hall Textbook
   of Medical Physiology 14th ed.（大腸の水分吸収、
   大転送運動と胃結腸反射、排便反射と括約筋）；
   Lewis・Heaton 1997, Scand J Gastroenterol 32
   （ブリストル便性状スケール）。しきい値と係数は
   ゲーム用。簡略化したモデル。診断や助言では
   ありません。
   index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。 */
function coNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;
 return Number.isFinite(n)?clamp(n,lo,hi):def}
function coDefaults(){return{content:150,water:75,
 bristol:4,rectal:0,urge:0,motility:0.4,ias:0.9,
 eas:0.3,defecations:0,logDay:0}}
function coRepair(){
 if(!S.co||typeof S.co!=='object'||Array.isArray(S.co))
  S.co=coDefaults();
 const A=S.co,D=coDefaults();
 A.content=coNum(A.content,D.content,0,600);
 A.water=coNum(A.water,D.water,50,92);
 A.bristol=coNum(A.bristol,D.bristol,1,7);
 A.rectal=coNum(A.rectal,D.rectal,0,250);
 A.urge=coNum(A.urge,D.urge,0,100);
 A.motility=coNum(A.motility,D.motility,0,1);
 A.ias=coNum(A.ias,D.ias,0,1);
 A.eas=coNum(A.eas,D.eas,0,1);
 A.defecations=Math.floor(coNum(A.defecations,0,0,1e9));
 A.logDay=Math.floor(coNum(A.logDay,0,0,1e9));
 return A;
}
extReg({name:'colon',defaults:coDefaults,
step(dt){
 const A=coRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限。dtの単位は分 */
 const asleep=!!S.asleep;
 const act=asleep?0:coNum(S.exBoost,0,0,100);
 const stress=asleep?0:coNum(S.stress,20,0,100);
 const hydration=coNum(S.hydration,60,0,100);
 const ans=(S.ans&&typeof S.ans==='object'
  &&!Array.isArray(S.ans))?S.ans:null;
 const sns=ans?coNum(ans.sns,20,0,100)
  :clamp((asleep?10:20)+0.4*stress+0.5*act,0,100);
 const pns=ans?coNum(ans.pns,60,0,100)
  :clamp((asleep?80:60)-0.3*stress-0.4*act,0,100);
 const imm=(S.imm&&typeof S.imm==='object'
  &&!Array.isArray(S.imm))?S.imm:null;
 const pyro=imm?coNum(imm.pyro,0,0,100):0;
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* 蠕動：副交感と適度な運動で保たれ、睡眠・強い
    交感で弱まり、炎症で乱れて強まる。 */
 const motT=clamp(0.25+0.004*pns+0.002*act
  -0.003*Math.max(0,sns-60)+0.004*pyro
  -(asleep?0.2:0),0.05,1);
 A.motility=lag(A.motility,motT,45);
 /* 残渣の流入（食事由来の目安）と大腸での吸収。
    滞留が長いほど水分が抜ける。 */
 const inflow=(asleep?0.02:0.09)*dt;
 A.content=clamp(A.content+inflow,0,600);
 const waterT=clamp(75-0.5*Math.max(0,45-hydration)
  -0.02*Math.max(0,A.content-250)+0.25*pyro
  +0.1*Math.max(0,stress-70),52,92);
 A.water=lag(A.water,waterT,360);
 A.bristol=clamp(1+(A.water-55)/6,1,7);
 /* 大転送：蠕動が強いとき内容の一部が直腸へ移る。
    睡眠中はほぼ止まる。 */
 const transfer=Math.min(A.content,
  A.content*0.004*A.motility*dt*(asleep?0.1:1));
 A.content-=transfer;
 A.rectal=clamp(A.rectal+transfer,0,250);
 /* 便意：直腸壁の伸展で生じ、睡眠中は抑えられる。 */
 const urgeT=clamp((A.rectal-40)*0.9,0,100)
  *(asleep?0.25:1);
 A.urge=lag(A.urge,urgeT,20);
 /* 括約筋：内括約筋は直腸充填で反射的に緩み
    （直腸肛門抑制反射）、外括約筋は便意に応じて
    随意に締まる。排便時は両方が緩む。 */
 A.ias=lag(A.ias,clamp(0.95-0.006*A.rectal,0.2,0.95),10);
 A.eas=lag(A.eas,clamp(0.25+0.006*A.urge,0.25,0.9),10);
 if(!asleep&&A.urge>=80&&A.rectal>=60){
  A.rectal=Math.max(0,A.rectal*0.15);
  A.urge=0;A.ias=0.9;A.eas=0.3;
  A.defecations++;
  const day=(typeof dayNo==='function')?dayNo():0;
  if(day!==A.logDay){
   A.logDay=day;
   lg('mind','排便反射で直腸の内容を排出しました');
  }
 }
 A.content=clamp(A.content,0,600);
 A.water=clamp(A.water,50,92);
 A.bristol=clamp(A.bristol,1,7);
 A.rectal=clamp(A.rectal,0,250);
 A.urge=clamp(A.urge,0,100);
 A.motility=clamp(A.motility,0,1);
 A.ias=clamp(A.ias,0,1);A.eas=clamp(A.eas,0,1);
},
panel(t){
 if(t!=='physio')return '';
 const A=coRepair();
 const formTag=A.bristol<3?'硬めの目安'
  :A.bristol<=5?'標準付近の目安':'柔らかめの目安';
 const urgeTag=A.urge<30?'便意は弱い目安'
  :A.urge<65?'便意が出てきた目安':'便意が強い目安';
 const cards='<div class="cards">'
  +xcard('大腸内容量',Math.round(A.content)+' mL','残渣の保持量の目安')
  +xcard('内容の水分率',A.water.toFixed(1)+' %','吸収と滞留で決まる目安')
  +xcard('便性状',A.bristol.toFixed(1)+' / 7',formTag)
  +xcard('直腸充填',Math.round(A.rectal)+' mL','壁の伸展が便意を生む目安')
  +'</div><div class="cards">'
  +xcard('便意',Math.round(A.urge)+' / 100',urgeTag)
  +xcard('蠕動の強さ',A.motility.toFixed(2),'副交感・運動・睡眠で変わる目安')
  +xcard('内肛門括約筋',A.ias.toFixed(2),'不随意・充填で反射的に緩む目安')
  +xcard('外肛門括約筋',A.eas.toFixed(2),'随意・便意で締まる目安')
  +'</div><div class="cards">'
  +xcard('排便の回数',String(A.defecations),'排便反射が起きた回数')
  +'</div>';
 const note='<div class="li sub">大腸は水分を吸収しながら内容を送り、大転送運動と直腸壁の伸展、括約筋の協調で排便が起きます（Hall・Hall 2021）。便性状はブリストル便性状スケールの目安です（Lewis・Heaton 1997）。消化・吸収の本体は消化器系が担当し、ここでは読み取るだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('大腸・排便',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、消化器系の
   滞留や水分収支へ配線する場合に使う。coRepair 経由の
   ため読み取りでも S.co の生成・修復という副作用が
   ある。いまは表示と記録だけ）。 */
function colonCmd(){const A=coRepair();
 return{content:A.content,water:A.water,
  bristol:A.bristol,rectal:A.rectal,urge:A.urge,
  motility:A.motility,ias:A.ias,eas:A.eas,
  defecations:A.defecations}}
