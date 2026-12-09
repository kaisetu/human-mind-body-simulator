/* 意識へのアクセス：注意の瞬き（簡略化したモデル。作業：Claude。ROADMAP の8「意識へのアクセスを検証する課題」）
   次々に出る文字の中の2つの標的のうち、1つ目に気づいたあと約0.5秒のあいだは2つ目を見落としやすい（直後の2つ目はむしろ見える）。
   見落とした2つ目でも初めの脳の反応は見えたときと同じで、約270ミリ秒から「見えた・見えない」の反応が分かれる。
   ここでは本人が数時間おきに（またはボタンで）この課題をして、間隔ごとに2つ目に気づけた割合を記録する。
   見落としの深さが集中・睡眠圧・不安・疲労で変わること、瞑想の回数による効果の大きさ、気づくまでの時間の式は
   この作品の仮説（ゲーム用）。瞑想の練習で瞬きが小さくなる向きだけは Slagter ほか 2007。出典は ext-about2.js。 */
const AC_D=[0.15,0.55,0.6,0.5,0.35,0.2,0.1,0.05]; /* 間隔 1〜8（約0.1〜0.8秒）ごとの見落としの深さ（ゲーム用の形） */
function acRes(){return clamp(0.35+(S.focus||50)/200+(100-(S.sleepPressure||0))/400-Math.max(0,(S.anxiety||0)-60)/300-Math.max(0,(S.fatigue||0)-60)/400,0.2,1)}
function acTrain(){return 1-Math.exp(-((S.counts&&S.counts.meditate)||0)/40)}
function acP2(lag){const r=acRes();return clamp((0.95-0.1*(1-r))*(1-AC_D[lag-1]*(1.25-0.5*r)*(1-0.3*acTrain())),0.02,0.99)}
function acLatency(){return Math.round(270+60*(1-acRes()))}
function acBlock(n,manual){
 const A=S.ac;if(!A||S.asleep)return false;
 let miss=0;
 for(let i=0;i<n;i++){
  const lag=1+Math.floor(rnd()*8);
  if(rnd()>0.75+0.2*acRes())continue; /* 1つ目に気づけた試行だけを数える */
  const hit=rnd()<acP2(lag);
  A.t[lag-1]++;A.td[lag-1]++;
  if(hit){A.h[lag-1]++;A.hd[lag-1]++}else if(lag>=2&&lag<=5)miss++;
 }
 if(A.t.reduce((a,b)=>a+b,0)>800)for(let i=0;i<8;i++){A.t[i]=Math.round(A.t[i]/2);A.h[i]=Math.round(A.h[i]/2)}
 A.n++;A.last=S.min;
 if(miss&&(manual||S.min-A.logAt>=360)){A.logAt=S.min;lg('mind','次々に出る文字の中で、2つ目の標的に気づかなかった（注意の瞬き：1つ目に気づいた直後の約0.5秒）。')}
 return true;
}
function uiAcRun(){if(!S.ac)return;if(S.asleep){lg('mind','眠っているので課題はできない。')}else acBlock(20,true);render()}
extReg({name:'ac',defaults(){return{t:[0,0,0,0,0,0,0,0],h:[0,0,0,0,0,0,0,0],td:[0,0,0,0,0,0,0,0],hd:[0,0,0,0,0,0,0,0],n:0,last:-9999,logAt:-9999,day:1}},
step(dt){
 const A=S.ac;if(!A)return;
 const d=dayNo();if(d!==A.day){A.day=d;A.td=[0,0,0,0,0,0,0,0];A.hd=[0,0,0,0,0,0,0,0]}
 if(!S.asleep&&S.min-A.last>=180)acBlock(10,false);
},
panel(t){
 if(t!=='mind'||!S.ac)return '';
 const A=S.ac;let bars='',low=-1,lowP=2;
 for(let i=0;i<8;i++){
  const p=A.t[i]?A.h[i]/A.t[i]:null,pc=p==null?0:Math.round(p*100);
  if(p!=null&&A.t[i]>=3&&p<lowP){lowP=p;low=i}
  bars+='<div style="flex:1;min-width:0;text-align:center"><div style="height:60px;display:flex;align-items:flex-end;justify-content:center"><div style="width:70%;height:'+Math.round(pc*0.6)+'px;background:'+(i>=1&&i<=4?'#f4a261':'#4cc9f0')+';border-radius:3px 3px 0 0"></div></div><div class="sub">'+((i+1)/10).toFixed(1)+'秒</div><div class="sub">'+(p==null?'—':pc+'%')+'</div></div>';
 }
 const cards='<div class="cards">'+
  xcard('注意の余力（目安）',Math.round(acRes()*100),'集中・睡眠圧・不安・疲労から')+
  xcard('いまの見込み（0.3秒）',Math.round(acP2(3)*100)+'%','0.8秒なら '+Math.round(acP2(8)*100)+'%')+
  xcard('気づくまでの時間（目安）',acLatency()+' ms','見えた・見えないは約270 ms から分かれる')+
  xcard('いちばん見落としやすい間隔',low<0?'—':((low+1)/10).toFixed(1)+' 秒','課題 '+A.n+' 回')+
  xcard('瞑想の練習',((S.counts&&S.counts.meditate)||0)+' 回','見落としの深さ −'+Math.round(30*acTrain())+'%')+'</div>';
 const chart='<div class="sub">1つ目に気づいたあと、2つ目が出るまでの間隔ごとの「2つ目に気づけた割合」（これまでの記録。橙は見落としやすい約0.2〜0.5秒）</div><div style="display:flex;gap:2px;margin:6px 0">'+bars+'</div>';
 const btn='<button onclick="uiAcRun()">課題を1回やってみる（20試行）</button>';
 const note='<div class="li sub">注意の瞬きという現象をもとにした簡略化したモデルです。本人は数時間おきにこの課題をします。見落とした2つ目も目には入っていて、意識に上る手前で止まっています。集中・睡眠圧・不安・疲労で見落としが増えることと、効果の大きさはこの作品の仮説です。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('意識へのアクセス：注意の瞬き（簡略化したモデル）',cards+chart+btn+note);
}});
