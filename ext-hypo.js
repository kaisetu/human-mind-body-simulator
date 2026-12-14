/* 視床下部・恒常性統合：視交叉上核（SCN）の概日位相、視索前野の体温
   セットポイント、弓状核の摂食指令、終板器官の飲水指令、外側視床下部
   のオレキシン覚醒トーン、室傍核のCRH指令、自律神経指令バランスを
   「中枢が出す指令値」としてモデル化する。末端器官の実働（発汗・
   ふるえ、尿量、消化、ACTH・コルチゾール分泌、睡眠ステージ）は
   体温調節・腎臓・消化代謝・内分泌・睡眠系が担当するため、ここでは
   既存状態を読んで指令への換算だけを行い、ほかのモジュールの状態へ
   は書き込まない（二重計上を避ける）。
   出典：Saper・Lowell 2014, Current Biology（視床下部各神経核の統合
   機能）；Saper ほか 2010, Neuron（VLPOと覚醒中枢のフリップフロップ
   とオレキシンによる安定化）；Hall・Hall 2020, Guyton and Hall
   Textbook of Medical Physiology 第14版（体温セットポイントと発熱、
   浸透圧受容と口渇、摂食調節）；Barrett ほか 2019, Ganong's Review
   of Medical Physiology 第26版（視床下部による自律・内分泌統合）。
   係数・しきい値・時間圧縮はゲーム用。簡略化したモデル。診断や助言
   ではありません。index.html への読み込みは統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する。 */
function hypoNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function hypoDefaults(){return{load:10,setpoint:36.8,hunger:20,thirst:15,orexin:70,scn:8,crh:15,autonomic:0,logDay:0}}
function hypoRepair(){
 if(!S.hypo||typeof S.hypo!=='object'||Array.isArray(S.hypo))S.hypo=hypoDefaults();
 const Y=S.hypo,D=hypoDefaults();
 Y.load=hypoNum(Y.load,D.load,0,100);Y.setpoint=hypoNum(Y.setpoint,D.setpoint,35,41.5);
 Y.hunger=hypoNum(Y.hunger,D.hunger,0,100);Y.thirst=hypoNum(Y.thirst,D.thirst,0,100);
 Y.orexin=hypoNum(Y.orexin,D.orexin,0,100);Y.scn=hypoNum(Y.scn,D.scn,0,24)%24;
 Y.crh=hypoNum(Y.crh,D.crh,0,100);Y.autonomic=hypoNum(Y.autonomic,D.autonomic,-100,100);
 Y.logDay=hypoNum(Y.logDay,0,0,1e9);
 return Y;
}
extReg({name:'hypo',defaults:hypoDefaults,
step(dt){
 const Y=hypoRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,asleep=!!S.asleep;
 const pressure=hypoNum(S.sleepPressure,30,0,100),stress=hypoNum(S.stress,25,0,100);
 const hydration=hypoNum(S.hydration,60,0,100),hungerIn=hypoNum(S.hunger,20,0,100);
 const glucose=hypoNum(S.glucose,90,40,300),cortisol=hypoNum(S.cortisol,40,0,100);
 const P=(S.ph&&typeof S.ph==='object')?S.ph:null; /* 生理状態は S.ph（ext-physio.js） */
 const infl=P?hypoNum(P.inflam,5,0,100):5;
 const core=P?hypoNum(P.core,36.8,33,42):36.8;
 const thirstIn=P?hypoNum(P.thirst,15,0,100):15;
 /* SCN位相：ゲーム内時刻が読めればそれに同期し、読めなければ進める */
 const hrNow=(typeof hour==='function')?hour():NaN;
 if(Number.isFinite(hrNow))Y.scn=((hrNow%24)+24)%24;
 else Y.scn=(Y.scn+h)%24;
 const circ=0.35*Math.sin(2*Math.PI*(Y.scn-11)/24); /* 夕方ピーク・早朝ボトム */
 /* 体温セットポイント：日内変動＋炎症による発熱バイアス＋睡眠時の低下 */
 const setT=clamp(36.8+circ+3.5*Math.max(0,infl-20)/80-(asleep?0.3:0),35,41.5);
 Y.setpoint+=(setT-Y.setpoint)*(1-Math.exp(-h/0.5));
 /* 摂食指令：空腹入力と低血糖・睡眠不足で上がり、炎症と強い交感亢進で下がる */
 const hungerT=clamp(0.7*hungerIn+0.8*Math.max(0,90-glucose)
  +0.15*Math.max(0,pressure-60)-0.3*Math.max(0,infl-40)
  -0.25*Math.max(0,Y.autonomic-50),0,100);
 Y.hunger+=(hungerT-Y.hunger)*(1-Math.exp(-h/1));
 /* 飲水指令：既存の渇き入力と水分不足から換算するだけ（尿量は腎臓系） */
 const thirstT=clamp(0.7*thirstIn+0.6*Math.max(0,55-hydration),0,100);
 Y.thirst+=(thirstT-Y.thirst)*(1-Math.exp(-h/0.5));
 /* CRH指令：ストレス・炎症・体温逸脱・朝の概日バイアス、コルチゾールで抑制 */
 const morning=(Y.scn>=5&&Y.scn<=9)?18:0;
 const crhT=clamp(10+0.35*stress+0.25*Math.max(0,infl-20)
  +8*Math.abs(core-Y.setpoint)+morning-0.3*Math.max(0,cortisol-60),0,100);
 Y.crh+=(crhT-Y.crh)*(1-Math.exp(-h/1));
 /* 自律神経指令：＋交感優位／−副交感優位。睡眠・消化側で副交感へ寄る */
 const autoT=clamp(0.4*(Y.crh-25)+0.3*Math.max(0,stress-50)
  +6*(Y.setpoint-core)-(asleep?35:0),-100,100);
 Y.autonomic+=(autoT-Y.autonomic)*(1-Math.exp(-h/0.5));
 /* オレキシン覚醒トーン：日中相と空腹で上がり、睡眠圧と炎症で下がる */
 const dayPhase=(Y.scn>=9&&Y.scn<=21)?25:-15;
 const orexT=clamp(45+dayPhase+0.2*Math.max(0,Y.hunger-50)
  -0.55*Math.max(0,pressure-40)-0.3*Math.max(0,infl-40)-(asleep?30:0),0,100);
 Y.orexin+=(orexT-Y.orexin)*(1-Math.exp(-h/1));
 /* 恒常性統合負荷：各指令の理想範囲からの逸脱の合成を緩やかに追う */
 const loadT=clamp(10*Math.abs(core-Y.setpoint)+0.4*Math.max(0,Y.hunger-60)
  +0.5*Math.max(0,Y.thirst-60)+0.4*Math.max(0,Y.crh-50)
  +0.3*Math.max(0,pressure-70)+0.3*Math.max(0,infl-40),0,100);
 Y.load+=(loadT-Y.load)*(1-Math.exp(-h/6));
 hypoRepair();
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:Y.logDay;
 if(Y.load>=70&&Y.logDay!==d&&typeof lg==='function'){
  Y.logDay=d;
  lg('warn','視床下部の恒常性統合負荷の目安が高まっています（複数のズレへの補正指令が重なっています）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const Y=hypoRepair();
 const hh=Math.floor(Y.scn),mm=Math.floor((Y.scn-hh)*60);
 const scnTxt=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' 相';
 const autoTxt=(Y.autonomic>=0?'+':'')+Math.round(Y.autonomic)+' pt';
 const cards='<div class="cards">'
  +xcard('恒常性統合負荷',Math.round(Y.load)+' %','補正指令の重なりの目安')
  +xcard('体内時計（SCN位相）',scnTxt,'視交叉上核の概日位相')
  +xcard('体温セットポイント',Y.setpoint.toFixed(1)+' ℃','視索前野が目指す目標体温')
  +xcard('摂食指令',Math.round(Y.hunger)+' pt','弓状核・外側視床下部の目安')
  +xcard('飲水指令',Math.round(Y.thirst)+' pt','終板器官の感知からの目安')
  +xcard('覚醒維持トーン',Math.round(Y.orexin)+' pt','オレキシン神経の目安')
  +xcard('CRH指令',Math.round(Y.crh)+' pt','室傍核からHPA軸への入力')
  +xcard('自律神経指令',autoTxt,'＋交感優位／−副交感優位')
  +'</div>';
 const note='<div class="li sub">視床下部は視交叉上核の概日リズム、視索前野の体温目標、弓状核の摂食、終板器官の飲水、外側視床下部のオレキシン覚醒、室傍核のCRHなどを統合して指令を出す中枢です（Saper・Lowell 2014；Saper ほか 2010）。発汗・尿量・消化・コルチゾール分泌などの実働は各末端モジュールが担当し、ここでは指令値への換算だけを扱います。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('視床下部・恒常性統合（中枢の指令）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、体温調節の目標値や内分泌の
   CRH入力、覚醒系への配線に使う）。いまは表示と記録だけ。 */
function hypoCmd(){const Y=hypoRepair();return{load:Y.load,setpoint:Y.setpoint,hunger:Y.hunger,thirst:Y.thirst,orexin:Y.orexin,scn:Y.scn,crh:Y.crh,autonomic:Y.autonomic}}
