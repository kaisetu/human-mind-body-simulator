/* 消化・代謝：消化管内の三大栄養素の内訳、アミノ酸プール、食事誘発性熱産生、尿への糖の流出の目安
   （簡略化したモデル。診断や助言ではありません）。
   Gemini 材料メモ（2026-12-09-digestion-metabolism.md）を土台に、main に既にある分と重ならない範囲だけを実装する。
   重なりの切り分け（main の現物を確認して決定）：
   - 血糖値 P.gl・インスリン P.insulin・グルカゴン P.glucagon・グレリン・レプチン・体脂肪 P.fatMass・
     基礎代謝のエネルギー収支は ext-physio.js が既に担当。このモジュールはそれらを読み、書き込まない。
   - 筋グリコーゲン・肝グリコーゲン・血中乳酸・糖と脂肪の燃料の割合は ext-energy.js が既に担当。
     このモジュールは作らない。
   - 尿の生成・ADH・浸透圧は ext-kidney.js が既に担当（S.glucose を読んでいる）。腎閾値を超えた糖の流出量は
     このモジュールで目安だけを出し、P.urine・P.na には書き込まない（将来 ext-kidney.js への配線用に窓口を置く）。
   - 食事の入力は ext-physio.js の phMeal(kcal)（「食べる」で 700 kcal、P.gut に 60 加算）が担当。
     このモジュールは P.gut の増減を読み、増えた分を三大栄養素に振り分けるだけ。食事の内容は選べないため、
     振り分けの割合は標準的な食事の目安（エネルギー比で炭水化物 55%・タンパク質 17%・脂質 28%）というゲーム用の仮定。
   - 食事誘発性熱産生（DIT）は ext-thermo.js（main配線済み）の熱産生へは足さない。
     phMeal は摂取kcalの85%だけを体脂肪へ加算済みで、DITを熱・支出へそのまま足すと
     熱損失を二重に数えるため、このモジュールでは値だけを出し窓口 mtDIT() を置く。
   このモジュールが新しく扱うのは、消化管内の三大栄養素の内訳（P.gut の中身）・アミノ酸プール・
   食事誘発性熱産生・腎閾値を超えた糖の流出の目安だけ。
   食事誘発性熱産生は栄養素で違う（タンパク質 20〜30%、炭水化物 5〜10%、脂質 0〜3%。Westerterp 2004,
   Nutr Metab 1:5）。熱は吸収と同時に全部出るのではなく、吸収した分の熱コストをためておき、
   半減期約2時間で少しずつ出すものとして計算する。腎臓の糖の再吸収は血糖値が約 180 mg/dL を超えると
   追いつかなくなる（Guyton & Hall『医科生理学』）。係数（振り分け割合・排出の速さ・尿への流出の換算）はゲーム用。
   index.html への配線と出典記録（sources/ 分割方式と CHANGELOG.md）は統合担当が行う。
   導入時の既存 P.gut は新規の食事として扱わず、標準割合の内訳として初期化する
   （DIT・アミノ酸流入は付けない）。長いスキップで食事と吸収が同じ dt 内にあると
   流入を検出できない近似を含む（有界性のみ保証）。 */
