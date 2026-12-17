/* 神経幹細胞・神経新生：成人脳の海馬歯状回下層（SGZ）で、
   静止期の神経幹細胞が活性化して前駆細胞を生み、未熟神経
   細胞が数週間かけて生存・成熟し、歯状回からCA3への回路へ
   統合される過程をモデル化する。未熟細胞は可塑性が高く、
   似た記憶を区別するパターン分離とLTPの起こりやすさに
   寄与する。運動によるBDNF上昇、コルチゾール、炎症、睡眠が
   増殖・生存・成熟の各段階へ効く。コルチゾールと炎症の
   絶対値は内分泌・免疫系、睡眠と覚醒は睡眠・脳幹系、運動
   強度は行動系、海馬の記憶処理そのものは海馬系が担当し、
   ここでは読み取るだけで再計算しない。ほかの状態へは
   書き込まない。神経新生は週単位の現象のため、変化は
   ゆっくり進む。
   出典：Gage 2019, Science 364:827-828（成人海馬の神経新生の
   段階と運動・環境刺激の促進作用）；Aimone・Deng・Gage
   2011, Neuron 70:589-596（未熟細胞の高い可塑性とパターン
   分離）；Snyder ほか 2011, Nature 476:458-461（新生細胞が
   ストレス応答を緩和し、ストレスが新生を抑える関係）；
   Wrann ほか 2013, Cell Metab 18:649-659（運動で海馬BDNFが
   上がる経路）。係数・しきい値はゲーム用。簡略化した
   モデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う（未配線の
   間は表示もされない）。 */
function ngnNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function ngnDefaults(){return{pool:100,prog:1,surv:0.5,imm:1000,
 integ:0.8,bdnf:1,pattern:90,logDay:0}}
