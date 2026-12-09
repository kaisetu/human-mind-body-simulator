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
 setHTML('sleepList',S.sleepHist.slice(0,7).map(s=>'<div style="font-size:12px;margin:3px 0">'+fmt(s.m)+' 起床：'+(s.tot/60).toFixed(1)+'h（深 '+(s.d/60).toFixed(1)+' / REM '+(s.r/60).toFixed(1)+'）質 <b>'+s.q+'</b>'+(s.e?' 効率 '+s.e+'%':'')+'</div>').join('')||'<div class="sub" style="font-size:12px">睡眠記録はまだありません</div>');
 renderActions();renderTraits();renderNpcPills();
 for(let i=0;i<4;i++){const b=$('sp'+i);if(b)b.className=S.speed===i?'on':''}
 for(const k of ['easy','normal','hard']){const b=$('df_'+k);if(b)b.className=S.diff===k?'on':''}
 const ab=$('autoBtn');if(ab){ab.className=S.auto?'on':'';ab.textContent='自律モード '+(S.auto?'ON':'OFF')}
 drawBrain();drawChart();drawBody();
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