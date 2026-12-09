/* 運動のエネルギー代謝：筋グリコーゲンと肝グリコーゲン、血中乳酸、糖と脂肪の燃料の割合（簡略化したモデル。作業：Claude、2026-12-09）。
   体は糖（グリコーゲン）と脂肪を燃やして動く。運動が強いほど糖の割合が増え、脂肪の割合が減る（クロスオーバー概念：Brooks & Mercier 1994。Romijn ほか 1993：強度とともに筋グリコーゲンの酸化が増える）。
   食事で筋グリコーゲンを増やすと、強い運動（最大酸素摂取量の約75%）を続けられる時間がのびる（Bergström ほか 1967）。貯蔵量は筋に平均約500 g（300〜700 g）、肝に平均約80 g（0〜160 g）（Murray & Rosenbloom 2018）。
   血中乳酸は、乳酸閾値（最大酸素摂取量の何割か。体力が高いほど高い。「4 mmol/L」の考え方：Heck ほか 1985）を超えると増え、運動をやめると薄れる（ゲームでは半減期を約20分とした）。
   食べたものの吸収は ext-physio.js の P.gut から、運動の強さは行動（運動・散歩）と体力 P.endurance から決める。
   係数（満タンの量・使う速さ・満たす速さ・乳酸閾値の式・壁のしきい値）はゲーム用の仮説（実測値ではない）。診断や助言ではありません。出典の確認は sources/2026-12-09b.md。 */
