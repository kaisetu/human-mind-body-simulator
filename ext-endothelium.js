/* 血管内皮・一酸化窒素（NO）：血管の内側を覆う
   内皮細胞が、血流の壁剪断応力を感じて eNOS を
   活性化し、NO を放出して血管平滑筋を弛緩させる
   仕組みをモデル化する。心拍数・拍出量・血圧・
   全身血管抵抗そのものは循環系が担当し、ここでは
   内皮由来のシグナル（NO・cGMP・エンドセリン-1・
   活性酸素）と血管トーン補正係数の目安だけを出す。
   運動で血流が増えると剪断応力が上がり eNOS と
   NO が増えて拡張側へ寄る。高血糖・炎症・強い
   ストレス・脱水では活性酸素が増え、NO が消費
   されて拡張反応（FMDの目安）が弱まる。脳局所の
   神経血管カップリングや炎症時の iNOS 由来の
   大量NOは別系統で、ここでは扱わない。
   心拍数・運動・血糖・ストレス・疲労・水分・
   睡眠・自律神経（S.ans）・免疫（S.imm.pyro）は
   読むだけ。ほかの状態へは書き込まない。
   出典：Hall・Hall 2021, Guyton and Hall Textbook
   of Medical Physiology 14th ed.（内皮由来NOと
   剪断応力による血管拡張、エンドセリン-1）；
   Förstermann・Sessa 2012, Eur Heart J 33:829-837
   （eNOSの活性化と活性酸素によるNO不活性化）；
   Corretti et al. 2002, J Am Coll Cardiol
   39:257-265（血流依存性血管拡張FMDの測定と
   健常での目安）。NO濃度は短寿命・局所性の
   ため平滑化した目安スケール。係数・しきい値は
   ゲーム用。簡略化したモデル。診断や助言では
   ありません。
   index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。 */
function enNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;
 return Number.isFinite(n)?clamp(n,lo,hi):def}
function enDefaults(){return{health:95,shear:15,enos:1,
 no:10,cgmp:1,et1:1.5,ros:0.5,fmd:8,tone:1,logDay:0}}
