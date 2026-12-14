/* 血液脳関門・脳脊髄液（BBB／CSF）：脳毛細血管内皮のタイトジャンクション
   と排出輸送体がつくる選択的ゲートと、脈絡叢で産生されクモ膜下腔を巡る
   脳脊髄液の産生・吸収バランスをモデル化する。脳実質内の微視的洗浄は
   グリンファティック系、炎症そのものは免疫・生理系、覚醒・睡眠圧は
   睡眠系が担当するため、ここでは境界ゲートとCSFの巨視的循環への換算
   だけを行い、ほかのモジュールの状態へは書き込まない。
   出典：Abbott・Patabendige ほか 2010, Nature Reviews Neuroscience
   （血液脳関門の構造と選択的透過）；Daneman・Prat 2015, Cold Spring
   Harbor Perspectives in Biology（内皮・周皮細胞・アストロサイト終足
   による関門の維持）；Sakka・Coll・Chazot 2011, Journal of Intensive
   Care Medicine（CSF量は成人で約140mL、産生は約500mL/日で1日に
   数回入れ替わる）；Zlokovic 2008, Neuron（排出輸送体と関門機能）。
   係数・しきい値・時間圧縮はゲーム用。簡略化したモデル。診断や助言では
   ありません。index.html への読み込みは統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する。 */
function bbbNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function bbbDefaults(){return{integ:92,efflux:20,csf:140,prod:0.35,absorb:0.35,pressure:10,logDay:0}}
function bbbRepair(){
 if(!S.bbb||typeof S.bbb!=='object'||Array.isArray(S.bbb))S.bbb=bbbDefaults();
 const Y=S.bbb,D=bbbDefaults();
 Y.integ=bbbNum(Y.integ,D.integ,40,100);Y.efflux=bbbNum(Y.efflux,D.efflux,0,100);
 Y.csf=bbbNum(Y.csf,D.csf,90,200);Y.prod=bbbNum(Y.prod,D.prod,0.1,0.7);
 Y.absorb=bbbNum(Y.absorb,D.absorb,0.1,0.7);Y.pressure=bbbNum(Y.pressure,D.pressure,3,30);
 Y.logDay=bbbNum(Y.logDay,0,0,1e9);
 return Y;
}
/* 血中物質の脳内移行しやすさの目安（倍率）。健全度が高いほど1に近い。 */
function bbbInflux(){const Y=bbbRepair();return clamp(1+(92-Y.integ)/60,0.85,1.75)}
extReg({name:'bbb',defaults:bbbDefaults,
step(dt){
 const Y=bbbRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,asleep=!!S.asleep;
 const pressure=bbbNum(S.sleepPressure,30,0,100),stress=bbbNum(S.stress,25,0,100);
 const hydration=bbbNum(S.hydration,60,0,100),hr=bbbNum(S.hr,70,30,200);
 const caffeine=bbbNum(S.caffeine,0,0,1000);
 const P=(S.ph&&typeof S.ph==='object')?S.ph:null; /* 生理状態は S.ph（ext-physio.js） */
 const infl=P?bbbNum(P.inflam,5,0,100):5;
 /* 関門健全度の目標：炎症・強い睡眠圧・強いストレスで下がり、
    睡眠中は修復が進んで目標へ速く近づく */
 const integT=clamp(96-0.35*Math.max(0,infl-20)-0.16*Math.max(0,pressure-70)
  -0.10*Math.max(0,stress-70),55,98);
 Y.integ+=(integT-Y.integ)*(1-Math.exp(-h/(asleep?12:36)));
 /* 排出ポンプ負荷：カフェイン等の血中物質と炎症で上がるが頭打ち */
 const effluxT=clamp(15+35*Math.min(1,caffeine/250)+0.4*Math.max(0,infl-20),0,90);
 Y.efflux+=(effluxT-Y.efflux)*(1-Math.exp(-h/3));
 /* CSF産生は水分状態で緩やかに変わり、吸収は量のずれを戻す方向に働く。
    睡眠中は吸収側の抵抗が下がる想定で入れ替わりが少し速くなる */
 const prodT=clamp(0.35*(0.85+0.003*hydration),0.2,0.5);
 Y.prod+=(prodT-Y.prod)*(1-Math.exp(-h/6));
 const absorbT=clamp(Y.prod+(Y.csf-140)*0.004+(asleep?0.03:0),0.1,0.7);
 Y.absorb+=(absorbT-Y.absorb)*(1-Math.exp(-h/2));
 Y.csf=clamp(Y.csf+(Y.prod-Y.absorb)*dt,90,200);
 /* 頭蓋内圧の目安：CSF量のずれと心拍上昇分から換算するだけ */
 const pressT=clamp(10+(Y.csf-140)*0.08+0.02*Math.max(0,hr-100),3,30);
 Y.pressure+=(pressT-Y.pressure)*(1-Math.exp(-h/1));
 bbbRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:Y.logDay;
 if(Y.integ<70&&Y.logDay!==d&&typeof lg==='function'){
  Y.logDay=d;
  lg('warn','血液脳関門の健全度の目安が下がっています（炎症・睡眠不足などの影響です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const Y=bbbRepair(),turn=Y.absorb/0.35;
 const cards='<div class="cards">'
  +xcard('関門の健全度',Math.round(Y.integ),'タイトジャンクションの目安')
  +xcard('排出ポンプ負荷',Math.round(Y.efflux),'P-糖タンパク質などの目安')
  +xcard('脳脊髄液量',Math.round(Y.csf)+' mL','成人で約140mLが目安')
  +xcard('産生／吸収',Y.prod.toFixed(2)+'／'+Y.absorb.toFixed(2),'mL/分（約500mL/日）')
  +xcard('入れ替わり効率',turn.toFixed(2)+' 倍','基準の吸収速度との比')
  +xcard('頭蓋内圧の目安',Y.pressure.toFixed(1)+' mmHg','脳内移行の目安 '+bbbInflux().toFixed(2)+' 倍')
  +'</div>';
 const note='<div class="li sub">血液脳関門は脳毛細血管の内皮細胞どうしの密着と排出輸送体により、血中の物質が脳へ入る量を選択的に絞る境界です（Abbott ほか 2010；Daneman・Prat 2015）。脳脊髄液は脈絡叢で産生され、脳室とクモ膜下腔を巡って吸収され、1日に数回入れ替わります（Sakka ほか 2011）。脳実質内の洗浄はグリンファティック系、炎症そのものは免疫系が担当し、ここでは境界ゲートと液の循環への換算だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('血液脳関門・脳脊髄液（境界ゲートと循環）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、血中物質の脳内移行や
   グリンファティック系へのCSF供給量の配線に使う）。いまは表示と記録だけ。 */
function bbbGate(){const Y=bbbRepair();return{integ:Y.integ,efflux:Y.efflux,csf:Y.csf,prod:Y.prod,absorb:Y.absorb,pressure:Y.pressure,turnover:Y.absorb/0.35,influx:bbbInflux()}}
