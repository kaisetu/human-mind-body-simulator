/* 気道・粘液線毛クリアランス・咳反射：気道表面の
   粘液を線毛が咽頭側へ運ぶ清掃と、迷走神経受容体
   （速順応受容体・C線維）への刺激蓄積による咳反射を
   モデル化する。換気量・血中ガスは呼吸系が担当し、
   ここでは粘液量・粘度・線毛打動・刺激負荷・受容体
   感受性・気管支平滑筋トーン・気道抵抗倍率の目安と
   咳の発生だけを出す。炎症・脱水で粘度と感受性が
   上がり線毛清掃が弱まると、刺激と粘液がたまって
   咳が起き、咳で刺激と粘液の一部が排出される。
   運動・ストレス・疲労・水分・睡眠・自律神経
   （S.ans）・免疫（S.imm.pyro）は読むだけ。
   ほかの状態へは書き込まない。
   出典：Hall・Hall 2021, Guyton and Hall Textbook
   of Medical Physiology 14th ed.（気道抵抗と半径の
   関係、副交感による気管支収縮と交感β2による拡張）；
   Bustamante-Marin・Ostrowski 2017, Cold Spring
   Harb Perspect Biol 9（線毛打動10〜15Hzと
   粘液線毛クリアランス）；Canning et al. 2014,
   Chest 146:1633-1648（咳反射の迷走神経求心路と
   炎症による受容体過敏化）。刺激蓄積のしきい値と
   係数はゲーム用。簡略化したモデル。診断や助言では
   ありません。
   index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。 */
function awNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;
 return Number.isFinite(n)?clamp(n,lo,hi):def}
function awDefaults(){return{mucus:10,visc:1,cbf:12,
 irritant:5,sens:1,accum:0,tone:0.1,resist:1,
 coughs:0,logDay:0}}
