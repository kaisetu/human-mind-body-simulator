/* 島皮質・内受容感覚：心拍・呼吸・空腹・炎症・疲労など身体内部
   からの信号を後部島皮質で統合し、前部島皮質が「いまの身体は
   この程度のはず」と予測して、そのズレ（予測誤差）と信号への
   注意の重み（精度）から「体の気になり度（顕著性）」と、拍動・
   呼吸・空腹の自覚を生む過程をモデル化する。心拍数・呼吸数・
   血糖・炎症などの物理量そのものは循環・呼吸・代謝・免疫系が
   担当し、ここでは読み取るだけで再計算しない。情動の発火は
   扁桃体系、実行機能は前頭前野系の担当で、脅威評価は読むだけ。
   ほかの状態へは書き込まない。
   出典：Craig 2002・2009, Nat Rev Neurosci（内受容感覚の経路と
   前部島皮質の気づき）；Seth 2013, Trends Cogn Sci（内受容の
   予測符号化と精度重み付け）；Barrett・Simmons 2015, Nat Rev
   Neurosci（内受容予測）；Garfinkel ほか 2015, Biol Psychol
   （正確さと主観的敏感さの乖離、正確さの目安65%）；Khalsa ほか
   2018, Biol Psychiatry（内受容の領域整理）。係数・しきい値は
   ゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う（未配線の
   間は表示もされない）。 */
function insNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function insDefaults(){return{post:15,pred:15,err:0,prec:1,acc:65,
 sal:10,cardio:10,resp:10,hungerP:25,logDay:0}}
