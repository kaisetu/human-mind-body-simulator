const BI={};
function inten(k,v){BI[k]=(BI[k]===undefined?v:BI[k]+(v-BI[k])*0.25);return BI[k]}
function regionLevels(){
 const L={};
 const recentTalk=S.mem[0]&&S.mem[0].a==='talk'&&S.min-S.mem[0].m<60;
 if(S.asleep){
  const st=sleepStage(S.min-S.sleepStart);
  if(st==='l')Object.assign(L,{pfc:.15,motor:.05,par:.12,occ:.15,tem:.3,amy:.15,hip:.5,thal:.3,rew:.2,cer:.1,stem:.3});
  else if(st==='d')Object.assign(L,{pfc:.08,motor:.03,par:.06,occ:.05,tem:.15,amy:.08,hip:.85,thal:.15,rew:.1,cer:.05,stem:.25});
  else Object.assign(L,{pfc:.35,motor:.1,par:.3,occ:.85,tem:.6,amy:.6,hip:.75,thal:.6,rew:.45,cer:.1,stem:.4});
 }else{
  Object.assign(L,{pfc:.1+S.focus/100*.85,motor:.2+S.exBoost/80+(S.curAct==='work'&&S.min<S.busyUntil?.2:0),par:.1+S.focus/100*.6,occ:.35,tem:.3+(recentTalk?.45:0),amy:clamp((S.anxiety*.6+S.stress*.4))/100,hip:.35+(S.curAct==='journal'?.3:0),thal:S.arousal/100,rew:S.dopamine/100,cer:.25+S.exBoost/90,stem:clamp((S.hr-45)/70,0,1)});
 }
 if(typeof rgAdjust==='function')rgAdjust(L); /* 帯状回・扁桃体の調節・脳シミュの発火率（ext-regions.js） */
 for(const k in L)L[k]=inten(k,clamp(L[k],0,1.2));
 return L;
}
function drawBrain(){
 const c=$('brain');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;
 const W=600,H=260;x.clearRect(0,0,W,H);
 const L=regionLevels();
 x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 x.strokeStyle='#3b5368';x.lineWidth=2;x.fillStyle='#16222d';
 x.beginPath();x.ellipse(290,115,215,98,0,0,Math.PI*2);x.fill();x.stroke();
 x.beginPath();x.ellipse(440,200,62,30,0,0,Math.PI*2);x.fill();x.stroke();
 x.beginPath();x.moveTo(340,205);x.lineTo(372,205);x.lineTo(380,252);x.lineTo(348,252);x.closePath();x.fill();x.stroke();
 const R=[['pfc',150,100,52,'#4cc9f0','前頭前野'],['motor',255,55,36,'#7bd88f','運動野'],['par',355,60,40,'#ffd166','頭頂葉'],['occ',470,110,42,'#c77dff','後頭葉'],['tem',300,160,38,'#4895ef','側頭葉'],['amy',262,128,22,'#e76f51','扁桃体'],['hip',325,138,22,'#9b5de5','海馬'],['thal',293,105,20,'#ffd166','視床'],['acc',205,76,19,'#f9c74f','帯状回'],['rew',235,112,22,'#2a9d8f','報酬系'],['cer',440,200,34,'#f4a261','小脳'],['stem',362,232,18,'#ff7eb6','脳幹']];
 for(const r of R){
  const v=clamp(L[r[0]]||0,0,1.2),g=x.createRadialGradient(r[1],r[2],1,r[1],r[2],r[3]);
  const a=Math.min(0.95,0.1+v*0.8);
  g.addColorStop(0,r[4]);g.addColorStop(1,'rgba(0,0,0,0)');
  x.globalAlpha=a;x.fillStyle=g;x.beginPath();x.arc(r[1],r[2],r[3],0,Math.PI*2);x.fill();x.globalAlpha=1;
  x.fillStyle='#cfe3f2';x.font='11px sans-serif';x.fillText(r[5],r[1]-r[5].length*5.5,r[2]+r[3]*0.2+4);
 }
 x.fillStyle='#8fa3b5';x.font='11px sans-serif';x.fillText('前',20,20);x.fillText('後',565,20);
}
function drawEEG(t){
 const c=$('eeg');if(!c||!c.getContext||!S)return;const x=c.getContext('2d');if(!x)return;
 const W=600,H=90;x.clearRect(0,0,W,H);x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 let bands;
 if(S.asleep){const st=sleepStage(S.min-S.sleepStart);bands=st==='d'?[[2,1.0]]:st==='l'?[[6,0.5],[13,0.25]]:[[6,0.3],[18,0.3],[9,0.15]]}
 else if(S.arousal<35||S.sleepPressure>75)bands=[[6,0.4],[10,0.4]];
 else if(S.focus>55)bands=[[20,0.35],[10,0.25],[30,0.1]];
 else bands=[[10,0.6],[18,0.15]];
 x.strokeStyle='#4cc9f0';x.lineWidth=1.5;x.beginPath();
 for(let i=0;i<=W;i+=2){const tt=t/1000+i/120;let y=0;for(const b of bands)y+=Math.sin(tt*b[0]*0.35*Math.PI*2/(b[0]>12?6:2.5)+b[0])*b[1];y=y*H*0.4+H/2+(Math.sin(tt*37)*2);if(i===0)x.moveTo(i,y);else x.lineTo(i,y)}
 x.stroke();x.fillStyle='#8fa3b5';x.font='11px sans-serif';
 x.fillText('脳波イメージ（'+(S.asleep?({l:'浅い眠り θ/紡錘波',d:'深い眠り δ波',r:'レム睡眠'}[sleepStage(S.min-S.sleepStart)]):(S.focus>55&&S.arousal>=35?'集中 β波':S.arousal<35?'まどろみ θ/α波':'安静 α波'))+'）',8,14);
}
function drawChart(){
 const c=$('chart');if(!c||!c.getContext)return;const x=c.getContext('2d');if(!x)return;
 const W=600,H=170;x.clearRect(0,0,W,H);x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 x.strokeStyle='#22303d';x.lineWidth=1;for(let i=1;i<4;i++){x.beginPath();x.moveTo(0,i*H/4);x.lineTo(W,i*H/4);x.stroke()}
 const ser=[['mood','#4cc9f0','気分'],['focus','#2a9d8f','集中'],['fatigue','#f4a261','疲労'],['sp','#9b5de5','睡眠圧'],['stress','#e76f51','ストレス']];
 const hs=S.hist;if(hs.length<2){x.fillStyle='#8fa3b5';x.font='12px sans-serif';x.fillText('時間を進めるとグラフが表示されます',20,90);return}
 ser.forEach((s,si)=>{x.strokeStyle=s[1];x.lineWidth=1.6;x.beginPath();hs.forEach((p,i)=>{const px=i/95*W,py=H-clamp(p[s[0]])/100*(H-10)-5;if(i===0)x.moveTo(px,py);else x.lineTo(px,py)});x.stroke();x.fillStyle=s[1];x.font='11px sans-serif';x.fillText(s[2],8+si*60,H-4)});
}
function loop(){
 if(S.speed>0)advance(SPEEDS[S.speed]*0.25,true);
 render();
}
function init(){
 if(!load()){reset()}
 S.speed=0;
 render();
 setInterval(loop,250);
 setInterval(()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(S))}catch(e){}},30000);
 if(typeof requestAnimationFrame==='function'){const f=t=>{drawEEG(t);requestAnimationFrame(f)};requestAnimationFrame(f)}
}
init();
/* ==== 全身の肉体フィギュア（開始画面の左列先頭に表示） ====
   使い方: この内容を ui-visuals.js の末尾にそのまま追加し、
   ui.js の render() 内の `drawBrain();drawChart();` を
   `drawBrain();drawChart();drawBody();` に変える。
   index.html は変更しない（パネルはJSで #colA の先頭に差し込む）。
   確認済み（2026-12-04 15:57 JST）: ui.js / ui-visuals.js は open PR #7〜#14 のどれも触っていない。
   ui-visuals.js 現行 5,133B + 本追加 約2.6KB = 約7.8KB（上限10,240B内）。ui.js は1行追加のみ。 */
