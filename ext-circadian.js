/* 概日時計・時計遺伝子：視交叉上核（SCN）の分子時計（CLOCK/BMAL1 と
   PER/CRY の転写-翻訳フィードバック）の位相・振幅、網膜 ipRGC を介した
   光同調（位相反応曲線）、末梢時計（肝・代謝系代表）の中枢からのズレを
   モデル化する。視床下部モジュール（ext-hypo.js）が「環境時刻に同期した
   SCN位相から指令を出す」層なのに対し、こちらは内因性周期 τ≈24.18時間
   で自走し光で引き戻される「時計そのもの」の層で、両者は二重計上しない。
   睡眠ステージ・メラトニン/コルチゾール分泌・体温の実働は既存モジュール
   が担当し、ここでは既存状態を読んで位相・振幅への換算だけを行い、
   ほかのモジュールの状態へは書き込まない。
   出典：Czeisler ほか 1999, Science（ヒト概日時計の内因性周期は平均
   約24.18時間）；Zeitzer ほか 2000, J Physiol（夜間光への感受性、
   約100ルクスで半最大）；Khalsa ほか 2003, J Physiol（光パルスの
   位相反応曲線：主観的夜前半で後退、後半〜早朝で前進）；
   Takahashi 2017, Nat Rev Genet（分子時計のフィードバック機構）。
   係数・しきい値はゲーム用。簡略化したモデル。診断や助言では
   ありません。index.html への読み込みは統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する。
   phase は概日時刻CT（0=朝7時相当、24で循環）。synced は初回だけ
   環境時刻へ初期同期するためのフラグ。 */
function circNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function circDefaults(){return{phase:0,tau:24.18,amp:85,per:0,offset:0,drive:0,misalign:0,synced:0,logDay:0}}
function circRepair(){
 if(!S.circ||typeof S.circ!=='object'||Array.isArray(S.circ))S.circ=circDefaults();
 const C=S.circ,D=circDefaults();
 C.phase=((circNum(C.phase,D.phase,-48,48)%24)+24)%24;
 C.tau=circNum(C.tau,D.tau,23.5,25);
 C.amp=circNum(C.amp,D.amp,5,100);C.per=circNum(C.per,D.per,0,100);
 C.offset=circNum(C.offset,D.offset,-12,12);C.drive=circNum(C.drive,D.drive,0,100);
 C.misalign=circNum(C.misalign,D.misalign,0,100);
 C.synced=C.synced===1?1:0;C.logDay=circNum(C.logDay,0,0,1e9);
 return C;
}
/* 位相差を -12〜+12 時間に畳む（正=中枢時計が環境より進んでいる） */
function circDiff(a,b){let d=((a-b)%24+24)%24;return d>12?d-24:d}
extReg({name:'circadian',defaults:circDefaults,
step(dt){
 const C=circRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,asleep=!!S.asleep;
 const hrRaw=(typeof hour==='function')?hour():NaN;
 const hr=Number.isFinite(hrRaw)?((hrRaw%24)+24)%24:12;
 if(!C.synced){C.phase=((hr-7)%24+24)%24;C.synced=1}
 const pressure=circNum(S.sleepPressure,30,0,100);
 const glucose=circNum(S.glucose,90,40,300);
 /* 光入力：環境モジュールの照度が読めればそれを、なければ時刻から推定。
    睡眠中は閉瞼で大幅に減衰する */
 let lux=(S.wd&&typeof S.wd==='object')?circNum(S.wd.lux,NaN,0,200000):NaN;
 if(!Number.isFinite(lux))lux=(hr>=7&&hr<18)?300:5;
 /* S.wd.lux は屋外の日射照度。屋内（自宅・職場）では窓越しに大幅減衰し、
    日没後も室内照明（約100ルクス）が同調入力になるため換算する */
 const loc=(S.wd&&typeof S.wd==='object')?S.wd.loc:null;
 if(!asleep&&(loc==='自宅'||loc==='職場'))lux=clamp(lux*0.01,100,500);
 if(asleep)lux*=0.03;
 /* ipRGC 駆動：約100ルクスで半最大の飽和曲線（Zeitzer ほか 2000） */
 const driveT=100*lux/(lux+100);
 C.drive+=(driveT-C.drive)*(1-Math.exp(-h/0.25));
 /* 位相反応曲線：主観的夜前半（CT11〜20）の光は後退、後半〜早朝
    （CT21〜2）の光は前進、日中（CT3〜10）はほぼ不感帯 */
 const p=C.phase;let prc=0;
 if(p>=11&&p<20)prc=-0.35*Math.sin(Math.PI*(p-11)/9);
 else if(p>=21||p<2)prc=0.3*Math.sin(Math.PI*(((p-21)%24+24)%24)/5);
 const shift=prc*C.drive/100; /* 時間/時 */
 /* Per 急性誘導：主観的夜の光で立ち上がり、数時間で減衰する */
 const night=(p>=11||p<2);
 if(night&&C.drive>10)C.per=clamp(C.per+C.drive*0.25*h,0,100);
 C.per=clamp(C.per*Math.exp(-h/2),0,100);
 /* 位相進行：内因性周期で自走し、光が引き戻す */
 C.phase=((C.phase+h*24/C.tau+shift*h)%24+24)%24;
 /* 環境とのズレ（内的脱同調の目安） */
 const diff=circDiff(C.phase,((hr-7)%24+24)%24);
 const misT=clamp(Math.abs(diff)/6*100,0,100);
 C.misalign+=(misT-C.misalign)*(1-Math.exp(-h/6));
 /* 振幅：日中の光と同調で保たれ、脱同調と睡眠圧で鈍る */
 const dayLight=(p>=3&&p<10)?0.15*C.drive:0;
 const ampT=clamp(80+dayLight-0.45*C.misalign
  -0.3*Math.max(0,pressure-60),10,100);
 C.amp+=(ampT-C.amp)*(1-Math.exp(-h/12));
 /* 末梢時計のズレ：中枢のズレへ緩やかに追随し、主観的夜の高血糖
    （夜食相当）は末梢だけをさらに遅らせる同調入力として働く */
 let offT=clamp(diff*0.6,-12,12);
 if(night&&glucose>130)offT=clamp(offT+1.5,-12,12);
 C.offset+=(offT-C.offset)*(1-Math.exp(-h/48));
 circRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:C.logDay;
 if(C.misalign>=70&&C.logDay!==d&&typeof lg==='function'){
  C.logDay=d;
  lg('warn','概日時計と環境時刻のズレの目安が大きくなっています（光と睡眠のタイミングが時計を引っ張っています）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const C=circRepair();
 const ctH=Math.floor(C.phase),ctM=Math.floor((C.phase-ctH)*60);
 const clockH=(ctH+7)%24;
 const bmal=clamp(50+0.4*C.amp*Math.sin(2*Math.PI*(C.phase-8)/24),0,100);
 const percry=clamp(50-0.4*C.amp*Math.sin(2*Math.PI*(C.phase-8)/24)
  +0.3*C.per,0,100);
 const cards='<div class="cards">'
  +xcard('中枢時計の内部時刻',clockH+':'+String(ctM).padStart(2,'0'),'SCN分子時計の位相（環境時刻換算）')
  +xcard('分子時計の振幅',Math.round(C.amp)+' %','CLOCK/BMAL1 と PER/CRY の振動の強さ')
  +xcard('CLOCK/BMAL1活性',Math.round(bmal)+' %','転写活性の目安（主観的昼〜夕方に高い）')
  +xcard('PER/CRY抑制',Math.round(percry)+' %','抑制複合体の目安（主観的夜に高い）')
  +xcard('光同調入力',Math.round(C.drive)+' %','ipRGCを介した照度の有効強度')
  +xcard('環境とのズレ',Math.round(C.misalign)+' %','中枢時計と環境時刻の脱同調の目安')
  +xcard('末梢時計のズレ',C.offset.toFixed(1)+' 時間','肝・代謝系代表の中枢からの遅れ（正）／先行（負）')
  +'</div>';
 const note='<div class="li sub">概日時計は約24.18時間の内因性周期で自走し（Czeisler ほか 1999）、光が位相を引き戻します。主観的夜前半の光は時計を遅らせ、後半〜早朝の光は進めます（Khalsa ほか 2003）。睡眠やホルモン分泌の実働は各モジュールが担当し、ここでは時計の位相・振幅だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('概日時計・時計遺伝子（SCN分子時計）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、概日覚醒ドライブや
   朝のコルチゾール立ち上がり窓への配線に使う）。いまは表示と記録だけ。 */
function circCmd(){const C=circRepair();
 const bmal=clamp(50+0.4*C.amp*Math.sin(2*Math.PI*(C.phase-8)/24),0,100);
 const percry=clamp(50-0.4*C.amp*Math.sin(2*Math.PI*(C.phase-8)/24)+0.3*C.per,0,100);
 return{phase:C.phase,tau:C.tau,amp:C.amp,per:C.per,offset:C.offset,
  drive:C.drive,misalign:C.misalign,bmal1:bmal,perCry:percry}}