const EN={mgMax:500,lgMax:100,fill:1.0};
function enInt(){const Y=S.en;if(!Y)return 0.1;return S.min<Y.exEnd?Y.I:(S.asleep?0.05:0.1)} /* いまの運動の強さ（最大酸素摂取量に対する割合） */
function enLT(){const P=S.ph||{};return clamp(0.42+0.003*(P.endurance==null?40:P.endurance),0.4,0.8)} /* 乳酸閾値（ふつうの人で約5〜6割。体力で上がる。ゲーム用） */
function enCarb(I){return clamp(0.35+0.6*I,0.3,0.95)} /* 燃料に占める糖の割合：強いほど増える */
function enWall(once){const Y=S.en,d=dayNo();Y.wall=1;if(once){S.stamina=clamp(S.stamina-10);S.mood=clamp(S.mood-3)}if(Y.logDay!==d){Y.logDay=d;Y.walls++;lg('warn','筋グリコーゲンが少なくなり、体が急に重い（壁）。食べると戻る。')}}
function enGlyPct(){return S.en?Math.round(S.en.mg/EN.mgMax*100):0}
extReg({name:'en',defaults(){return{mg:450,lg:80,lac:1,peak:1,cpk:0.45,mn:450,carb:0.45,I:0.1,exEnd:-1,wall:0,walls:0,day:1,use:0,logDay:0}},
onAction(id,auto){const Y=S.en;if(!Y||(id!=='exercise'&&id!=='walk'))return;
 const P=S.ph||{},e=P.endurance==null?40:P.endurance,dur=(ACT[id]&&ACT[id].dur)||40;
 const I=id==='exercise'?clamp(0.82-0.004*e,0.55,0.8):clamp(0.38-0.002*e,0.25,0.38);
 if(auto){Y.exEnd=S.min+dur;Y.I=I;return} /* 自律モードは行動の初めに呼ばれ、そのあとの時間を step が計上する */
 /* 手動：engine-dialogue.js の doAction は、行動の時間を進めたあとに呼ぶ。過ぎた時間の分をまとめて計上する */
 const cb=enCarb(I),cg=(I>0.5?7.8:4.0)*cb/4;
 Y.carb=cb;if(cb>Y.cpk)Y.cpk=cb;Y.mg=Math.max(0,Y.mg-cg*0.8*dur);if(Y.mg<Y.mn)Y.mn=Y.mg;Y.lg=Math.max(0,Y.lg-cg*0.2*dur);Y.use+=cg*dur;
 Y.lac=clamp(Math.max(Y.lac,1+Math.max(0,I-enLT())*18+0.3),0.5,12);if(Y.lac>Y.peak)Y.peak=Y.lac;
 if(Y.mg<50)enWall(true)},
step(dt){
 const Y=S.en;if(!Y||!(dt>0))return;
 const P=S.ph||{},d=dayNo();
 if(d!==Y.day){Y.day=d;Y.use=0;Y.peak=Y.lac;Y.cpk=Y.carb;Y.mn=Y.mg}
 const I=enInt(),ex=S.min<Y.exEnd;
 /* 燃料：強さで糖の割合が決まる。運動中の消費は 運動 7.8・散歩 4.0 kcal/分（ゲームの運動 350 kcal÷45 分）、安静は糖の使い方を別に決める */
 Y.carb+=(enCarb(I)-Y.carb)*Math.min(1,0.2*dt);if(Y.carb>Y.cpk)Y.cpk=Y.carb; /* cpk＝今日の糖の割合の最大（図鑑の判定用） */
 const kcal=ex?(Y.I>0.5?7.8:4.0):0,cg=kcal*Y.carb/4; /* 運動中の糖の消費（g/分） */
 /* 使う：運動中は糖の8割を筋グリコーゲンから、2割を肝（血糖の放出）から。安静でも肝は血糖を保つために少しずつ使う */
 const mUse=(ex?cg*0.8:0.01)*dt,lUse=((S.asleep?0.035:0.05)+(ex?cg*0.2:0))*dt;
 Y.mg=Math.max(0,Y.mg-mUse);if(Y.mg<Y.mn)Y.mn=Y.mg;Y.lg=Math.max(0,Y.lg-lUse);Y.use+=mUse+lUse; /* mn＝今日の筋グリコーゲンの最低（図鑑の判定用） */
 /* 満たす：食事の吸収（P.gut。ext-physio.js と同じ式で、このステップに吸収された分）。まず肝へ4割、残りを筋へ、あふれたら肝へ */
 const ab=(P.gut||0)*(Math.exp(0.03*dt)-1);let f=ab*EN.fill;
 if(f>0){const a1=Math.min(EN.lgMax-Y.lg,0.4*f);Y.lg+=a1;f-=a1;const a2=Math.min(EN.mgMax-Y.mg,f);Y.mg+=a2;f-=a2;Y.lg+=Math.min(EN.lgMax-Y.lg,f)}
 /* 乳酸：閾値を超えた分だけ増え（速い）、運動をやめると半減期約20分で薄れる */
 const tg=1+Math.max(0,I-enLT())*18+(ex?0.3:0);
 Y.lac=clamp(Y.lac+(tg-Y.lac)*Math.min(1,(tg>Y.lac?0.25:0.035)*dt),0.5,12);
 if(Y.lac>Y.peak)Y.peak=Y.lac;
 /* 体への影響（小さく）：乳酸が閾値（約4）を超える分と、筋グリコーゲンが少ない分は疲れを足す。壁＝運動中に筋グリコーゲンが50 g を切ると体力と気分が急に落ちる */
 S.fatigue=clamp(S.fatigue+clamp((Y.lac-4)*0.03,0,0.3)*dt+(Y.mg<120?(120-Y.mg)/120*0.012*dt:0));
 if(ex&&Y.mg<50){S.stamina=clamp(S.stamina-0.25*dt);S.mood=clamp(S.mood-0.05*dt);enWall(false)}
 else if(Y.mg>80)Y.wall=0;
},
panel(t){
 if(t!=='physio')return '';
 const Y=S.en;if(!Y)return '';
 const I=enInt(),LT=enLT();
 const cards='<div class="cards">'+xcard('筋グリコーゲン',Math.round(Y.mg)+' g',enGlyPct()+'%（満タン約'+EN.mgMax+' g）')+xcard('肝グリコーゲン',Math.round(Y.lg)+' g','食事で満ち、空腹で減る（満タン約'+EN.lgMax+' g）')+xcard('血中乳酸',Y.lac.toFixed(1)+' mmol/L','安静時 約1、閾値の目安 約4。今日の最大 '+Y.peak.toFixed(1))+xcard('燃料の割合','糖 '+Math.round(Y.carb*100)+'%／脂肪 '+Math.round((1-Y.carb)*100)+'%','運動が強いほど糖が増える')+'</div>'
  +'<div class="cards">'+xcard('運動の強さ',Math.round(I*100)+'%','最大酸素摂取量に対して。安静は約10%')+xcard('乳酸閾値',Math.round(LT*100)+'%','これを超えると乳酸が増える。体力で上がる（ゲーム用）')+xcard('今日の糖の消費',Math.round(Y.use)+' g','筋と肝のグリコーゲンの合計')+xcard('壁にぶつかった回数',Y.walls+' 回','運動中に筋グリコーゲンが50 g を切った日')+'</div>';
 const note='<div class="li sub">体は糖（グリコーゲン）と脂肪を燃やして動きます。運動が強いほど糖の割合が増え、脂肪の割合が減ります（Brooks & Mercier 1994）。筋グリコーゲンが多いほど、強い運動を長く続けられます（Bergström ほか 1967）。貯蔵量は筋に平均約500 g、肝に平均約80 gです（Murray & Rosenbloom 2018）。乳酸は閾値を超えると増え、運動をやめると薄れます。グリコーゲンの満たす・使う速さ、閾値の式、壁のしきい値はゲーム用の仮説で、簡略化したモデルです。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('運動のエネルギー代謝（グリコーゲンと乳酸）',cards+note);
}});
