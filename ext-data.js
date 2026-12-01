const DT_RANGE={mood:[0,100,'気分','#4cc9f0'],focus:[0,100,'集中','#2a9d8f'],stress:[0,100,'ストレス','#e76f51'],fatigue:[0,100,'疲労','#f4a261'],gl:[50,200,'血糖','#ffd166'],core:[35.5,38.5,'体温','#ff7eb6'],hrv:[10,110,'HRV','#7bd88f'],imm:[0,100,'免疫','#c77dff'],wt:[45,95,'体重','#9b5de5'],sys:[90,150,'収縮期血圧','#cfe3f2']};
let DT_SEL={mood:1,focus:1,stress:1,fatigue:0,gl:0,core:0,hrv:0,imm:0,wt:0,sys:0};
function dtToggle(k){DT_SEL[k]=DT_SEL[k]?0:1;dtDraw();dtCtl()}
function dtDownload(name,text,mime){const b=new Blob([text],{type:mime}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},1500)}
function dtExportJSON(){dtDownload('mindbody_state.json',JSON.stringify(S),'application/json')}
function dtExportCSV(){const ks=Object.keys(DT_RANGE);let t='min,day,'+ks.join(',')+'\n';for(const p of S.dt.series)t+=Math.round(p.m)+','+(Math.floor(p.m/DAY)+1)+','+ks.map(k=>(+p[k]).toFixed(2)).join(',')+'\n';dtDownload('mindbody_series.csv',t,'text/csv')}
function dtCtl(){setHTML('dtCtl','<div class="ctl" style="margin-bottom:8px">'+Object.keys(DT_RANGE).map(k=>'<button class="'+(DT_SEL[k]?'on':'')+'" onclick="dtToggle(\''+k+'\')">'+DT_RANGE[k][2]+'</button>').join('')+'</div><div class="ctl" style="margin-bottom:8px"><button onclick="dtExportJSON()">状態をJSON保存</button><button onclick="dtExportCSV()">推移をCSV保存</button></div>')}
function dtDraw(){const c=$('dtChart');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;const W=700,H=240,hs=S.dt.series;x.clearRect(0,0,W,H);x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 x.strokeStyle='#22303d';x.lineWidth=1;for(let i=1;i<4;i++){x.beginPath();x.moveTo(0,i*H/4);x.lineTo(W,i*H/4);x.stroke()}
 if(hs.length<2){x.fillStyle='#8fa3b5';x.font='13px sans-serif';x.fillText('時間を進めると推移グラフ（最大7日）が表示されます',20,120);return}
 const t0=hs[0].m,t1=hs[hs.length-1].m,sp=Math.max(1,t1-t0);
 for(let d=Math.ceil(t0/DAY);d*DAY<=t1;d++){const px=(d*DAY-t0)/sp*W;x.strokeStyle='#2a3b4a';x.beginPath();x.moveTo(px,0);x.lineTo(px,H);x.stroke();x.fillStyle='#8fa3b5';x.font='10px sans-serif';x.fillText('Day'+(d+1),px+2,10)}
 for(const k in DT_RANGE){if(!DT_SEL[k])continue;const R=DT_RANGE[k];x.strokeStyle=R[3];x.lineWidth=1.6;x.beginPath();hs.forEach((p,i)=>{const px=(p.m-t0)/sp*W,py=H-clamp((p[k]-R[0])/(R[1]-R[0])*100)/100*(H-14)-7;if(i===0)x.moveTo(px,py);else x.lineTo(px,py)});x.stroke()}}
function dtReport(){const hs=S.dt.series;if(hs.length<4)return '<div class="li sub">データが溜まるとレポートが表示されます。</div>';const av=k=>hs.reduce((a,p)=>a+p[k],0)/hs.length,mn=k=>Math.min(...hs.map(p=>p[k])),mx=k=>Math.max(...hs.map(p=>p[k]));const sq=S.sleepHist.length?S.sleepHist.reduce((a,s)=>a+s.q,0)/S.sleepHist.length:null,st=S.sleepHist.length?S.sleepHist.reduce((a,s)=>a+s.tot,0)/S.sleepHist.length/60:null;
 const L=['期間 '+hs.length+' サンプル（約'+(hs.length/48).toFixed(1)+'日）','平均気分 '+av('mood').toFixed(0)+'（最低 '+mn('mood').toFixed(0)+'／最高 '+mx('mood').toFixed(0)+'）','平均集中力 '+av('focus').toFixed(0)+'／平均ストレス '+av('stress').toFixed(0),'血糖 '+mn('gl').toFixed(0)+'〜'+mx('gl').toFixed(0)+' mg/dL／体温 '+mn('core').toFixed(1)+'〜'+mx('core').toFixed(1)+' ℃','免疫 平均'+av('imm').toFixed(0)+'／体重 '+hs[0].wt.toFixed(1)+'→'+hs[hs.length-1].wt.toFixed(1)+' kg'];
 if(sq!==null)L.push('睡眠 平均'+st.toFixed(1)+'時間／質 '+sq.toFixed(0));
 const adv=[];if(av('stress')>55)adv.push('ストレスが高めです。休息・瞑想・会話を増やすと良さそうです。');if(sq!==null&&sq<70)adv.push('睡眠の質が低めです。夜のカフェインと就寝時刻を見直しましょう。');if(av('mood')<45)adv.push('気分が低い傾向です。日光浴・散歩・人との交流が有効です。');if(!adv.length)adv.push('大きな偏りは見られません。');
 return L.map(x=>'<div class="li">'+x+'</div>').join('')+'<div class="li" style="color:#9ff0c0">提案：'+adv.join(' ')+'</div>'}
extReg({name:'dt',defaults(){return{series:[]}},
step(dt){if(Math.floor(S.min/30)!==Math.floor((S.min-dt)/30)){const P=S.ph;S.dt.series.push({m:S.min,mood:S.mood,focus:S.focus,stress:S.stress,fatigue:S.fatigue,gl:P.gl,core:P.core,hrv:P.hrv,imm:P.immune,wt:P.fatMass+P.leanMass,sys:P.sys});if(S.dt.series.length>336)S.dt.series.shift()}},
render(){if(EXT.tab!=='data')return;dtCtl();dtDraw();setHTML('dtRep','<div class="panel"><h2>週間レポート</h2>'+dtReport()+'</div>')}});
