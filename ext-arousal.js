/* 上行性覚醒系・睡眠覚醒回路
   簡略化したゲーム用モデル。

   Saper CB, Scammell TE, Lu J (2005).
   Hypothalamic regulation of sleep and circadian rhythms.
   Nature 437:1257-1263.
   doi:10.1038/nature04284

   Saper CB, Fuller PM, Pedersen NP, Lu J, Scammell TE
   (2010). Sleep state switching.
   Neuron 68:1023-1042.
   doi:10.1016/j.neuron.2010.11.032

   Scammell TE, Arrigoni E, Lipton JO (2017).
   Neural Circuitry of Wakefulness and Sleep.
   Neuron 93:747-765.
   doi:10.1016/j.neuron.2017.01.014

   Porkka-Heiskanen T et al. (1997).
   Adenosine: a mediator of the sleep-inducing effects
   of prolonged wakefulness.
   Science 276:1265-1268.
   doi:10.1126/science.276.5316.1265

   Fredholm BB et al. (1999).
   Actions of caffeine in the brain with special reference
   to factors that contribute to its widespread use.
   Pharmacol Rev 51:83-133. PMID:10049999

   文献は回路構造・作用方向の根拠。
   0-100の目盛り、重み、時定数、しきい値は
   実測値ではなくゲーム用の仮説。

   S.arousal、alertness()、睡眠段階、
   神経伝達物質など既存状態には書き込まない。
   S.aras のみ更新。外部通信なし。
   本体 S.arousal と視床下部モジュール S.hypo.orexin
   （統合済み）は読み取りのみで入力に使い、
   独立した二重の覚醒・オレキシン値にしない。
   ext-brainstem.js（自律神経の傾きの派生指標）とは
   役割が異なり、置換しない。
*/

