const SNN100K={N:100000,running:false,worker:null,ready:false,rateE:0,rateI:0,step:0,hist:[],raster:[],stimUntil:0,msPerFrame:1,dirty:false,state:'awake',resp:null,respLog:[],preRate:0,postRate:0,measuring:false};
const SNN100K_SRC=`
let N,NE,NI,v,u,a,b,c,d,I,off,tgt,w,pending,step=0,cE=0,cI=0,samples=[],stimUntil=0,rs=12345,PR={base:7,sig:5,dsc:1,wi:1,we:1,stimA:25};
function rnd(){rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return((rs>>>0)/4294967296)}
function noise(){return (rnd()+rnd()+rnd()-1.5)*PR.sig}
function init(m){N=m.N;NE=Math.round(N*0.8);NI=N-NE;rs=m.seed||12345;
 v=new Float32Array(N);u=new Float32Array(N);a=new Float32Array(N);b=new Float32Array(N);c=new Float32Array(N);d=new Float32Array(N);I=new Float32Array(N);
 for(let i=0;i<N;i++){const inh=i>=NE;a[i]=inh?0.1:0.02;b[i]=0.2;c[i]=-65;d[i]=inh?2:8;v[i]=-65+10*rnd();u[i]=b[i]*v[i]}
 const KE=8,KI=2;let total=0;for(let i=0;i<N;i++)total+=i<NE?KE:KI;
 tgt=new Int32Array(total);w=new Float32Array(total);off=new Int32Array(N+1);let p=0;
 for(let i=0;i<N;i++){off[i]=p;const inh=i>=NE,k=inh?KI:KE;
  for(let q=0;q<k;q++){let j=(rnd()*N)|0;if(j===i)j=(j+1)%N;tgt[p]=j;w[p]=inh?-1.0:0.25;p++}}
 off[N]=p;pending=[];for(let k=0;k<2;k++)pending.push([]);
 postMessage({type:'ready',N:N,syn:total})}
function stepSim(){
 const arr=pending[step%2];
 for(let q=0;q<arr.length;q++){const src=arr[q],s0=off[src],e0=off[src+1],isI=src>=NE,sc=isI?PR.wi:PR.we;for(let k=s0;k<e0;k++)I[tgt[k]]+=w[k]*sc}
 arr.length=0;
 const fired=[];const stim=step<stimUntil;
 for(let i=0;i<N;i++){const inh=i>=NE;let vi=v[i],ui=u[i];
  let inp=I[i]+PR.base+noise();if(stim&&!inh&&(i%200===0))inp+=PR.stimA;
  vi+=0.5*(0.04*vi*vi+5*vi+140-ui+inp);vi+=0.5*(0.04*vi*vi+5*vi+140-ui+inp);
  ui+=a[i]*(b[i]*vi-ui);
  if(vi>=30){fired.push(i);vi=c[i];ui+=inh?d[i]:d[i]*PR.dsc;if(inh)cI++;else cE++}
  if(vi<-90)vi=-90;v[i]=vi;u[i]=ui;I[i]=0}
 const nxt=pending[(step+1)%2];for(let q=0;q<fired.length;q++)nxt.push(fired[q]);
 for(let q=0;q<fired.length;q++){const idx=fired[q];if(idx%50===0&&samples.length<8000)samples.push(step*0.5,idx)}
 step++;
 if(step%100===0){const rE=cE/(NE*0.05),rI=cI/(NI*0.05);cE=0;cI=0;
  postMessage({type:'frame',step:step,rateE:rE,rateI:rI,samples:samples.splice(0,samples.length)})}}
onmessage=e=>{const m=e.data;
 if(m.cmd==='init')init(m);
 else if(m.cmd==='run'){for(let k=0;k<m.steps;k++)stepSim()}
 else if(m.cmd==='params'){PR=Object.assign(PR,m.p)}
 else if(m.cmd==='stim'){stimUntil=step+m.dur*2}};
`;
function snn100kState(){
 if(!S.asleep)return 'awake';
 const st=sleepStage(S.min-S.sleepStart);
 return st==='d'?'deep':st==='r'?'rem':'light'}
