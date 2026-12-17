/* 血液・循環：心拍出量・一回拍出量・全末梢血管抵抗・平均血圧の目安（簡略化したモデル。診断や助言ではありません）。
   Gemini 材料メモ（2026-12-09-blood-circulation.md）を土台に、main に既にある分と重ならない範囲だけを実装する。
   重なりの切り分け（main の現物を確認して決定）：
   - 心拍数 S.hr は engine-sim.js が既に担当（覚醒・アドレナリン・運動・病気で動く）。このモジュールは読むだけで書き込まない。
   - 収縮期血圧 P.sys・拡張期血圧 P.dia は ext-physio.js が既に担当（ストレス・運動・カフェイン・睡眠・体力などで動く）。
     このモジュールはそれらから平均血圧 MAP = DBP + (SBP-DBP)/3 を導くだけで、自分では血圧を作らない。
   - 循環血液量 P.bv は ext-physio.js・ext-kidney.js が既に担当（相対値 70〜115）。メモの bloodVolume（L）は作らず、P.bv を読むだけ。
   - 心拍変動 P.hrv・呼吸数 P.rr も ext-physio.js が既に担当しているため繰り返さない。
   - カフェイン・アドレナリンは S.hr・P.sys 経由で既に反映されているため、このモジュールでは別に係数をかけない（二重計上を避ける）。
   このモジュールが新しく扱うのは一回拍出量 SV・心拍出量 CO・全末梢血管抵抗 TVR（相対値）だけ。
   SV は血液量・体力・運動強度・深い睡眠・起立直後の負荷で決まり、CO = HR × SV / 1000、TVR は MAP / CO から
   安静時を 1.0 とした相対値として導く（オームの法則にあたる関係。既定血圧118/76のMAP 90 mmHg・CO 4.9 L/min を基準にする）。
   運動で SV が上がるのは、ふつうの人では最大酸素摂取量の 40〜50% あたりで頭打ちになりやすく、鍛えた人では
   上がり続けることもある（Vella & Robergs 2005, Br J Sports Med 39:190-195）。体力（P.endurance）が高いほど
   頭打ちが遅くなるようにしてある。起立では重力で 500〜800 mL の血液が下半身へ移り、一回拍出量が下がる
   （StatPearls, Orthostasis, PMID 30422533。心拍数はふつう 10〜15 上がるが、その分は engine-sim.js の
   覚醒の上昇が既に担っているため、このモジュールでは SV の一時的な低下と TVR の代償だけを扱う）。
   姿勢の入力操作はゲームにまだないため、起立のきっかけは起床（onWake）だけにする。寝ている間は臥位とみなす。
   ほかのモジュールの状態には書き込まない（表示と記録だけ）。係数（しきい値・重み・変化の速さ）はゲーム用。
   index.html への配線と出典記録（sources/ 分割方式と CHANGELOG.md）は統合担当が行う。 */