(function(){
 var col=document.getElementById('colA');
 if(!col||document.getElementById('bodyFig'))return;
 var d=document.createElement('div');d.className='panel';
 d.innerHTML='<h2>全身の肉体</h2><canvas id="bodyFig" width="600" height="320"></canvas><div class="li sub">部位の色は今の状態の目安です（数値は模擬値）。頭=眠気・集中、胸=心拍・ストレス、腹=空腹・水分、腕と脚=疲労・体力、輪郭=痛み。</div>';
 col.insertBefore(d,col.firstChild);
})();
function drawBody(){
 var c=$('bodyFig');if(!c||!c.getContext||!S)return;var x=c.getContext('2d');if(!x)return;
 var W=600,H=320;x.clearRect(0,0,W,H);x.fillStyle='#0e161e';x.fillRect(0,0,W,H);
 var cx=215;
 var pain=clamp(((S.ph&&S.ph.pain)||0)/100,0,1);
 var slp=clamp(S.sleepPressure/100,0,1),foc=clamp(S.focus/100,0,1);
 var hrN=clamp((S.hr-45)/70,0,1),str=clamp(S.stress/100,0,1);
 var hun=clamp(S.hunger/100,0,1),hyd=clamp((S.hydration==null?60:S.hydration)/100,0,1);
 var fat=clamp(S.fatigue/100,0,1),sta=clamp(S.stamina/100,0,1);
 function glow(px,py,r,col,a){var g=x.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=Math.min(.95,a);x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();x.globalAlpha=1;}
 var skin=x.createLinearGradient(cx-60,0,cx+60,0);skin.addColorStop(0,'#e9b58c');skin.addColorStop(.5,'#dfa67a');skin.addColorStop(1,'#c98d60');
 var sh='rgba(122,66,32,.4)';x.fillStyle=skin;x.strokeStyle=pain>.35?'#e76f51':'#8a5a38';x.lineWidth=1.5+Math.round(pain*2);
 x.beginPath();x.ellipse(cx,52,26,30,0,0,Math.PI*2);x.fill();x.stroke();
 x.fillStyle='#2b2018';x.beginPath();x.ellipse(cx,44,27,16,0,Math.PI,0);x.fill();
 x.beginPath();x.moveTo(cx-12,80);x.lineTo(cx+12,80);x.lineTo(cx+10,96);x.lineTo(cx-10,96);x.closePath();x.fillStyle=skin;x.fill();
 x.beginPath();x.moveTo(cx-52,94);x.bezierCurveTo(cx-58,120,cx-36,138,cx-34,158);x.lineTo(cx-40,192);x.lineTo(cx+40,192);x.lineTo(cx+34,158);x.bezierCurveTo(cx+36,138,cx+58,120,cx+52,94);x.bezierCurveTo(cx+30,84,cx-30,84,cx-52,94);x.closePath();x.fill();x.stroke();
 function tap(px,py,qx,qy,ex,ey,w){x.beginPath();x.moveTo(px-w/2,py);x.quadraticCurveTo(qx,qy,ex,ey);x.lineTo(ex+w*.7,ey+4);x.quadraticCurveTo(qx+w*.8,qy+8,px+w/2,py+4);x.closePath();x.fill();x.stroke();}
 tap(cx-54,96,cx-76,140,cx-82,186,13);tap(cx+54,96,cx+76,140,cx+82,186,13);
 tap(cx-24,194,cx-30,250,cx-28,296,19);tap(cx+24,194,cx+30,250,cx+28,296,19);
 x.fillStyle=skin;x.beginPath();x.ellipse(cx-28,302,15,5,0,0,Math.PI*2);x.fill();x.stroke();x.beginPath();x.ellipse(cx+28,302,15,5,0,0,Math.PI*2);x.fill();x.stroke();
 x.strokeStyle=sh;x.lineWidth=1;
 x.beginPath();x.moveTo(cx-14,48);x.quadraticCurveTo(cx,52,cx+14,48);x.stroke();
 x.beginPath();x.moveTo(cx-20,112);x.quadraticCurveTo(cx,120,cx+20,112);x.stroke();
 x.beginPath();x.moveTo(cx-16,128);x.quadraticCurveTo(cx,136,cx+16,128);x.stroke();
 x.beginPath();x.moveTo(cx,140);x.lineTo(cx,178);x.stroke();
 x.beginPath();x.arc(cx,168,3,0,Math.PI*2);x.stroke();
 x.beginPath();x.moveTo(cx-24,240);x.quadraticCurveTo(cx-26,244,cx-24,248);x.stroke();x.beginPath();x.moveTo(cx+24,240);x.quadraticCurveTo(cx+26,244,cx+24,248);x.stroke();
 glow(cx,54,44,'#9b5de5',.15+slp*.75);
 glow(cx,54,30,'#4cc9f0',foc*.35);
 glow(cx-15,122,26,'#e63946',.25+hrN*.7);
 glow(cx,142,62,'#f4a261',str*.3);
 glow(cx+13,163,24,'#ffd166',hun*.55);
 glow(cx+13,163,30,'#4895ef',(1-hyd)*.4);
 glow(cx-78,150,26,'#e76f51',fat*.5);glow(cx+78,150,26,'#e76f51',fat*.5);
 glow(cx-32,250,30,'#7bd88f',sta*.3);glow(cx+32,250,30,'#7bd88f',sta*.3);
 var pulse=1+Math.sin(Date.now()/(300/Math.max(.3,hrN+.3)))*.15;
 x.fillStyle='#ff5d73';x.beginPath();x.arc(cx-15,122,7*pulse,0,Math.PI*2);x.fill();
 if(S.asleep){x.fillStyle='#9b5de5';x.font='bold 20px sans-serif';x.fillText('Zzz',cx+38,40);}
 x.font='12px sans-serif';
 var rows=[['頭部','眠気 '+Math.round(S.sleepPressure)+' / 集中 '+Math.round(S.focus)],['心臓','心拍 約'+Math.round(S.hr)+' / ストレス '+Math.round(S.stress)],['腹部','空腹 '+Math.round(S.hunger)+' / 水分 '+Math.round(S.hydration==null?60:S.hydration)],['腕・脚','疲労 '+Math.round(S.fatigue)+' / 体力 '+Math.round(S.stamina)],['全身','痛み '+Math.round((S.ph&&S.ph.pain)||0)+' / 健康 '+Math.round(S.health)]];
 for(var i=0;i<rows.length;i++){x.fillStyle='#8fa3b5';x.fillText(rows[i][0],400,86+i*34);x.fillStyle='#cfe3f2';x.fillText(rows[i][1],400,102+i*34);}
}

