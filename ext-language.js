/* 言語野・大脳皮質ネットワーク：言語処理の二重経路（腹側＝音声から
   意味理解への側頭葉ネットワーク、背側＝音声から調音運動への前頭・
   頭頂・側頭境界）と、弓状束など白質を介した理解野⇔産生野の連携、
   実行（ECN）⇔内省（DMN）を顕著性ネットワーク（SN）が切り替える
   広域皮質ネットワークの稼働状態をモデル化する。注意・作業記憶
   モジュールが「保持容量」を、記憶モジュールが「固定化」を担当する
   のに対し、こちらは保持された情報を文構造・意味・調音計画へ変換
   する言語専用の処理効率と皮質間切替の層で、二重計上しない。
   睡眠・血流・ホルモンの実働は既存モジュールが担当し、ここでは
   既存状態を読んで換算だけを行い、ほかの状態へは書き込まない。
   社会・対人刺激は入力に使わない（集中度は認知負荷の代理）。
   出典：Hickok・Poeppel 2007, Nat Rev Neurosci（言語処理の二重
   経路）；Friederici 2011, Physiol Rev（ブローカ野・ウェルニッケ野
   と弓状束の分業）；Menon 2011, Trends Cogn Sci（ECN/DMN/SN の
   三重ネットワーク切替）；Krause ほか 2017, Nat Rev Neurosci
   （睡眠不足で前頭・実行系が優先的に低下し DMN との分離が崩れる）。
   係数・しきい値はゲーム用。簡略化したモデル。診断や助言では
   ありません。index.html への読み込みは統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する */
function langNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function langDefaults(){return{comp:85,prod:85,sync:88,net:82,sem:80,fat:10,logDay:0}}
function langRepair(){
 if(!S.lang||typeof S.lang!=='object'||Array.isArray(S.lang))S.lang=langDefaults();
 const L=S.lang,D=langDefaults();
 for(const k of['comp','prod','sync','net','sem','fat'])L[k]=langNum(L[k],D[k],0,100);
 L.logDay=langNum(L.logDay,0,0,1e9);
 return L;
}
extReg({name:'language',defaults:langDefaults,
step(dt){
 const L=langRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,asleep=!!S.asleep;
 const pressure=langNum(S.sleepPressure,30,0,100);
 const fatigue=langNum(S.fatigue,20,0,100);
 const stress=langNum(S.stress,25,0,100);
 const focus=langNum(S.focus,50,0,100);
 const glucose=langNum(S.glucose,90,40,300);
 const caffeine=langNum(S.caffeine,0,0,1000);
 /* 局所負荷：覚醒中の持続した集中（言語・認知処理の代理）と過剰
    カフェインで溜まり、睡眠で速く、覚醒時安静で緩やかに回復する */
 if(asleep)L.fat=clamp(L.fat-14*h,0,100);
 else{
  const load=Math.max(0,focus-55)*0.12+Math.max(0,stress-60)*0.05
   +(caffeine>300?2:0);
  L.fat=clamp(L.fat+(load>0?load:-3)*h,0,100);
 }
 /* mainに年齢状態（S.age）は実在しないため、加齢効果は入れない
    （死んだ入力で効いているように見せない）。 */
 /* 適度なカフェインは覚醒補正、過剰分は負荷側へ回す（上記） */
 const cafBoost=(caffeine>=50&&caffeine<=250)?5:0;
 const lowGlu=Math.max(0,70-glucose); /* 低血糖は代謝要求の高い皮質を鈍らせる */
 /* 産生（背側経路・ブローカ野）：睡眠不足と局所負荷で先に落ちる */
 const prodT=clamp(88-0.35*Math.max(0,pressure-30)
  -0.25*Math.max(0,fatigue-50)-0.4*Math.max(0,L.fat-60)
  -0.5*lowGlu+cafBoost,5,100);
 /* 理解（腹側経路・側頭葉）：産生より睡眠不足に強く、意味の蓄えが補う */
 const compT=clamp(88-0.2*Math.max(0,pressure-40)
  -0.15*Math.max(0,fatigue-50)+(L.sem-80)*0.1-0.4*lowGlu,5,100);
 /* 連携（弓状束などの白質）：睡眠不足・低血糖で伝達が鈍る */
 const syncT=clamp(90-0.2*Math.max(0,pressure-40)
  -0.6*lowGlu-0.15*Math.max(0,stress-60),5,100);
 /* 切替（SN を介した ECN⇔DMN）：睡眠不足で分離が崩れ、強いストレス
    では内部信号に占有されて切替が重くなる。集中度は追い風 */
 const netT=clamp(85-0.45*Math.max(0,pressure-25)
  -0.25*Math.max(0,stress-50)+(focus-50)*0.08+cafBoost,5,100);
 const k=1-Math.exp(-h/1.5); /* 約1.5時間の時定数で目標へ追随 */
 L.prod+=(prodT-L.prod)*k;L.comp+=(compT-L.comp)*k;
 L.sync+=(syncT-L.sync)*k;L.net+=(netT-L.net)*k;
 /* 語彙・意味ネットワーク：負荷が軽い覚醒時の使用と睡眠中の固定化で
    緩やかに育ち、使わないとごく緩やかに減衰する（下限は蓄えで担保） */
 const semT=clamp(65+0.25*L.comp,40,95); /* 理解が保たれるほど蓄えの上限も保たれる */
 const semRate=asleep?0.01:((L.fat<50&&focus>40)?0.02:0.002);
 L.sem+=(semT-L.sem)*(1-Math.exp(-h*semRate));
 langRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:L.logDay;
 if(L.fat>=85&&L.logDay!==d&&typeof lg==='function'){
  L.logDay=d;
  lg('warn','言語野の局所負荷の目安が高くなっています（言葉の組み立てが重くなる状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const L=langRepair();
 const cards='<div class="cards">'
  +xcard('言葉の理解',Math.round(L.comp)+' %','側頭葉・腹側経路の意味照合の余裕')
  +xcard('言葉の組み立て',Math.round(L.prod)+' %','ブローカ野・背側経路の文構築と発話計画')
  +xcard('言語野間の連携',Math.round(L.sync)+' %','弓状束など白質を介した理解⇔産生の同期')
  +xcard('皮質ネット切替',Math.round(L.net)+' %','顕著性ネットワークを介した集中⇔内省の切替')
  +xcard('語彙・意味の蓄え',Math.round(L.sem)+' %','側頭葉・角回まわりの意味ネットワークへの届きやすさ')
  +xcard('言語野の局所負荷',Math.round(L.fat)+' %','前頭・側頭言語野の連続使用による処理疲れ')
  +'</div>';
 const note='<div class="li sub">言語は腹側経路（理解）と背側経路（産生）の二重経路で処理され（Hickok・Poeppel 2007）、弓状束が両者を結びます。睡眠不足では産生とネットワーク切替が理解より先に鈍ります（Krause ほか 2017）。注意容量や記憶の固定化は各モジュールが担当し、ここでは言語専用の処理効率だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('言語野・大脳皮質ネットワーク',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、発話・読解アクションの
   効率や言い間違い率への配線に使う）。いまは表示と記録だけ。 */
function langCmd(){const L=langRepair();
 return{comp:L.comp,prod:L.prod,sync:L.sync,net:L.net,sem:L.sem,fat:L.fat}}
