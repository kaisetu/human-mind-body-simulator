/* カフェインの耐性と離脱（簡略化したモデル。作業：Claude、2026-12-08。ROADMAP の2「カフェインの半減期・個人差・離脱」の続き）
   ふだんからカフェインをとる人は、同じ量でも効きが弱くなり（耐性）、とらない時間が続くと離脱の症状（頭痛・だるさ・眠気・集中しにくさ・
   気分の落ち込みなど）が出る。症状は最後の摂取の12〜24時間後に始まり、20〜51時間でピークになり、2〜9日続く（Juliano & Griffiths 2004）。
   頻繁にとる人では耐性が生じ、カフェインをとっても覚醒度は高まらず、離脱は午前の成績を下げた（Rogers ほか 2013）。
   反復摂取への適応（Weibel ほか 2020）、アデノシンの受け手の増加（Fredholm ほか 1999。動物の研究が中心）が考え方の背景。
   習慣の時定数・耐性の最大値 0.6・離脱の大きさ（覚醒度−20・頭痛 +14 など）・300 mg/日で満たされるという目盛りは、この作品の仮説（ゲーム用）。
   体質（CYP1A2 の代謝の速さ）も足した。初めてコーヒーを飲んだときに決まり、半減期は速い約3時間・ふつう約5時間・遅い約7時間
   （ゲーム用の3区分。個人差の背景は Cornelis ほか 2006、半減期の範囲は EFSA 2017）。S.caffeine 自体は engine-sim.js の300分固定のまま変えず、体質の半減期で減る「実効カフェイン」eff を別に追う。
   体質の割合（速い25%・ふつう50%・遅い25%）・覚醒度への係数 0.08/mg・上限 ±6 はこの作品の仮説（ゲーム用）。
   覚醒度（alertness）の式を包むので、集中・覚醒・警戒テスト・自律モードの「コーヒーを飲む」判断にも自然に響く。診断や助言ではありません。 */
const CF={habitDay:300,tolMax:0.6,wdAl:20,wdPain:0.7,wdFat:0.012,wdMood:0.015};
function cfWdCurve(h){return h<10?0:h<26?(h-10)/16:h<51?1:Math.exp(-(h-51)/48)} 
function cfNum(v,d=0){return Number.isFinite(v)?v:d}
function cfTol(){const C=typeof S!=='undefined'&&S?S.cf:null;return C?clamp(cfNum(C.tol),0,CF.tolMax):0}
function cfWd(){const C=typeof S!=='undefined'&&S?S.cf:null;return C?clamp(cfNum(C.wd),0,100)/100:0}
/* 覚醒度から引く分（点）：耐性＝カフェインの効きの低下、離脱＝切れたあとの低下。ext-causal.js の「なぜ？」にも出す */
function cfTolPts(){return cfTol()*Math.min(20,cfEffective()/5)} /* 耐性の効きは実効カフェインで見る */
function cfWdPts(){return CF.wdAl*cfWd()}
function cfLastH(){const C=S.cf;return C&&Number.isFinite(S.min)&&Number.isFinite(C.last)&&C.last>-9999?Math.max(0,(S.min-C.last)/60):-1}
/* 体質の数値は冒頭参照。 */
const CF_PHENO={fast:{label:'速い',hlMin:180,p:0.25},mid:{label:'ふつう',hlMin:300,p:0.50},slow:{label:'遅い',hlMin:420,p:0.25}};
function cfPickPheno(rnd01){if(rnd01<CF_PHENO.fast.p)return 'fast';if(rnd01<CF_PHENO.fast.p+CF_PHENO.mid.p)return 'mid';return 'slow'}
function cfValidPheno(p){return typeof p==='string'&&Object.prototype.hasOwnProperty.call(CF_PHENO,p)}
function cfEffective(){if(typeof S==='undefined'||!S)return 0;const C=S.cf;return C&&cfValidPheno(C.pheno)&&Number.isFinite(C.eff)?C.eff:(Number.isFinite(S.caffeine)?S.caffeine:0)}
function cfPhenoHlMin(pheno){return (cfValidPheno(pheno)?CF_PHENO[pheno]:CF_PHENO.mid).hlMin}
function cfEffDecay(eff,dtMin,pheno){return eff*Math.pow(0.5,dtMin/cfPhenoHlMin(pheno))}
/* 基礎の覚醒度との差分補正。 */
function cfPhenoPts(){const C=typeof S!=='undefined'&&S?S.cf:null;if(!C||!cfValidPheno(C.pheno))return 0;return clamp(0.08*(cfEffective()-cfNum(S.caffeine)),-6,6)}

