/* 骨・関節・姿勢：骨密度の目安・骨代謝バランス・関節負荷・こわばり・軟骨の潤い・姿勢の偏り（簡略化したモデル。診断や助言ではありません）。
   骨の作り替えは数週間〜数ヶ月かけて進むため、骨密度の目安は代謝バランス（形成−吸収の傾き）でゆっくり積分する。
   無負荷が続くときの低下の上限は、17週間の臥床で全身 −1.4%・腰椎 −3.9%（月あたり約1%）という実測に合わせた
   （LeBlanc ほか 1990, J Bone Miner Res 5:843-50；Spector ほか 2009 も股関節・骨盤・踵で月約1%の低下）。
   荷重運動が形成側へ傾ける考え方は Frost 1987 のメカノスタット理論、栄養の参照は厚生労働省『日本人の食事摂取基準（2025年版）』。
   18〜29歳のCa推奨量は男性800・女性650 mg/日、成人の耐容上限量は3,000 mg/日、ビタミンD目安量は男女9.0 µg/日。
   Y.ca=700 mg/日は食事入力が未実装のための固定ゲーム値で、推奨量を表すものではない。保存値の上限3,000 mg/日はデータ防御用の範囲であり、摂取目標ではない。
   骨代謝の時間スケールは Guyton and Hall 生理学による。
   関節・姿勢は短期の動き：同じ姿勢が続くとこわばりと姿勢の偏りが上がり、歩行・運動・ストレッチで下がる。
   軟骨・椎間板の潤いは日中の荷重で少し下がり、横になって休むと戻る（椎間板の日内変動の目安）。
   ほかのモジュールの状態には書き込まない（痛み・炎症への配線は窓口 bjPainSignal() を読む形で別途行う）。二重計上にしない。
   ビタミンDは ext-physio.js の P.vitD、筋力は P.strength、寒さは P.shiver を読む。カルシウム摂取量は食事からの入力が
   まだ無いため当面 700 mg/日相当の固定値（将来、食事の入力とつなげる）。係数（しきい値・重み・変化の速さ）はゲーム用。
   index.html への読み込みと SOURCES.md・CHANGELOG.md への記録は Claude に任せる
   （index.html に触れている open PR #7・#9・#32 の解消後に、Muse additions 区画へ）。 */
