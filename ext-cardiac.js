/* 心臓電気生理：洞房結節から房室結節・心室へ伝わる
   電気的興奮と、心筋細胞の再分極（電気的回復）を
   モデル化する。心拍数そのもの（S.hr）と拍出量・
   血圧は循環系が担当し、ここでは読むだけ。交感神経
   は房室伝導を速めてPR時間を短くし、迷走神経は
   伝導を遅らせてPR時間を延ばす。心拍が速いほど
   活動電位持続時間（APD）とQT時間は短くなる
   （レート適応／restitution）ため、QTは心拍補正
   （Bazett式のQTc）で比べる。QRS幅は心室への
   興奮伝播の速さの目安で、通常はほぼ一定。静止
   膜電位は主にカリウムの勾配で決まるが、電解質系
   が未配線のため水分・疲労からの代理目安に留める。
   交感優位・カフェイン・睡眠圧・疲労が重なると
   リズムの安定度目安が下がる。自律神経（S.ans）・
   運動・ストレス・カフェイン・睡眠圧・疲労・水分
   は読むだけ。ほかの状態へは書き込まない。
   出典：Hall・Hall 2021, Guyton and Hall Textbook
   of Medical Physiology 14th ed.（洞房結節の自律
   発火、房室結節の伝導遅延、心電図のPR/QRS/QT）；
   Boron・Boulpaep 2017, Medical Physiology 3rd ed.
   （心筋静止膜電位約-85mV、活動電位と再分極、
   自律神経による伝導調節）；Bazett 1920, Heart
   7:353-370（QTc=QT/√RR の心拍補正）。
   係数・しきい値はゲーム用。簡略化したモデル。
   診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が
   行う（未配線の間は表示もされない）。 */
function ceNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;
 return Number.isFinite(n)?clamp(n,lo,hi):def}
function ceDefaults(){return{pr:170,qrs:86,apd:295,qt:340,
 qtc:370,rest:-86,rhythm:95,ectopic:5,logDay:0}}
