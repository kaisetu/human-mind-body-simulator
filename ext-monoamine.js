/* ドーパミン系・セロトニン系の派生信号（簡略化したモデル。診断や助言ではありません）。
   重なりの切り分け（main の ext-neuro.js を確認して決定）：
   - ノルアドレナリン・アセチルコリン・GABA・グルタミン酸・オキシトシン・内因性オピオイド・
     オレキシン・ヒスタミン・アデノシンは ext-neuro.js（登録名 nm）が既に担当。ここでは
     S.nm.ade など読むだけにし、書き込まない。
   - メラトニンの値そのものは ext-endo.js（S.melatonin）が担当。ここでは書き込まず、
     前駆体セロトニンの側から見た「夜の変換の進みやすさの目安」だけを派生表示する。
   ドーパミン・セロトニンの本体値 S.dopamine / S.serotonin は engine.js が持ち
   engine-actions.js 等が更新する。ここでは読み取りのみで、緊張性／位相性と
   縫線核系・変換目安という派生信号だけを新しく扱う（二重計上しない）。
   ドーパミン：ゆっくりした背景の活動（緊張性）と、報酬が予測より良かった／悪かったときに
   出る短い山・谷（位相性、報酬予測誤差）を分ける。中脳ドーパミンニューロンの位相性活動が
   報酬予測誤差を表すことは Schultz, Dayan & Montague 1997, Science 275:1593-1599。
   実際の山は数十ミリ秒だが、ゲームの分刻みに合わせて数分の時定数に伸ばしている。
   セロトニン：脳幹の縫線核から出て覚醒時に高く睡眠で下がる傾向と、松果体では
   セロトニンが AANAT・ASMT を経てメラトニンへ変換され夜に進むことを、目安として表す。
   気分そのものは既存の S.mood が担当し、ここから書き込まない（「セロトニン＝幸福物質」の
   ような単純化はしない）。係数（時定数・重み・上限）はすべてゲーム用。
   index.html への読み込みと SOURCES.md・CHANGELOG.md への記録は統合側に任せる
   （index.html に触れている open PR の解消後に、Muse additions 区画へ）。 */
/* 壊れた旧セーブ（S.nt が文字列・配列、項目が文字列・NaN 等）でも
   step/panel/窓口が例外や NaN 表示にならないよう、入口で既定値へ修復する。 */