function cfPvMod(){const C=typeof S!=='undefined'&&S?S.cf:null;if(!C||!cfValidPheno(C.pheno))return 0;const boost=(cfEffective()>20?1:0)*(1-0.6*cfTol());return clamp(-0.12*boost+0.08*cfWd(),-0.12,0.08)}
function cfDefaults(){return{habit:0,tol:0,wd:0,dayIn:0,day:1,last:-99999,prev:-1,peak:0,hits:0,hitDay:0,eased:0,pheno:null,eff:0,effOff:-99999}}
function cfState(){let C=S.cf;if(!C||typeof C!=='object'||Array.isArray(C))C=S.cf=cfDefaults();const D=cfDefaults();for(const k in D)if(k!=='pheno'&&!Number.isFinite(C[k]))C[k]=D[k];if(!cfValidPheno(C.pheno))C.pheno=null;return C}
extReg({name:'cf',defaults:cfDefaults,
init(){
 if(typeof alertness==='function'&&!alertness._cf){const o=alertness;alertness=function(){return clamp(o()-cfTolPts()-cfWdPts()+cfPhenoPts())};alertness._cf=1}
 if(typeof czReg==='function')czReg(k=>k==='focus'?[['カフェインへの耐性',-0.85*cfTolPts()],['カフェインの離脱',-0.85*cfWdPts()]]:k==='mood'?[['カフェインの離脱',-5*cfWd()]]:null);
},
step(dt){
 if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,5);
 const C=cfState();
 /* 摂取の検出（コーヒーなどでカフェイン量が、自然に減る分より増えたとき） */
 const cur=Math.max(0,cfNum(S.caffeine));if(C.prev<0)C.prev=cur;
 const exp=C.prev*Math.pow(0.5,dt/300);
 C.eff=cfValidPheno(C.pheno)?cfEffDecay(cfNum(C.eff,cur),dt,C.pheno):cur;
 if(cur>exp+30){let just=false;if(!cfValidPheno(C.pheno)){C.pheno=cfPickPheno(rnd());just=true;lg('body','カフェインの体質：'+CF_PHENO[C.pheno].label+'（半減期 約'+Math.round(CF_PHENO[C.pheno].hlMin/60)+'時間）と分かった。同じコーヒーでも残り方が違う。')}C.eff=just?cur:(C.eff||0)+(cur-exp); /* 旧セーブの残存分も含める */C.dayIn+=cur-exp;if(C.wd>25&&!S.asleep){C.eased++;lg('body','コーヒーで、離脱のだるさ・頭の重さがやわらいだ。')}C.last=S.min}
 C.prev=cur;
 
 if(!cfValidPheno(C.pheno))C.eff=cur;
 /* 日がかわるごとに、1日の摂取量の移動平均（約5日）から習慣と耐性を更新 */
 const d=dayNo();
 if(d!==C.day){C.habit+=(C.dayIn-C.habit)*0.2;C.dayIn=0;C.day=d;C.tol=+(CF.tolMax*clamp(C.habit/CF.habitDay,0,1)).toFixed(3)}
 
 const dep=clamp(C.habit/CF.habitDay,0,1);
 if(cfEffective()>30)C.effOff=S.min;else if(C.effOff==null||C.effOff<-9999)C.effOff=C.last; /* effが30mgを切った時刻を覚える。旧セーブでは最後の摂取の時刻で代用 */
 const h=C.effOff>-9999?(S.min-C.effOff)/60:0;
 const tg=cfEffective()>30?0:100*dep*cfWdCurve(h); /* 離脱の判定も実効カフェインで見る（遅い体質では開始が遅れ、速い体質では早まる） */
 C.wd=clamp(C.wd+(tg-C.wd)*Math.min(1,(tg>C.wd?0.02:0.1)*dt));
 if(C.wd>C.peak)C.peak=+C.wd.toFixed(1);
 const w=C.wd/100;
 if(w>0.02&&!S.asleep){
  if(Number.isFinite(S.fatigue))S.fatigue=clamp(S.fatigue+CF.wdFat*w*dt);if(Number.isFinite(S.mood))S.mood=clamp(S.mood-CF.wdMood*w*dt);
  if(S.ph&&Number.isFinite(S.ph.pain))S.ph.pain=clamp(S.ph.pain+CF.wdPain*w*dt);
  if(C.wd>=30&&C.hitDay!==d){C.hitDay=d;C.hits++;lg('body','カフェインが切れて、頭が重くだるい（離脱の症状）。')}
 }
},
panel(t){
 if(t!=='brain'||!S.cf)return '';
 const C=cfState(),h=cfLastH(),dep=clamp(C.habit/CF.habitDay,0,1);
 const st=C.wd>=30?'離脱の症状が出ている':C.habit>=60?'習慣がある（切れると症状が出やすい）':C.habit>=15?'少し習慣がある':'ほとんど習慣がない';
 const ph=cfValidPheno(C.pheno)?CF_PHENO[C.pheno].label+'（半減期 約'+Math.round(CF_PHENO[C.pheno].hlMin/60)+'時間）':'まだ決まっていません';
 const body='<div class="cards">'+xcard('1日の摂取の習慣',Math.round(C.habit),'mg/日（約5日の平均）')+xcard('耐性（効きの低下）',Math.round(C.tol/CF.tolMax*100)+'%','覚醒度の上がりが弱まる')+xcard('離脱の強さ',Math.round(C.wd),h>=0?'最後の摂取から '+h.toFixed(1)+' 時間':'まだ摂っていません')+xcard('体質（カフェインの代謝）',ph,cfValidPheno(C.pheno)?'初めてコーヒーを飲んだときに決まった':'初めてコーヒーを飲むと決まる')+xcard('実効カフェイン（目安）',Math.round(cfEffective())+' mg','体質の半減期で減る')+'</div>'+
  hbar('離脱の強さ',C.wd,Math.round(C.wd),'#e76f51')+hbar('習慣（依存の目安）',dep*100,Math.round(dep*100),'#f4a261')+
  '<div class="li">いま：'+st+'。覚醒度への影響：耐性 −'+cfTolPts().toFixed(1)+'、離脱 −'+cfWdPts().toFixed(1)+'、体質 '+(cfPhenoPts()>=0?'+':'')+cfPhenoPts().toFixed(1)+'（離脱で頭の痛みと疲れも少し増え、気分が少し下がる）。ピーク '+Math.round(C.peak)+'、離脱がやわらいだ回数 '+C.eased+'。</div>'+
  '<div class="li sub">簡略化したモデルです。ふだんからカフェインをとる人は同じ量でも効きが弱まり、とらない時間が続くと、頭痛・疲れ・眠気・集中しにくさ・気分の落ち込みなどの離脱の症状が、最後の摂取の12〜24時間後から出て、20〜51時間でピークになり、2〜9日続くことがあります（Juliano & Griffiths 2004）。頻繁にとる人では耐性が生じ、カフェインをとっても覚醒度は高まらず、離脱は午前の成績を下げました（Rogers ほか 2013）。カフェインの代謝の速さには体質の違いがあり、ゲームでは半減期を3・5・7時間の3区分にします（個人差の背景：Cornelis ほか 2006、成人の範囲：EFSA 2017）。睡眠をとらない状態でのカフェインによる注意テストの改善（Wesensten ほか 2002）は、警戒テストの補正の考え方の背景です。ゲームでは耐性で効きが最大6割弱まります。体質の割合・覚醒度への係数・習慣の長さ・耐性の最大・症状の大きさは仮説（ゲーム用）で、診断や助言ではありません。</div>';
 return xpanel('カフェインの耐性と離脱（簡略化したモデル）',body);
}});
