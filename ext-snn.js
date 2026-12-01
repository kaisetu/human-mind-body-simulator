const SNN={N:300,reg:[],inh:[],out:[],v:null,u:null,a:null,b:null,c:null,d:null,Is:null,rate:{},rec:[],t:0,bins:[],pause:false,seed:1,rs:1,busy:false};
const SNN_REG=[['sen','感覚野',50,'#4cc9f0'],['thal','視床',30,'#ffd166'],['pfc','前頭前野',60,'#2a9d8f'],['par','頭頂連合野',40,'#9b5de5'],['dmn','内側面(DMN)',50,'#c77dff'],['lim','辺縁系',40,'#e76f51'],['mot','運動野',30,'#f4a261']];
const SNN_P={sen:{thal:0.10,par:0.12,pfc:0.04,lim:0.03},thal:{sen:0.12,pfc:0.12,par:0.10,dmn:0.04},pfc:{par:0.12,dmn:0.08,lim:0.08,mot:0.12,thal:0.08},par:{pfc:0.10,dmn:0.12,sen:0.04},dmn:{pfc:0.08,par:0.10,lim:0.08},lim:{pfc:0.08,dmn:0.08,thal:0.04},mot:{sen:0.04}};
function snnRng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function snnGauss(){const r=SNN.rng;return Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.2831853*r())}
function snnBuild(){
 const N=SNN.N,rb=snnRng(7);let idx=0;const regIdx={};
 SNN.reg=new Int8Array(N);SNN.inh=new Uint8Array(N);SNN.regStart=[];SNN.regSize=[];
 SNN_REG.forEach((r,ri)=>{regIdx[r[0]]=ri;SNN.regStart.push(idx);SNN.regSize.push(r[2]);for(let k=0;k<r[2];k++){SNN.reg[idx]=ri;SNN.inh[idx]=k>=Math.round(r[2]*0.8)?1:0;idx++}});
 SNN.v=new Float32Array(N).fill(-65);SNN.u=new Float32Array(N);SNN.Is=new Float32Array(N);
 SNN.a=new Float32Array(N);SNN.b=new Float32Array(N).fill(0.2);SNN.c=new Float32Array(N).fill(-65);SNN.d=new Float32Array(N);
 for(let i=0;i<N;i++){if(SNN.inh[i]){SNN.a[i]=0.1;SNN.d[i]=2}else{SNN.a[i]=0.02;SNN.d[i]=8}SNN.u[i]=SNN.b[i]*SNN.v[i]}
 SNN.out=[];for(let i=0;i<N;i++)SNN.out.push([]);
 for(let i=0;i<N;i++){const ri=SNN.reg[i],rn=SNN_REG[ri][0];
  for(let j=0;j<N;j++){if(i===j)continue;const rj=SNN.reg[j];let p=0;
   if(rj===ri)p=SNN.inh[i]?0.30:0.12;else if(!SNN.inh[i]){const t=SNN_P[rn]&&SNN_P[rn][SNN_REG[rj][0]];if(t)p=t}
   if(p&&rb()<p){const w=SNN.inh[i]?-(1.5+rb()*1.5):(1.2+rb()*1.8)*(rj===ri?1:4);SNN.out[i].push([j,w])}}}
 SNN.rate={};SNN_REG.forEach(r=>SNN.rate[r[0]]=0);SNN.rng=snnRng((Math.random()*1e9)|0);SNN.ready=true;
}
function snnParams(){
 const aw=!S.asleep,st=aw?null:sleepStage(S.min-S.sleepStart),ne=S.nm?S.nm.ne:40,dm=S.nm?S.nm.dmn:30;
 let sig=5,ad=1,wE=1,wI=1;const T={sen:0,thal:0,pfc:0,par:0,dmn:0,lim:0,mot:0};
 if(aw){sig=5+ne*0.02;T.sen=1.5;T.pfc=S.focus/100*2;T.par=0.8;T.dmn=dm/100*1.5;T.lim=S.anxiety/100*2.5;T.mot=(S.curAct==='work'||S.curAct==='exercise')?1.2:0.3;T.thal=S.arousal/100*1.5}
 else if(st==='d'){sig=2.0;ad=2.6;wE=1.3;wI=0.75}
 else if(st==='r'){sig=5.3;T.sen=0.8;T.lim=1.5;T.dmn=1.5;T.pfc=0.3;wE=0.9}
 else{sig=4.6;ad=1.3;wE=1.05}
 return{sig:sig,ad:ad,wE:wE,wI:wI,T:T};
}
function snnStep(P,rec,cnt){
 const N=SNN.N,v=SNN.v,u=SNN.u,Is=SNN.Is,fired=[];
 for(let i=0;i<N;i++){
  const inh=SNN.inh[i],I=Is[i]+P.T[SNN_REG[SNN.reg[i]][0]]+snnGauss()*(inh?P.sig*0.4:P.sig);
  let vi=v[i],ui=u[i];
  vi+=0.5*(0.04*vi*vi+5*vi+140-ui+I);vi+=0.5*(0.04*vi*vi+5*vi+140-ui+I);
  ui+=SNN.a[i]*(SNN.b[i]*vi-ui);
  if(vi>=30){fired.push(i);vi=SNN.c[i];ui+=SNN.d[i]*(inh?1:P.ad)}
  if(vi<-90)vi=-90;v[i]=vi;u[i]=ui}
 Is.fill(0);
 for(const f of fired){const o=SNN.out[f];for(let k=0;k<o.length;k++){const w=o[k][1];Is[o[k][0]]+=w>0?w*P.wE:w*P.wI}
  if(cnt)cnt[SNN.reg[f]]++;
  if(rec)SNN.rec.push([SNN.t,f])}
 SNN.t++;return fired.length;
}
function snnRun(ms){
 if(!SNN.ready)snnBuild();
 const P=snnParams(),R=SNN_REG.length;
 for(let k=0;k<ms;k++){
  const cnt=new Array(R).fill(0);snnStep(P,true,cnt);
  if(SNN.t%5===0){SNN.bins.push(SNN.binAcc||new Array(R).fill(0));SNN.binAcc=null;if(SNN.bins.length>200)SNN.bins.shift()}
  if(!SNN.binAcc)SNN.binAcc=new Array(R).fill(0);for(let r=0;r<R;r++)SNN.binAcc[r]+=cnt[r];
  for(let r=0;r<R;r++){const k2=SNN_REG[r][0];SNN.rate[k2]+=(cnt[r]/SNN_REG[r][2]*1000-SNN.rate[k2])*0.01}
 }
 while(SNN.rec.length&&SNN.rec[0][0]<SNN.t-500)SNN.rec.shift();
}
function snnMetrics(){
 const B=SNN.bins;if(B.length<20)return{cv:0,fc:0,rate:0};
 const pop=B.map(b=>b.reduce((a,c)=>a+c,0)),m=pop.reduce((a,c)=>a+c,0)/pop.length,sd=Math.sqrt(pop.reduce((a,c)=>a+(c-m)*(c-m),0)/pop.length);
 const R=SNN_REG.length,ser=[];for(let r=0;r<R;r++){const s=[];for(let i=0;i+3<B.length;i+=4)s.push(B[i][r]+B[i+1][r]+B[i+2][r]+B[i+3][r]);ser.push(s)}
 let tot=0,n=0;for(let a=0;a<R;a++)for(let b=a+1;b<R;b++){const x=ser[a],y=ser[b],mx=x.reduce((p,c)=>p+c,0)/x.length,my=y.reduce((p,c)=>p+c,0)/y.length;let sxy=0,sxx=0,syy=0;for(let i=0;i<x.length;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)*(x[i]-mx);syy+=(y[i]-my)*(y[i]-my)}if(sxx>0&&syy>0){tot+=sxy/Math.sqrt(sxx*syy);n++}}
 return{cv:m>0?sd/m:0,fc:n?tot/n:0,rate:m/5/SNN.N*1000};
}
function snnLZ(s){let i=0,c=1,l=1,k=1,kmax=1,n=s.length;if(n<2)return 1;while(true){if(s[i+k-1]===s[l+k-1]){k++;if(l+k>n){c++;break}}else{if(k>kmax)kmax=k;i++;if(i===l){c++;l+=kmax;if(l+1>n)break;i=0;kmax=1;k=1}else k=1}}return c}
function snnClone(){return{v:SNN.v.slice(),u:SNN.u.slice(),Is:SNN.Is.slice(),t:SNN.t}}
function snnRestore(c){SNN.v.set(c.v);SNN.u.set(c.u);SNN.Is.set(c.Is);SNN.t=c.t}
function snnPCI(){
 if(!SNN.ready)snnBuild();
 const keep=SNN.rng,rk=SNN.rec.slice(),bk=SNN.bins.slice(),ba=SNN.binAcc;
 snnRun(1200);
 const snap=snnClone(),P=snnParams(),R=SNN_REG.length,L=50,K=8;
 const run=(stim,seed)=>{snnRestore(snap);SNN.rng=snnRng(seed);const M=[];for(let b=0;b<L;b++){const cnt=new Array(R).fill(0);for(let k=0;k<10;k++){if(stim&&b===0&&k<4){for(let i=0;i<SNN.regSize[0];i++)SNN.Is[SNN.regStart[0]+i]+=18}snnStep(P,false,cnt)}M.push(cnt)}return M};
 const TS=[],TB=[];for(let k=0;k<K;k++){TB.push(run(false,100+k));TS.push(run(true,100+k))}
 let s='',ones=0,last=0;const reach=[];
 for(let r=0;r<R;r++){let hit=0;for(let b=0;b<L;b++){let ms=0,mb=0;for(let k=0;k<K;k++){ms+=TS[k][b][r];mb+=TB[k][b][r]}ms/=K;mb/=K;let vb=0;for(let k=0;k<K;k++){const d=TB[k][b][r]-mb;vb+=d*d}vb/=(K-1);const se=Math.sqrt(2*vb/K)+0.2;const x=Math.abs(ms-mb)>3*se?1:0;s+=x;ones+=x;if(x){hit++;if(b>last)last=b}}reach.push(hit)}
 snnRestore(snap);SNN.rng=keep;SNN.rec=rk;SNN.bins=bk;SNN.binAcc=ba;
 const n=s.length,regs=reach.filter((h,i)=>i!==0&&h>0).length;
 return{regions:regs,dur:(last+1)*10,p:ones/n,lz:snnLZ(s)/(n/Math.log2(n))};
}
function snnStateName(){if(!S.asleep)return '覚醒';const st=sleepStage(S.min-S.sleepStart);return st==='d'?'深い睡眠':st==='r'?'レム睡眠':'浅い睡眠'}
function snnTestPCI(){const q=snnPCI(),nm=snnStateName();S.sn.pci.unshift({m:S.min,s:nm,reg:q.regions,dur:q.dur,lz:+q.lz.toFixed(2)});if(S.sn.pci.length>30)S.sn.pci.length=30;return q}
EXT_TABS.push(['snn','脳シミュ']);
if(typeof document!=='undefined'&&document.createElement&&document.body){const d=document.createElement('div');d.id='tab_snn';d.className='tab';d.style.display='none';d.innerHTML='<div class="panel"><h2>スパイキング神経回路モデル（実験的・300ニューロン）</h2><canvas id="snnRaster" width="700" height="220"></canvas><div class="ctl" style="margin-top:8px"><button onclick="snnTestUI()">摂動テストを実行</button><button onclick="snnPauseUI()">一時停止／再開</button></div></div><div id="snnInfo"></div>';document.body.appendChild(d)}
function snnTestUI(){snnTestPCI();render()}
function snnPauseUI(){SNN.pause=!SNN.pause;render()}
function snnDraw(){const c=$('snnRaster');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;const W=700,H=220;x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 for(let r=0;r<SNN_REG.length;r++){const y0=SNN.regStart[r]/SNN.N*H,y1=(SNN.regStart[r]+SNN.regSize[r])/SNN.N*H;x.fillStyle=SNN_REG[r][3];x.globalAlpha=0.1;x.fillRect(0,y0,W,y1-y0);x.globalAlpha=1;x.font='10px sans-serif';x.fillText(SNN_REG[r][1],4,y0+10)}
 const t0=SNN.t-500;for(const sp of SNN.rec){const px=(sp[0]-t0)/500*W,py=sp[1]/SNN.N*H;x.fillStyle=SNN_REG[SNN.reg[sp[1]]][3];x.fillRect(px,py,2,1.6)}}