function ntRepair(){
 if(!S.nt||typeof S.nt!=='object'||Array.isArray(S.nt))S.nt={};
 const Y=S.nt,num=(v,f,lo,hi)=>(typeof v==='number'&&Number.isFinite(v))?clamp(v,lo,hi):f;
 Y.daTonic=num(Y.daTonic,45,0,100);Y.daPhasic=num(Y.daPhasic,0,-50,50);
 Y.expect=num(Y.expect,50,0,100);Y.ht=num(Y.ht,50,0,100);Y.htToMel=num(Y.htToMel,0,0,100);
 Y.day=num(Y.day,1,0,1e9);Y.logDay=num(Y.logDay,0,0,1e9);Y.maxPhasic=num(Y.maxPhasic,0,-50,50);
 return Y;
}
extReg({name:'nt',defaults(){return{daTonic:45,daPhasic:0,expect:50,ht:50,htToMel:0,day:1,logDay:0,maxPhasic:0}},
step(dt){
 if(typeof dt!=='number'||!Number.isFinite(dt)||!(dt>0))return;
 const Y=ntRepair();
 const dRaw=(typeof dayNo==='function')?dayNo():Y.day;
 const d=(typeof dRaw==='number'&&Number.isFinite(dRaw))?dRaw:Y.day;
 if(d!==Y.day){Y.day=d;Y.maxPhasic=Y.daPhasic}
 const num=(v,f)=>(typeof v==='number'&&Number.isFinite(v))?v:f;
 const aw=!S.asleep,hRaw=(typeof hour==='function')?hour():12;
 const h=(typeof hRaw==='number'&&Number.isFinite(hRaw))?hRaw:12;
 const mood=num(S.mood,50),focus=num(S.focus,50),arousal=num(S.arousal,50);
 const stress=num(S.stress,30),fat=num(S.fatigue,0),ex=num(S.exBoost,0);
 const ade=num(S.nm&&S.nm.ade,20),mel=num(S.melatonin,0);
 const daCore=num(S.dopamine,50),htCore=num(S.serotonin,55);
 /* 緊張性ドーパミン：覚醒・集中で少し上がり、疲労と睡眠圧（アデノシン）で下がる背景値。
    睡眠中は低く保つ。時定数約30分。 */
 const tonicT=aw?clamp(30+arousal*0.2+focus*0.15+(daCore-50)*0.2-fat*0.12-ade*0.1-stress*0.05,5,90):15;
 Y.daTonic+=(tonicT-Y.daTonic)*(1-Math.exp(-dt/30));
 Y.daTonic=clamp(Y.daTonic,0,100);
 /* 位相性ドーパミン（報酬予測誤差の目安）：いまの「結果の良さ」は気分・運動後の高揚・集中から
    作る代理値。予測 expect が結果に追いつくと誤差は消える（予測どおりの報酬では山が出ない）。
    結果が急に良くなると正の山、急に悪くなると負の谷。時定数約3分で薄れる。 */
 const outcome=clamp(50+(mood-50)*0.7+ex*0.5+(focus-50)*0.2,0,100);
 const rpe=aw?clamp(outcome-Y.expect,-50,50):0;
 Y.expect+=(outcome-Y.expect)*(1-Math.exp(-dt/45));
 Y.expect=clamp(Y.expect,0,100);
 Y.daPhasic+=(rpe-Y.daPhasic)*(1-Math.exp(-dt/3));
 Y.daPhasic=clamp(Y.daPhasic,-50,50);
 if(Y.daPhasic>Y.maxPhasic)Y.maxPhasic=Y.daPhasic;
 /* セロトニン（縫線核系の目安）：覚醒時に高く、睡眠で下がる。昼に高く夜に低い日内傾向を
    時刻から作り、強いストレスと疲労で少し下げる。時定数約60分。 */
 const dayCurve=0.5+0.5*Math.cos((h-13)/24*2*Math.PI); /* 13時ごろ最大、1時ごろ最小 */
 const htT=aw?clamp(35+dayCurve*30+(htCore-55)*0.2-stress*0.08-fat*0.06,5,90):clamp(12+dayCurve*8,3,30);
 Y.ht+=(htT-Y.ht)*(1-Math.exp(-dt/60));
 Y.ht=clamp(Y.ht,0,100);
 /* 夜の変換の目安：21時〜5時に、セロトニンの在庫とメラトニンの上がり具合から
    「セロトニン→メラトニン変換が進んでいる目安」を出す。S.melatonin へは書き込まない。 */
 const night=(h>=21||h<5)?1:(h>=19||h<7)?0.4:0;
 const melT=clamp(night*(Y.ht*0.6+mel*0.4),0,100);
 Y.htToMel+=(melT-Y.htToMel)*(1-Math.exp(-dt/45));
 Y.htToMel=clamp(Y.htToMel,0,100);
 if(aw&&Y.daPhasic>22&&Y.logDay!==d){Y.logDay=d;lg('mind','予測より良いことがあって、ドーパミンの位相性の山が出た目安（学習が進みやすい瞬間）')}
 if(!Number.isFinite(Y.daTonic))Y.daTonic=45;
 if(!Number.isFinite(Y.daPhasic))Y.daPhasic=0;
 if(!Number.isFinite(Y.expect))Y.expect=50;
 if(!Number.isFinite(Y.ht))Y.ht=50;
 if(!Number.isFinite(Y.htToMel))Y.htToMel=0;
},
panel(t){
 if(t!=='brain')return '';
 const Y=ntRepair();
 const mel=(typeof S.melatonin==='number'&&Number.isFinite(S.melatonin))?Math.round(S.melatonin):0;
 const tonicTag=Y.daTonic>=60?'背景の活動が高めの目安':Y.daTonic>=35?'ふつうの目安':'低めの目安（疲労・眠気の影響）';
 const phasicTag=Y.daPhasic>=15?'予測より良い結果への山':Y.daPhasic<=-15?'予測より悪い結果への谷':'予測とのずれは小さい';
 const htTag=S.asleep?'睡眠中は下がる傾向':Y.ht>=60?'覚醒時の高めの目安':Y.ht>=35?'ふつうの目安':'低めの目安';
 const melTag=Y.htToMel>=40?'夜の変換が進んでいる目安':Y.htToMel>=12?'変換が始まる時間帯の目安':'昼は変換は進まない';
 const cards='<div class="cards">'+xcard('ドーパミン（緊張性）',Math.round(Y.daTonic),tonicTag)+xcard('ドーパミン（位相性）',(Y.daPhasic>=0?'+':'')+Y.daPhasic.toFixed(1),phasicTag)+xcard('報酬の予測',Math.round(Y.expect),'結果が予測どおりだと位相性の山は出ない')+xcard('セロトニン（縫線核系）',Math.round(Y.ht),htTag)+'</div><div class="cards">'+xcard('セロトニン→メラトニン変換',Math.round(Y.htToMel),melTag)+xcard('メラトニン',mel,'ext-endo.js の値。ここでは書き込まない')+'</div>';
 const note='<div class="li sub">ドーパミンは、ゆっくりした背景の活動（緊張性）と、報酬が予測より良かった／悪かったときの短い山・谷（位相性、報酬予測誤差）に分けて計算しています（Schultz ほか 1997）。実際の山は数十ミリ秒ですが、ゲームの分刻みに合わせて伸ばしています。セロトニンは脳幹の縫線核から出て覚醒時に高く睡眠で下がる傾向を表し、松果体では夜にセロトニンからメラトニンへの変換が進みます。ドーパミン・セロトニンの本体値と気分はほかのモジュールが計算した値で、このモジュールは読み取るだけで書き込みません。係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('モノアミン系の派生信号（ドーパミン・セロトニン）',cards+note);
}});
/* ほかのモジュール・将来の学習系から読む窓口。いまは表示と記録だけ。
   位相性の山は将来、記憶の符号化の強さへ配線する候補（配線時は既存の驚き信号と二重計上しない）。 */
function ntDaTonic(){return ntRepair().daTonic}
function ntDaPhasic(){return ntRepair().daPhasic}
function ntHt(){return ntRepair().ht}
function ntHtToMel(){return ntRepair().htToMel}