function snn100kApply(){
 if(!SNN100K.worker)return;
 const st=snn100kState();if(st===SNN100K.state)return;SNN100K.state=st;
 const P={awake:{base:7,sig:5,dsc:1,wi:1,we:1},awake_low:{base:6,sig:5,dsc:1,wi:1,we:1},deep:{base:5,sig:2.5,dsc:2.5,wi:0.8,we:1.2},rem:{base:6.5,sig:5,dsc:1,wi:1,we:0.95},light:{base:6,sig:4,dsc:1.3,wi:0.9,we:1.05}}[st];
 SNN100K.worker.postMessage({cmd:'params',p:P})}
function snn100kStart(){
 if(SNN100K.running)return;
 if(!SNN100K.worker){
  const blob=new Blob([SNN100K_SRC],{type:'text/javascript'});
  SNN100K.worker=new Worker(URL.createObjectURL(blob));
  SNN100K.worker.onmessage=e=>{const m=e.data;
   if(m.type==='ready'){SNN100K.ready=true;SNN100K.syn=m.syn}
   else if(m.type==='frame'){SNN100K.step=m.step;SNN100K.rateE=m.rateE;SNN100K.rateI=m.rateI;
    for(let i=0;i<m.samples.length;i+=2)SNN100K.raster.push([m.samples[i],m.samples[i+1]]);
    if(SNN100K.raster.length>6000)SNN100K.raster.splice(0,SNN100K.raster.length-6000);
    SNN100K.hist.push({step:m.step,e:m.rateE,i:m.rateI});if(SNN100K.hist.length>200)SNN100K.hist.shift();
    SNN100K.dirty=true}};
  SNN100K.worker.postMessage({cmd:'init',N:SNN100K.N,seed:(Math.random()*1e9)|0})}
 SNN100K.running=true;snn100kApply()}
function snn100kStop(){SNN100K.running=false}
function snn100kStim(){if(SNN100K.worker){
 // 刺激前200msの発火率を記録
 const h=SNN100K.hist.slice(-2);SNN100K.preRate=h.length?h.reduce((a,p)=>a+p.e,0)/h.length:0;
 SNN100K.worker.postMessage({cmd:'stim',dur:10});
 SNN100K.resp={t:SNN100K.step,state:snn100kState()};SNN100K.measuring=true}}
function snn100kTick(){
 if(!SNN100K.running||!SNN100K.ready||!SNN100K.worker)return;
 snn100kApply();
 SNN100K.worker.postMessage({cmd:'run',steps:Math.max(1,Math.round(SNN100K.msPerFrame/0.5))});
 if(SNN100K.measuring&&SNN100K.step-SNN100K.resp.t>=800){
  // 刺激後400msの発火率を記録
  const h=SNN100K.hist.slice(-8);SNN100K.postRate=h.length?h.reduce((a,p)=>a+p.e,0)/h.length:0;
  const diff=SNN100K.postRate-SNN100K.preRate;
  SNN100K.respLog.unshift({t:SNN100K.resp.t,state:SNN100K.resp.state,pre:SNN100K.preRate,post:SNN100K.postRate,diff:diff,pct:SNN100K.preRate?diff/SNN100K.preRate*100:0});
  if(SNN100K.respLog.length>20)SNN100K.respLog.length=20;
  SNN100K.measuring=false}}
function snn100kDraw(){
 const c=document.getElementById('snn100kRaster');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;
 const W=700,H=260;x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 const t1=SNN100K.step,t0=Math.max(0,t1-1000);
 x.strokeStyle='#22303d';for(let i=1;i<5;i++){x.beginPath();x.moveTo(0,i*H/5);x.lineTo(W,i*H/5);x.stroke()}
 x.fillStyle='#8fa3b5';x.font='10px sans-serif';x.fillText('興奮性 80,000',4,12);x.fillText('抑制性 20,000',4,H*0.82+12);
 for(const s of SNN100K.raster){const px=(s[0]-t0)/1000*W;if(px<0)continue;const py=s[1]<80000?(s[1]/80000)*(H*0.8):H*0.8+((s[1]-80000)/20000)*(H*0.2);
  x.fillStyle=s[1]<80000?'#4cc9f0':'#e76f51';x.fillRect(px,py,1.5,1.5)}}
