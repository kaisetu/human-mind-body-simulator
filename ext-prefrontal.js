/* 前頭前野・実行機能：背外側前頭前野を中心に、作業記憶の更新
   （保持した情報を目的に沿って入れ替える）、抑制制御（衝動・習慣・
   情動反応へのトップダウンのブレーキ）、計画・切り替え（段取りを
   保ち、やり方を変える）をモデル化する。注意・作業記憶の保持容量
   そのものは注意系、情動のボトムアップ発火は扁桃体系、行動の
   Go/NoGoゲートは大脳基底核系、ドーパミン等の濃度はモノアミン系
   （S.nt）が担当し、ここではそれらを読み取るだけで再計算しない。
   前頭前野はカテコラミンが適度なときに最もよく働き、不足でも
   急性の強いストレスでも機能が落ちる「逆U字」を中核に置く。
   ほかの状態へは書き込まない。
   出典：Arnsten 2009, Nat Rev Neurosci（ストレスで前頭前野の
   機能が落ちる）；Miyake ほか 2000, Cogn Psychol（実行機能の
   更新・抑制・切り替え）；Diamond 2013, Annu Rev Psychol
   （実行機能の総説）；Lim・Dinges 2010, Ann N Y Acad Sci
   （睡眠不足と認知機能）。係数・しきい値はゲーム用。簡略化した
   モデル。診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う（未配線の間は
   表示もされない）。S.nt が無い間は S.dopamine を代用する。 */
function pfcNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function pfcDefaults(){return{update:70,inhib:70,plan:68,ctlFatigue:10,conflict:15,fit:80,logDay:0}}
function pfcRepair(){
 if(!S.pfc||typeof S.pfc!=='object'||Array.isArray(S.pfc))S.pfc=pfcDefaults();
 const P=S.pfc,D=pfcDefaults();
 P.update=pfcNum(P.update,D.update,0,100);
 P.inhib=pfcNum(P.inhib,D.inhib,0,100);
 P.plan=pfcNum(P.plan,D.plan,0,100);
 P.ctlFatigue=pfcNum(P.ctlFatigue,D.ctlFatigue,0,100);
 P.conflict=pfcNum(P.conflict,D.conflict,0,100);
 P.fit=pfcNum(P.fit,D.fit,0,100);
 P.logDay=Math.floor(pfcNum(P.logDay,0,0,1e9));
 return P;
}
extReg({name:'prefrontal',defaults:pfcDefaults,
step(dt){
 const P=pfcRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const nt=(S.nt&&typeof S.nt==='object'&&!Array.isArray(S.nt))?S.nt:null;
 const da=pfcNum(nt?nt.daTonic:S.dopamine,45,0,100);
 const pressure=pfcNum(S.sleepPressure,30,0,100);
 const stress=pfcNum(S.stress,25,0,100);
 const cortisol=pfcNum(S.cortisol,40,0,100);
 const fatigue=pfcNum(S.fatigue,0,0,100);
 const asleep=!!S.asleep;
 const amyg=(S.amyg&&typeof S.amyg==='object'&&!Array.isArray(S.amyg))?S.amyg:null;
 const threat=pfcNum(amyg?amyg.threat:0,0,0,100);
 const bg=(S.bg&&typeof S.bg==='object'&&!Array.isArray(S.bg))?S.bg:null;
 const habit=pfcNum(bg?bg.habit:25,25,0,100);
 /* 神経修飾適合度（逆U字）：カテコラミン水準の目安 x が最適帯
    （55付近）から離れるほど下がる。低覚醒（ドーパミン不足）でも
    急性高ストレス（過剰側）でも落ちる。時定数約15分。 */
 const x=clamp(0.65*da+0.35*stress,0,120);
 const fitT=asleep?35:clamp(100-Math.pow(x-55,2)/22,5,100);
 P.fit+=(fitT-P.fit)*(1-Math.exp(-dt/15));
 /* 葛藤負荷（前帯状皮質の目安）：脅威評価・習慣の強さ・ストレスで
    上がり、睡眠で下がる。時定数約5分。 */
 const conflictT=asleep?5:clamp(8+0.4*threat+0.25*Math.max(0,habit-40)
  +0.25*Math.max(0,stress-50),0,100);
 P.conflict+=(conflictT-P.conflict)*(1-Math.exp(-dt/5));
 /* 制御疲労：葛藤の高い覚醒が続くと蓄積し、睡眠で回復する。
    蓄積は遅く（時定数約6時間）、回復は睡眠中に速める。 */
 if(asleep){
  P.ctlFatigue+=(0-P.ctlFatigue)*(1-Math.exp(-dt/120));
 }else{
  const loadT=clamp(0.7*P.conflict+0.3*Math.max(0,stress-40),0,100);
  P.ctlFatigue+=(loadT-P.ctlFatigue)*(1-Math.exp(-dt/360));
 }
 /* 実行機能3成分：適合度を土台に、睡眠圧・制御疲労・過剰な
    コルチゾールで下がる。抑制は脅威と習慣の強さにも引っ張られ、
    計画は制御疲労の影響を最も受ける。時定数約30分。 */
 const base=25+0.65*P.fit-0.25*Math.max(0,pressure-50)
  -0.2*Math.max(0,cortisol-65)-0.1*Math.max(0,fatigue-60);
 const updT=asleep?20:clamp(base-0.3*P.ctlFatigue,0,100);
 const inhT=asleep?25:clamp(base-0.25*P.ctlFatigue
  -0.2*Math.max(0,threat-50)-0.15*Math.max(0,habit-55),0,100);
 const planT=asleep?15:clamp(base-0.4*P.ctlFatigue
  -0.15*Math.max(0,P.conflict-50),0,100);
 const k=1-Math.exp(-dt/30);
 P.update+=(updT-P.update)*k;
 P.inhib+=(inhT-P.inhib)*k;
 P.plan+=(planT-P.plan)*k;
 P.update=clamp(P.update,0,100);P.inhib=clamp(P.inhib,0,100);
 P.plan=clamp(P.plan,0,100);P.ctlFatigue=clamp(P.ctlFatigue,0,100);
 P.conflict=clamp(P.conflict,0,100);P.fit=clamp(P.fit,0,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:P.logDay;
 if(!asleep&&P.inhib<35&&P.logDay!==day&&typeof lg==='function'){
  P.logDay=day;
  lg('mind','前頭前野の抑制制御が弱まっている目安（衝動や習慣に流されやすい状態です）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const P=pfcRepair();
 const avg=Math.round((P.update+P.inhib+P.plan)/3);
 const avgTag=avg>=65?'段取りとブレーキが保たれる目安':avg>=45?'無理が効きにくくなりやすい':'判断や切り替えが重くなりやすい目安';
 const fitTag=P.fit>=70?'カテコラミンが最適帯に近い':P.fit>=45?'最適帯からやや外れている':'不足か過剰で働きにくい目安';
 const cards='<div class="cards">'
  +xcard('作業記憶の更新',Math.round(P.update)+' %','保持した情報を目的に沿って入れ替える力の目安')
  +xcard('抑制制御',Math.round(P.inhib)+' %','衝動・習慣・情動反応へのブレーキの目安')
  +xcard('計画・切り替え',Math.round(P.plan)+' %','段取りを保ち、やり方を変える力の目安')
  +xcard('実行機能の平均',avg+' %',avgTag)
  +'</div><div class="cards">'
  +xcard('神経修飾の適合度',Math.round(P.fit)+' %',fitTag)
  +xcard('葛藤負荷',Math.round(P.conflict)+' %','止めるか進むかのせめぎ合いの目安')
  +xcard('制御疲労',Math.round(P.ctlFatigue)+' %','連続した意思決定で蓄積し、睡眠で戻る目安')
  +'</div>';
 const note='<div class="li sub">前頭前野は、作業記憶の更新・抑制・切り替えという実行機能を担います（Miyake ほか 2000、Diamond 2013）。ドーパミンなどのカテコラミンが適度なときに最もよく働き、不足でも強いストレスでも機能が落ちます（Arnsten 2009）。睡眠不足でも低下します（Lim・Dinges 2010）。情動の発火や行動のゲートは扁桃体系・大脳基底核系の値を読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('前頭前野・実行機能',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、扁桃体系への
   トップダウン抑制や行動選択への配線に使う。配線時は大脳基底核系
   のブレーキと二重に止めないこと）。pfcRepair 経由のため読み取り
   でも S.pfc の生成・修復という副作用がある。いまは表示と記録だけ。 */
function pfcCmd(){const P=pfcRepair();
 return{update:P.update,inhib:P.inhib,plan:P.plan,
  ctlFatigue:P.ctlFatigue,conflict:P.conflict,fit:P.fit,
  avg:(P.update+P.inhib+P.plan)/3}}