function enRepair(){
 if(!S.en||typeof S.en!=='object'||Array.isArray(S.en))
  S.en=enDefaults();
 const E=S.en,D=enDefaults();
 E.health=enNum(E.health,D.health,20,100);
 E.shear=enNum(E.shear,D.shear,0,60);
 E.enos=enNum(E.enos,D.enos,0,3);
 E.no=enNum(E.no,D.no,0,100);
 E.cgmp=enNum(E.cgmp,D.cgmp,0,3);
 E.et1=enNum(E.et1,D.et1,0.5,10);
 E.ros=enNum(E.ros,D.ros,0,20);
 E.fmd=enNum(E.fmd,D.fmd,0,15);
 E.tone=enNum(E.tone,D.tone,0.5,2);
 E.logDay=Math.floor(enNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'endothelium',defaults:enDefaults,
step(dt){
 const E=enRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限。dtの単位は分 */
 const asleep=!!S.asleep;
 const hr=enNum(S.hr,70,30,210);
 const act=asleep?0:enNum(S.exBoost,0,0,100);
 const stress=asleep?0:enNum(S.stress,20,0,100);
 const fatigue=enNum(S.fatigue,20,0,100);
 const glucose=enNum(S.glucose,90,0,400);
 const hydration=enNum(S.hydration,60,0,100);
 const ans=(S.ans&&typeof S.ans==='object'
  &&!Array.isArray(S.ans))?S.ans:null;
 const sns=ans?enNum(ans.sns,20,0,100)
  :clamp((asleep?10:20)+0.4*stress+0.5*act,0,100);
 const pns=ans?enNum(ans.pns,60,0,100)
  :clamp((asleep?80:60)-0.3*stress-0.4*act,0,100);
 const imm=(S.imm&&typeof S.imm==='object'
  &&!Array.isArray(S.imm))?S.imm:null;
 const pyro=imm?enNum(imm.pyro,0,0,100):0;
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* 壁剪断応力：血流（心拍・運動）の代理で決まる。
    睡眠中は血流が落ちて低めに寄る。 */
 const shearT=clamp(15*(hr/70)*(1+act/120)
  *(asleep?0.85:1),4,45);
 E.shear=lag(E.shear,shearT,5);
 /* 血管壁の活性酸素：高血糖・炎症・強いストレス・
    脱水・過大な運動負荷で増える。安静時は低く保つ。 */
 const rosT=clamp(0.5+0.012*Math.max(0,glucose-140)
  +0.02*pyro+0.012*Math.max(0,stress-60)
  +0.02*Math.max(0,45-hydration)
  +0.02*Math.max(0,act-75)
  +0.008*Math.max(0,fatigue-75),0.1,8);
 E.ros=lag(E.ros,rosT,60);
 /* eNOS活性：剪断応力と副交感で上がり、活性酸素と
    内皮コンディション低下で下がる。 */
 const enosT=clamp((0.45+E.shear/28+pns/250)
  *(0.55+0.45*E.health/100)
  -0.07*Math.max(0,E.ros-0.5),0.15,2.4);
 E.enos=lag(E.enos,enosT,20);
 /* NO：eNOSと内皮コンディションで産生され、
    活性酸素に消費される（平滑化した目安）。 */
 const noT=clamp(12*E.enos*(E.health/100)
  /(1+0.35*Math.max(0,E.ros-0.5)),0.5,60);
 E.no=lag(E.no,noT,10);
 /* cGMP：NOが平滑筋のsGCを刺激した応答の目安。 */
 E.cgmp=lag(E.cgmp,clamp(0.4+0.06*E.no,0.2,3),15);
 /* エンドセリン-1：交感優位と活性酸素で増え、
    NOが多いと抑えられる収縮側の信号。 */
 const et1T=clamp(1.2+0.012*sns+0.25*E.ros
  -0.02*E.no,0.5,6);
 E.et1=lag(E.et1,et1T,60);
 /* 内皮由来の血管トーン補正係数：1未満で拡張傾向、
    1超で収縮傾向。循環系へ配線する場合の窓口。 */
 E.tone=lag(E.tone,clamp(
  (1+0.08*(E.et1-1.5))/(1+0.25*(E.cgmp-1)),0.6,1.6),20);
 /* FMDの目安：内皮コンディションとNO応答で決まる
    血流依存性血管拡張反応の想定値。 */
 E.fmd=lag(E.fmd,clamp(8.5*(E.health/100)
  *clamp(E.no/11,0.3,1.3),0,15),60);
 /* 内皮コンディションは日単位でゆっくり動く。
    適度な運動と睡眠で保たれ、高血糖・炎症・
    慢性的な負荷で下がる。 */
 const healthT=clamp(94+0.05*Math.min(act,60)
  +(asleep?2:0)-0.06*Math.max(0,glucose-140)
  -0.25*pyro-0.08*Math.max(0,stress-70)
  -0.1*Math.max(0,40-hydration),45,99);
 E.health=lag(E.health,healthT,4320);
 E.health=clamp(E.health,20,100);E.shear=clamp(E.shear,0,60);
 E.enos=clamp(E.enos,0,3);E.no=clamp(E.no,0,100);
 E.cgmp=clamp(E.cgmp,0,3);E.et1=clamp(E.et1,0.5,10);
 E.ros=clamp(E.ros,0,20);E.fmd=clamp(E.fmd,0,15);
 E.tone=clamp(E.tone,0.5,2);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.fmd<4&&E.logDay!==day
  &&typeof lg==='function'){
  E.logDay=day;
  lg('mind','血管の拡張反応が弱い目安（内皮のコンディションや活性酸素の影響です）');
 }
},
panel(t){
 if(t!=='physio')return '';
 const E=enRepair();
 const fmdTag=E.fmd>=6?'拡張反応が保たれた目安'
  :E.fmd>=4?'拡張反応がやや弱い目安':'拡張反応が弱い目安';
 const toneTag=E.tone<0.97?'拡張傾向の目安'
  :E.tone>1.03?'収縮傾向の目安':'釣り合った目安';
 const cards='<div class="cards">'
  +xcard('内皮コンディション',Math.round(E.health)+' %','剪断応力への応答の土台の目安')
  +xcard('壁剪断応力',E.shear.toFixed(1)+' dyn/cm²','血流が内皮壁にかける力の目安')
  +xcard('eNOS活性',E.enos.toFixed(2),'NOを作る酵素の働きの相対目安')
  +xcard('一酸化窒素 NO',E.no.toFixed(1)+' nM','平滑化した局所濃度の目安')
  +'</div><div class="cards">'
  +xcard('cGMP',E.cgmp.toFixed(2),'NOを受けた平滑筋の弛緩信号の目安')
  +xcard('エンドセリン-1',E.et1.toFixed(2)+' pg/mL','収縮側の信号の目安')
  +xcard('血管壁の活性酸素',E.ros.toFixed(2),'NOを消費する側の目安')
  +xcard('血管拡張反応 FMD',E.fmd.toFixed(1)+' %',fmdTag)
  +'</div><div class="cards">'
  +xcard('内皮由来トーン補正',E.tone.toFixed(2),toneTag)
  +'</div>';
 const note='<div class="li sub">血管内皮は血流の壁剪断応力を感じてeNOSを活性化し、一酸化窒素（NO）を放出して血管を弛緩させます（Hall・Hall 2021；Förstermann・Sessa 2012）。活性酸素が多いとNOが消費され、血流依存性血管拡張（FMD）の目安が弱まります（Corretti et al. 2002）。心拍数・血圧・血管抵抗そのものは循環系が担当し、ここでは読み取るだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('血管内皮・一酸化窒素（NO）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、循環系の
   血管抵抗へ tone を配線する場合に使う。enRepair
   経由のため読み取りでも S.en の生成・修復という
   副作用がある。いまは表示と記録だけ）。 */
function endotheliumCmd(){const E=enRepair();
 return{health:E.health,shear:E.shear,enos:E.enos,
  no:E.no,cgmp:E.cgmp,et1:E.et1,ros:E.ros,
  fmd:E.fmd,tone:E.tone}}
