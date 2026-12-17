/* シナプス可塑性・LTP/LTD：シナプスの総数（約100兆個）は
   変えず、代表集団単位で1シナプスあたりの平均伝達効率
   （重み）が増強・抑圧される動態をモデル化する。高頻度・
   同調した入力ではNMDA受容体を介したCa2+流入で一時的
   増強（E-LTP：AMPA受容体の挿入、数時間）が進み、条件が
   そろうとタンパク質合成を伴う構造的定着（L-LTP）へ移る。
   低頻度・逆順の入力では抑圧（LTD）が優位になる。活動
   履歴で増強の閾値が動くメタ可塑性（BCM則）と、睡眠中の
   全体的ダウンスケーリング（シナプス恒常性仮説SHY）で
   飽和を防ぎ、重みの相対比を作り直す。集中・覚醒・
   コルチゾール・炎症・睡眠圧・血糖は各系統の値を読むだけ
   で再計算しない。ほかの状態へは書き込まない。記憶の
   符号化・固定化そのものは海馬・記憶系、総数の維持は
   シナプス総数系が担当する。
   出典：Kandelほか編 2021, Principles of Neural Science
   6th ed.（E-LTP/L-LTPの二段階とNMDA受容体の一致検出）；
   Bi・Poo 1998, J Neurosci 18:10464-10472（STDPの時間窓）；
   Tononi・Cirelli 2014, Neuron 81:12-34（SHY）；
   Bienenstock・Cooper・Munro 1982, J Neurosci 2:32-48
   （BCM則）；Kim・Diamond 2002, Nat Rev Neurosci
   3:453-462（コルチゾールの逆U字修飾）。係数・しきい値は
   ゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う
   （未配線の間は表示もされない）。 */
function plsNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function plsDefaults(){return{eff:1,balance:0,e:0.15,l:0.5,
 stdp:1,bcm:1,rate:1,ca:0.1,logDay:0}}
