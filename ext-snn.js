EXT_TABS.push(['snn','脳シミュ']);
if(typeof document!=='undefined'&&document.createElement&&document.body){const d=document.createElement('div');d.id='tab_snn';d.className='tab';d.style.display='none';d.innerHTML='<div class="panel"><h2>スパイキング神経回路モデル（実験的・300ニューロン）</h2><canvas id="snnRaster" width="700" height="220"></canvas><div class="ctl" style="margin-top:8px"><button onclick="snnTestUI()">摂動テストを実行</button><button onclick="snnPauseUI()">一時停止／再開</button></div></div><div id="snnInfo"></div>';document.body.appendChild(d)}
function snnTestUI(){snnTestPCI();render()}
function snnPauseUI(){SNN.pause=!SNN.pause;render()}
function snnDraw(){const c=$('snnRaster');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;const W=700,H=220;x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 for(let r=0;r<SNN_REG.length;r++){const y0=SNN.regStart[r]/SNN.N*H,y1=(SNN.regStart[r]+SNN.regSize[r])/SNN.N*H;x.fillStyle=SNN_REG[r][3];x.globalAlpha=0.1;x.fillRect(0,y0,W,y1-y0);x.globalAlpha=1;x.font='10px sans-serif';x.fillText(SNN_REG[r][1],4,y0+10)}
 const t0=SNN.t-500;for(const sp of SNN.rec){const px=(sp[0]-t0)/500*W,py=sp[1]/SNN.N*H;x.fillStyle=SNN_REG[SNN.reg[sp[1]]][3];x.fillRect(px,py,2,1.6)}}
function snnInfo(){
 const m=snnMetrics(),pc=snnPCIRecords().filter(p=>Number.isFinite(p.reg)&&Number.isFinite(p.dur)),avg={};for(const p of pc){(avg[p.s]=avg[p.s]||[]).push(p)}
 const rates=SNN_REG.map(r=>hbar(r[1],SNN.rate[r[0]]*4,SNN.rate[r[0]].toFixed(1)+' Hz',r[3])).join('');
 const mt='<div class="cards">'+xcard('平均発火率',m.rate.toFixed(1)+' Hz','')+xcard('同期のばらつき(CV)',m.cv.toFixed(2),'大きいほど一斉発火的')+xcard('領域間の相関',m.fc.toFixed(2),'')+xcard('いまの状態',snnStateName(),SNN.pause?'停止中':'実行中')+'</div>';
 const tb=Object.keys(avg).map(k=>{const a=avg[k],f=q=>a.reduce((u,v)=>u+v[q],0)/a.length;return '<div class="li"><b>'+k+'</b>（'+a.length+'回）：応答の広がり '+f('reg').toFixed(1)+'領域／持続 '+Math.round(f('dur'))+' ms／複雑度 '+f('lz').toFixed(2)+'</div>'}).join('')||'<div class="sub">「摂動テストを実行」を押すと、感覚野を刺激した応答の広がり・持続・複雑度を測ります。睡眠状態を変えて比べてみてください。</div>';
 const note='<div class="li sub">これは約300個の簡易ニューロン（Izhikevichモデル）と手作りの領域間配線による実験モデルです。刺激への応答の複雑さ（PCIに似た指標）は、覚醒とレム睡眠で高く、深い睡眠で低くなるよう設計して確認していますが、意識の有無を判定するものではありません。実際の人間の脳は約860億個のニューロンからなります。</div>';
 setHTML('snnInfo',mt+'<div class="cols">'+xpanel('領域ごとの発火率',rates)+xpanel('摂動テストの結果（状態別平均）',tb+note)+'</div>');
}
extReg({name:'sn',defaults(){return{pci:[]}},
init(){if(typeof setInterval==='function'){setInterval(()=>{if(typeof EXT!=='undefined'&&EXT.tab==='snn'&&!SNN.pause)snnRun(50)},50)}},
render(){if(EXT.tab!=='snn')return;if(!SNN.ready)snnBuild();const nm=snnStateName();if(SNN.lastState&&nm!==SNN.lastState){snnTestPCI()}SNN.lastState=nm;snnDraw();snnInfo()}});
