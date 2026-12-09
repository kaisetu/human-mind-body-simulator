/* 呼吸の調節（簡略化したモデル。作業：Claude。ChatGPT の提案 PR #14 を組み込んだもの）
   代謝で生じる CO2 を、脳幹の呼吸中枢が化学受容器の入力（CO2 への反応の約2/3は中枢、約1/3は頸動脈小体）から
   換気を決めて吐き出す。眠ると一回換気量が減って換気が下がり（覚醒→ノンレム→レム）、CO2 がわずかにたまる。
   不安で呼吸が代謝の必要より多くなると CO2 が下がる（過換気。めまいが出ることがある。本モデルでは集中の低下とめまいのみを簡略化して表現し、しびれは扱わない）。
   値はすべて相対値（ふつう＝0 または 1）で、血液ガスの実測値・診断値ではない。出典は ext-about2.js と SOURCES.md。
   書き込むのは S.resp と、過換気ぎみのときの集中（S.focus）の小さな低下だけ。呼吸数 S.ph.rr は ext-physio.js のもの。 */
const RS_G=0.8; /* CO2 がたまったときに換気を増やす強さ（ゲーム用） */
function rsStage(){if(!S.asleep)return 'w';return sleepStage(S.min-S.sleepStart)}
extReg({name:'resp',defaults(){return{co2:0,vent:1,need:1,cen:0,per:0,o2:100,hypo:0,peakV:1,logDay:0,day:1}},
step(dt){ /* dt はゲーム内「分」。advance() が1回あたり最大5分に刻むため dt は 0〜5。R.hypo は分単位でたまる。 */
 const R=S.resp;if(!R)return;
 const d=dayNo();if(d!==R.day){R.day=d;R.hypo=0;R.peakV=R.vent}
 const st=rsStage(),aw=st==='w';
 const med=aw&&S.curAct==='meditate'&&S.min<(S.busyUntil||0);
 /* 代謝による CO2 の産生（安静時＝1。運動で増え、眠ると少し下がる。係数はゲーム用） */
 R.need=(aw?1:0.85)+(S.exBoost||0)*0.04+((S.ph&&S.ph.shiver)||0)*0.004;
 /* 呼吸中枢：覚醒時の土台（眠ると下がる）＋化学受容（中枢 2/3・頸動脈小体 1/3、低酸素は頸動脈小体）＋不安の上乗せ */
 const base=aw?1:st==='r'?0.82:0.88,chem=RS_G*R.co2; /* 浅い睡眠（仮眠含む）・深い睡眠を 0.88、レム睡眠を 0.82 と簡略化 */
 R.cen=chem*2/3;R.per=chem/3+Math.max(0,92-R.o2)*0.05; /* 低酸素項は通常時はほぼ 0。将来、低酸素・高負荷の拡張で R.o2 が下がったときに作動する安全弁 */
 const anx=aw&&!med?Math.max(0,(S.anxiety||0)-55)*0.006+Math.max(0,(S.stress||0)-75)*0.002:0;
 const tgt=Math.max(0.3,R.need*base*(med?0.95:1)+R.cen+R.per+anx);
 R.vent+=(tgt-R.vent)*Math.min(0.6,0.3*dt); /* dt=5 でも1ステップで目標へ張り付かないよう上限 0.6。dt=1 の動きは変わらない */
 /* CO2 は「産生 − 排出」で変わる。排出は換気と CO2 の濃さの積（CO2 が少ないと同じ換気でも出ていく量が減る） */
 R.co2=clamp(R.co2+(R.need-R.vent*(1+0.25*R.co2))*0.5*Math.min(0.8,0.2*dt),-1.5,1.5); /* dt=5 でも1ステップの変化を 0.4 までに抑える。dt=1 の動きは変わらない */
 /* 血液の酸素化（相対値）：換気が足りないと少し下がる。病気のときは少し下げる */
 const o2t=clamp(100-Math.max(0,R.co2-0.15)*10-(typeof sick==='function'&&sick()?2:0),80,100);
 R.o2+=(o2t-R.o2)*Math.min(1,0.2*dt);
 if(R.vent>R.peakV)R.peakV=R.vent;
 /* 過換気ぎみ（CO2 が低い）：めまいで集中が少し落ちる（ゲーム用。ログは1日1回） */
 if(aw&&R.co2<-0.25){
  R.hypo+=dt;S.focus=clamp(S.focus-(-R.co2-0.25)*0.05*dt);
  if(R.logDay!==d&&R.hypo>=15){R.logDay=d;lg('mind','息が浅く速い。過換気ぎみで、少しめまいがする（不安で呼吸が増えすぎている）。')}
 }
},
panel(t){
 if(t!=='physio'||!S.resp)return '';
 const R=S.resp,st=rsStage(),f=(v,n)=>{const x=Math.abs(v)<0.5*Math.pow(10,-n)?0:v;return (x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(n)};
 const why=R.co2<-0.25?'過換気ぎみ（CO2 が少ない）':st!=='w'?(st==='r'?'レム睡眠で換気が下がっている':'眠っていて換気が少し下がっている'):(S.exBoost||0)>8?'運動で CO2 が増え、換気も増えている':'ふつう';
 const rr=S.ph&&S.ph.rr?Math.round(S.ph.rr)+' 回/分':'—';
 const cards='<div class="cards">'+
  xcard('換気（安静時＝1）',R.vent.toFixed(2),why)+
  xcard('CO2 の目安（ふつう＝0）',f(R.co2,2),R.co2>0.05?'少したまっている':R.co2<-0.05?'少ない':'釣り合っている')+
  xcard('呼吸中枢への上乗せ',f(R.cen,2)+' ／ '+f(R.per,2),'中枢 ／ 頸動脈小体（CO2 への反応は中枢が約2/3）')+
  xcard('血液の酸素化（相対値）',Math.round(R.o2),'呼吸数 '+rr+'（生理の値）')+
  xcard('今日の最大の換気',R.peakV.toFixed(2),'過換気ぎみ '+Math.round(R.hypo)+' 分')+'</div>';
 const note='<div class="li sub">代謝で生じた CO2 を、脳幹の呼吸中枢が化学受容器の入力で換気を増減して吐き出す流れの、簡略化したモデルです。眠ると換気が下がって CO2 がわずかにたまり、不安で呼吸が増えすぎると CO2 が下がります（過換気）。「呼吸を整える」で落ち着くと戻ります。値は相対値で、血液ガスの実測値・診断値ではありません。出典は「データについて」。</div>';
 return xpanel('呼吸の調節（簡略化したモデル）',cards+note);
}});
/* ほかのモジュールから読むための窓口 */
function rsCO2(){return (S.resp&&S.resp.co2)||0}
function rsVent(){return (S.resp&&S.resp.vent)||1}
