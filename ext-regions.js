/* 脳領域の役割と結びつき、意識の4指標（簡略化したモデル。出典は SOURCES.md）。画面は ext-regions-ui.js。
   前頭前野は扁桃体の反応を調節し（Ochsner & Gross 2005）、睡眠不足で扁桃体の反応が強まる（Yoo ほか 2007）。扁桃体は感情の強い出来事の記憶を定着させやすくする（McGaugh 2004）。
   前部帯状回は注意の競合（葛藤）に反応する（Botvinick ほか 2001）。脳シミュ（SNN）の発火率を、脳活動マップに3割混ぜる。
   意識の4指標にも脳シミュの状態を少し戻す：覚醒度に平均発火率、報告可能性に最新の摂動テストの複雑さ（lz。Casali ほか 2013 の PCI の考え方）。未測定のときは従来の式のまま。
   報告可能性には注意の瞬き・マスキングの記録（ext-report.js の rpAccess）も少し戻す。未配線のときは従来の式のまま。 */
const RG_SN=[['pfc','pfc'],['thal','thal'],['amy','lim'],['par','par'],['motor','mot']];
let RG_V=null,RG_T=0,RG_K=''; /* 脳シミュの発火率（表示用。保存しない）、最後に読み取った実時間、そのときの状態 */
/* 睡眠不足の度合い 0〜1：起きている間は睡眠圧が眠くなる閾値 H を大きく超えたとき、または直近の睡眠が7時間より短いとき */
function rgDeficit(){
 const hist=Array.isArray(S.sleepHist)?S.sleepHist:[],a=hist[0],now=Number.isFinite(S.min)?S.min:0,pressure=Number.isFinite(S.sleepPressure)?S.sleepPressure:0,dp=S.asleep?0:clamp((pressure-slH(hour())-8)/25,0,1),dl=a&&Number.isFinite(a.m)&&Number.isFinite(a.tot)&&now>=a.m&&now-a.m<1200?clamp((7-a.tot/60)/3,0,1):0;
 return Math.max(dp,dl);
}
/* 前頭前野の制御力 0〜1：集中・疲労・睡眠圧 */
function rgControl(){return clamp((S.focus*0.5+(100-S.fatigue)*0.3+(100-S.sleepPressure)*0.2)/100,0,1)}
/* 脳活動マップの値（regionLevels）を補正する：帯状回を足し、扁桃体の反応性をかけ、脳シミュの発火率を3割混ぜる */
function rgAdjust(L){
 const R=S.rg;if(!R)return;
 const now=Date.now(),k=S.asleep?sleepStage(S.min-S.sleepStart):'w';
 if(now<RG_T||(k!==RG_K&&now-RG_T>800)||now-RG_T>3000){RG_K=k;RG_T=now;rgSample()} /* 画面を描くときだけ（実時間で約3秒に1回）。早送りや自動実行では動かさない */
 L.acc=S.asleep?L.pfc*0.5:clamp(0.15+R.conf/100*0.6+(S.cs?S.cs.surp:0)/100*0.2+S.stress/100*0.2);
 L.amy=clamp(L.amy*R.gain,0,1.2);
 if(RG_V)for(const p of RG_SN)if(RG_V[p[1]]!==undefined)L[p[0]]=L[p[0]]*0.7+clamp(RG_V[p[1]],0,1.2)*0.3;
}
/* 脳シミュの現在の発火率（12Hz で 1）を表示用に読む。描画では状態を進めない */
function rgSample(){
 if(typeof SNN==='undefined'||!SNN||!SNN.rate||SNN.pause)return;
 const next={};
 for(const r of SNN_REG){const v=SNN.rate[r[0]];if(Number.isFinite(v))next[r[0]]=clamp(v/12,0,1.2)}
 RG_V=Object.keys(next).length?next:null;
}
/* 脳シミュの平均発火率 0〜100：rgSample が覚えた領域ごとの発火率（12Hz で 1）の平均。まだ測っていなければ null */
function rgMeanRate(){
 if(!RG_V)return null;let s=0,n=0;for(const k in RG_V){if(Number.isFinite(RG_V[k])){s+=clamp(RG_V[k],0,1.2);n++}}
 return n?clamp(s/n*100,0,100):null;
}
/* 最新の摂動テストの複雑さ lz 0〜1.2：いまの状態（覚醒・睡眠段階）で測ったもの。未測定なら null */
function rgLatestLz(){
 if(typeof snnStateName!=='function'||!Array.isArray(S.sn?.pci))return null;
 const st=snnStateName(),p=S.sn.pci.find(q=>q&&q.s===st&&Number.isFinite(q.lz));
 return p?clamp(p.lz,0,1.2):null;
}
/* 意識の4指標 0〜100：覚醒（Saper 2005）、注意、自己モデル（自己認識の精度）、報告可能性（内容がワークスペースで共有され報告できる：Dehaene & Changeux 2011）。
   意識は覚醒と気づき（内容）の2つの成分に分けて考えられる（Laureys 2005）。睡眠中は段階ごとの目安の値 */