function bjDefaults(){return{den:100,turn:0,load:10,stiff:15,hydr:95,post:10,immob:0,ca:700,ex:0,day:1,logDay:0,maxLoad:10,maxStiff:15}}
function bjNum(v,d=0){return Number.isFinite(v)?v:d}
function bjState(){let Y=S.bj;if(!Y||typeof Y!=='object'||Array.isArray(Y))Y=S.bj=bjDefaults();const D=bjDefaults();for(const k in D)if(!Number.isFinite(Y[k]))Y[k]=D[k];Y.den=clamp(Y.den,50,130);Y.turn=clamp(Y.turn,-1,1);Y.load=clamp(Y.load,0,100);Y.stiff=clamp(Y.stiff,0,100);Y.hydr=clamp(Y.hydr,60,100);Y.post=clamp(Y.post,0,100);Y.immob=clamp(Y.immob,0,1440);Y.ca=clamp(Y.ca,0,3000);Y.ex=Y.ex?1:0;Y.day=Math.max(1,Math.floor(Y.day));Y.logDay=Math.max(0,Math.floor(Y.logDay));Y.maxLoad=clamp(Y.maxLoad,0,100);Y.maxStiff=clamp(Y.maxStiff,0,100);return Y}
extReg({name:'bj',defaults:bjDefaults,
step(dt){
 if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,5);
 const Y=bjState();
 const P=S.ph||{},d=dayNo();
 if(d!==Y.day){Y.day=d;Y.ex=0;Y.ca=700;Y.maxLoad=Y.load;Y.maxStiff=Y.stiff}
 /* 同じ姿勢の時間：起きている間は増え、睡眠（横臥）で戻る */
 if(S.asleep)Y.immob=0;else Y.immob=Math.min(1440,Y.immob+dt);
 /* 軟骨・椎間板の潤い：日中の荷重で少し下がり、横になって休むと戻る */
 Y.hydr=clamp(Y.hydr+(S.asleep?0.05:-0.006)*dt,60,100);
 /* 関節の累積負荷：睡眠で減衰（1時間で約12%）。起きている安静時はほぼ変わらない */
 Y.load=clamp(Y.load*(S.asleep?Math.pow(0.88,dt/60):1),0,100);
 /* こわばり：同姿勢30分超で上昇。寒さ（震え）・脱水・睡眠不足で上がりやすい。目標へ時定数約50分で寄る */
 const cold=Math.max(0,bjNum(P.shiver)-10)/90,deh=Math.max(0,60-bjNum(S.hydration,60))/60,sp=bjNum(S.sleepPressure)/100;
 const stT=clamp(10+Math.max(0,Y.immob-30)*0.12+cold*25+deh*15+Math.max(0,sp-0.7)*20,0,100);
 Y.stiff+=(stT-Y.stiff)*Math.min(1,0.02*dt);
 /* 姿勢の偏り：同姿勢と疲労で上がる。目標へ時定数約50分で寄る */
 const postT=clamp(8+Math.max(0,Y.immob-30)*0.15+Math.max(0,bjNum(S.fatigue)-60)*0.3,0,100);
 Y.post+=(postT-Y.post)*Math.min(1,0.02*dt);
 /* 骨代謝バランス：荷重運動・栄養・コルチゾール・睡眠で決まる目標へ、数時間の時定数で寄る */
 const vitD=bjNum(P.vitD,60),caEff=Y.ca*(bjNum(S.caffeine)>300?0.95:1);
 const turnT=(Y.ex?0.25:0)+((vitD>=50&&caEff>=650)?0.1:-0.15)+(bjNum(S.cortisol)>70?-0.25:0)+(S.asleep?0.05:0);
 Y.turn=clamp(Y.turn+(clamp(turnT,-1,1)-Y.turn)*Math.min(1,0.01*dt),-1,1);
 /* 骨密度の目安：代謝バランスでゆっくり積分する（turn ±1 で月 ±1.3% 程度が上限） */
 Y.den=clamp(Y.den+Y.turn*0.00003*dt,50,130);
 if(Y.load>Y.maxLoad)Y.maxLoad=Y.load;
 if(Y.stiff>Y.maxStiff)Y.maxStiff=Y.stiff;
 if((Y.load>=75||Y.stiff>=70)&&Y.logDay!==d){Y.logDay=d;lg('warn','関節への負荷・こわばりの目安が高まっています。')}
},
onAction(id){
 const Y=bjState();
 const P=S.ph||{},str=bjNum(P.strength,38),mit=1-clamp(str,0,100)/100*0.3;
 if(id==='exercise'){Y.load=clamp(Y.load+8*mit,0,100);Y.stiff=clamp(Y.stiff-12,0,100);Y.post=clamp(Y.post-10,0,100);Y.immob=0;Y.ex=1}
 else if(id==='walk'){Y.load=clamp(Y.load+2*mit,0,100);Y.stiff=clamp(Y.stiff-8,0,100);Y.post=clamp(Y.post-6,0,100);Y.immob=0;Y.ex=1}
 else if(id==='stretch'){Y.stiff=clamp(Y.stiff-15,0,100);Y.post=clamp(Y.post-12,0,100);Y.immob=0}
 Y.maxLoad=Math.max(Y.maxLoad,Y.load);Y.maxStiff=Math.max(Y.maxStiff,Y.stiff);
},
panel(t){
 if(t!=='physio')return '';
 const Y=bjState();
 const P=S.ph||{},vitD=bjNum(P.vitD,60);
 const turnTag=Y.turn>=0.15?'やや形成優位':Y.turn<=-0.15?'やや吸収優位':'ほぼ均衡';
 const loadTag=Y.load<30?'ゆとりあり':Y.load<60?'やや負担':Y.load<75?'負荷蓄積':'強い負担';
 const stiffTag=Y.stiff<30?'滑らか':Y.stiff<60?'少し硬め':'こわばり強';
 const mon=(Y.turn>=0?'+':'')+(Y.turn*1.3).toFixed(1);
 const cards='<div class="cards">'+xcard('骨密度の目安',Y.den.toFixed(1)+' %','代謝バランス：'+turnTag+'（推定 '+mon+'%／月）')+xcard('関節の累積負荷',Math.round(Y.load)+' / 100',loadTag+'。今日の最大 '+Math.round(Y.maxLoad))+xcard('関節のこわばり',Math.round(Y.stiff)+' / 100',stiffTag+'。今日の最大 '+Math.round(Y.maxStiff))+xcard('軟骨・椎間板の潤い',Math.round(Y.hydr)+' %','日中の荷重で少し下がり、横になって休むと戻る')+xcard('姿勢の偏り負荷',Math.round(Y.post)+' / 100','連続同姿勢 '+Math.round(Y.immob)+' 分')+xcard('カルシウム／ビタミンD目安','Ca '+Math.round(Y.ca)+' mg相当（固定値）','ビタミンD '+Math.round(vitD)+' pt（ゲーム内指標）')+'</div>';
 const note='<div class="li sub">骨・関節・姿勢の物理的な状態の目安です。骨の作り替えは数週間〜数ヶ月かけて進むため、骨密度の目安はゆっくりしか変わりません。荷重運動・カルシウム・ビタミンD・睡眠・コルチゾールが骨代謝のバランスに影響します。関節のこわばりや姿勢の偏りは、同じ姿勢の長さ・寒さ・脱水・睡眠不足で変わります。数値や係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('骨・関節・姿勢',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、痛み・炎症モジュールへの配線に使う）。いまは表示と記録だけ。 */
function bjPainSignal(){const Y=S.bj;if(!Y)return 0;return Math.round(Math.max(0,bjNum(Y.load)-70)*1.5+Math.max(0,bjNum(Y.stiff)-70)*0.5)}
function bjStiff(){return bjNum(S.bj?.stiff)}
function bjPosture(){return bjNum(S.bj?.post)}
