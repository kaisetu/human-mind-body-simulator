const CACHE={};
function setHTML(id,h){if(CACHE[id]!==h){CACHE[id]=h;const e=$(id);if(e)e.innerHTML=h}}
function bar(l,v,bad,txt){
 const p=clamp(v);const col=bad?(p>75?'#e76f51':p>50?'#f4a261':'#4cc9f0'):(p<25?'#e76f51':p<45?'#f4a261':'#4cc9f0');
 return '<div class="row"><span>'+l+'</span><span>'+(txt!==undefined?txt:Math.round(v))+'</span></div><div class="bar"><i style="width:'+p+'%;background:'+col+'"></i></div>';
}
function hbar(l,v,txt,col){const p=clamp(v);return '<div class="row"><span>'+l+'</span><span>'+(txt!==undefined?txt:Math.round(v))+'</span></div><div class="bar"><i style="width:'+p+'%;background:'+col+'"></i></div>'}
function hh(m){const mm=Math.floor(m%DAY);return String(Math.floor(mm/60)).padStart(2,'0')+':'+String(mm%60).padStart(2,'0')}
let actKey='',traitKey='';
function renderActions(){
 let ids=[];
 if(S.asleep){ids=['wake','skipwake']}
 else{ids=MANUAL_ORDER.filter(id=>ACT[id].ok())}
 const npcs=Object.keys(NPC_DEF).map(k=>npcAvail(k)&&!S.asleep?k:'');
 const key=ids.join(',')+'|'+npcs.join(',');
 if(key===actKey)return;actKey=key;
 let h='';
 if(S.asleep){
  h+='<div class="grid"><button onclick="uiWake()">起きる</button><button onclick="uiSkipWake()">自然に目覚めるまで進める</button></div>';
 }else{
  h+='<div class="grid">'+ids.map(id=>'<button onclick="uiAct(\''+id+'\')">'+ACT[id].n+'<br><span class="sub">'+(ACT[id].dur?ACT[id].dur+'分':'')+'</span></button>').join('')+'</div>';
 }
 h+='<div class="ctl" style="margin-top:8px"><button onclick="uiSkip(30)">+30分</button><button onclick="uiSkip(120)">+2時間</button><button onclick="uiSkip(480)">+8時間</button></div>';
 setHTML('actions',h);
 let n='';
 for(const k of Object.keys(NPC_DEF)){
  const d=NPC_DEF[k],av=npcAvail(k)&&!S.asleep;
  n+='<div class="npc"><b>'+d.name+'</b><span class="sub">'+d.role+'</span><span class="pill" id="npc_'+k+'"></span>'+(av?Object.keys(STYLES).map(s=>'<button style="padding:5px 8px;font-size:12px" onclick="uiTalk(\''+k+'\',\''+s+'\')">'+STYLES[s]+'</button>').join(''):'<span class="sub">（今は不在）</span>')+'</div>';
 }
 setHTML('npcPanel',n);
}
function renderTraits(){
 if(traitKey==='done')return;traitKey='done';
 const T=[['impulsive','衝動性'],['sociable','社交性'],['diligent','勤勉さ']];
 setHTML('traits',T.map(t=>'<div class="row"><span>'+t[1]+'</span><span id="tv_'+t[0]+'"></span></div><input type="range" min="0" max="100" value="'+Math.round(S.traits[t[0]]*100)+'" oninput="uiTrait(\''+t[0]+'\',this.value)">').join(''));
}
function renderNpcPills(){for(const k of Object.keys(NPC_DEF)){const e=$('npc_'+k);if(e)e.textContent='親密 '+Math.round(S.npc[k].aff)+' / 信頼 '+Math.round(S.npc[k].trust)}for(const k of Object.keys(S.traits)){const e=$('tv_'+k);if(e)e.textContent=Math.round(S.traits[k]*100)}}
function render(){
 $('clock').textContent=fmt(S.min)+(S.asleep?' 💤':'')+(weekend()?' 休日':'');
 $('emo').textContent=emotion();
 const busy=S.min<S.busyUntil&&!S.asleep?'行動中: '+(ACT_JP[S.curAct]||'')+'（〜'+hh(S.busyUntil)+'）':(S.asleep?'睡眠: '+({l:'浅い眠り',d:'深い眠り',r:'レム睡眠'}[sleepStage(S.min-S.sleepStart)]):'待機中');
 $('busy').textContent=busy+(S.speed===0&&S.auto?' ／ ▶で時間を進めると自律行動します':'');
 setHTML('bodyBars',bar('体力',S.stamina,false)+bar('健康',S.health,false)+bar('空腹',S.hunger,true)+bar('水分',S.hydration,false)+bar('疲労',S.fatigue,true)+bar('睡眠圧',S.sleepPressure,true)+bar('ストレス',S.stress,true)+'<div class="row"><span>資金</span><span>¥'+Math.round(S.money).toLocaleString()+'</span></div>');
 setHTML('hormBars',hbar('コルチゾール',S.cortisol,undefined,'#f4a261')+hbar('メラトニン',S.melatonin,undefined,'#9b5de5')+hbar('アドレナリン',S.adrenaline,undefined,'#e76f51')+hbar('ドーパミン',S.dopamine,undefined,'#2a9d8f')+hbar('セロトニン',S.serotonin,undefined,'#4cc9f0')+hbar('血糖',(S.glucose-50)/1.3,Math.round(S.glucose)+' mg/dL','#ffd166')+hbar('心拍',(S.hr-45)/1.2,Math.round(S.hr)+' bpm','#ff7eb6')+hbar('カフェイン',S.caffeine/3,Math.round(S.caffeine)+' mg','#c9a227'));
 setHTML('mindBars',bar('気分',S.mood,false)+bar('集中力',S.focus,false)+bar('動機',S.motivation,false)+bar('不安',S.anxiety,true)+bar('覚醒度',S.arousal,false)+bar('孤独感',loneliness(),true));
 const d=diagList();
 setHTML('diag',d.length?d.map(x=>'<div style="font-size:12px;margin:5px 0">• '+x+'</div>').join(''):'<div style="font-size:12px;color:#2a9d8f">大きなリスクは検出されていません。</div>');
 setHTML('goals',bar('仕事の進捗',S.work,false,Math.round(S.work)+'/100')+'<div class="sub" style="font-size:12px">達成した区切り: '+S.goalsDone+'　倒れた回数: '+S.collapses+'　難易度: '+({easy:'易',normal:'普通',hard:'難'}[S.diff])+'</div>');
 setHTML('achList',ACHS.map(a=>'<span class="ach'+(S.ach[a.id]?' got':'')+'" title="'+a.t+'">'+(S.ach[a.id]?'★ ':'')+a.t+'</span>').join(''));
 setHTML('daysList',S.days.slice(0,7).map(x=>'<div style="font-size:12px;margin:3px 0">Day '+x.d+'：気分 '+x.mood+' ／ 睡眠の質 '+(x.sq===null?'-':x.sq)+' ／ ¥'+x.money.toLocaleString()+'</div>').join('')||'<div class="sub" style="font-size:12px">日が変わるとここに記録されます</div>');
 setHTML('log',S.log.slice(0,70).map(l=>'<div class="'+l.c+'"><span class="sub">'+hh(l.m)+'</span> '+l.t+'</div>').join(''));
 setHTML('memList',S.mem.slice(0,12).map(m=>'<div style="border-color:'+(m.v>0.15?'#2a9d8f':m.v<-0.15?'#e76f51':'#4a5a6a')+'"><span class="sub">'+fmt(m.m)+'</span> '+(m.v>0.15?'＋':m.v<-0.15?'－':'・')+' '+m.t+'</div>').join('')||'<div class="sub">まだ記憶はありません</div>');
 setHTML('sleepList',S.sleepHist.slice(0,7).map(s=>'<div style="font-size:12px;margin:3px 0">'+fmt(s.m)+' 起床：'+(s.tot/60).toFixed(1)+'h（深 '+(s.d/60).toFixed(1)+' / REM '+(s.r/60).toFixed(1)+'）質 <b>'+s.q+'</b></div>').join('')||'<div class="sub" style="font-size:12px">睡眠記録はまだありません</div>');
 renderActions();renderTraits();renderNpcPills();
 for(let i=0;i<4;i++){const b=$('sp'+i);if(b)b.className=S.speed===i?'on':''}
 for(const k of ['easy','normal','hard']){const b=$('df_'+k);if(b)b.className=S.diff===k?'on':''}
 const ab=$('autoBtn');if(ab){ab.className=S.auto?'on':'';ab.textContent='自律モード '+(S.auto?'ON':'OFF')}
 drawBrain();drawChart();
}
function uiAct(id){doAction(id,false);render()}
function uiTalk(k,s){talk(k,s,false);render()}
function uiSkip(m){advance(m,false);render()}
function uiWake(){if(S.asleep)wake(true);render()}
function uiSkipWake(){let c=0;while(S.asleep&&c<200){advance(5,false);c++}render()}
function uiSpeed(i){S.speed=i;render()}
function uiDiff(k){S.diff=k;lg('sys','難易度を「'+({easy:'易',normal:'普通',hard:'難'}[k])+'」にしました。');render()}
function uiTrait(k,v){S.traits[k]=clamp(+v/100,0,1);renderNpcPills()}
function uiAuto(){S.auto=!S.auto;lg('sys','自律モードを'+(S.auto?'ON':'OFF')+'にしました。'+(S.auto?'キャラクターが自分で行動を選びます。':''));render()}
function uiSave(){save();render()}
function uiLoad(){if(load()){lg('sys','ロードしました。')}else{lg('warn','セーブデータがありません。')}actKey='';traitKey='';render()}
function uiReset(){if(typeof confirm==='function'&&!confirm('最初からやり直しますか？（難易度と性格は引き継ぎます）'))return;reset();actKey='';traitKey='';render()}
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
 const R=[['pfc',150,100,52,'#4cc9f0','前頭前野'],['motor',255,55,36,'#7bd88f','運動野'],['par',355,60,40,'#ffd166','頭頂葉'],['occ',470,110,42,'#c77dff','後頭葉'],['tem',300,160,38,'#4895ef','側頭葉'],['amy',262,128,22,'#e76f51','扁桃体'],['hip',325,138,22,'#9b5de5','海馬'],['thal',293,105,20,'#ffd166','視床'],['rew',235,112,22,'#2a9d8f','報酬系'],['cer',440,200,34,'#f4a261','小脳'],['stem',362,232,18,'#ff7eb6','脳幹']];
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
