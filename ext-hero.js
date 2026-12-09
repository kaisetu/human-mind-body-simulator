/* 開いてすぐ身体と脳が見える上の欄（作業：Claude、2026-12-08 の大刷新）。
   ・ui-visuals.js が作る「全身の肉体」（#bodyFig）と「脳活動マップ」（#brain）のパネルを、この欄へ移して大きく見せる。
     描き方は変えない（肉体フィギュアの2案〈PR #38・#39〉のどちらを選んでも、そのまま上の欄に出る）。
   ・いまの状態（主な数値）、「なぜ？」（ext-causal.js の因果の内訳で強く効いているもの）、今日の目標（ext-quest.js）、
     最近の発見（ext-discover.js）と、止まっているときの「はじめる」ボタンを並べる。見た目は hero.css。 */
const HZ_HTML='<div class="hz-top"><div class="hz-head"><div class="hz-kicker">いまのあなた（体と脳は時間とともに影響しあう）</div><div id="hzState" class="hz-state"></div></div><div id="hzCta" class="hz-cta"></div></div>'+
 '<div class="hz-grid"><div id="hzBody" class="hz-slot"></div><div id="hzBrain" class="hz-slot"></div><div class="hz-side"><div id="hzChips" class="hz-chips"></div>'+
 '<div class="hz-box"><div class="hz-h">なぜ？ いま強く効いているつながり</div><div id="hzWhy"></div><button class="hz-link" onclick="uiTab(\'mind\')">内訳をくわしく（意識タブ）</button></div>'+
 '<div class="hz-box"><div class="hz-h">今日の目標</div><div id="hzQuest"></div><button class="hz-link" onclick="uiTab(\'goal\')">目標・チャレンジ・図鑑へ</button></div><div id="hzDisc"></div></div></div>';
function hzMove(cv,slot){const c=$(cv),s=$(slot);if(!c||!s||!c.closest)return;const p=c.closest('.panel');if(p&&p.parentNode!==s)s.appendChild(p)}
/* [名前, 値, 単位, 0 良い・1 注意・2 よくない] */
function hzChips(){
 const P=S.ph||{},L=(v,a,b)=>v>=b?2:v>=a?1:0,Lo=(v,a,b)=>v<=b?2:v<=a?1:0;
 const c=[['心拍',Math.round(S.hr),'拍/分',L(S.hr,100,120)],['血糖',Math.round(S.glucose),'mg/dL',S.glucose<70?2:S.glucose<80?1:0]];
 if(P.core)c.push(['体温',P.core.toFixed(1),'℃',P.core>=37.5?2:P.core>=37.1?1:0]);
 if(P.rr)c.push(['呼吸',Math.round(P.rr),'回/分',0]);
 c.push(['覚醒度',Math.round(S.arousal),'',Lo(S.arousal,30,15)],['睡眠圧',Math.round(S.sleepPressure),'',L(S.sleepPressure,70,90)],['集中',Math.round(S.focus),'',Lo(S.focus,40,25)],['気分',Math.round(S.mood),'',Lo(S.mood,40,25)],['ストレス',Math.round(S.stress),'',L(S.stress,60,80)],['水分',Math.round(S.hydration),'',Lo(S.hydration,35,20)]);
 return c.map(x=>'<div class="hz-chip '+['g','w','b'][x[3]]+'">'+x[0]+'<b>'+x[1]+'<small> '+x[2]+'</small></b></div>').join('');
}
function hzWhy(){
 if(typeof czTop!=='function')return '';
 const t=czTop(3);if(!t.length)return '<div class="hz-why sub">大きく効いているものはありません。</div>';
 return t.map(x=>'<div class="hz-why"><b>'+x.lab+'</b> → '+x.v+' <span class="'+(x.bad>0?'neg':'pos')+'">'+czFmt(x.d)+'</span></div>').join('');
}
function uiHeroGo(m){if(m===2&&!S.auto&&typeof uiAuto==='function')uiAuto();uiSpeed(m===2?2:1);META.seen++;metaSave()}
function hzCta(){
 if(S.speed===0){
  const intro=META.seen?'':'<div class="hz-intro">体・脳・心が時間とともに影響しあうシミュレーションです。時間を進めるか、自律モードで見守ってください。</div>';
  return intro+'<button class="hz-go" onclick="uiHeroGo(1)">▶ 時間を進める</button><button onclick="uiHeroGo(2)">自律モードで見守る</button>';
 }
 return '<span class="hz-run">▶ 進行中'+(S.auto?'（自律モード）':'')+'</span><button onclick="uiSpeed(0)">⏸ 止める</button>';
}
function hzState(){
 const st=S.asleep?'眠っている（'+({l:'浅い眠り',d:'深い眠り',r:'レム睡眠'}[sleepStage(S.min-S.sleepStart)]||'')+'）':(typeof emotion==='function'?emotion():'');
 return fmt(S.min)+'　'+st;
}
function hzRender(){
 hzMove('bodyFig','hzBody');hzMove('brain','hzBrain');
 setHTML('hzState',hzState());setHTML('hzCta',hzCta());setHTML('hzChips',hzChips());setHTML('hzWhy',hzWhy());
 setHTML('hzQuest',typeof qsMiniHTML==='function'?qsMiniHTML()||'<div class="sub">時間を進めると目標が出ます</div>':'');
 const e=typeof dcRecent==='function'?dcRecent():null,n=typeof dcCount==='function'?dcCount():0;
 setHTML('hzDisc',e?'<div class="hz-disc">最近の発見：<b>'+e.n+'</b>　'+e.t+'</div>':'<div class="hz-disc sub">からだと脳の発見図鑑 '+n+'/'+(typeof DC_LIST!=='undefined'?DC_LIST.length:0)+'　—　遊びながら体と脳の現象を見つけよう</div>');
}
extReg({name:'hz',
init(){
 const main=$('mainSim');if(!main||$('hero'))return;
 const sec=document.createElement('section');sec.id='hero';sec.innerHTML=HZ_HTML;main.insertBefore(sec,main.firstChild);
 hzMove('bodyFig','hzBody');hzMove('brain','hzBrain');
},
render(){if(EXT.tab==='sim'&&$('hero'))hzRender()}});
