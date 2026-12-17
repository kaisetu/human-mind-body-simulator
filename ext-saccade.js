/* 眼球運動・サッケード：上丘と前頭眼野が目標を選び、脳幹の
   バースト発生器（PPRF・riMLF）が跳躍（サッケード）を駆動し、
   神経積分器（NPH・INC）が視線をその位置に保持する過程と、
   滑動性追跡、前庭眼反射（VOR）、固視中のマイクロサッケード、
   サッケード中の視覚抑制と遠心性コピーによる視界の安定化を
   モデル化する。網膜の光受容・視力・瞳孔は視覚系、内耳の
   加速度受容と平衡は前庭系、小脳の協調そのものは小脳系、
   覚醒水準は脳幹覚醒系が担当し、ここでは読み取るだけで
   再計算しない。外眼筋は抗疲労性が強いため全身の筋疲労とは
   分けて注視負荷として扱う。ほかの状態へは書き込まない。
   出典：Leigh・Zee 2015, The Neurology of Eye Movements 第5版
   （20°サッケードのピーク速度約400〜500°/秒、潜時約200ms、
   VORゲイン約1.0、追跡は約30〜50°/秒まで高ゲイン）；
   Kandel ほか 2021, Principles of Neural Science 第6版39章
   （5つの眼球運動系の回路）；Wurtz 2008, Vision Res
   （サッケード抑制と遠心性コピー）；Engbert 2006, Prog Brain
   Res（マイクロサッケード約1〜2Hz）。係数・しきい値は
   ゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う（未配線の
   間は表示もされない）。 */
function sacNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function sacDefaults(){return{vel:450,lat:200,gain:0.98,pursuit:0.95,
 vor:1,hold:96,stab:95,micro:1.5,load:5,logDay:0}}