function plsRepair(){
 if(!S.pls||typeof S.pls!=='object'||Array.isArray(S.pls))S.pls=plsDefaults();
 const E=S.pls,D=plsDefaults();
 E.eff=plsNum(E.eff,D.eff,0.5,1.6);
 E.balance=plsNum(E.balance,D.balance,-1,1);
 E.e=plsNum(E.e,D.e,0,1);
 E.l=plsNum(E.l,D.l,0,1);
 E.stdp=plsNum(E.stdp,D.stdp,0.2,1.5);
 E.bcm=plsNum(E.bcm,D.bcm,0.6,1.8);
 E.rate=plsNum(E.rate,D.rate,0.05,2);
 E.ca=plsNum(E.ca,D.ca,0,1);
 E.logDay=Math.floor(plsNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'plasticity',defaults:plsDefaults,
step(dt){
 const E=plsRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限 */
 const focus=plsNum(S.focus,50,0,100);
 const anxiety=plsNum(S.anxiety,25,0,100);
 const stress=plsNum(S.stress,25,0,100);
 const pressure=plsNum(S.sleepPressure,30,0,100);
 const cortisol=plsNum(S.cortisol,40,0,100);
 const glucose=plsNum(S.glucose,90,40,300);
 const age=plsNum(S.age,25,0,120);
 const asleep=!!S.asleep;
 const ph=(S.ph&&typeof S.ph==='object'&&!Array.isArray(S.ph))?S.ph:null;
 const inflam=plsNum(ph?ph.inflam:0,0,0,100);
 /* 同調入力の強さ：集中が高いほど前後の発火がそろいやすい。
    睡眠中は外部入力なし（リプレイはL-LTP移行側で扱う）。 */
 const stim=asleep?0:clamp((focus-35)/65,0,1);
 const cortEx=Math.max(0,cortisol-55)/45; /* 0〜1 */
 const cortMild=clamp((cortisol-40)/15,0,1)*(1-cortEx);
 const lowGlu=Math.max(0,75-glucose);
 /* 発火同調感度（STDP）：適度な集中で上がり、強い不安と
    睡眠圧でタイミングが崩れる。時定数約30分。 */
 const stdpT=clamp(0.75+0.55*stim-0.35*Math.max(0,anxiety-60)/40
  -0.25*Math.max(0,pressure-70)/30,0.2,1.5);
 E.stdp+=(stdpT-E.stdp)*(1-Math.exp(-dt/30));
 /* 現在の可塑性（学習率）：コルチゾールは逆U字（軽度で
    上昇、持続高値で低下）。炎症・睡眠圧・低血糖・Ca負荷の
    飽和・加齢で下がる。時定数約1時間。 */
 const ageF=clamp(1-0.004*Math.max(0,age-25),0.6,1);
 const rateT=clamp(ageF*(1+0.15*cortMild-0.45*cortEx)
  *(1-0.3*inflam/100)*(1-0.35*Math.max(0,pressure-70)/30)
  *(1-0.005*lowGlu)*(E.ca>0.75?0.7:1)
  *(1-0.2*Math.max(0,stress-70)/30),0.05,2);
 E.rate+=(rateT-E.rate)*(1-Math.exp(-dt/60));
 /* E-LTP：同調入力で増え、数時間で減衰する（毎時約20%）。
    閾値（BCM）が高いほど同じ入力でも増えにくい。 */
 const eIn=0.004*stim*E.stdp*E.rate/E.bcm;
 E.e=clamp(E.e+(eIn-0.0035*E.e)*dt,0,1);
 /* L-LTPへの移行：E-LTPが高く、睡眠・安静で代謝余裕が
    あるときに進む。定着分は日単位でゆっくり戻る。 */
 const conv=(E.e>0.4&&(asleep||stim<0.3))
  ?0.0006*(E.e-0.4)*(asleep?1.5:1)*(1-0.3*inflam/100):0;
 E.l=clamp(E.l+(conv-0.00002*(E.l-0.5))*dt,0,1);
 /* 増強／抑圧バランス：同調入力とE-LTPで正へ、単調な
    低集中入力・高コルチゾール・高閾値で負へ。時定数約2時間。 */
 const balT=clamp(1.4*stim*E.rate/E.bcm+0.5*E.e-0.45
  -0.5*cortEx-0.25*inflam/100, -1,1);
 E.balance+=(balT-E.balance)*(1-Math.exp(-dt/120));
 /* 平均伝達効率：覚醒中の学習で上がり、睡眠中の比例的
    ダウンスケーリング（SHY）で恒常目安1.00へ戻る。
    総数は変えず重みの相対比だけを作り直す。 */
 const effT=asleep?1:clamp(1+0.35*E.e+0.1*Math.max(0,E.balance),0.5,1.6);
 E.eff+=(effT-E.eff)*(1-Math.exp(-dt/(asleep?240:720)));
 /* 可塑性閾値（BCM）：過去の平均活動（effの2乗）へ遅れて
    追従し、睡眠で速く初期帯へ戻る。飽和保護。 */
 const bcmT=asleep?1:clamp(E.eff*E.eff,0.6,1.8);
 E.bcm+=(bcmT-E.bcm)*(1-Math.exp(-dt/(asleep?240:720)));
 /* 受容体Ca2+負荷：高頻度入力で蓄積し、安静・睡眠で
    処理される。炎症では処理が遅れる。 */
 const caIn=0.0012*stim*E.stdp;
 const caOut=(asleep?0.004:0.0015)*(1-0.4*inflam/100)*E.ca;
 E.ca=clamp(E.ca+(caIn-caOut)*dt,0,1);
 E.eff=clamp(E.eff,0.5,1.6);E.balance=clamp(E.balance,-1,1);
 E.e=clamp(E.e,0,1);E.l=clamp(E.l,0,1);
 E.stdp=clamp(E.stdp,0.2,1.5);E.bcm=clamp(E.bcm,0.6,1.8);
 E.rate=clamp(E.rate,0.05,2);E.ca=clamp(E.ca,0,1);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.rate<0.5&&E.logDay!==day&&typeof lg==='function'){
  E.logDay=day;
  lg('mind','新しいことが定着しにくい目安（シナプス増強の感度が下がっている状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const E=plsRepair();
 const balTag=E.balance>=0.15?'増強優位の目安':E.balance<=-0.15?'抑圧優位の目安':'均衡の目安';
 const rateTag=E.rate>=0.85?'可塑的に反応できる目安':E.rate>=0.55?'やや感度が下がった目安':'定着しにくい目安';
 const cards='<div class="cards">'
  +xcard('現在の可塑性','x'+E.rate.toFixed(2),rateTag)
  +xcard('増強／抑圧',(E.balance>=0?'+':'')+E.balance.toFixed(2),balTag)
  +xcard('一時的増強 E-LTP',Math.round(E.e*100)+' %','AMPA受容体挿入による数時間の増強の目安')
  +xcard('構造的定着 L-LTP',Math.round(E.l*100)+' %','タンパク質合成を伴う持続的定着の目安')
  +'</div><div class="cards">'
  +xcard('平均伝達効率','x'+E.eff.toFixed(2),'恒常目安1.00。総数は約100兆個のまま')
  +xcard('可塑性閾値 BCM','x'+E.bcm.toFixed(2),'高いほど増強に強い同調入力が必要な目安')
  +xcard('発火同調感度','x'+E.stdp.toFixed(2),'数十msの時間窓での因果発火への感度')
  +xcard('受容体Ca負荷',Math.round(E.ca*100)+' %','高いと保護的に増強効率が抑えられる目安')
  +'</div>';
 const note='<div class="li sub">シナプスの総数を変えずに、代表集団の伝達効率（重み）が増強（LTP）・抑圧（LTD）されます。同調した入力で一時的増強が進み、睡眠・安静で構造的定着へ移ります（Kandelほか編 2021、Bi・Poo 1998）。覚醒中の増強の蓄積は睡眠中のダウンスケーリングで再調整され（Tononi・Cirelli 2014）、増強の閾値は活動履歴で動きます（Bienenstockほか 1982）。持続する高コルチゾールと炎症は増強感度を下げます（Kim・Diamond 2002）。各系統の値は読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('シナプス可塑性・LTP/LTD（重みの増強と抑圧）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、記憶固定化系へ
   学習率・E-LTP→L-LTP変換効率を供給する配線に使う。配線時
   は海馬系内部の可塑性との二重計上に注意）。plsRepair 経由
   のため読み取りでも S.pls の生成・修復という副作用が
   ある。いまは表示と記録だけ。 */
function plasticityCmd(){const E=plsRepair();
 return{eff:E.eff,balance:E.balance,e:E.e,l:E.l,
  stdp:E.stdp,bcm:E.bcm,rate:E.rate,ca:E.ca}}
