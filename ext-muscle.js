/* 筋肉の長期適応：筋量の目安・合成シグナル・不活動による低下（簡略化したモデル。診断や助言ではありません）。
   Gemini 材料メモ（2026-12-09-muscle-fatigue.md）を土台に、main に既にある分と重ならない範囲だけを実装する。
   筋グリコーゲンと乳酸は ext-energy.js（筋 450 g・乳酸閾値）、遅発性筋肉痛は ext-pain.js（24〜72時間でピーク・
   繰り返し効果）が既に担当しているため、このモジュールはそれらを繰り返さない。扱うのは長期的な筋量の適応だけ。
   筋トレで合成シグナルが上がり、筋タンパク質の合成は運動後 24〜48 時間にわたり高まる（Phillips ほか 1997,
   Am J Physiol 273:E99-107。合成 +112%（3時間後）・+65%（24時間後）・+34%（48時間後））。
   ただし空腹では合成が上がっても正味の収支は負のままのため、成長には睡眠中の栄養充足を条件にする。
   漸進性過負荷（負荷を少しずつ上げること）が適応の条件（ACSM 2009, Med Sci Sports Exerc 41:687-708。
   初心者は 8〜12 RM・週 2〜3 日、負荷は 2〜10% ずつ上げる）。筋量が増えるほど同じ運動での伸びは小さくなる。
   加齢による筋量の減少は、年齢の状態がゲームにまだないため今回は入れていない。年齢システムができたら追加する。
   参考：横断研究の中央値は男性 0.47%/年・女性 0.37%/年、75歳以上の縦断では 0.80〜0.98%/年（Mitchell ほか 2012,
   Front Physiol 3:260）。メモの「30〜40歳以降 0.5〜1.0%/年」は概数で、実測の中央値はこれより低い。
   ほかのモジュールの状態には書き込まない（表示と記録だけ）。係数（しきい値・重み・変化の速さ）はゲーム用。
   index.html への配線と出典記録（sources/ 分割方式と CHANGELOG.md）は統合担当が行う。
   初回運動前は、最初に観測した日を不活動の基準日にする（未運動のまま何日たっても
   筋量が減らない状態を避ける）。同日の運動・散歩の連打は合成シグナルの加算を
   1回ごとに半減させる。散歩は不活動の日数を戻さないため、散歩だけでは
   7日以上の不活動による低下は止まらない（睡眠中の成長と相殺しうる）。 */
