/* 「目標・図鑑」タブと、開始画面の上の欄で使う目標の短い表示（作業：Claude、2026-12-08 の大刷新）。
   タブは「シミュレーション」のすぐ右に置く。チャレンジのボタンは uiQs、図鑑は ext-discover.js の dcPanelHTML。 */
EXT_TABS.splice(1,0,['goal','目標・図鑑']);
function qsIcon(st){return st===1?'✅':st===-1?'✖️':'⬜'}
function qsProg(m){
 if(m.st!==0)return '';const f=qsDef(m);
 if(f[2]==='work')return '（'+Math.max(0,Math.min(50,Math.round(qsWork()-S.qs.w0)))+'/50）';
 return f[2]==='keep'||f[2]==='nocaf'?'（守っています）':'';
}
function qsList(){const Q=S.qs;return Q&&Q.m.length?Q.m.map(m=>'<div class="qs-m s'+m.st+'">'+qsIcon(m.st)+' '+qsDef(m)[1]+qsProg(m)+'</div>').join(''):''}
function qsChLine(){
 const Q=S.qs;if(!Q||!Q.ch)return '';const C=Q.ch,def=qsChDef(C.id);
 return '<div class="qs-ch">チャレンジ「'+def.n+'」'+Math.min(def.days,dayNo()-C.d0+1)+'/'+def.days+'日目・見込み '+qsRank(qsScore(C))+'</div>';
}
function qsMiniHTML(){return qsList()+qsChLine()}
function uiQs(a,id){if(a==='start')qsStart(id);else if(a==='quit')qsQuit();render()}
function qsTabHTML(){
 const Q=S.qs;if(!Q)return '';
 const today=xpanel('今日の目標','<div class="li sub">目覚めてから次に目覚めるまでの目標です。1つ達成で 10pt、3つそろうとさらに 10pt と連続記録。</div>'+qsList()+'<div class="li sub">連続達成 '+Q.streak+' 日（最高 '+META.bestStreak+' 日）／合計 '+META.pts+' pt</div>');
 let ch;
 if(Q.ch){const C=Q.ch,def=qsChDef(C.id),s=Math.round(qsScore(C));
  ch='<div class="li"><b>'+def.n+'</b>（'+Math.min(def.days,dayNo()-C.d0+1)+'/'+def.days+'日目）：'+def.t+'</div><div class="li sub">いまの見込み '+s+' 点（ランク '+qsRank(s)+'）</div><button onclick="uiQs(\'quit\')">やめる</button>'}
 else ch=QS_CH.map(c=>{const b=META.best[c.id];return '<div class="qs-card"><b>'+c.n+'</b>（'+c.days+'日）<div class="sub">'+c.t+'</div><div class="sub">最高記録：'+(b?'ランク '+b.r+'（'+b.s+'点）':'まだありません')+'</div><button onclick="uiQs(\'start\',\''+c.id+'\')">今の状態から始める</button></div>'}).join('');
 const last=Q.last&&qsChDef(Q.last.id)?'<div class="li">前回の結果：'+qsChDef(Q.last.id).n+'　ランク <b>'+Q.last.r+'</b>（'+Q.last.s+'点）</div>':'';
 return '<div class="cols">'+today+xpanel('チャレンジ',last+'<div class="li sub">今の状態から数日間の目標に挑みます。最高記録はリセットしても残ります。</div>'+ch)+'</div>'+(typeof dcPanelHTML==='function'?dcPanelHTML():'');
}
extReg({name:'qsui',
init(){
 if(document.getElementById('tab_goal'))return;
 const d=document.createElement('div');d.id='tab_goal';d.className='tab';d.style.display='none';
 const ref=document.getElementById('tab_physio');if(ref&&ref.parentNode)ref.parentNode.insertBefore(d,ref);else document.body.appendChild(d);
},
render(){
 /* 止まったまま始めたときも、すぐ目標が見えるように（古いセーブにも） */
 if(S.qs&&!S.qs.m.length){qsNew(dayNo());S.qs.cd=dayNo()}
 if(EXT.tab==='goal')setHTML('tab_goal',qsTabHTML());
}});