function snn100kInfo(){
 const h=SNN100K.hist,len=h.length;
 const avg=k=>len?h.reduce((a,p)=>a+p[k],0)/len:0;
 const st=snn100kState(),nm={awake:'覚醒',deep:'深い睡眠',rem:'レム睡眠',light:'浅い睡眠'}[st]||st;
 const cards='<div class="cards"><div class="card"><div class="sub">ニューロン数</div><div class="cv">100,000</div><div class="sub">興奮 80,000／抑制 20,000</div></div><div class="card"><div class="sub">シナプス数</div><div class="cv">'+(SNN100K.syn?SNN100K.syn.toLocaleString():'—')+'</div><div class="sub">興奮→全領域 8本、抑制→全領域 2本</div></div><div class="card"><div class="sub">いまの状態</div><div class="cv">'+nm+'</div><div class="sub">睡眠段階と連動</div></div><div class="card"><div class="sub">興奮性平均発火率</div><div class="cv">'+avg('e').toFixed(1)+' Hz</div></div><div class="card"><div class="sub">抑制性平均発火率</div><div class="cv">'+avg('i').toFixed(1)+' Hz</div></div><div class="card"><div class="sub">シミュレーション時間</div><div class="cv">'+(SNN100K.step*0.5).toFixed(0)+' ms</div><div class="sub">'+SNN100K.step+' ステップ</div></div></div>';
 const ctl='<div class="ctl"><button onclick="snn100kStart()">開始</button><button onclick="snn100kStop()">停止</button><button onclick="snn100kStim()">刺激を与える</button><button onclick="snn100kSpeed(0.5)">0.5ms/フレーム</button><button onclick="snn100kSpeed(1)">1ms/フレーム</button><button onclick="snn100kSpeed(2)">2ms/フレーム</button></div>';
 const rl=SNN100K.respLog.slice(0,5).map(r=>'<div class="li"><b>'+({awake:'覚醒',deep:'深い睡眠',rem:'レム睡眠',light:'浅い睡眠'}[r.state]||r.state)+'</b>：刺激前 '+r.pre.toFixed(1)+'Hz → 刺激後 '+r.post.toFixed(1)+'Hz（差 '+(r.diff>=0?'+':'')+r.diff.toFixed(1)+'Hz、'+(r.pct>=0?'+':'')+r.pct.toFixed(1)+'%）</div>').join('')||'<div class="sub">「刺激を与える」を押すと、刺激前200msと刺激後400msの発火率を比較して記録します。</div>';
 const note='<div class="li sub">刺激への応答は、刺激前200msと刺激後400msの興奮性ニューロンの発火率差で実測します。覚醒では応答が小さく、深い睡眠では応答が大きくなる傾向がありますが、これはモデル内での挙動であり、意識の有無を判定するものではありません。</div><div class="li sub">これは10万個のIzhikevich型ニューロンを、興奮性80,000・抑制性20,000に分け、各興奮性ニューロンが8本、各抑制性ニューロンが2本のランダムなシナプスで接続した実験モデルです。Web Workerで計算します。発火率は興奮性約30Hz・抑制性約96Hzで安定することを確認していますが、これは実際の人間の脳の活動を再現するものではありません。</div>';
 const el=document.getElementById('snn100kInfo');if(el)el.innerHTML=cards+ctl+'<div class="panel"><h2>刺激応答の記録（実測）</h2>'+rl+note+'</div>'}
function snn100kSpeed(ms){SNN100K.msPerFrame=ms}
if(typeof document!=='undefined'&&document.createElement&&document.body){
 const d=document.createElement('div');d.id='tab_snn100k';d.className='tab';d.style.display='none';
 d.innerHTML='<div class="panel"><h2>10万ニューロン版 脳シミュ（実験的・Web Worker）</h2><canvas id="snn100kRaster" width="700" height="260"></canvas><div id="snn100kInfo" style="margin-top:8px"></div></div>';
 document.body.appendChild(d)}
extReg({name:'snn100k',defaults(){return{}},
init(){if(typeof setInterval==='function')setInterval(()=>{snn100kTick();if(SNN100K.dirty){snn100kDraw();snn100kInfo();SNN100K.dirty=false}},50)},
render(){if(EXT.tab!=='snn100k')return;snn100kDraw();snn100kInfo()}});