function ngnRepair(){
 if(!S.ngn||typeof S.ngn!=='object'||Array.isArray(S.ngn))S.ngn=ngnDefaults();
 const E=S.ngn,D=ngnDefaults();
 E.pool=ngnNum(E.pool,D.pool,0,100);
 E.prog=ngnNum(E.prog,D.prog,0,5);
 E.surv=ngnNum(E.surv,D.surv,0.05,0.95);
 E.imm=ngnNum(E.imm,D.imm,0,5000);
 E.integ=ngnNum(E.integ,D.integ,0,1);
 E.bdnf=ngnNum(E.bdnf,D.bdnf,0.1,3);
 E.pattern=ngnNum(E.pattern,D.pattern,0,150);
 E.logDay=Math.floor(ngnNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'neurogenesis',defaults:ngnDefaults,
step(dt){
 const E=ngnRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const stress=ngnNum(S.stress,25,0,100);
 const pressure=ngnNum(S.sleepPressure,30,0,100);
 const cortisol=ngnNum(S.cortisol,40,0,100);
 const glucose=ngnNum(S.glucose,90,40,300);
 const asleep=!!S.asleep;
 /* 炎症：免疫・生理系の値を読む。未配線の間は平常扱い。 */
 const ph=(S.ph&&typeof S.ph==='object'&&!Array.isArray(S.ph))?S.ph:null;
 const inflam=ngnNum(ph?ph.inflam:0,0,0,100);
 const ei=(typeof enInt==='function')?ngnNum(enInt(),0.1,0,1.5):0.1;
 const exercise=asleep?0:clamp(Math.max(0,ei-0.25)/0.75,0,1);
 const cortEx=Math.max(0,cortisol-55)/45; /* 0〜1 */
 const stressEx=Math.max(0,stress-45)/55;
 const lowGlu=Math.max(0,75-glucose);
 /* 海馬BDNF：有酸素運動で上がり、約1日かけて平常へ戻る。
    睡眠中は分泌が落ちる。時定数約6時間。 */
 const bdnfT=clamp(1+1.1*exercise-0.25*cortEx-0.15*(inflam/100)
  -(asleep?0.15:0),0.1,3);
 E.bdnf+=(bdnfT-E.bdnf)*(1-Math.exp(-dt/360));
 /* 幹細胞プール：加齢相当の緩やかな減少と、過剰な連続活性化
    での消耗。回復はごく遅い。1日あたり最大でも約0.05。 */
 const poolRate=(-0.004-0.15*Math.max(0,E.prog-1.6)
  +0.006*(asleep?1:0.3))*(dt/1440);
 E.pool=clamp(E.pool+poolRate,0,100);
 /* 前駆細胞の増殖活性：BDNFで上がり、コルチゾールと炎症で
    抑えられる。プールが減ると上限も下がる。時定数約12時間。 */
 const progT=clamp((E.pool/100)*(1+0.8*(E.bdnf-1))
  *(1-0.6*cortEx)*(1-0.5*inflam/100)
  *(1-0.3*Math.max(0,pressure-70)/30),0,5);
 E.prog+=(progT-E.prog)*(1-Math.exp(-dt/720));
 /* 未熟細胞の生存率：平常は約半数が脱落する。睡眠と適度な
    運動で上がり、ストレス・炎症・低血糖で下がる。
    時定数約1日。 */
 const survT=clamp(0.5+(asleep?0.12:0)+0.1*exercise
  -0.18*stressEx-0.15*inflam/100-0.004*lowGlu
  -0.1*Math.max(0,pressure-70)/30,0.05,0.95);
 E.surv+=(survT-E.surv)*(1-Math.exp(-dt/1440));
 /* 未熟細胞数：新生（増殖×生存）と、約28日での成熟移行の
    収支。平常の増殖1・生存0.5で約1000に釣り合う。 */
 const genesis=0.05*E.prog*E.surv; /* 個/分（代表単位） */
 const matureOut=E.imm/(28*24*60);
 E.imm=clamp(E.imm+(genesis-matureOut)*dt,0,5000);
 /* 回路統合・成熟度：BDNFと睡眠で進み、炎症と持続ストレスで
    遅れる。時定数約3日。 */
 const integT=clamp(0.8+0.15*(E.bdnf-1)+(asleep?0.05:0)
  -0.25*inflam/100-0.15*cortEx,0,1);
 E.integ+=(integT-E.integ)*(1-Math.exp(-dt/4320));
 /* パターン分離の目安：未熟細胞の多さと統合度から合成する
    （平常約90）。時定数約1日。 */
 const patternT=clamp(50+50*(E.imm/1000)*E.integ,0,150);
 E.pattern+=(patternT-E.pattern)*(1-Math.exp(-dt/1440));
 E.pool=clamp(E.pool,0,100);E.prog=clamp(E.prog,0,5);
 E.surv=clamp(E.surv,0.05,0.95);E.imm=clamp(E.imm,0,5000);
 E.integ=clamp(E.integ,0,1);E.bdnf=clamp(E.bdnf,0.1,3);
 E.pattern=clamp(E.pattern,0,150);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.pattern<55&&E.logDay!==day&&typeof lg==='function'){
  E.logDay=day;
  lg('mind','似た記憶の区別がつきにくい目安（海馬で新しい神経細胞の定着が弱まっている状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const E=ngnRepair();
 const progTag=E.prog>=1.6?'活発な目安':E.prog>=0.7?'平常の範囲の目安':'抑えられている目安';
 const patTag=E.pattern>=80?'似た文脈をよく区別できる目安':E.pattern>=60?'やや混同しやすい目安':'区別がつきにくい目安';
 const cards='<div class="cards">'
  +xcard('パターン分離',Math.round(E.pattern)+' %',patTag)
  +xcard('前駆細胞の増殖','x'+E.prog.toFixed(2),progTag)
  +xcard('未熟神経細胞',Math.round(E.imm)+' 個','代表単位。平常約1000個の目安')
  +xcard('生存・定着率',Math.round(E.surv*100)+' %','生まれた細胞が残る割合の目安')
  +'</div><div class="cards">'
  +xcard('海馬BDNF','x'+E.bdnf.toFixed(2),'運動で上がる神経成長因子の目安')
  +xcard('回路への統合',Math.round(E.integ*100)+' %','歯状回からCA3へつながる割合の目安')
  +xcard('幹細胞プール',Math.round(E.pool)+' %','静止期の神経幹細胞の保有量の目安')
  +xcard('LTPの起こりやすさ','x'+(1/(1+0.3*E.imm/1000)).toFixed(2),'未熟細胞が多いほど閾値が下がる目安')
  +'</div>';
 const note='<div class="li sub">成人の海馬歯状回では神経幹細胞から新しい神経細胞が生まれ、数週間かけて回路へ統合されます（Gage 2019）。未熟な細胞は可塑性が高く、似た記憶を区別するパターン分離に寄与します（Aimone ほか 2011）。運動はBDNFを介して、睡眠は生存を介してこれを支え、持続するストレスと炎症は抑えます（Snyder ほか 2011、Wrann ほか 2013）。各系統の値は読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('神経幹細胞・神経新生（海馬の自己更新）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、海馬系のパターン
   分離やLTP閾値、ストレス緩和への配線に使う。配線時は海馬系
   内部の可塑性との二重計上に注意）。ngnRepair 経由のため
   読み取りでも S.ngn の生成・修復という副作用がある。
   いまは表示と記録だけ。 */
function neurogenesisCmd(){const E=ngnRepair();
 return{pool:E.pool,prog:E.prog,surv:E.surv,imm:E.imm,
  integ:E.integ,bdnf:E.bdnf,pattern:E.pattern}}