(function(){
'use strict';

const clip=(v,a=0,b=1)=>
 Math.max(a,Math.min(b,Number.isFinite(v)?v:a));

const num=(v,d=0)=>Number.isFinite(v)?v:d;

const unit=(v,d=0)=>clip(num(v,d)/100);

const sig=x=>1/(1+Math.exp(-clip(x,-30,30)));

const relax=(v,target,dt,tau)=>
 clip(target+(v-target)*Math.exp(-dt/tau));

function defaults(){
 return{
  vlpo:0.15,
  orexin:0.75,
  asc:0.75,
  thal:0.75,
  extra:0.75,
  cortical:0.75,
  responsive:0.75,
  hist:[],
  last:-1
 };
}

function inputs(){
 const sleeping=!!S.asleep;

 let stage='w';
 if(sleeping){
  stage=typeof sleepStage==='function'
   ?sleepStage(Math.max(0,num(S.min)-num(S.sleepStart)))
   :'l';
  if(!['l','d','r'].includes(stage))stage='l';
 }

 const pressure=unit(S.sleepPressure,30);
 const arousal=unit(S.arousal,50);
 const hypoOrex=S.hypo&&typeof S.hypo==='object'
  &&Number.isFinite(S.hypo.orexin)
  ?unit(S.hypo.orexin,70):null;
 const fatigue=unit(S.fatigue,20);

 const night=typeof nightF==='function'
  &&typeof hour==='function'
  ?clip(nightF(hour()))
  :unit(S.melatonin,30);

 // 既存カフェインモデルを読む。
 // #51統合前は従来値、統合後は体質別の実効値。
 const cf=S.cf&&typeof S.cf==='object'?S.cf:{};
 const base=Math.max(0,num(S.caffeine));

 const effective=cf.pheno&&Number.isFinite(cf.eff)
  ?Math.max(0,cf.eff)
  :base;

 const tolerance=clip(num(cf.tol));
 const withdrawal=clip(num(cf.wd)/100);

 // 受容体拮抗作用の簡略化。
 // 100mgは実測のEC50ではなくゲーム用の尺度。
 const block=clip(
  effective/(effective+100)*(1-tolerance)
 );

 // 睡眠圧そのものは変えず、
 // 睡眠促進系への入力だけを弱める。
 const sleepDrive=clip(
  pressure*(1-0.65*block)+0.20*withdrawal
 );

 // 睡眠慣性の既存計算結果を読む。
 const inertia=typeof siNow==='function'
  ?clip(siNow())
  :0;

 return{
  stage,pressure,fatigue,night,arousal,hypoOrex,
  effective,tolerance,withdrawal,
  block,sleepDrive,inertia
 };
}

const pct=v=>Math.round(clip(v)*100);

function repair(a){
 const d=defaults();
 for(const k of [
  'vlpo','orexin','asc','thal',
  'extra','cortical','responsive'
 ]){
  a[k]=clip(num(a[k],d[k]));
 }
 if(!Array.isArray(a.hist))a.hist=[];
 a.hist=a.hist.filter(e=>e&&typeof e==='object')
  .slice(0,48).map(e=>({
   m:num(e.m),v:pct(e.v/100),o:pct(e.o/100),
   a:pct(e.a/100),c:pct(e.c/100),r:pct(e.r/100),
   st:['w','l','d','r'].includes(e.st)?e.st:'w'
  }));
 a.last=num(a.last,-1);
}

function update(a,i,dt){
 const awake=i.stage==='w';
 const rem=i.stage==='r';
 const deep=i.stage==='d';

 // dtはシミュレーション内の分。
 // 相互抑制を同じ時点の状態から計算する。
 // 大きなdtでも順序依存を抑えるため小分けする。
 // 時定数は最大12分。360分で実質収束するので、
 // 巨大なdtでも反復回数をここで止める。
 let left=Math.min(dt,360);

 while(left>0){
  const h=Math.min(1,left);
  left-=h;

  const oldV=a.vlpo;
  const oldA=a.asc;
  const oldO=a.orexin;

  // オレキシン：覚醒の安定化。
  // 睡眠中、とくにREMでは低くする。
  const orexinBase=awake
   ?clip(
     0.80-0.30*i.night
     -0.25*i.sleepDrive
     -0.10*i.fatigue
    )
   :rem?0.03:0.08;
  // 視床下部モジュールのオレキシン値があれば
  // 覚醒時の目標へ読み取りのみで寄せる。
  const orexinTarget=awake&&i.hypoOrex!==null
   ?clip(0.6*orexinBase+0.4*i.hypoOrex)
   :orexinBase;

  // VLPO：睡眠促進系。
  // 上行性覚醒系からの抑制を受ける。
  const sleepBias=awake?-1.5:1.8;

  const vlpoTarget=sig(
   -0.8
   +3.0*i.sleepDrive
   +0.8*i.night
   -2.4*oldA
   +sleepBias
  );

  // 上行性覚醒系：VLPOから抑制され、
  // オレキシンから安定化入力を受ける。
  // REM中は覚醒時と同じ活動状態にはしない。
  const wakeBias=awake?1.6:rem?-1.4:-2.2;

  const ascTarget=sig(
   0.2
   +2.0*oldO
   -2.8*oldV
   -0.9*i.sleepDrive
   +(awake?(i.arousal-0.5)*1.2:0)
   +wakeBias
  );

  a.orexin=relax(oldO,orexinTarget,h,12);
  a.vlpo=relax(oldV,vlpoTarget,h,6);
  a.asc=relax(oldA,ascTarget,h,4);

  // 上行性覚醒入力の二経路。
  // 視床外経路は視床下部・前脳基底部を含む。
  // REM時の皮質活性化は別の段階依存入力。
  const thalTarget=awake
   ?clip(0.12+0.83*a.asc)
   :rem?0.62:deep?0.10:0.24;

  const extraTarget=awake
   ?clip(0.10+0.65*a.asc+0.20*a.orexin)
   :rem?0.72:deep?0.12:0.25;

  a.thal=relax(a.thal,thalTarget,h,3);
  a.extra=relax(a.extra,extraTarget,h,3);

  const corticalTarget=clip(
   0.45*a.thal+0.55*a.extra
  );

  a.cortical=relax(
   a.cortical,corticalTarget,h,3
  );

  // 皮質活動と外界への反応性を区別する。
  // 疲労と睡眠慣性はここで表示用に反映。
  const responseTarget=awake
   ?clip(
     a.cortical
     *(1-0.25*i.fatigue)
     *(1-0.50*i.inertia)
    )
   :rem?0.08:deep?0.02:0.06;

  a.responsive=relax(
   a.responsive,responseTarget,h,3
  );
 }
}

const stageName=s=>({
 w:'覚醒',
 l:'浅い睡眠',
 d:'深い睡眠',
 r:'REM睡眠'
}[s]||'不明');

function record(a,i){
 const now=num(S.min,-1);
 if(now<0)return;

 if(a.last>now){
  a.hist=[];
  a.last=-1;
 }

 if(a.last>=0&&now-a.last<30)return;

 a.hist.unshift({
  m:now,
  v:pct(a.vlpo),
  o:pct(a.orexin),
  a:pct(a.asc),
  c:pct(a.cortical),
  r:pct(a.responsive),
  st:i.stage
 });

 if(a.hist.length>48)a.hist.length=48;
 a.last=now;
}

extReg({
 name:'aras',

 defaults,

 step(dt){
  if(!S||!S.aras)return;
  if(!Number.isFinite(dt)||dt<=0)return;
  if(typeof S.aras!=='object'||Array.isArray(S.aras))
   S.aras=defaults();

  const a=S.aras;
  repair(a);

  const i=inputs();
  update(a,i,dt);
  record(a,i);
 },

 panel(t){
  if(t!=='brain'||!S||!S.aras)return '';
  if(typeof S.aras!=='object'||Array.isArray(S.aras))
   S.aras=defaults();

  const a=S.aras;
  repair(a);
  const i=inputs();

  const p=(label,value,note)=>
   xcard(label,pct(value)+' / 100',note);

  const cards='<div class="cards">'
   +p('VLPO・睡眠促進系',a.vlpo,
      '上行性覚醒系を抑制')
   +p('オレキシン系',a.orexin,
      '覚醒状態を安定化')
   +p('上行性覚醒系',a.asc,
      '脳幹・視床下部の統合指標')
   +p('視床経由の覚醒入力',a.thal,
      '皮質への入力の目安')
   +p('視床外の覚醒入力',a.extra,
      '前脳基底部などを経由')
   +p('皮質の活動水準',a.cortical,
      '外界への反応性とは別')
   +p('外界への反応性',a.responsive,
      '疲労・睡眠慣性を反映')
   +'</div>';

  const cause='<div class="li">'
   +'睡眠段階：'+stageName(i.stage)
   +'／睡眠圧 '+pct(i.pressure)
   +'／疲労 '+pct(i.fatigue)
   +'／概日性の夜間入力 '+pct(i.night)
   +'</div><div class="li">'
   +'カフェイン作用の目安 '+pct(i.block)
   +'／補正後の睡眠促進入力 '
   +pct(i.sleepDrive)
   +'／睡眠慣性 '+pct(i.inertia)
   +'</div>';

  const hist=(Array.isArray(a.hist)?a.hist:[])
   .slice(0,6).map(e=>{
    const m=num(e.m);
    const stamp=typeof fmt==='function'
     ?fmt(m):Math.round(m)+'分';

    return '<div class="li"><span class="sub">'
     +stamp+'</span> '+stageName(e.st)
     +'／覚醒系 '+Math.round(num(e.a))
     +'／皮質 '+Math.round(num(e.c))
     +'／反応性 '+Math.round(num(e.r))
     +'</div>';
   }).join('');

  const note='<div class="li sub">'
   +'睡眠促進系と覚醒系の相互抑制、'
   +'オレキシンによる覚醒維持、'
   +'視床経由・視床外の覚醒入力を'
   +'簡略化したモデルです。'
   +'REM睡眠では皮質活動が比較的高くても、'
   +'外界への反応性は低い状態を表します。'
   +'数値・重み・時定数はゲーム用の仮説で、'
   +'神経活動の実測値ではありません。'
   +'既存の覚醒度・視床下部のオレキシン値は'
   +'読み取りのみで入力に使い、睡眠段階を変更せず、'
   +'診断や助言にも使用しません。'
   +'出典：Saperほか2005・2010、'
   +'Scammellほか2017、'
   +'Porkka-Heiskanenほか1997、'
   +'Fredholmほか1999。'
   +'</div>';

  return xpanel(
   '上行性覚醒系・睡眠覚醒回路',
   cards+cause+'<h3>最近の推移</h3>'
   +(hist||'<div class="sub">'
    +'時間を進めると記録されます。</div>')
   +note
  );
 }
});

})();