function snnInfo(){
 const m=snnMetrics(),pc=S.sn.pci,avg={};for(const p of pc){(avg[p.s]=avg[p.s]||[]).push(p)}
 const rates=SNN_REG.map(r=>hbar(r[1],SNN.rate[r[0]]*4,SNN.rate[r[0]].toFixed(1)+' Hz',r[3])).join('');
 const mt='<div class="cards">'+xcard('平均発火率',m.rate.toFixed(1)+' Hz','')+xcard('同期のばらつき(CV)',m.cv.toFixed(2),'大きいほど一斉発火的')+xcard('領域間の相関',m.fc.toFixed(2),'')+xcard('いまの状態',snnStateName(),SNN.pause?'停止中':'実行中')+'</div>';
 const tb=Object.keys(avg).map(k=>{const a=avg[k],f=q=>a.reduce((u,v)=>u+v[q],0)/a.length;return '<div class="li"><b>'+k+'</b>（'+a.length+'回）：応答の広がり '+f('reg').toFixed(1)+'領域／持続 '+Math.round(f('dur'))+' ms／複雑度 '+f('lz').toFixed(2)+'</div>'}).join('')||'<div class="sub">「摂動テストを実行」を押すと、感覚野を刺激した応答の広がり・持続・複雑度を測ります。睡眠状態を変えて比べてみてください。</div>';
 const note='<div class="li sub">これは約300個の簡易ニューロン（Izhikevichモデル）と手作りの領域間配線による実験モデルです。刺激への応答の複雑さ（PCIに似た指標）は、覚醒とレム睡眠で高く、深い睡眠で低くなるよう設計して確認していますが、意識の有無を判定するものではありません。実際の人間の脳は約860億個のニューロンからなります。</div>';
 setHTML('snnInfo',mt+'<div class="cols">'+xpanel('領域ごとの発火率',rates)+xpanel('摂動テストの結果（状態別平均）',tb+note)+'</div>');
}
extReg({name:'sn',defaults(){return{pci:[]}},
init(){if(typeof setInterval==='function'){setInterval(()=>{if(typeof EXT!=='undefined'&&EXT.tab==='snn'&&!SNN.pause)snnRun(50)},50)}},
render(){if(EXT.tab!=='snn')return;if(!SNN.ready)snnBuild();const nm=snnStateName();if(SNN.lastState&&nm!==SNN.lastState){snnTestPCI()}SNN.lastState=nm;snnDraw();snnInfo()}});