extReg({name:'ci',defaults(){return{sv:70,co:4.9,tvr:1,map:90,ortho:0,maxCo:4.9,day:1,logDay:0}},
repair(){const Y=S.ci;if(!Y)return;const d=this.defaults();
 for(const k in d)if(!Number.isFinite(Y[k]))Y[k]=d[k];
 Y.sv=clamp(Y.sv,30,160);Y.co=clamp(Y.co,0.5,30);Y.tvr=clamp(Y.tvr,0.2,3);
 Y.map=clamp(Y.map,30,200);Y.ortho=clamp(Y.ortho,0,1);Y.maxCo=clamp(Y.maxCo,0.5,30)},
onWake(){const Y=S.ci;if(!Y)return;Y.ortho=1},
step(dt){
 const Y=S.ci;if(!Y||!(dt>0)||!Number.isFinite(dt))return;
 this.repair();
 const d=dayNo();
 if(d!==Y.day){Y.day=d;Y.maxCo=Y.co}
 const P=S.ph||{};
 const fin=(v,f)=>(typeof v==='number'&&Number.isFinite(v))?v:f;
 const hr=clamp(fin(S.hr,70),30,220);
 const sys=fin(P.sys,118),dia=fin(P.dia,76);
 const bv=fin(P.bv,100),end=fin(P.endurance,40);
 /* 運動強度：ext-energy.js の enInt()（最大酸素摂取量に対する割合。安静時 0.1）。なければ安静とみなす */
 const ei=(typeof enInt==='function')?enInt():0.1;
 const ex=Math.max(0,ei-0.1);
 /* 一回拍出量の目標値：血液量・体力・運動・深い睡眠・起立直後の負荷で決まる */
 const bvF=clamp(Math.sqrt(bv/100),0.8,1.1);
 const fitF=clamp(1+0.002*(end-40),0.9,1.2);
 const sat=0.15+0.25*(1-clamp((end-30)/65,0,1)); /* 鍛えていないほど早く頭打ちになる */
 const exF=1+0.35*ex/(ex+sat);
 let st='';if(S.asleep&&typeof sleepStage==='function')st=sleepStage(S.min-S.sleepStart);
 const slF=(st==='d')?0.95:1;
 const svT=clamp(70*bvF*fitF*exF*slF*(1-0.2*Y.ortho),30,160);
 Y.sv+=(svT-Y.sv)*Math.min(1,0.5*dt);
 /* 心拍出量：HR × SV / 1000（L/min） */
 const coT=clamp(hr*Y.sv/1000,0.5,30);
 Y.co+=(coT-Y.co)*Math.min(1,0.5*dt);
 if(Y.co>Y.maxCo)Y.maxCo=Y.co;
 /* 平均血圧：ext-physio.js の血圧から導く（Guyton & Hall：MAP = DBP + (SBP-DBP)/3） */
 Y.map=dia+(sys-dia)/3;
 /* 全末梢血管抵抗（相対値）：MAP / CO を安静時（90 / 4.9）で割って 1.0 とする。ゆっくり追従させる */
 if(Y.co>0.5){const tvrT=clamp((Y.map/Y.co)/(90/4.9),0.2,3);Y.tvr+=(tvrT-Y.tvr)*Math.min(1,0.1*dt)}
 /* 起立直後の負荷：圧受容器反射の代償で半減期約2分で戻る */
 Y.ortho*=Math.pow(0.5,dt/2);
 if(!Number.isFinite(Y.sv))Y.sv=70;if(!Number.isFinite(Y.co))Y.co=4.9;
 if(!Number.isFinite(Y.tvr))Y.tvr=1;if(!Number.isFinite(Y.map))Y.map=90;
 if(Y.ortho>0.5&&fin(S.hydration,60)<40&&Y.logDay!==d){Y.logDay=d;lg('warn','起きた直後の循環反応が大きめです（水分が少なめの目安）')}
},
panel(t){
 if(t!=='physio')return '';
 const Y=S.ci;if(!Y)return '';this.repair();
 const P=S.ph||{};
 const fin=(v,f)=>(typeof v==='number'&&Number.isFinite(v))?v:f;
 const hr=fin(S.hr,70);
 const sys=fin(P.sys,118),dia=fin(P.dia,76);
 const tvrTag=Y.tvr<0.8?'低め（運動・暑さで血管が広がっている目安）':Y.tvr<1.2?'標準的':'高め（血管の締まりが強い目安）';
 const coTag=Y.co>=8?'運動などで高め':Y.co<3.5?'低め':'安静時の目安';
 const orTag=Y.ortho>0.5?'起立直後（血液が下半身へたまりやすい）':Y.ortho>0.15?'起立からの回復中':'安定';
 const cards='<div class="cards">'+xcard('心拍数',Math.round(hr)+' bpm','engine-sim.js の値')+xcard('血圧',Math.round(sys)+' / '+Math.round(dia)+' mmHg','ext-physio.js の値')+xcard('平均血圧',Math.round(Y.map)+' mmHg','血圧から計算')+xcard('一回拍出量',Math.round(Y.sv)+' mL','1回の拍動で送り出す血液量')+'</div><div class="cards">'+xcard('心拍出量',Y.co.toFixed(1)+' L/min',coTag)+xcard('全末梢血管抵抗',Y.tvr.toFixed(2)+' 倍',tvrTag)+xcard('起立反応',orTag,'起床直後の血液の移動')+xcard('今日の心拍出量の最大',Y.maxCo.toFixed(1)+' L/min','今日の最大値')+'</div>';
 const note='<div class="li sub">心拍数と血圧はほかのモジュールが計算した値を読み、一回拍出量・心拍出量・血管抵抗だけをこのモジュールで導きます（心拍出量＝心拍数×一回拍出量。平均血圧＝拡張期血圧＋脈圧/3。Guyton & Hall『医科生理学』）。運動で一回拍出量は上がりますが、ふつうの人では最大酸素摂取量の40〜50%あたりで頭打ちになりやすく、鍛えた人では上がり続けることもあります（Vella & Robergs 2005）。起立では500〜800 mLの血液が下半身へ移り、一回拍出量が一時的に下がります（StatPearls, Orthostasis）。数値や係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('血液・循環（心拍出量・血管抵抗）',cards+note);
}});
/* ほかのモジュール・将来の行動から読む窓口（いまは表示と記録だけ）。神経血管カップリングは P.sys を読んでいるため、
   このモジュールの平均血圧・心拍出量は将来の配線用に置いておく。 */
function ciSV(){return (S.ci&&S.ci.sv)||70}
function ciCO(){return (S.ci&&S.ci.co)||4.9}
function ciMAP(){return (S.ci&&S.ci.map)||90}
function ciTVR(){return (S.ci&&S.ci.tvr)||1}