function rgIdx(){
 const C=S.cs||{},A=S.attention||{},num=(v,d=0)=>Number.isFinite(v)?v:d;let aro,att,slf,rep;
 if(S.asleep){const st=sleepStage(S.min-S.sleepStart);aro=st==='d'?4:st==='r'?30:14;att=st==='r'?8:0;slf=st==='r'?22:st==='l'?5:0;rep=st==='r'?12:st==='l'?4:0}
 else{
  const mr=rgMeanRate(),lz=rgLatestLz(),acc=(typeof rpAccess==='function')?rpAccess():null;
  aro=mr===null?clamp(0.6*num(alertness())+0.4*num(S.arousal)):clamp(0.5*num(alertness())+0.35*num(S.arousal)+0.15*mr);
  att=clamp(0.55*num(S.focus)+0.45*(100-num(A.shiftCost)));slf=clamp(0.75*num(C.acc)+0.25*num(S.focus));
  rep=clamp(100*Math.pow(aro/100,0.7)*Math.pow(att/100,0.5)*(0.55+0.45*(num(C.cur?.s,30)/100))*(lz===null?1:0.7+0.3*(lz/1.2))*(Number.isFinite(acc)?0.75+0.25*clamp(acc,0,1):1));
 }
 return{aro:aro,att:att,slf:slf,rep:rep,all:Math.round(Math.pow(Math.max(1,aro)*Math.max(1,att)*Math.max(1,slf)*Math.max(1,rep),0.25))};
}
extReg({name:'rg',defaults(){return{gain:1,amy:0.2,conf:0}},
init(){
 const d=diagList;
 diagList=function(){
  const L=d(),R=S.rg;
  if(R&&!S.asleep){
   if(R.gain>1.25)L.push('睡眠不足で感情の反応が強まっている（扁桃体の反応性が上がるとされる）：嫌な出来事が重く感じやすい');
   if(R.conf>65)L.push('考えが競合している：迷って決めにくく、注意が揺れやすい（帯状回の葛藤）');
   if(rgIdx().rep<35)L.push('報告可能性が低い：眠気や注意の乱れで、いま考えていることがぼやけている');
  }
  return L;
 };
},
step(dt){
 const R=S.rg,C=S.cs;
 R.conf=C&&C.conf!==undefined?C.conf:0;
 const tg=clamp(1+0.6*rgDeficit()+0.3*(0.6-rgControl()),0.7,1.8);R.gain+=(tg-R.gain)*Math.min(1,0.05*dt);
 R.amy+=(clamp((S.anxiety*0.6+S.stress*0.4)/100*R.gain,0,1.2)-R.amy)*Math.min(1,0.1*dt);
},
/* 嫌な出来事は、扁桃体の反応性が高い（睡眠不足）ほど不安を強め、低いほど弱める。感情の強い出来事の記憶は、扁桃体の活動が高いほど定着しやすい */
onRemember(a,t,v){
 const R=S.rg;if(v<0)S.anxiety=clamp(S.anxiety+(R.gain-1)*(-v)*10);
 const e=S.mm&&S.mm.ep[0];if(e&&e.t===t&&e.a===a)e.s=Math.min(1,e.s*(1+0.4*R.amy*Math.abs(v)));
}});