function awRepair(){
 if(!S.aw||typeof S.aw!=='object'||Array.isArray(S.aw))
  S.aw=awDefaults();
 const A=S.aw,D=awDefaults();
 A.mucus=awNum(A.mucus,D.mucus,0,100);
 A.visc=awNum(A.visc,D.visc,0.5,5);
 A.cbf=awNum(A.cbf,D.cbf,0,20);
 A.irritant=awNum(A.irritant,D.irritant,0,100);
 A.sens=awNum(A.sens,D.sens,0.2,5);
 A.accum=awNum(A.accum,D.accum,0,120);
 A.tone=awNum(A.tone,D.tone,0,1);
 A.resist=awNum(A.resist,D.resist,1,16);
 A.coughs=Math.floor(awNum(A.coughs,0,0,1e9));
 A.logDay=Math.floor(awNum(A.logDay,0,0,1e9));
 return A;
}
extReg({name:'airway',defaults:awDefaults,
step(dt){
 const A=awRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限。dtの単位は分 */
 const asleep=!!S.asleep;
 const act=asleep?0:awNum(S.exBoost,0,0,100);
 const stress=asleep?0:awNum(S.stress,20,0,100);
 const hydration=awNum(S.hydration,60,0,100);
 const ans=(S.ans&&typeof S.ans==='object'
  &&!Array.isArray(S.ans))?S.ans:null;
 const sns=ans?awNum(ans.sns,20,0,100)
  :clamp((asleep?10:20)+0.4*stress+0.5*act,0,100);
 const pns=ans?awNum(ans.pns,60,0,100)
  :clamp((asleep?80:60)-0.3*stress-0.4*act,0,100);
 const imm=(S.imm&&typeof S.imm==='object'
  &&!Array.isArray(S.imm))?S.imm:null;
 const pyro=imm?awNum(imm.pyro,0,0,100):0;
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* 粘液の粘度：脱水・炎症・強いストレスで上がる。 */
 const viscT=clamp(1+0.02*Math.max(0,45-hydration)
  +0.015*pyro+0.005*Math.max(0,stress-60),0.5,5);
 A.visc=lag(A.visc,viscT,60);
 /* 線毛打動：粘度・炎症・刺激負荷で弱まり、
    交感の適度な刺激で保たれる。 */
 const cbfT=clamp(12-1.2*(A.visc-1)-0.03*pyro
  -0.02*A.irritant+0.01*sns,2,16);
 A.cbf=lag(A.cbf,cbfT,30);
 /* 清掃の速さは線毛打動÷粘度で決まる。刺激負荷と
    粘液は、清掃が弱いほど高い水準にたまる。 */
 const clearTau=clamp(240*A.visc/Math.max(0.2,A.cbf/12),
  60,1440);
 const irritantT=clamp(5+0.6*pyro+0.1*act,0,90);
 A.irritant=lag(A.irritant,irritantT,clearTau);
 const mucusT=clamp(10+0.25*pyro+0.15*A.irritant
  +0.2*Math.max(0,45-hydration),5,80);
 A.mucus=lag(A.mucus,mucusT,clearTau*1.5);
 /* 受容体感受性：炎症と刺激の蓄積で過敏化する。 */
 const sensT=clamp(1+0.03*pyro+0.01*A.irritant,0.5,4);
 A.sens=lag(A.sens,sensT,360);
 /* 気管支平滑筋トーン：副交感と炎症で収縮側、
    交感（β2）で拡張側へ寄る。 */
 const toneT=clamp(0.08+0.001*pns+0.003*pyro
  +0.0015*A.irritant-0.001*sns,0,0.85);
 A.tone=lag(A.tone,toneT,20);
 /* 気道抵抗倍率：内腔半径の4乗に反比例する目安
    （ポアズイユの関係）。呼吸系へ配線する場合の窓口。 */
 const radius=Math.max(0.35,(1-0.6*A.tone)
  *(1-0.006*Math.max(0,A.mucus-10)));
 A.resist=lag(A.resist,
  clamp(1/Math.pow(radius,4),1,16),10);
 /* 咳刺激の蓄積：刺激負荷・粘液貯留・強い収縮が
    感受性倍率で効く。睡眠中は反射が抑えられる。 */
 const drive=(0.02*A.irritant
  +0.03*Math.max(0,A.mucus-20)
  +0.5*Math.max(0,A.tone-0.35))*A.sens*(asleep?0.4:1);
 A.accum=lag(A.accum,clamp(drive*40,0,120),30);
 if(A.accum>=80){
  A.coughs+=1;
  A.irritant*=0.7;
  A.mucus=Math.max(5,A.mucus-5);
  A.accum=20;
  const dn=typeof dayNo==='function'?dayNo():NaN;
  const day=Number.isFinite(dn)?dn:A.logDay;
  if(A.logDay!==day&&typeof lg==='function'){
   A.logDay=day;
   lg('mind','咳反射で気道の刺激と粘液を排出しました');
  }
 }
 A.mucus=clamp(A.mucus,0,100);A.visc=clamp(A.visc,0.5,5);
 A.cbf=clamp(A.cbf,0,20);A.irritant=clamp(A.irritant,0,100);
 A.sens=clamp(A.sens,0.2,5);A.accum=clamp(A.accum,0,120);
 A.tone=clamp(A.tone,0,1);A.resist=clamp(A.resist,1,16);
},
panel(t){
 if(t!=='physio')return '';
 const A=awRepair();
 const clearTag=A.cbf/A.visc>=9?'清掃が保たれた目安'
  :A.cbf/A.visc>=5?'清掃がやや弱い目安':'清掃が弱い目安';
 const resistTag=A.resist<1.8?'抵抗は標準付近の目安'
  :A.resist<4?'抵抗が上がった目安':'抵抗が高い目安';
 const cards='<div class="cards">'
  +xcard('気道粘液量',A.mucus.toFixed(1),'気道表面の粘液保持量の目安')
  +xcard('粘液の粘度',A.visc.toFixed(2)+' 倍','脱水・炎症で上がる目安')
  +xcard('線毛打動',A.cbf.toFixed(1)+' Hz',clearTag)
  +xcard('刺激負荷',A.irritant.toFixed(1),'異物・刺激物質の積載の目安')
  +'</div><div class="cards">'
  +xcard('受容体感受性',A.sens.toFixed(2)+' 倍','炎症で過敏化する目安')
  +xcard('咳刺激の蓄積',Math.round(A.accum)+' / 80','しきい値で咳反射が起きる目安')
  +xcard('気管支平滑筋トーン',A.tone.toFixed(2),'副交感で収縮・交感で拡張の目安')
  +xcard('気道抵抗倍率',A.resist.toFixed(2)+' 倍',resistTag)
  +'</div><div class="cards">'
  +xcard('咳反射の回数',String(A.coughs),'刺激と粘液を排出した回数')
  +'</div>';
 const note='<div class="li sub">気道の線毛は粘液を咽頭側へ運んで清掃し（Bustamante-Marin・Ostrowski 2017）、刺激が蓄積すると迷走神経求心路を介して咳反射が起きます（Canning et al. 2014）。気道抵抗は内腔半径の4乗に反比例する目安です（Hall・Hall 2021）。換気量・血中ガスは呼吸系が担当し、ここでは読み取るだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('気道・粘液線毛クリアランス・咳反射',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、呼吸系の
   換気効率へ resist を配線する場合に使う。awRepair
   経由のため読み取りでも S.aw の生成・修復という
   副作用がある。いまは表示と記録だけ）。 */
function airwayCmd(){const A=awRepair();
 return{mucus:A.mucus,visc:A.visc,cbf:A.cbf,
  irritant:A.irritant,sens:A.sens,accum:A.accum,
  tone:A.tone,resist:A.resist,coughs:A.coughs}}
