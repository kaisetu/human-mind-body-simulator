/* 脳幹の覚醒維持と自律神経の傾き（簡略化したゲーム用モデル）。
   睡眠・覚醒調節：Saper CB, Scammell TE, Lu J. Nature 437, 1257-1263 (2005), doi:10.1038/nature04284。
   中枢自律神経ネットワーク：Benarroch EE. Mayo Clin Proc 68, 988-1001 (1993), doi:10.1016/S0025-6196(12)62272-1。
   画面の指標・係数はゲーム用。神経活動の測定・診断・助言ではない。 */
const bsClip=v=>Math.max(0,Math.min(100,Number.isFinite(v)?v:0));
const bsVal=(v,d=0)=>Number.isFinite(v)?v:d;
function bsAutonomic(){
 if(typeof S==='undefined'||!S)return{stability:0,tilt:50,sympathetic:50,parasympathetic:50,side:'中間',sleeping:false,hrvUsed:false};
 const stress=bsClip(bsVal(S.stress)),fatigue=bsClip(bsVal(S.fatigue)),pressure=bsClip(bsVal(S.sleepPressure));
 const arousal=bsClip(bsVal(S.arousal,50)),adrenaline=bsClip(bsVal(S.adrenaline,25)),sleeping=!!S.asleep;
 const hasHrv=!!(S.ph&&Number.isFinite(S.ph.hrv)),hrv=hasHrv?bsClip((S.ph.hrv-15)/95*100):50;
 const sympathetic=bsClip(0.42*stress+0.34*adrenaline+0.24*arousal);
 const parasympathetic=bsClip(0.35*(100-stress)+0.25*(100-adrenaline)+0.20*hrv+0.20*(100-pressure)+(sleeping?6:0));
 const tilt=bsClip(50+0.35*(stress-35)+0.25*(adrenaline-25)+0.20*(arousal-50)+0.10*(fatigue-30)-0.18*(hrv-50)+0.08*(pressure-50)-(sleeping?7:0));
 const side=tilt>=56?'交感神経側に傾く目安':tilt<=44?'休息・副交感神経側に傾く目安':'中間の目安';
 const stability=bsClip(100-0.35*pressure-0.29*fatigue-0.20*stress-0.16*Math.abs(arousal-55));
 return{stability:stability,tilt:tilt,sympathetic:sympathetic,parasympathetic:parasympathetic,side:side,sleeping:sleeping,hrvUsed:hasHrv};
}
function bsStamp(m){return typeof fmt==='function'?fmt(m):String(m)}
if(typeof extReg==='function')extReg({name:'bs',defaults(){return{hist:[],last:-1}},
 step(){
  const B=S&&S.bs;if(!B)return;
  const now=bsVal(S.min);if(!Number.isFinite(B.last)||B.last<0){B.last=now;return}
  if(now-B.last<60)return;
  const x=bsAutonomic();B.hist.unshift({m:now,s:Math.round(x.stability),t:Math.round(x.tilt)});
  if(B.hist.length>24)B.hist.length=24;B.last=now;
 },
 panel(t){
  if(t!=='brain'||!S||!S.bs)return'';
  const x=bsAutonomic(),B=S.bs;
  const card=(l,v,n)=>typeof xcard==='function'?xcard(l,v,n):'<div class="li"><b>'+l+'</b>：'+v+' '+n+'</div>';
  const bars=typeof hbar==='function'?hbar('交感神経側の活動指標',x.sympathetic,Math.round(x.sympathetic),'#e76f51')+hbar('休息・副交感神経側の指標',x.parasympathetic,Math.round(x.parasympathetic),'#2a9d8f'):'';
  const history=(B.hist||[]).slice(0,4).map(e=>'<div class="li"><span class="sub">'+bsStamp(e.m)+'</span> 覚醒安定 '+e.s+'/100+'／傾き '+e.t+'</div>').join('')||'<div class="sub">時間を進めると60分ごとに記録します</div>';
  const body='<div class="cards">'+card('覚醒の安定感',Math.round(x.stability),'/100')+card('自律神経の傾き',Math.round(x.tilt),x.side)+card('状態',x.sleeping?'睡眠中':'覚醒中','')+'</div>'+bars+'<div class="li">HRVモデルの補助入力：'+(x.hrvUsed?'使用（実測ではないゲーム内値）':'未使用（既定値）')+'</div><h3>推移の記録</h3>'+history+'<div class="li sub">脳幹・視床下部を含む覚醒系と、中枢自律神経ネットワークの考え方を参考にしています（Saper ほか 2005；Benarroch 1993）。既存の覚醒度・睡眠圧・心拍・HRVを置き換えず、これらの状態から補助指標を計算します。交感／副交感神経の実測値ではありません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
  return typeof xpanel==='function'?xpanel('脳幹・自律神経の調整（簡略化モデル）',body):'<div class="panel"><h2>脳幹・自律神経</h2>'+body+'</div>';
 }
});