function mtNum(v,d){return typeof v==='number'&&Number.isFinite(v)?v:d}
function mtRepair(){
 if(!S.mt||typeof S.mt!=='object'||Array.isArray(S.mt))S.mt={c:0,p:0,f:0,amino:100,pool:0,dit:0,gluU:0,prevGut:0,day:1,maxDit:0,logDay:0,init:0};
 const Y=S.mt;
 Y.c=clamp(mtNum(Y.c,0),0,10000);Y.p=clamp(mtNum(Y.p,0),0,10000);Y.f=clamp(mtNum(Y.f,0),0,10000);
 Y.amino=clamp(mtNum(Y.amino,100),0,200);Y.pool=clamp(mtNum(Y.pool,0),0,10000);
 Y.dit=clamp(mtNum(Y.dit,0),0,10000);Y.gluU=clamp(mtNum(Y.gluU,0),0,500);
 Y.prevGut=clamp(mtNum(Y.prevGut,0),0,10000);Y.maxDit=clamp(mtNum(Y.maxDit,0),0,10000);
 Y.day=clamp(Math.floor(mtNum(Y.day,1)),1,100000);
 Y.logDay=clamp(Math.floor(mtNum(Y.logDay,0)),0,100000);
 Y.init=mtNum(Y.init,0)?1:0;return Y;
}
extReg({name:'mt',defaults(){return{c:0,p:0,f:0,amino:100,pool:0,dit:0,gluU:0,prevGut:0,day:1,maxDit:0,logDay:0,init:0}},
step(dt){
 const Y=mtRepair();if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,30*1440);
 const d=clamp(Math.floor(mtNum(dayNo(),Y.day)),1,100000);
 if(d!==Y.day){Y.day=d;Y.maxDit=0}
 const P=(S.ph&&typeof S.ph==='object')?S.ph:{};
 const gut=clamp(mtNum(P.gut,0),0,10000);
 const gl=clamp(mtNum(S.glucose,90),0,400);
 const ex=clamp(mtNum(S.exBoost,0),0,100);
 if(!Y.init){Y.init=1;Y.c=gut*0.55;Y.p=gut*0.17;Y.f=gut*0.28;Y.prevGut=gut}
 /* P.gut の増減を読む。増えた分は食事の流入として三大栄養素に振り分ける（エネルギー比の目安）。
    P.gut 60 ≒ 700 kcal なので、1 単位 ≒ 11.7 kcal。 */
 if(Y.c+Y.p+Y.f<=0&&gut>0&&gut<=Y.prevGut){Y.c=gut*0.55;Y.p=gut*0.17;Y.f=gut*0.28}
 const delta=gut-Y.prevGut;
 let inflow=0;
 if(delta>0){inflow=delta;Y.c+=delta*0.55;Y.p+=delta*0.17;Y.f+=delta*0.28}
 /* 吸収：ext-physio.js が P.gut を毎分約 3% 減らす。このモジュールは減った分を、炭水化物が速く、
    タンパク質が次に、脂質が遅い割合で内訳から引く。合計が P.gut とずれないよう最後に合わせる。 */
 const abs=Math.max(0,Y.prevGut+inflow-gut);
 if(abs>0){
  /* 個別上限に当たった分は残りの栄養素へ再配分する（取りこぼし防止） */
  let tc=0,tp=0,tf=0,rem=abs;
  for(let i=0;i<3&&rem>1e-9;i++){
   const wc=1.3*(Y.c-tc),wp=1.0*(Y.p-tp),wf=0.6*(Y.f-tf),ws=wc+wp+wf;
   if(ws<=0)break;
   const ac=Math.min(Y.c-tc,rem*wc/ws),ap=Math.min(Y.p-tp,rem*wp/ws),af=Math.min(Y.f-tf,rem*wf/ws);
   tc+=ac;tp+=ap;tf+=af;rem-=ac+ap+af;
   if(ac+ap+af<=1e-12)break;
  }
  if(tc+tp+tf>0){
   Y.c-=tc;Y.p-=tp;Y.f-=tf;
   /* 吸収した分の熱コストをプールへためる（タンパク質 25%、炭水化物 7%、脂質 2%）。
      アミノ酸プールには吸収したタンパク質（g）が入る。 */
   const kC=tc*11.7,kP=tp*11.7,kF=tf*11.7;
   Y.pool+=(0.07*kC+0.25*kP+0.02*kF);
   Y.amino=clamp(Y.amino+tp*11.7/4,0,200);
  }
 }
 /* 食事誘発性熱産生：プールした熱コストが半減期約2時間（毎分 0.5%）で出る。表示は kcal/日換算。
    アミノ酸プールはふだんの代謝と運動後の修復で少しずつ減り、血糖値が低いときは糖新生のために余分に使う
    （P.gl には書き込まない）。ふつうの食事（1日3食・計90 gのタンパク質）でほぼつり合う速さにしてある。 */
 const heat=Y.pool*(1-Math.exp(-0.005*dt)); /* 指数減衰（大dtでも放出量がプールを超えない） */
 Y.pool=Math.max(0,Y.pool-heat);
 Y.dit=(heat/dt)*1440;
 Y.amino=clamp(Y.amino-(0.0625+ex*0.002+(gl<80?0.02:0))*dt,0,200); /* 0.0625g/分=90g/日 */
 const sum=Y.c+Y.p+Y.f;
 if(sum>0&&gut>=0){const s=gut/sum;Y.c*=s;Y.p*=s;Y.f*=s}
 if(Y.c<0)Y.c=0;if(Y.p<0)Y.p=0;if(Y.f<0)Y.f=0;
 Y.prevGut=gut;
 if(Y.dit>Y.maxDit)Y.maxDit=Y.dit;
 /* 尿への糖の流出：血糖値が腎閾値（約 180 mg/dL）を超えた分だけ、尿へ糖が出る目安。 */
 const guT=gl>180?(gl-180)*0.5:0;
 Y.gluU+=(guT-Y.gluU)*Math.min(1,0.2*dt);
 if(gl>180&&Y.logDay!==d){Y.logDay=d;lg('warn','血糖値が腎閾値（約180）の目安を超え、尿へ糖が出ている可能性があります')}
},
panel(t){
 if(t!=='physio')return '';
 const Y=mtRepair();
 const gl=clamp(mtNum(S.glucose,90),0,400);
 const gC=Y.c*11.7/4,gP=Y.p*11.7/4,gF=Y.f*11.7/9;
 const ditTag=Y.dit>=100?'食後で高め':Y.dit>=30?'食後でやや高め':'ほぼなし（食後しばらくすると上がる）';
 const gluTag=Y.gluU>0.05?'腎閾値を超えた分が尿へ出ている目安':'なし（血糖値が約180以下）';
 const amTag=Y.amino<40?'少なめ（タンパク質の補給の目安）':Y.amino<120?'標準的':'多め';
 const cards='<div class="cards">'+xcard('消化管内の炭水化物',Math.round(gC)+' g','P.gut のうち炭水化物の目安')+xcard('消化管内のタンパク質',Math.round(gP)+' g','P.gut のうちタンパク質の目安')+xcard('消化管内の脂質',Math.round(gF)+' g','P.gut のうち脂質の目安')+xcard('アミノ酸プール',Math.round(Y.amino)+' g',amTag)+'</div><div class="cards">'+xcard('食事誘発性熱産生',Math.round(Y.dit)+' kcal/日',ditTag)+xcard('今日の熱産生の最大',Math.round(Y.maxDit)+' kcal/日','食事のあとの熱産生の最大')+xcard('尿への糖の流出',Y.gluU.toFixed(1)+' g/日',gluTag)+xcard('血糖値',Math.round(gl)+' mg/dL','ext-physio.js の値')+'</div>';
 const note='<div class="li sub">食事で入った分を三大栄養素に分けて追います。消化の速さは炭水化物が速く、脂質が遅いものとしています（ゲーム用の仮定）。食事のあと体が熱を作る量（食事誘発性熱産生）は、タンパク質で20〜30%、炭水化物で5〜10%、脂質で0〜3%です（Westerterp 2004）。血糖値が約180 mg/dLを超えると、腎臓の再吸収が追いつかず尿へ糖が出ます（Guyton &amp; Hall『医科生理学』）。血糖値・インスリン・グリコーゲン・乳酸はほかのモジュールが計算した値で、このモジュールは書き込みません。数値や係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('消化・代謝（三大栄養素・アミノ酸・食後の熱産生）',cards+note);
}});
/* ほかのモジュール・将来の行動から読む窓口。いまは表示と記録だけ。食事誘発性熱産生は将来 ext-thermo.js へ、
   尿への糖の流出は将来 ext-kidney.js へ配線するための値を置いておく。 */
function mtAmino(){return mtRepair().amino}
function mtDIT(){return mtRepair().dit}
function mtGluU(){return mtRepair().gluU}
function mtGutC(){return mtRepair().c*11.7/4}
function mtGutP(){return mtRepair().p*11.7/4}
function mtGutF(){return mtRepair().f*11.7/9}
