/* 内分泌・HPA軸（視床下部—下垂体—副腎系）の日内リズムと急性ストレス反応（簡略化したモデル。診断や助言ではありません）。
   コルチゾールとメラトニンは engine-sim.js の drift が動かしている既存の値を読み、ここでは表示と起床後の時間帯の記録だけを行う。
   アドレナリンは engine-sim.js の土台（覚醒・ストレス・運動）に、ストレスの急上昇への速い上乗せ（スパイク）を足して動かす。
   出典：Stalder ほか 2025, Endocr Rev 46(1):43–59（CAR：起床後 30〜45 分で急上昇し、朝のピークのあと2相で下がって深夜に最低）。
   Bowles ほか 2022, Front Neurosci 16:995452（CAR：起床直後の値は 50% 以上上がることが多い。ピークは起床後 30〜60 分）。
   Arendt 2019, J Biol Rhythms（メラトニンは体内時計の時刻信号。DLMO は就寝の約2時間前、ピークは午前2〜4時）。
   アドレナリンの血中半減期 2〜3 分（Prengel ほか 1992 ほか）。係数とスパイクの形はゲーム用。
   配線時の注意：index.html の Muse additions 区画に読み込み行を足す（open PR #7・#9・#32 の解消後に別PRで）。
   engine-sim.js common() が endoAdvanceSpike() を呼び、スパイクを含むアドレナリン目標への drift を1回だけ行う。
   コルチゾール・メラトニンの駆動も engine-sim.js に残す。起床時の +15 は engine.js wake() の簡略処理であり、
   起床後30〜45分の実測CARの経過を再現してはいない。
   SOURCES.md への追記は、SOURCES.md に触れている #11 の解消後に別途行う。 */
/* 急性ストレスによる上乗せだけを更新する。基礎アドレナリンの駆動は engine-sim.js に一本化。 */
function endoAdvanceSpike(dt){
 const X=S.endo;if(!X||!Number.isFinite(dt)||dt<=0)return 0;
 dt=Math.min(dt,5);
 X.spike=Number.isFinite(X.spike)?clamp(X.spike,0,40):0;
 const st=Number.isFinite(S.stress)?S.stress:25,ds=Number.isFinite(X.prevStress)?st-X.prevStress:0;X.prevStress=st;
 if(ds>0.5)X.spike=clamp(X.spike+ds*1.5,0,40);
 X.spike*=Math.pow(0.5,dt/3);
 return X.spike;
}
extReg({name:'endo',defaults(){return{spike:0,prevStress:25,wakeMin:-1,car:0,logDay:0,day:1}},
onWake(){const X=S.endo;if(!X)return;X.wakeMin=S.min;X.car=15},
step(dt){
 const X=S.endo;if(!X)return;
 const d=dayNo();if(d!==X.day){X.day=d;X.logDay=0}
 /* 基礎値とスパイクは common() で既に更新済み。ここでは記録だけ。 */
 if(X.spike>=20&&X.logDay!==d){X.logDay=d;lg('mind','急なストレスでアドレナリンが上がり、心拍が速まる感じがする（数分で落ち着く目安）。')}
},
init(){const d=diagList;diagList=function(){const L=d(),X=S.endo;if(X&&!S.asleep){const h=hour();if(S.melatonin>60&&h>=21)L.push('メラトニンが高まっている：眠気が来やすい時間帯です');if(S.cortisol>75&&h>=22)L.push('夜になってもコルチゾールが高い：ストレスが残っている目安です')}return L}},
panel(t){
 if(t!=='physio')return'';
 const X=S.endo;if(!X)return'';
 const h=hour(),cw=X.wakeMin>=0?S.min-X.wakeMin:-1;
 const cortWhy=cw>=0&&cw<60?'起床から '+Math.round(cw)+' 分（ゲームでは起床時に加算）':h<3?'深夜で低い時間帯':h<9?'起床前から上がり始める時間帯':h<17?'昼へ向けて下がる時間帯':'夜へ向けて下がる時間帯';
 const melWhy=h>=2&&h<4?'ピークの時間帯（午前2〜4時）':h>=20||h<2?'上がり始める時間帯（就寝の約2時間前から）':'昼間は低い';
 const adrWhy=X.spike>5?'急なストレスで上がっている（数分で下がる目安）':'落ち着いている';
 const cards='<div class="cards">'+
  xcard('コルチゾール',Math.round(S.cortisol),cortWhy)+
  xcard('メラトニン',Math.round(S.melatonin),melWhy)+
  xcard('アドレナリン',Math.round(S.adrenaline),adrWhy)+
  xcard('起床からの時間',cw>=0?Math.round(cw)+' 分':'—',cw>=0&&cw<60?'実測CARのピークは起床後30〜45分が目安（ゲームでは起床時に一度加算）':'起床後のピークの時間帯ではない')+'</div>';
 const note='<div class="li sub">視床下部—下垂体—副腎系（HPA軸）のホルモンの日内リズムの、簡略化したモデルです。実測ではコルチゾールは深夜に低く、起床後にピークになります。本作は日内リズムと起床時の一度の加算による簡略化で、CARの時間経過は未再現です。メラトニンは夜の時刻信号で、就寝の約2時間前から上がり、午前2〜4時にピークになります。アドレナリンは急性ストレスで数分で上がり、血中半減期は 2〜3 分です。値は相対値で、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('内分泌・HPA軸と交感神経系（簡略化したモデル）',cards+note);
}});
