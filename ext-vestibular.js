/* 前庭系の自己運動入力（感覚入力の簡略化した記録モデル）。
   前庭系は頭部運動を符号化し、固有感覚・視覚・運動関連信号と統合して自己運動を推定する：
   Cullen KE. Trends Neurosci 35, 185-196 (2012), doi:10.1016/j.tins.2011.12.001。
   本ゲームに頭部加速度・眼球運動の状態はないため、散歩・運動を代理入力として記録する。係数はゲーム用。診断・助言ではない。 */
const vsClip=v=>Math.max(0,Math.min(100,Number.isFinite(v)?v:0));
const vsVal=(v,d=0)=>Number.isFinite(v)?v:d;
function vstInput(){
 if(typeof S==='undefined'||!S)return{motion:0,reliability:0,usable:0,minutes:0,bouts:0,sleeping:false};
 const V=S.vs||{},moves=Array.isArray(V.moves)?V.moves:[],now=vsVal(S.min);
 let minutes=0,bouts=0;
 for(const e of moves){const age=now-vsVal(e.m,now);if(age>=0&&age<=120){minutes+=Math.max(0,vsVal(e.d))*Math.max(0,1-age/120);bouts++}}
 const fatigue=vsClip(vsVal(S.fatigue)),pressure=vsClip(vsVal(S.sleepPressure));
 const stress=vsClip(vsVal(S.stress)),hydration=vsClip(vsVal(S.hydration,60)),sleeping=!!S.asleep;
 const motion=vsClip(minutes/60*100)*(sleeping?0:1);
 const reliability=vsClip(100-0.32*fatigue-0.26*pressure-0.20*stress-0.22*(100-hydration));
 return{motion:motion,reliability:reliability,usable:vsClip(motion*reliability/100),minutes:minutes,bouts:bouts,sleeping:sleeping};
}
function vsStamp(m){return typeof fmt==='function'?fmt(m):String(m)}
if(typeof extReg==='function')extReg({name:'vs',defaults(){return{moves:[],hist:[],last:-1}},
 onAction(id,auto){
  if(id!=='walk'&&id!=='exercise')return;
  const V=S.vs;if(!V)return;
  const a=typeof ACT!=='undefined'&&ACT?ACT[id]:null,d=a&&Number.isFinite(a.dur)?a.dur:(id==='walk'?30:45),now=vsVal(S.min);
  V.moves.unshift({m:Math.max(0,now-(auto?0:d)),id:id,d:d});
  if(V.moves.length>24)V.moves.length=24;
 },
 step(){
  const V=S&&S.vs;if(!V)return;
  const now=vsVal(S.min);if(!Number.isFinite(V.last)||V.last<0){V.last=now;return}
  if(now-V.last<60)return;
  const x=vstInput();V.hist.unshift({m:now,i:Math.round(x.usable),r:Math.round(x.reliability)});
  if(V.hist.length>24)V.hist.length=24;V.last=now;
 },
 panel(t){
  if(t!=='brain'||!S||!S.vs)return'';
  const x=vstInput(),V=S.vs,moves=Array.isArray(V.moves)?V.moves:[];
  const card=(l,v,n)=>typeof xcard==='function'?xcard(l,v,n):'<div class="li"><b>'+l+'</b>：'+v+' '+n+'</div>';
  const bars=typeof hbar==='function'?hbar('自己運動の入力量',x.motion,Math.round(x.motion),'#4cc9f0')+hbar('入力の扱いやすさ（代理値）',x.reliability,Math.round(x.reliability),'#2a9d8f')+hbar('統合入力の目安',x.usable,Math.round(x.usable),'#9b5de5'):'';
  const recent=moves.slice(0,5).map(e=>'<div class="li">'+(e.id==='walk'?'散歩':'運動')+' '+Math.round(e.d)+'分 <span class="sub">'+vsStamp(e.m)+'</span></div>').join('')||'<div class="sub">歩行・運動の入力記録はまだありません</div>';
  const history=(V.hist||[]).slice(0,4).map(e=>'<div class="li"><span class="sub">'+vsStamp(e.m)+'</span> 統合入力 '+e.i+'／扱いやすさ '+e.r+'</div>').join('')||'<div class="sub">時間を進めると60分ごとに記録します</div>';
  const body='<div class="cards">'+card('自己運動入力',Math.round(x.motion),'/100')+card('入力の扱いやすさ',Math.round(x.reliability),'/100')+card('統合入力の目安',Math.round(x.usable),'/100')+'</div>'+bars+'<div class="li">直近2時間の歩行・運動記録（時間減衰後）：'+Math.round(x.minutes)+'分／'+x.bouts+'件'+(x.sleeping?'／睡眠中':'')+'</div><h3>最近の入力</h3>'+recent+'<h3>入力の推移</h3>'+history+'<div class="li sub">前庭系は頭部運動を手がかりに自己運動・空間定位を支え、視覚・固有感覚・運動信号と統合します（Cullen 2012）。現状のゲームには頭部加速度や眼球運動の状態がないため、散歩・運動の記録を自己運動入力の代理として表示しています。実際の前庭器官や平衡機能を再現・測定するものではありません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
  return typeof xpanel==='function'?xpanel('前庭系：自己運動の感覚入力（簡略化モデル）',body):'<div class="panel"><h2>前庭系</h2>'+body+'</div>';
 }
});