function sacRepair(){
 if(!S.sac||typeof S.sac!=='object'||Array.isArray(S.sac))S.sac=sacDefaults();
 const E=S.sac,D=sacDefaults();
 E.vel=sacNum(E.vel,D.vel,150,600);E.lat=sacNum(E.lat,D.lat,120,500);
 E.gain=sacNum(E.gain,D.gain,0.6,1.15);
 E.pursuit=sacNum(E.pursuit,D.pursuit,0.3,1.05);
 E.vor=sacNum(E.vor,D.vor,0.4,1.2);
 E.hold=sacNum(E.hold,D.hold,20,100);
 E.stab=sacNum(E.stab,D.stab,10,100);
 E.micro=sacNum(E.micro,D.micro,0.2,5);
 E.load=sacNum(E.load,D.load,0,100);
 E.logDay=Math.floor(sacNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'saccade',defaults:sacDefaults,
step(dt){
 const E=sacRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const pressure=sacNum(S.sleepPressure,30,0,100);
 const stress=sacNum(S.stress,25,0,100);
 const caffeine=sacNum(S.caffeine,0,0,1000);
 const glucose=sacNum(S.glucose,90,40,300);
 const asleep=!!S.asleep;
 /* 覚醒水準：脳幹覚醒系（S.aras.asc、平常約0.75）を読む。
    未配線の間は睡眠圧から概算する。 */
 const aras=(S.aras&&typeof S.aras==='object'&&!Array.isArray(S.aras))?S.aras:null;
 let arousal=aras?sacNum(aras.asc,0.75,0,1)/0.75:1-pressure/130;
 arousal=clamp(arousal,0,1);
 if(asleep)arousal=Math.min(arousal,0.25);
 /* 小脳の協調（S.cbl.coord、平常約85）：小脳虫部はサッケード
    振幅の補正、片葉は追跡とVOR適応・視線保持を担う。 */
 const cbl=(S.cbl&&typeof S.cbl==='object'&&!Array.isArray(S.cbl))?S.cbl:null;
 const coord=sacNum(cbl?cbl.coord:85,85,0,100);
 const cblDef=Math.max(0,85-coord);
 /* 前庭入力（S.vst.canal・mismatch）：頭動が大きいほどVORの
    誤差が視界のブレとして効く。受容そのものは前庭系の担当。 */
 const vst=(S.vst&&typeof S.vst==='object'&&!Array.isArray(S.vst))?S.vst:null;
 const canal=sacNum(vst?vst.canal:0,0,0,100);
 const mismatch=sacNum(vst?vst.mismatch:0,0,0,100);
 const ei=(typeof enInt==='function')?sacNum(enInt(),0.1,0,1.5):0.1;
 const headMove=clamp(Math.max(ei-0.1,canal/100),0,1);
 /* 注視負荷：覚醒中の探索・追跡でゆっくり溜まり、睡眠と閉眼で
    速く回復する。外眼筋は抗疲労性が強いため上限効果は控えめ。 */
 const loadRate=asleep?-8:(0.7+0.01*stress+1.2*headMove);
 E.load=clamp(E.load+loadRate*dt/60,0,100);
 const loadPen=Math.max(0,E.load-60)/40; /* 0〜1 */
 const caf=Math.min(caffeine,200);
 const lowGlu=Math.max(0,75-glucose);
 /* サッケード速度と潜時：覚醒低下・睡眠圧・低血糖で速度が
    落ち潜時が延びる。カフェインは潜時をやや短縮する。
    時定数約10分。 */
 const velT=asleep?260:clamp(470*(0.62+0.38*arousal)
  -0.5*Math.max(0,pressure-60)-0.8*lowGlu-45*loadPen
  +0.05*caf,150,600);
 E.vel+=(velT-E.vel)*(1-Math.exp(-dt/10));
 const latT=asleep?420:clamp(185/(0.5+0.5*arousal)
  +0.8*Math.max(0,pressure-60)+0.6*lowGlu-0.06*caf,120,500);
 E.lat+=(latT-E.lat)*(1-Math.exp(-dt/10));
 /* 命中精度（ゲイン）：小脳の補正が弱いと目標の手前で止まり
    やすい方向へ寄せる（行き過ぎ方向は簡略化のため扱わない）。
    時定数約30分。 */
 const gainT=clamp(0.98-0.0025*cblDef-0.03*loadPen,0.6,1.15);
 E.gain+=(gainT-E.gain)*(1-Math.exp(-dt/30));
 /* 滑動性追跡：覚醒と注意資源に依存し、睡眠圧で落ちる。
    時定数約10分。 */
 const pursuitT=asleep?0.4:clamp(0.98*(0.6+0.4*arousal)
  -0.002*Math.max(0,pressure-50)-0.05*loadPen+0.0002*caf,0.3,1.05);
 E.pursuit+=(pursuitT-E.pursuit)*(1-Math.exp(-dt/10));
 /* VORゲイン：平常は約1.0へ適応するが、小脳協調の低下と
    前庭の不一致が続くと適応が鈍り誤差が残る。時定数約2時間。 */
 const vorT=clamp(1-0.003*cblDef-0.001*mismatch,0.4,1.2);
 E.vor+=(vorT-E.vor)*(1-Math.exp(-dt/120));
 /* 視線保持（神経積分器の安定度）：小脳・睡眠圧・低血糖・
    注視負荷で下がる。時定数約30分。 */
 const holdT=clamp(96-0.3*cblDef-0.2*Math.max(0,pressure-60)
  -0.4*lowGlu-12*loadPen-(asleep?15:0),20,100);
 E.hold+=(holdT-E.hold)*(1-Math.exp(-dt/30));
 /* マイクロサッケード頻度：平常約1.5Hz。ストレスとカフェイン
    過剰で増え、睡眠で減る。時定数約10分。 */
 const microT=asleep?0.4:clamp(1.5+0.012*Math.max(0,stress-40)
  +0.002*Math.max(0,caffeine-150)-0.4*(1-arousal),0.2,5);
 E.micro+=(microT-E.micro)*(1-Math.exp(-dt/10));
 /* 視界安定度：VOR誤差（頭動中ほど効く）・追跡誤差・固視の
    不安定・覚醒低下による抑制と遠心性コピーの不調を合成。
    時定数約5分。 */
 const stabT=asleep?60:clamp(100
  -60*Math.abs(1-E.vor)*(0.4+0.6*headMove)
  -30*Math.max(0,0.95-E.pursuit)-0.4*(100-E.hold)
  -10*(1-arousal)-0.05*E.load,10,100);
 E.stab+=(stabT-E.stab)*(1-Math.exp(-dt/5));
 E.vel=clamp(E.vel,150,600);E.lat=clamp(E.lat,120,500);
 E.gain=clamp(E.gain,0.6,1.15);E.pursuit=clamp(E.pursuit,0.3,1.05);
 E.vor=clamp(E.vor,0.4,1.2);E.hold=clamp(E.hold,20,100);
 E.stab=clamp(E.stab,10,100);E.micro=clamp(E.micro,0.2,5);
 E.load=clamp(E.load,0,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.stab<55&&E.logDay!==day&&typeof lg==='function'){
  E.logDay=day;
  lg('mind','視線の安定が落ち、視界がぶれやすい目安（眠気や疲れで眼の動きの精度が下がっている状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const E=sacRepair();
 const stabTag=E.stab>=85?'視界はよく安定する目安':E.stab>=65?'ややぶれやすい目安':'ぶれが意識に上りやすい目安';
 const latTag=E.lat<=230?'平常の範囲の目安':E.lat<=320?'反応がやや遅い目安':'眠気で反応が鈍い目安';
 const cards='<div class="cards">'
  +xcard('視界安定度',Math.round(E.stab)+' %',stabTag)
  +xcard('サッケード速度',Math.round(E.vel)+' °/秒','20°の跳躍を想定したピーク角速度の目安')
  +xcard('反応潜時',Math.round(E.lat)+' ms',latTag)
  +xcard('命中精度','x'+E.gain.toFixed(2),'目標角に対する実際の移動角の比の目安')
  +'</div><div class="cards">'
  +xcard('滑動性追跡','x'+E.pursuit.toFixed(2),'動く対象へ視線を追従させる割合の目安')
  +xcard('前庭眼反射','x'+E.vor.toFixed(2),'頭の回転と逆向きに目を動かす割合の目安')
  +xcard('視線保持力',Math.round(E.hold)+' %','神経積分器が視線位置を保つ力の目安')
  +xcard('固視微動',E.micro.toFixed(1)+' 回/秒','注視負荷 '+Math.round(E.load)+' %')
  +'</div>';
 const note='<div class="li sub">眼球運動は、上丘と前頭眼野が目標を選び、脳幹のバースト発生器が跳躍を駆動し、神経積分器が視線を保持します（Leigh・Zee 2015、Kandel ほか 2021）。跳躍中の視覚抑制と遠心性コピーにより、視界は跳躍のたびにぶれずに保たれます（Wurtz 2008）。覚醒・小脳・前庭・血糖などの値は各系統のものを読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('眼球運動・サッケード（視線制御）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、視覚系への実効
   視認性や注意系への配線に使う。配線時は前庭系の gaze との
   二重計上に注意）。sacRepair 経由のため読み取りでも S.sac の
   生成・修復という副作用がある。いまは表示と記録だけ。 */
function saccadeCmd(){const E=sacRepair();
 return{vel:E.vel,lat:E.lat,gain:E.gain,pursuit:E.pursuit,
  vor:E.vor,hold:E.hold,stab:E.stab,micro:E.micro,load:E.load}}