function ceRepair(){
 if(!S.ce||typeof S.ce!=='object'||Array.isArray(S.ce))
  S.ce=ceDefaults();
 const E=S.ce,D=ceDefaults();
 E.pr=ceNum(E.pr,D.pr,90,260);
 E.qrs=ceNum(E.qrs,D.qrs,60,160);
 E.apd=ceNum(E.apd,D.apd,150,420);
 E.qt=ceNum(E.qt,D.qt,220,520);
 E.qtc=ceNum(E.qtc,D.qtc,280,560);
 E.rest=ceNum(E.rest,D.rest,-95,-70);
 E.rhythm=ceNum(E.rhythm,D.rhythm,20,100);
 E.ectopic=ceNum(E.ectopic,D.ectopic,0,100);
 E.logDay=Math.floor(ceNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'cardiac',defaults:ceDefaults,
step(dt){
 const E=ceRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限。dtの単位は分 */
 const asleep=!!S.asleep;
 const hr=ceNum(S.hr,70,30,210);
 const ans=(S.ans&&typeof S.ans==='object'
  &&!Array.isArray(S.ans))?S.ans:null;
 const stress=asleep?0:ceNum(S.stress,20,0,100);
 const act=asleep?0:ceNum(S.exBoost,0,0,100);
 /* 自律神経系が未配線でも動くよう、なければ
    ストレス・運動・睡眠から代理値を組む。 */
 const sns=ans?ceNum(ans.sns,20,0,100)
  :clamp((asleep?10:20)+0.4*stress+0.5*act,0,100);
 const pns=ans?ceNum(ans.pns,60,0,100)
  :clamp((asleep?80:60)-0.3*stress-0.4*act,0,100);
 const fatigue=ceNum(S.fatigue,20,0,100);
 const pressure=ceNum(S.sleepPressure,30,0,100);
 const caffeine=ceNum(S.caffeine,0,0,1000);
 const hydration=ceNum(S.hydration,60,0,100);
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* PR時間：交感で短縮、迷走で延長。高心拍でも
    伝導が促通される。安静時は標準帯に収まる。 */
 const prT=clamp(150-0.45*sns+0.55*pns
  -0.12*Math.max(0,hr-70),100,240);
 E.pr=lag(E.pr,prT,3);
 /* QRS幅：通常ほぼ一定。極端な高心拍と疲労で
    わずかに広がる目安に留める。 */
 const qrsT=clamp(86+0.12*Math.max(0,hr-160)
  +0.04*Math.max(0,fatigue-70),70,120);
 E.qrs=lag(E.qrs,qrsT,10);
 /* APD：心拍が速いほど短くなるレート適応。
    迷走優位ではやや長く保たれる。 */
 const apdT=clamp(320*Math.sqrt(60/hr)
  +0.25*Math.max(0,pns-60)
  -0.15*Math.max(0,sns-60),180,390);
 E.apd=lag(E.apd,apdT,5);
 /* QT時間は再分極（APD）に伝播分を足した目安。
    QTcはBazett式で心拍の影響を補正する。 */
 const qtT=clamp(E.apd+0.5*E.qrs,240,500);
 E.qt=lag(E.qt,qtT,5);
 const qtcT=clamp(E.qt/Math.sqrt(60/hr),300,540);
 E.qtc=lag(E.qtc,qtcT,5);
 /* 静止膜電位の代理目安：脱水・疲労でわずかに
    脱分極側へ寄る（電解質系の配線までの仮置き）。 */
 const restT=clamp(-86+0.05*Math.max(0,50-hydration)
  +0.03*Math.max(0,fatigue-70),-90,-78);
 E.rest=lag(E.rest,restT,30);
 /* 異所性興奮の起こりやすさ目安とリズム安定度：
    交感優位・カフェイン・睡眠圧・疲労で上がる／
    下がる。睡眠中は安定側へ戻る。 */
 const ectT=clamp(5+0.45*Math.max(0,sns-60)
  +Math.min(20,0.05*Math.max(0,caffeine-150))
  +0.2*Math.max(0,pressure-70)
  +0.15*Math.max(0,fatigue-70)
  -(asleep?5:0),0,100);
 E.ectopic=lag(E.ectopic,ectT,15);
 const rhythmT=clamp(97-0.55*E.ectopic
  -0.1*Math.max(0,hr-170),30,100);
 E.rhythm=lag(E.rhythm,rhythmT,15);
 E.pr=clamp(E.pr,90,260);E.qrs=clamp(E.qrs,60,160);
 E.apd=clamp(E.apd,150,420);E.qt=clamp(E.qt,220,520);
 E.qtc=clamp(E.qtc,280,560);E.rest=clamp(E.rest,-95,-70);
 E.rhythm=clamp(E.rhythm,20,100);
 E.ectopic=clamp(E.ectopic,0,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.rhythm<60&&E.logDay!==day
  &&typeof lg==='function'){
  E.logDay=day;
  lg('mind','心臓のリズムが乱れやすい目安（交感優位や疲労が重なっている状態です）');
 }
},
panel(t){
 if(t!=='physio')return '';
 const E=ceRepair();
 const prTag=E.pr<=200?'標準的な伝導の目安':'伝導がゆっくりな目安';
 const qtcTag=E.qtc<=450?'再分極が標準帯の目安'
  :E.qtc<=480?'再分極がやや長めの目安':'再分極が長めの目安';
 const rhythmTag=E.rhythm>=85?'規則的な目安'
  :E.rhythm>=65?'やや乱れやすい目安':'乱れやすい目安';
 const cards='<div class="cards">'
  +xcard('PR時間',Math.round(E.pr)+' ms',prTag)
  +xcard('QRS幅',Math.round(E.qrs)+' ms','心室への興奮伝播の速さの目安')
  +xcard('活動電位持続時間 APD',Math.round(E.apd)+' ms','心筋細胞が電気的に回復するまでの目安')
  +xcard('QT時間',Math.round(E.qt)+' ms','脱分極から再分極終了までの目安')
  +'</div><div class="cards">'
  +xcard('補正QT QTc',Math.round(E.qtc)+' ms',qtcTag)
  +xcard('静止膜電位',E.rest.toFixed(1)+' mV','水分・疲労からの代理目安')
  +xcard('リズム安定度',Math.round(E.rhythm)+' %',rhythmTag)
  +xcard('異所性興奮の起こりやすさ',Math.round(E.ectopic)+' %','交感優位・カフェイン・睡眠圧で上がる目安')
  +'</div>';
 const note='<div class="li sub">心臓の電気的興奮は洞房結節から房室結節を経て心室へ伝わり、PR時間はその伝導、QRS幅は心室への伝播、QT時間は再分極までの長さの目安です（Hall・Hall 2021）。心拍が速いほど再分極は短くなるため、QTcで心拍の影響を補正して比べます（Bazett 1920）。心拍数・拍出量・血圧は循環系、自律神経の信号は自律神経系が担当し、ここでは読み取るだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('心臓電気生理（伝導・再分極）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、循環系の
   収縮効率へ配線する場合に使う。ceRepair 経由の
   ため読み取りでも S.ce の生成・修復という副作用が
   ある。いまは表示と記録だけ）。 */
function cardiacCmd(){const E=ceRepair();
 return{pr:E.pr,qrs:E.qrs,apd:E.apd,qt:E.qt,qtc:E.qtc,
  rest:E.rest,rhythm:E.rhythm,ectopic:E.ectopic}}