function muNum(v,d){return typeof v==='number'&&Number.isFinite(v)?v:d}
function muRepair(){
 if(!S.mu||typeof S.mu!=='object'||Array.isArray(S.mu))S.mu={mass:100,ana:0,exDay:-9999,idle:0,day:1,logDay:0,boostDay:-9999,boostN:0};
 const Y=S.mu;
 Y.mass=clamp(muNum(Y.mass,100),30,160);Y.ana=clamp(muNum(Y.ana,0),0,100);
 Y.exDay=clamp(Math.floor(muNum(Y.exDay,-9999)),-9999,100000);
 Y.idle=clamp(Math.floor(muNum(Y.idle,0)),0,100000);
 Y.day=clamp(Math.floor(muNum(Y.day,1)),1,100000);
 Y.logDay=clamp(Math.floor(muNum(Y.logDay,0)),0,100000);
 Y.boostDay=clamp(Math.floor(muNum(Y.boostDay,-9999)),-9999,100000);
 Y.boostN=clamp(Math.floor(muNum(Y.boostN,0)),0,99);return Y;
}
function muBoost(Y){ /* 同日の連打対策：加算は1回ごとに半減（日が変われば戻る） */
 const d=clamp(Math.floor(muNum(dayNo(),Y.day)),1,100000);
 if(Y.boostDay!==d){Y.boostDay=d;Y.boostN=0}
 const f=Math.pow(0.5,Y.boostN);Y.boostN=Math.min(Y.boostN+1,99);return f;
}
extReg({name:'mu',defaults(){return{mass:100,ana:0,exDay:-9999,idle:0,day:1,logDay:0,boostDay:-9999,boostN:0}},
onAction(id){
 const Y=muRepair();
 if(id==='exercise'){Y.ana=clamp(Y.ana+30*(1-Y.mass/200)*muBoost(Y),0,100);Y.exDay=clamp(Math.floor(muNum(dayNo(),Y.day)),1,100000);Y.idle=0}
 else if(id==='walk'){Y.ana=clamp(Y.ana+4*muBoost(Y),0,100)} /* 散歩は軽い刺激のみ。不活動の日数は筋トレ基準のため動かさない */
},
step(dt){
 const Y=muRepair();if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,30*1440);
 const d=clamp(Math.floor(muNum(dayNo(),Y.day)),1,100000);
 if(Y.exDay<0)Y.exDay=d; /* 初回運動前は最初の観測日を基準日にする */
 if(d!==Y.day)Y.day=d;
 Y.idle=Math.max(0,d-Y.exDay);
 /* 合成シグナル：半減期約30時間で減衰（合成の高まりは運動後24〜48時間続く。Phillips ほか 1997） */
 Y.ana*=Math.pow(0.5,dt/(30*60));
 /* 成長：睡眠中で合成シグナルがあり、空腹でないときに筋量が少し増える。1日あたり最大 +0.15ポイント（ゲーム用） */
 const P=(S.ph&&typeof S.ph==='object')?S.ph:{},fed=muNum(P.gut,0)>=5||muNum(S.hunger,100)<70; /* gutは700kcal食で+60。微量・hunger欠落は充足扱いにしない */
 if(S.asleep&&Y.ana>10&&fed)Y.mass+=0.15*(Y.ana/100)*dt/1440;
 /* 不活動：筋トレ（初回前は基準日）から7日以上たつと筋量が少しずつ減る（0.05ポイント/日。ゲーム用） */
 if(Y.idle>=7)Y.mass-=0.05*dt/1440;
 Y.mass=clamp(Y.mass,30,160);Y.ana=clamp(Y.ana,0,100);
 if(Y.mass<75&&Y.logDay!==d){Y.logDay=d;lg('warn','基礎筋力の目安が低めになっています（不活動・栄養不足の目安）')}
},
panel(t){
 if(t!=='physio')return '';
 const Y=muRepair();
 const str=muStrength();
 const massTag=Y.mass>=110?'充実':Y.mass>=90?'標準的':Y.mass>=75?'やや低下':'低下気味';
 const anaTag=Y.ana>=25?'合成シグナル活性中':Y.ana>=10?'修復中':'安静'; /* 毎日運動時の定常は運動直後約35のため25を活性の目安にする */
 const idleTag=Y.exDay<0?'まだ運動記録なし':Y.idle===0?'今日運動した':Y.idle<7?'不活動 '+Y.idle+' 日':'不活動 '+Y.idle+' 日（筋量が減りやすい目安）';
 const cards='<div class="cards">'+xcard('基礎筋力の目安',Math.round(Y.mass)+' %',massTag)+xcard('実効筋力',Math.round(str)+' %','筋肉痛・グリコーゲンで一時的に下がる')+xcard('合成シグナル',Math.round(Y.ana)+' / 100',anaTag)+xcard('不活動の日数',Y.idle+' 日',idleTag)+'</div>';
 const note='<div class="li sub">筋トレで筋タンパク質の合成シグナルが上がり、睡眠中に栄養が足りていると筋量の目安が少し増えます（合成の高まりは運動後24〜48時間続く。Phillips ほか 1997）。筋量が増えるほど同じ運動での伸びは小さくなります（漸進性過負荷。ACSM 2009）。筋トレを7日以上しないと筋量が少しずつ減ります（散歩だけでは止まりません）。筋グリコーゲンと乳酸は「運動のエネルギー代謝」、遅発性筋肉痛は「痛みの内訳」が担当し、このモジュールは長期的な筋量の適応だけを扱います。数値や係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('筋肉の適応（筋量・合成シグナル）',cards+note);
}});
/* ほかのモジュール・将来の行動から読む窓口（いまは表示と記録だけ）。実効筋力は筋肉痛と筋グリコーゲンで一時的に下がる（グリコーゲンは満タン500g基準のため通常450gでは筋量の97.5%）。 */
function muMass(){return muRepair().mass}
function muAnabolic(){return muRepair().ana}
function muIdle(){return muRepair().idle}
function muStrength(){
 const Y=muRepair();
 const sore=(S.pn&&typeof S.pn==='object')?muNum(S.pn.sore,0):0;
 const mg=(S.en&&typeof S.en==='object')?muNum(S.en.mg,450):450;
 const f=1-0.2*clamp(sore,0,100)/100, g=1-0.25*clamp(1-mg/500,0,1);
 return clamp(Y.mass*f*g,0,160);
}
