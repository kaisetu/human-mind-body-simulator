/* 警戒（PVT）と居眠り（簡略化したモデル。作業：Claude。ROADMAP の1・2・8）
   眠気（睡眠圧と体内時計）と、ここ数日の睡眠の不足で、反応が遅くなり、応答の途切れ（ラプス）が増える。
   ラプス＝反応時間 500 ms 以上、フライング＝100 ms 未満（Basner & Dinges 2011）。眠いと、数秒のうちに起きた状態と眠った状態の
   あいだを揺れ動き（状態の不安定性。Doran ほか 2001）、0.5〜15 秒のあいだ応答が途切れる「居眠り」（マイクロスリープ。Poudel ほか 2014）も起こる。
   睡眠を6時間に制限した日が続くと、2晩の徹夜に近い低下になるのに、本人は気づきにくい（Van Dongen ほか 2003）。
   反応時間 240 ms・ラプスの確率・居眠りの頻度・睡眠の不足の数え方は、この作品の仮説（ゲーム用）。出典は ext-about3.js と sources/2026-12-07b.md。 */
/* ほかのモジュールからも読む窓口：すんだ夜の数（最大7）と、その7夜の睡眠の不足（時間。1晩 7.5 時間との差の合計） */
function pvNights(){return clamp(Math.floor((S.min-300)/DAY),0,7)}
function pvDebt(){let t=0;for(const s of S.sleepHist)if(S.min-s.m<7*DAY)t+=s.tot;if(S.asleep&&S.napUntil===null)t+=S.min-S.sleepStart;return Math.max(0,7.5*pvNights()-t/60)} /* 眠っている最中の睡眠も数える（明け方の見かけの不足を避ける） */
function pvAcute(){return clamp((50-alertness())/45,0,1)}
function pvChronic(){return clamp(0.03*pvDebt(),0,0.7)}
function pvLoad(){return clamp(pvAcute()+pvChronic()+(typeof cfPvMod==='function'?cfPvMod():0),0,1)} /* カフェインの体質・離脱の補正（ext-caffeine.js。なければ 0） */
function pvSelf(){return clamp(pvAcute()*1.1+0.2*pvChronic(),0,1)} /* 本人の眠気の自覚：睡眠不足の積み重ねは軽く見積もる（Van Dongen ほか 2003） */
function pvRun(n,manual){
 const P=S.pv;if(!P||S.asleep)return false;
 const L=pvLoad(),pl=0.01+0.45*L*L,rt=[];let fs=0;
 for(let i=0;i<n;i++){
  if(rnd()<0.01+0.03*L){fs++;continue}
  rt.push(rnd()<pl?500+Math.min(3500,Math.round(-Math.log(1-rnd())*(150+450*L))):Math.round(240*(1+0.5*L)*Math.exp((rnd()+rnd()+rnd()-1.5)*0.35)));
 }
 rt.sort((a,b)=>a-b);
 const m=rt.length,k=Math.max(1,Math.floor(m/10)),lap=rt.filter(x=>x>=500).length;
 P.T.unshift({m:S.min,L:Math.round(L*100),med:m?rt[Math.floor(m/2)]:0,slow:m?Math.round(rt.slice(-k).reduce((a,b)=>a+b,0)/k):0,lap:lap,fs:fs,n:n});
 if(P.T.length>24)P.T.length=24;
 P.n++;P.last=S.min;
 if(lap>=3&&(manual||S.min-P.logT>=240)){P.logT=S.min;lg('mind','警戒テスト：'+lap+'回、反応に0.5秒以上かかった（眠気の影響）。')}
 return true;
}
function uiPvRun(){if(!S.pv)return;if(S.asleep)lg('mind','眠っているので課題はできない。');else pvRun(40,true);render()}
ACHS.push({id:'pvt',t:'冴えた日々（警戒テスト5回連続でラプス2回以下）',f:()=>!!S.pv&&S.pv.T.length>=5&&S.pv.T.slice(0,5).every(x=>x.lap<=2)});
extReg({name:'pv',defaults(){return{T:[],n:0,last:-9999,ms:0,msD:0,msT:0,logT:-9999,logM:-9999,day:1}},
step(dt){
 const P=S.pv;if(!P)return;
 const d=dayNo();if(d!==P.day){P.day=d;P.msD=0}
 if(S.asleep)return;
 /* 居眠り：眠気の負荷が 0.4 を超えると起こり、強いほど多い（毎時 0〜約4回）。長さは 0.5〜15 秒（対数で一様） */
 const L=pvLoad(),r=8*Math.pow(Math.max(0,L-0.4),1.5);
 if(r>0&&rnd()<1-Math.exp(-r/60*dt)){
  const sec=0.5*Math.exp(rnd()*Math.log(30));
  P.ms++;P.msD++;P.msT+=sec;
  S.focus=clamp(S.focus-1-sec*0.4);S.arousal=clamp(S.arousal+4);
  if(S.cs)S.cs.surp=Math.max(S.cs.surp,25);
  if(S.curAct==='work'&&S.min<S.busyUntil){S.work=Math.max(0,S.work-0.6);S.stress=clamp(S.stress+0.6)}
  if(S.min-P.logM>=90){P.logM=S.min;lg('warn','一瞬、意識が途切れた（約'+Math.round(sec)+'秒の居眠り）。はっとして目が覚めた。')}
 }
 if(S.min-P.last>=270)pvRun(40,false);
},
panel(t){
 if(t!=='mind'||!S.pv)return '';
 const P=S.pv,L=pvLoad(),a=P.T[0];let bars='';
 for(let i=Math.min(P.T.length,24)-1;i>=0;i--){const x=P.T[i];bars+='<div title="'+fmt(x.m)+'：ラプス '+x.lap+'" style="flex:0 0 10px;height:'+(2+Math.min(60,x.lap*6))+'px;background:'+(x.lap>=4?'#f4a261':'#4cc9f0')+';border-radius:2px 2px 0 0"></div>'}
 const cards='<div class="cards">'+
  xcard('眠気の負荷（実際）',Math.round(L*100),'睡眠圧・体内時計＋数日の睡眠不足')+
  xcard('本人が感じる眠気',Math.round(pvSelf()*100),'睡眠不足の積み重ねは自覚しにくい')+
  xcard('睡眠の不足（直近7夜）',pvDebt().toFixed(1)+' 時間','1晩 7.5 時間との差の合計')+
  xcard('直近のテスト',a?a.med+' ms':'—',a?'ラプス '+a.lap+'／'+a.n+'・フライング '+a.fs+'・遅い1割 '+a.slow+' ms':'まだ')+
  xcard('居眠り（今日）',P.msD+' 回','累計 '+P.ms+' 回・約 '+Math.round(P.msT)+' 秒')+'</div>';
 const chart='<div class="sub">警戒テスト（約40回の反応）ごとのラプス（反応に0.5秒以上かかった回数）。右が新しい。橙は4回以上。</div><div style="display:flex;gap:2px;align-items:flex-end;height:64px;margin:6px 0">'+(bars||'<span class="sub">まだ記録がありません</span>')+'</div>';
 const btn='<button onclick="uiPvRun()">警戒テストをやってみる（40回）</button>';
 const note='<div class="li sub">眠いと、反応が遅くなり、数秒のうちに「起きた状態」と「眠った状態」のあいだを揺れ動いて、反応が途切れる回数（ラプス）が増えます。強い眠気では、0.5〜15秒の居眠り（マイクロスリープ）も起こります。睡眠不足が数日続くと、眠気の自覚より成績の低下のほうが大きくなります。反応時間・ラプスの確率・居眠りの頻度はこの作品の仮説です。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('警戒と居眠り（簡略化したモデル）',cards+chart+btn+note);
}});
