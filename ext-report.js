/* 意識へのアクセスの続き：報告の遅れ（簡略化したモデル。ROADMAP の8・TODO「意識へのアクセスの続き」）
   気づいた内容が「報告できる」までには、気づき（見えた・見えないの反応が分かれる約270 ms 以降。Sergent, Baillet & Dehaene 2005）
   と、脳の広い範囲が一気に活動する点火（約300 ms 以降。Dehaene & Changeux 2011）のあと、決断・反応の段階が要る。
   ここでは報告までの時間の目安を「気づきまでの時間」＋「報告・反応の遅れ」とし、遅れは疲労・睡眠圧・不安・葛藤で伸びる
   作品の仮説（ゲーム用）とする。表示と記録だけを行い、集中・疲労・睡眠圧などほかの状態には書き込まない。
   注意の瞬き（ext-access.js）とマスキング（ext-mask.js）の記録から求めた「アクセスの余力」は、
   報告可能性（ext-regions.js の rgIdx の rep）に typeof 付きでつなぐ（未配線のときは従来の式のまま）。
   診断や助言ではありません。index.html への組み込みは、index.html に触れている open PR（#7・#9・#32）の解消後に行う。 */
/* 注意の瞬きとマスキングの記録から求めた「アクセスの余力」0〜1。記録がまだ無いときは null */
function rpAccess(){
 let s=0,n=0;
 if(S.ac&&typeof acP2==='function'){
  /* 注意の瞬き：見落としやすい間隔 0.2〜0.5 秒（lag 2〜5）の気づけた割合 */
  let h=0,t=0;for(let i=1;i<=4;i++){const a=S.ac.h?.[i],b=S.ac.t?.[i];if(Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>=a){h+=a;t+=b}}
  if(t>=10&&Number.isFinite(t)&&Number.isFinite(h)){s+=h/t;n++}
 }
 if(S.mk&&typeof mkSeen==='function'){
  /* マスキング：見え始めの間隔付近（50・67・83 ms）の「見えた」割合 */
  let v=0,c=0;for(let j=2;j<=4;j++){const a=S.mk.s?.[j],b=S.mk.t?.[j];if(Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>=a){v+=a;c+=b}}
  if(c>=10&&Number.isFinite(c)&&Number.isFinite(v)){s+=v/c;n++}
 }
 return n?s/n:null;
}
/* 報告までの時間の目安（ms）：気づきまでの時間＋報告・反応の遅れ */
function rpNum(v,d=0){return Number.isFinite(v)?v:d}
function rpLatency(){const v=typeof acLatency==='function'?acLatency():null;return Number.isFinite(v)?v:null}
function rpDelayMs(){
 const lat=rpLatency()??300;
 const load=clamp(0.5*(rpNum(S.fatigue)/100)+0.3*(rpNum(S.sleepPressure)/100)+0.2*Math.max(0,(rpNum(S.anxiety)-50)/50),0,1);
 const conf=clamp(rpNum(S.cs?.conf),0,100);
 return Math.round(lat+150+250*load+conf*1.5);
}
extReg({name:'rp',defaults(){return{delay:450,access:1,day:1,logDay:0}},
step(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 let Y=S.rp;if(!Y||typeof Y!=='object'||Array.isArray(Y))Y=S.rp={delay:450,access:1,day:1,logDay:0};
 Y.logDay=rpNum(Y.logDay);
 dt=Math.min(dt,5);
 Y.delay=rpNum(Y.delay,rpDelayMs());Y.access=clamp(rpNum(Y.access,1),0,1);
 const d=dayNo();
 if(d!==Y.day){Y.day=d}
 Y.delay+=(rpDelayMs()-Y.delay)*Math.min(1,0.05*dt);
 const a=rpAccess();
 if(a!==null)Y.access+=(a-Y.access)*Math.min(1,0.02*dt);else Y.access=1;
 if(!S.asleep&&Y.access<0.6&&Y.logDay!==d){Y.logDay=d;lg('mind','気づいた内容をうまく報告できなかった（報告の遅れ：注意の瞬き・マスキングの記録から）')}
},
panel(t){
 if(t!=='mind')return '';
 const Y=S.rp;if(!Y)return '';
 const lat=rpLatency();
 const total=rpDelayMs(),lag=total-(lat===null?300:lat),access=rpAccess();
 const cards='<div class="cards">'+xcard('報告までの時間（目安）',Math.round(total)+' ms','気づき＋報告・反応の遅れ')+xcard('気づきまでの時間（目安）',lat===null?'—':lat+' ms','見えた・見えないが分かれる約270 ms 以降')+xcard('報告・反応の遅れ（目安）',Math.round(lag)+' ms','疲労・睡眠圧・不安・葛藤で伸びる')+xcard('アクセスの余力（目安）',access===null?'未測定':Math.round(access*100)+'%','注意の瞬き・マスキングの記録から')+'</div>';
 const note='<div class="li sub">気づいた内容を報告できるまでの時間の目安です。気づきの反応が分かれる約270 ms（Sergent, Baillet & Dehaene 2005）と、脳の広い範囲が一気に活動する点火（約300 ms 以降。Dehaene & Changeux 2011）のあと、決断・反応の段階が要ります。遅れが疲労・睡眠圧・不安・葛藤で伸びることはこの作品の仮説です。アクセスの余力は注意の瞬き・マスキングの記録から求め、報告可能性にも少し反映されます。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('意識へのアクセス：報告の遅れ（簡略化したモデル）',cards+note);
}});
