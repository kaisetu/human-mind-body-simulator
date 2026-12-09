/* 小脳の運動協調・姿勢・タイミング（簡略化したゲーム用モデル）。
   小脳の内部モデルが身体部位の動的特性を再現し、運動制御を助けるという考え方：
   Ito M. Nat Rev Neurosci 9, 304-313 (2008), doi:10.1038/nrn2332。
   数値・係数はゲーム用で、実測・診断・助言ではない。 */
const cbClip=v=>Math.max(0,Math.min(100,Number.isFinite(v)?v:0));
const cbVal=(v,d=0)=>Number.isFinite(v)?v:d;
function cbCoord(){
 if(typeof S==='undefined'||!S)return{coordination:0,balance:0,timing:0,movementMinutes:0,sleeping:false};
 const f=cbClip(cbVal(S.fatigue)),sp=cbClip(cbVal(S.sleepPressure)),st=cbClip(cbVal(S.stress));
 const stamina=cbClip(cbVal(S.stamina,50)),ar=cbClip(cbVal(S.arousal,50)),sleeping=!!S.asleep;
 const B=S.cb||{},moves=Array.isArray(B.moves)?B.moves:[],now=cbVal(S.min);
 let recent=0;
 for(const e of moves){const age=now-cbVal(e.m,now);if(age>=0&&age<=180)recent+=Math.max(0,cbVal(e.d))*Math.max(0,1-age/180)}
 const load=Math.min(12,recent*0.08),off=sleeping?32:0;
 return{
  coordination:cbClip(100-0.38*f-0.27*sp-0.16*st-0.19*(100-stamina)-load-off),
  balance:cbClip(100-0.28*f-0.30*sp-0.12*st-0.30*(100-stamina)-load*0.8-off),
  timing:cbClip(100-0.32*f-0.32*sp-0.18*Math.abs(ar-55)-0.18*st-load*0.5-off),
  movementMinutes:recent,sleeping:sleeping
 };
}
function cbStamp(m){return typeof fmt==='function'?fmt(m):String(m)}
if(typeof extReg==='function')extReg({name:'cb',defaults(){return{moves:[],hist:[],last:-1}},
 onAction(id,auto){
  if(id!=='walk'&&id!=='exercise')return;
  const B=S.cb;if(!B)return;
  const a=typeof ACT!=='undefined'&&ACT?ACT[id]:null,d=a&&Number.isFinite(a.dur)?a.dur:(id==='walk'?30:45),now=cbVal(S.min);
  B.moves.unshift({m:Math.max(0,now-(auto?0:d)),id:id,d:d});
  if(B.moves.length>24)B.moves.length=24;
 },
 step(){
  const B=S&&S.cb;if(!B)return;
  const now=cbVal(S.min);if(!Number.isFinite(B.last)||B.last<0){B.last=now;return}
  if(now-B.last<30)return;
  const x=cbCoord();B.hist.unshift({m:now,c:Math.round(x.coordination),b:Math.round(x.balance),t:Math.round(x.timing)});
  if(B.hist.length>24)B.hist.length=24;B.last=now;
 },
 panel(t){
  if(t!=='brain'||!S||!S.cb)return'';
  const x=cbCoord(),B=S.cb,moves=Array.isArray(B.moves)?B.moves:[];
  const card=(l,v,n)=>typeof xcard==='function'?xcard(l,v,n):'<div class="li"><b>'+l+'</b>：'+v+' '+n+'</div>';
  const bars=typeof hbar==='function'?hbar('運動の協調',x.coordination,Math.round(x.coordination),'#4cc9f0')+hbar('姿勢・バランス',x.balance,Math.round(x.balance),'#2a9d8f')+hbar('動作のタイミング',x.timing,Math.round(x.timing),'#9b5de5'):'';
  const recent=moves.slice(0,5).map(e=>'<div class="li">'+(e.id==='walk'?'散歩':'運動')+' '+Math.round(e.d)+'分 <span class="sub">'+cbStamp(e.m)+'</span></div>').join('')||'<div class="sub">散歩・運動の記録はまだありません</div>';
  const history=(B.hist||[]).slice(0,4).map(e=>'<div class="li"><span class="sub">'+cbStamp(e.m)+'</span> 協調 '+e.c+'／姿勢 '+e.b+'／タイミング '+e.t+'</div>').join('')||'<div class="sub">時間を進めると30分ごとに記録します</div>';
  const body='<div class="cards">'+card('運動協調',Math.round(x.coordination),'/100')+card('姿勢・バランス',Math.round(x.balance),'/100')+card('タイミング',Math.round(x.timing),'/100')+'</div>'+bars+'<div class="li">直近3時間の歩行・運動記録（時間減衰後）：'+Math.round(x.movementMinutes)+'分'+(x.sleeping?'／睡眠中':'')+'</div>'+ '<h3>最近の活動</h3>'+recent+'<h3>協調の推移</h3>'+history+'<div class="li sub">小脳は内部モデルを用いた予測的な運動制御にかかわります（Ito 2008）。この画面の点数・係数は疲労、睡眠圧、ストレス、体力、散歩・運動履歴を組み合わせたゲーム用の目安です。実際の身体機能を測るものではありません。簡略化したモデルで、診断や助言ではありません。</div>';
  return typeof xpanel==='function'?xpanel('小脳：運動の協調・姿勢・タイミング（簡略化モデル）',body):'<div class="panel"><h2>小脳</h2>'+body+'</div>';
 }
});