function insRepair(){
 if(!S.ins||typeof S.ins!=='object'||Array.isArray(S.ins))S.ins=insDefaults();
 const I=S.ins,D=insDefaults();
 I.post=insNum(I.post,D.post,0,100);I.pred=insNum(I.pred,D.pred,0,100);
 I.err=insNum(I.err,D.err,-100,100);I.prec=insNum(I.prec,D.prec,0.2,2);
 I.acc=insNum(I.acc,D.acc,0,100);I.sal=insNum(I.sal,D.sal,0,100);
 I.cardio=insNum(I.cardio,D.cardio,0,100);
 I.resp=insNum(I.resp,D.resp,0,100);
 I.hungerP=insNum(I.hungerP,D.hungerP,0,100);
 I.logDay=Math.floor(insNum(I.logDay,0,0,1e9));
 return I;
}
extReg({name:'insula',defaults:insDefaults,
step(dt){
 const I=insRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const P=(S.ph&&typeof S.ph==='object'&&!Array.isArray(S.ph))?S.ph:{};
 const hr=insNum(S.hr,70,30,220),rr=insNum(P.rr,14,4,60);
 const hunger=insNum(S.hunger,20,0,100);
 const glucose=insNum(S.glucose,90,40,300);
 const stress=insNum(S.stress,25,0,100);
 const caffeine=insNum(S.caffeine,0,0,1000);
 const pressure=insNum(S.sleepPressure,30,0,100);
 const fatigue=insNum(S.fatigue,0,0,100);
 const inflam=insNum(P.inflam,5,0,100);
 const asleep=!!S.asleep;
 const amyg=(S.amyg&&typeof S.amyg==='object'&&!Array.isArray(S.amyg))?S.amyg:null;
 const threat=insNum(amyg?amyg.threat:0,0,0,100);
 const pn=(S.pn&&typeof S.pn==='object'&&!Array.isArray(S.pn))?S.pn:null;
 const pain=insNum(pn?pn.load:0,0,0,100);
 /* 運動強度：ext-energy.js の enInt()（安静時0.1）。随伴発射
    （自分の運動指令のコピー）で予測が身体変化に追いつきやすく
    なるため、運動中の心拍・呼吸上昇は違和感になりにくい。 */
 const ei=(typeof enInt==='function')?insNum(enInt(),0.1,0,1.5):0.1;
 const ex=clamp(ei-0.1,0,1);
 /* 後部島皮質の統合入力：各系統の負荷（0〜100）の重み付き和。
    炎症は安静時でも全身の重さとして底上げする。時定数約1分。 */
 const loadCardio=clamp((hr-60)/1.1,0,100);
 const loadResp=clamp((rr-12)*4,0,100);
 const loadMetab=clamp(0.5*hunger+1.2*Math.max(0,90-glucose),0,100);
 const loadMuscle=clamp(0.6*fatigue+55*ex,0,100);
 const postT=clamp(0.25*loadCardio+0.25*loadResp+0.15*loadMetab
  +0.15*loadMuscle+0.1*pain+0.1*inflam
  +0.15*Math.max(0,inflam-40),0,100);
 I.post+=(postT-I.post)*(1-Math.exp(-dt/1));
 /* トップダウン予測：実入力へゆっくり追従する（時定数約15分）。
    睡眠圧が高いと適応が遅れ、運動中は随伴発射で速くなる。
    安静時の急な動悸（カフェイン・ストレス）は予測が追いつかず
    大きな正の予測誤差になる。 */
 const tauPred=15*(1+pressure/100)/(1+3*ex);
 I.pred+=(I.post-I.pred)*(1-Math.exp(-dt/tauPred));
 I.err=clamp(I.post-I.pred,-100,100);
 /* 精度重み付け：ストレス・脅威・カフェインで身体感覚への
    ゲインが上がり、睡眠で下がる。時定数約15分。 */
 const precT=asleep?0.4:clamp(0.85+0.004*stress+0.003*threat
  +0.001*Math.min(caffeine,300),0.2,2);
 I.prec+=(precT-I.prec)*(1-Math.exp(-dt/15));
 /* 正確さ：基準65%（Garfinkel ほか 2015 の目安）。睡眠圧・
    強いストレス・炎症・低血糖で下がる。敏感さ（精度）が上がる
    場面でも正確さは下がりうる乖離を表す。時定数約60分。 */
 const accT=clamp(65-0.25*Math.max(0,pressure-50)
  -0.2*Math.max(0,stress-60)-0.15*Math.max(0,inflam-40)
  -0.3*Math.max(0,80-glucose),25,85);
 I.acc+=(accT-I.acc)*(1-Math.exp(-dt/60));
 /* 顕著性：予測誤差×精度に、慣れでは無視できない絶対負荷を
    加える。睡眠中は意識に上りにくい。時定数約1.5分。 */
 let salT=clamp(Math.abs(I.err)*I.prec*1.2
  +0.8*Math.max(0,I.post-60),0,100);
 if(asleep)salT*=0.3;
 I.sal+=(salT-I.sal)*(1-Math.exp(-dt/1.5));
 /* 個別の自覚：負荷に精度と正確さを掛ける。平常の心拍・呼吸は
    閾値以下で意識の背景に収まる。空腹の自覚は炎症と急性の
    強いストレスで抑えられる。時定数約3分。 */
 const gain=I.prec*(0.5+I.acc/100)*(asleep?0.3:1);
 const k=1-Math.exp(-dt/3);
 I.cardio+=(clamp(loadCardio*gain,0,100)-I.cardio)*k;
 I.resp+=(clamp(loadResp*gain,0,100)-I.resp)*k;
 const hungerT=asleep?5:clamp(hunger*(0.6+0.4*I.prec)
  -0.3*Math.max(0,inflam-30)-0.2*Math.max(0,stress-70)
  +0.4*Math.max(0,85-glucose),0,100);
 I.hungerP+=(hungerT-I.hungerP)*k;
 I.post=clamp(I.post,0,100);I.pred=clamp(I.pred,0,100);
 I.prec=clamp(I.prec,0.2,2);I.acc=clamp(I.acc,0,100);
 I.sal=clamp(I.sal,0,100);I.cardio=clamp(I.cardio,0,100);
 I.resp=clamp(I.resp,0,100);I.hungerP=clamp(I.hungerP,0,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:I.logDay;
 if(!asleep&&I.sal>=60&&I.logDay!==day&&typeof lg==='function'){
  I.logDay=day;
  lg('mind','身体の違和感が強く意識に上っている目安（拍動や呼吸の変化が気になりやすい状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const I=insRepair();
 const errTag=I.err>=15?'想定より身体負荷が高い':I.err<=-15?'想定より静穏':'予測とよく一致';
 const salTag=I.sal>=60?'意識が身体に引き寄せられやすい':I.sal>=30?'やや気になりやすい':'意識の背景に収まる目安';
 const cards='<div class="cards">'
  +xcard('身体信号の受け取り',Math.round(I.post)+' pt','後部島皮質へ届く内受容信号の総合負荷の目安')
  +xcard('脳の身体予測とのズレ',(I.err>=0?'+':'')+Math.round(I.err)+' pt',errTag)
  +xcard('体の気になり度',Math.round(I.sal)+' pt',salTag)
  +xcard('身体への意識ゲイン','x'+I.prec.toFixed(2),'信号への注意の重み（精度）の目安')
  +'</div><div class="cards">'
  +xcard('拍動の自覚',Math.round(I.cardio)+' pt','心拍・脈動が意識に上る強さの目安')
  +xcard('呼吸の努力感',Math.round(I.resp)+' pt','呼吸の重さ・空気の不足感の目安')
  +xcard('空腹の自覚',Math.round(I.hungerP)+' pt','炎症や強いストレスでは抑えられる目安')
  +xcard('感覚の正確さ',Math.round(I.acc)+' %','敏感さと正確さはズレうる（Garfinkel ほか 2015）')
  +'</div>';
 const note='<div class="li sub">島皮質は、心拍・呼吸・空腹・炎症など身体内部の信号を受け取り（Craig 2002・2009）、脳の予測とのズレと信号への注意の重みから身体の気づきを生みます（Seth 2013、Barrett・Simmons 2015）。自分の運動による心拍上昇は予測が追いつくため違和感になりにくく、安静時の急な変化は気になりやすくなります。物理量そのものは各系統の値を読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('島皮質・内受容感覚（身体の気づき）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、扁桃体系への身体
   由来の警戒信号や注意系への配線に使う。配線時はストレスの
   二重計上に注意）。insRepair 経由のため読み取りでも S.ins の
   生成・修復という副作用がある。いまは表示と記録だけ。 */
function insulaCmd(){const I=insRepair();
 return{post:I.post,pred:I.pred,err:I.err,prec:I.prec,acc:I.acc,
  sal:I.sal,cardio:I.cardio,resp:I.resp,hungerP:I.hungerP}}
