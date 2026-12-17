/* 大脳基底核・報酬と習慣：線条体の直接路（D1、行動を進めるGo）と
   間接路（D2、行動を抑えるNoGo）、視床下核を介するハイパー直接路
   （葛藤時の緊急ブレーキ）、そして目標指向（背内側線条体）から
   習慣（背外側線条体）への制御移行をモデル化する。ドーパミンの
   緊張性・位相性（報酬予測誤差）の本体はモノアミン系（S.nt）が
   担当し、ここではその信号をD1/D2の相反作用へ変換するだけで、
   報酬予測誤差を再計算しない。情動評価は扁桃体系、運動の軌道
   調整は小脳系が担当し、ここは「始めるか・止めるか・習慣に任せる
   か」の選択ゲートだけを持つ。ほかの状態へは書き込まない。
   出典：Schultz・Dayan・Montague 1997, Science（報酬予測誤差と
   ドーパミン発火）；Yin・Knowlton 2006, Nat Rev Neurosci（基底核と
   習慣形成、背内側→背外側の移行）；Schwabe・Wolf 2009, J Neurosci
   （ストレスで習慣行動へ傾く）；Volkow ほか 2012, J Neurosci
   （睡眠不足で線条体D2受容体利用能が下がる）。係数・しきい値は
   ゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う（未配線の間は
   表示もされない）。S.nt が無い間は S.dopamine を緊張性の代用とし、
   位相性は0として扱う。 */
function bgNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function bgDefaults(){return{go:50,nogo:50,halt:20,habit:25,sens:100,logDay:0}}
function bgRepair(){
 if(!S.bg||typeof S.bg!=='object'||Array.isArray(S.bg))S.bg=bgDefaults();
 const B=S.bg,D=bgDefaults();
 B.go=bgNum(B.go,D.go,0,100);
 B.nogo=bgNum(B.nogo,D.nogo,0,100);
 B.halt=bgNum(B.halt,D.halt,0,100);
 B.habit=bgNum(B.habit,D.habit,0,100);
 B.sens=bgNum(B.sens,D.sens,30,150);
 B.logDay=Math.floor(bgNum(B.logDay,0,0,1e9));
 return B;
}
extReg({name:'basal',defaults:bgDefaults,
step(dt){
 const B=bgRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const nt=(S.nt&&typeof S.nt==='object'&&!Array.isArray(S.nt))?S.nt:null;
 const tonic=bgNum(nt?nt.daTonic:S.dopamine,45,0,100);
 const phasic=bgNum(nt?nt.daPhasic:0,0,-50,50); /* 報酬予測誤差の目安 */
 const pressure=bgNum(S.sleepPressure,30,0,100);
 const stress=bgNum(S.stress,25,0,100);
 const cortisol=bgNum(S.cortisol,40,0,100);
 const fatigue=bgNum(S.fatigue,0,0,100);
 const asleep=!!S.asleep;
 const amyg=(S.amyg&&typeof S.amyg==='object'&&!Array.isArray(S.amyg))?S.amyg:null;
 const threat=bgNum(amyg?amyg.threat:0,0,0,100);
 /* 実効ドーパミン信号：受容体側の応答感度で倍率がかかる */
 const daEff=clamp(tonic*B.sens/100,0,120);
 /* 直接路Go：D1は低親和性で、緊張性の上昇と正の予測誤差に反応する。
    睡眠中は低く保つ。時定数約10分。 */
 const goT=asleep?15:clamp(50+0.6*(daEff-50)+0.7*Math.max(0,phasic)
  -0.15*Math.max(0,fatigue-50),0,100);
 B.go+=(goT-B.go)*(1-Math.exp(-dt/10));
 /* 間接路NoGo：D2は高親和性・抑制性で、ドーパミン低下と負の予測
    誤差で脱抑制が外れて上がる。睡眠圧（アデノシンA2A経由の目安）と
    疲労でもブレーキが強まる。時定数約10分。 */
 const nogoT=asleep?60:clamp(50-0.5*(daEff-50)+0.7*Math.max(0,-phasic)
  +0.25*Math.max(0,pressure-50)+0.2*Math.max(0,fatigue-50),0,100);
 B.nogo+=(nogoT-B.nogo)*(1-Math.exp(-dt/10));
 /* 視床下核ブレーキ：脅威評価と強い負の予測誤差で速く上がり、
    平常時は交感神経トーンの目安としてストレスに比例して残る。
    時定数約3分。 */
 const haltT=asleep?10:clamp(12+0.2*stress+0.45*threat
  +0.6*Math.max(0,-phasic-10),0,100);
 B.halt+=(haltT-B.halt)*(1-Math.exp(-dt/3));
 /* 習慣優位度：安定した小さな予測誤差の反復でゆっくり上がり、
    高ストレス・高コルチゾールでは目標指向から習慣へ傾く。大きな
    負の予測誤差（やり方が通用しない）と十分な休息では戻る。
    日単位の遅い変化として時定数は時間〜日で置く。 */
 const habitT=clamp(25+0.45*Math.max(0,stress-55)
  +0.3*Math.max(0,cortisol-60)
  -0.8*Math.max(0,-phasic-20)
  -(asleep?8:0),0,90);
 B.habit+=(habitT-B.habit)*(1-Math.exp(-dt/720));
 /* 応答感度：強い正の予測誤差が続くと鈍り（慣れ）、刺激の少ない
    睡眠で100%付近へ回復する。時定数約1日。 */
 const sensT=clamp(100-0.8*Math.max(0,phasic-15)+(asleep?5:0),40,120);
 B.sens+=(sensT-B.sens)*(1-Math.exp(-dt/1440));
 B.go=clamp(B.go,0,100);B.nogo=clamp(B.nogo,0,100);
 B.halt=clamp(B.halt,0,100);B.habit=clamp(B.habit,0,100);
 B.sens=clamp(B.sens,30,150);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:B.logDay;
 if(!asleep&&B.habit>=70&&B.logDay!==day&&typeof lg==='function'){
  B.logDay=day;
  lg('mind','行動選択が習慣モードに強く傾いている目安（目標指向の柔軟さが下がりやすい状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const B=bgRepair();
 const net=Math.round(B.go-B.nogo-0.5*B.halt);
 const netTag=net>=15?'動き出しやすい傾き':net<=-15?'腰が重くなりやすい傾き':'進む力と止める力が釣り合う目安';
 const habitTag=B.habit>=60?'自動習慣に任せやすい':B.habit>=35?'目標指向と習慣の中間':'目標指向が優位な目安';
 const cards='<div class="cards">'
  +xcard('行動の勢い（直接路 Go）',Math.round(B.go)+' %','行動を始め、進める力の目安')
  +xcard('ブレーキ圧（間接路 NoGo）',Math.round(B.nogo)+' %','行動を抑え、慎重にする力の目安')
  +xcard('緊急ブレーキ（視床下核）',Math.round(B.halt)+' %','葛藤や脅威で一時停止する圧の目安')
  +xcard('開始バランス',(net>=0?'+':'')+net,netTag)
  +'</div><div class="cards">'
  +xcard('習慣モード比重',Math.round(B.habit)+' %',habitTag)
  +xcard('報酬への感度',Math.round(B.sens)+' %','強い刺激の反復で鈍り、休息で戻る目安')
  +'</div>';
 const note='<div class="li sub">大脳基底核は、行動を進める直接路（Go）と抑える間接路（NoGo）、葛藤時に止める視床下核のブレーキで「始めるか・止めるか」を選びます。報酬が予測とずれたときのドーパミンの山・谷はモノアミン系の値を読み取り、ここでは再計算しません（Schultz ほか 1997）。反復とストレスで目標指向から習慣へ傾きます（Yin・Knowlton 2006、Schwabe・Wolf 2009）。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('大脳基底核・報酬と習慣',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、行動選択・学習系への
   配線に使う。配線時はモノアミン系の位相性信号と二重に学習を
   進めないこと）。bgRepair 経由のため読み取りでも S.bg の生成・
   修復という副作用がある。いまは表示と記録だけ。 */
function bgCmd(){const B=bgRepair();
 return{go:B.go,nogo:B.nogo,halt:B.halt,habit:B.habit,sens:B.sens,
  net:B.go-B.nogo-0.5*B.halt}}
