/* 炎症と「病気の行動」（簡略化したモデル。作業：Claude。ROADMAP の1・2）
   体の炎症（S.ph.inflam。ext-physio.js）が高いと、脳の側が変わる：だるさと眠気、やる気と報酬への反応の低下（無快感）、食欲の低下、
   人に会いたい気持ちの低下。体を休めてエネルギーを節約する反応と考えられている（Hart の考え方）。
   軽い炎症でも気分が下がり、脳の報酬の領域の反応が弱まる（Harrison ほか 2009、Eisenberger ほか 2010）。
   睡眠が短いと風邪をひきやすい：7時間未満で 2.94 倍（Cohen ほか 2009）、5〜6時間で約 4.2 倍（Prather ほか 2015）。睡眠不足は炎症のマーカーも少し上げる（Irwin ほか 2016）。
   式の係数はこの作品の仮説（ゲーム用）。出典は ext-about3.js と sources/2026-12-07b.md。
   書き込むのは、やる気・ドーパミン・気分・眠気・空腹・集中の小さな量と、睡眠不足による S.ph.inflam の小さな上乗せ、行動の点数。風邪の発生は ext-physio.js のものに、睡眠の短さによる上乗せを足す。 */
/* 風邪のかかりやすさの倍率：直近の睡眠が平均7時間以上で 1、5.5時間以下で約 4.3（Cohen 2009 の 2.94・Prather 2015 の 4.2〜4.5 に合わせた直線） */
function sxMean(){const n=typeof pvNights==='function'?pvNights():0;return n?7.5-pvDebt()/n:7.5}
function sxOR(){const n=typeof pvNights==='function'?pvNights():0;return n<2?1:1+3.3*clamp((7-sxMean())/1.5,0,1)}
function sxSev(){return clamp(((S.ph?S.ph.inflam:5)-12)/45,0,1)}
extReg({name:'sx',defaults(){return{sev:0,on:false,chk:0,n:0}},
init(){
 /* 病気の行動：人と話す・食べる・仕事・運動の気が下がり、休む気が上がる（行動の点数に足し引き） */
 const W={talk:-25,eat:-18,work:-15,exercise:-20,rest:15};
 for(const id in W){const a=ACT[id];if(!a||a._sx)continue;a._sx=1;const o=a.sc,w=W[id];a.sc=function(){const r=o.call(this);return[r[0]+w*(S.sx?S.sx.sev:0),r[1]]}}
},
step(dt){
 const X=S.sx,P=S.ph;if(!X||!P)return;
 const debt=typeof pvDebt==='function'?pvDebt():0,sv=sxSev();X.sev=sv;
 P.inflam=clamp(P.inflam+0.02*clamp(debt/6,0,1)*dt); /* 睡眠不足の続きで炎症のマーカーが少し上がる（目安 +4 まで） */
 if(sv>0.02){
  S.dopamine=clamp(S.dopamine-0.12*sv*dt);S.motivation=clamp(S.motivation-0.03*sv*dt);S.mood=clamp(S.mood-0.01*sv*dt);
  if(!S.asleep){S.sleepPressure=clamp(S.sleepPressure+0.03*sv*dt);S.hunger=clamp(S.hunger-0.03*sv*dt);S.focus=clamp(S.focus-0.03*sv*dt)}
 }
 if(!X.on&&sv>=0.35){X.on=true;lg('mind','体の中の炎症のせいで、だるく、食欲がなく、人に会う気になれない（病気の行動）。')}
 else if(X.on&&sv<0.12){X.on=false;lg('body','炎症が引いて、だるさと食欲が戻ってきた。')}
 /* 睡眠が短い日が続くと、風邪をひきやすい（毎時の上乗せ）。かかったときの影響は ext-physio.js の風邪と同じ */
 if(S.min-X.chk>=60){
  X.chk=S.min;const or=sxOR();
  if(!sick()&&or>1&&rnd()<0.0012*Dm()*(or-1)){
   S.sickUntil=S.min+1440*clamp(2*(1+(70-P.immune)/60),1.2,4);P.recovAt=S.sickUntil;
   S.health=clamp(S.health-6);S.stamina=clamp(S.stamina-8);P.inflam=clamp(P.inflam+30);X.n++;
   lg('warn','出来事：風邪をひいてしまった（睡眠が短い日が続いて、かかりやすくなっていた）');remember('event','風邪をひいてしまった',-0.6);
  }
 }
},
panel(t){
 if(t!=='physio'||!S.sx||!S.ph)return '';
 const X=S.sx,P=S.ph,sv=sxSev(),or=sxOR(),n=typeof pvNights==='function'?pvNights():0;
 const eff=sv>0.1?'<div class="li">いま出ている影響：だるさ・眠気（＋）／やる気・報酬への反応（−）／食欲（−）／人に会いたい気持ち（−）／気分（−）。体を休めてエネルギーを節約する反応と考えられています。</div>':'<div class="li">炎症は低く、病気の行動は出ていません。</div>';
 const cards='<div class="cards">'+
  xcard('炎症（目安）',Math.round(P.inflam),'ふつう 5 前後。風邪で 60 ほど')+
  xcard('病気の行動の強さ',Math.round(sv*100),'炎症から脳への影響（0〜100）')+
  xcard('風邪のかかりやすさ','×'+or.toFixed(1),n>=2?'直近の睡眠 平均 '+sxMean().toFixed(1)+' 時間':'2晩たつと計算')+
  xcard('睡眠不足の上乗せ','+'+(4*clamp((typeof pvDebt==='function'?pvDebt():0)/6,0,1)).toFixed(1),'炎症への小さな上乗せ')+'</div>';
 const note='<div class="li sub">体の炎症が強いと、だるさ・眠気・食欲の低下・人づきあいの意欲の低下・やる気や気分の低下が起こる（病気の行動）、という簡略化したモデルです。睡眠が短い日が続くと風邪をひきやすくなります（7時間未満で約2.9倍、5〜6時間で約4.2倍という研究の結果に合わせた仮説）。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('炎症と病気の行動（簡略化したモデル）',cards+eff+note);
}});
