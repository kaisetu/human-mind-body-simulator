/* 自律神経：交感神経と副交感神経（主に迷走神経）が、心臓・血管・
   消化管・汗腺などへ送る制御信号の強さをモデル化する。安静時は
   副交感が優位で心拍にブレーキをかけ（迷走神経ブレーキ）、運動・
   痛み・ストレス・カフェインでは副交感が素早く引っ込み（数秒〜
   分）、交感が遅れて立ち上がる。睡眠と、呼気を長くする呼吸では
   副交感が戻る。交感優位が長く続くと回復予備能が削れ、副交感の
   戻りが鈍くなる。心拍変動の RMSSD は主に迷走神経トーンを反映
   するため、その目安も換算する。心拍・血圧そのもの（循環系）、
   ホルモン（内分泌系）、発汗量（皮膚・体温系）、消化の進行
   （消化系）は既存系が担当し、ここでは既存状態を読んで制御信号
   の換算だけを行い、ほかの状態へ書き込まない（ansCmd で公開）。
   出典：Thayer & Lane 2000, J Affect Disord（中枢自律神経
   ネットワークと迷走神経トーン、負荷時の副交感撤退と回復）；
   Benarroch 1993, Neurology（中枢自律神経ネットワークの構成）。
   係数・しきい値はゲーム用。簡略化したモデル。診断や助言では
   ありません。index.html への読み込みは統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する */
function ansNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function ansDefaults(){return{sns:20,pns:60,reserve:90,load:0,logDay:0}}
function ansRepair(){
 if(!S.ans||typeof S.ans!=='object'||Array.isArray(S.ans))S.ans=ansDefaults();
 const A=S.ans,D=ansDefaults();
 A.sns=ansNum(A.sns,D.sns,0,100);
 A.pns=ansNum(A.pns,D.pns,0,100);
 A.reserve=ansNum(A.reserve,D.reserve,0,100);
 A.load=ansNum(A.load,D.load,0,100);
 A.logDay=ansNum(A.logDay,0,0,1e9);
 return A;
}
/* バランス指標：-100（副交感優位）〜 +100（交感優位） */
function ansBalance(A){const t=A.sns+A.pns;
 return t>0?clamp(100*(A.sns-A.pns)/t,-100,100):0}
/* RMSSD の目安（ms）：迷走神経トーンと予備能で増え、交感で減る */
function ansRmssd(A){return clamp(12+0.55*A.pns*A.reserve/100
 -0.12*A.sns,3,120)}
extReg({name:'autonomic',defaults:ansDefaults,
step(dt){
 const A=ansRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限。dt の単位は分 */
 const h=dt/60;
 const fatigue=ansNum(S.fatigue,20,0,100);
 const asleep=!!S.asleep;
 /* 入力は main の実在状態を読む（痛み・胃内容物は ext-physio.js の
    S.ph、運動は S.exBoost、カフェインは S.caffeine mg、長い呼気は
    「呼吸を整える」行動中を目安にする） */
 const ph=(S.ph&&typeof S.ph==='object')?S.ph:null;
 const stress=asleep?0:ansNum(S.stress,15,0,100);
 const pain=ph?ansNum(ph.pain,0,0,100):0;
 const exer=asleep?0:ansNum(S.exBoost,0,0,100);
 const caff=ansNum(S.caffeine,0,0,1000)/200; /* 200mgで1 */
 const exhale=asleep?0.55:(S.curAct==='meditate'?0.7:0.45);
 const meal=asleep||!ph?0:ansNum(ph.gut,0,0,100);
 /* 目標値：安静時は副交感優位。負荷で副交感が引き、交感が上がる。
    予備能が低いと副交感の天井が下がる */
 const drive=clamp(0.45*stress+0.5*pain+0.8*exer+18*caff,0,120);
 let snsT=clamp(18+0.75*drive+0.1*fatigue,3,100);
 let pnsT=clamp(62-0.55*drive+40*Math.max(0,exhale-0.5)
  +0.15*meal,2,95)*(0.45+0.55*A.reserve/100);
 if(asleep){snsT=clamp(10+0.3*pain,3,60);
  pnsT=clamp(78-0.3*pain,5,95)*(0.45+0.55*A.reserve/100)}
 /* 応答速度：副交感（迷走神経）は速く、交感は遅い */
 A.pns+=(pnsT-A.pns)*(1-Math.exp(-dt/1));
 A.sns+=(snsT-A.sns)*(1-Math.exp(-dt/6));
 /* 負荷の蓄積と回復予備能：交感優位の持続で削れ、睡眠と安静で戻る */
 if(A.sns>55)A.load=clamp(A.load+(A.sns-55)*0.08*h,0,100);
 else A.load*=Math.exp(-h/(asleep?4:10));
 if(A.sns>60)A.reserve=clamp(A.reserve-(A.sns-60)*0.05*h,5,100);
 else A.reserve=clamp(A.reserve+(asleep?2.2:0.7)*h
  *(A.pns>50?1:0.4),5,100);
 ansRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:A.logDay;
 if(A.reserve<35&&A.load>50&&A.logDay!==day&&typeof lg==='function'){
  A.logDay=day;
  lg('warn','交感神経の優位が長く続いています（回復予備能が下がる状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const A=ansRepair();
 const bal=Math.round(ansBalance(A));
 const cards='<div class="cards">'
  +xcard('交感神経活動',Math.round(A.sns)+' %','運動・痛み・ストレスで遅れて立ち上がる信号')
  +xcard('副交感神経活動',Math.round(A.pns)+' %','安静・睡眠・長い呼気で戻る迷走神経のブレーキ')
  +xcard('自律神経バランス',(bal>0?'+':'')+bal,'-100が副交感優位、+100が交感優位')
  +xcard('回復予備能',Math.round(A.reserve)+' %','交感優位の持続で削れ、睡眠で戻る余力')
  +xcard('負荷の蓄積',Math.round(A.load)+' %','交感優位が続いた時間の積み上がり')
  +xcard('心拍変動 RMSSD の目安',Math.round(ansRmssd(A))+' ms','主に迷走神経トーンを反映する指標の換算')
  +'</div>';
 const note='<div class="li sub">安静時は副交感神経が心拍にブレーキをかけ、負荷では副交感が素早く引っ込んで交感神経が遅れて立ち上がります（Thayer &amp; Lane 2000；Benarroch 1993）。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('自律神経',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、心拍・血圧・発汗・
   消化への配線に使う）。いまは表示と記録だけ。hrDrive は安静時
   心拍への上乗せ目安（bpm換算、配線側で使う）。 */
function ansCmd(){const A=ansRepair();
 return{sns:A.sns,pns:A.pns,balance:ansBalance(A),
  reserve:A.reserve,load:A.load,rmssd:ansRmssd(A),
  hrDrive:clamp(0.55*A.sns-0.35*A.pns,-25,55)}}
