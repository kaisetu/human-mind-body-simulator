/* リレーの表示。既存の時間・注意・行動のモデルから読み取る。 */
const renderBrainRelay=(()=>{
 // index.html の上限内で既存の読み込み区画を保つ。CSSも同じフォルダから読む。
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='relay.css?v=4';document.head.appendChild(css);
 const R=BrainRelay;
 const tips={
  walk:'体力を温存',exercise:'水分を多く消費',read:'短く、気分転換',
  work:'注意が成果に影響',meditate:'緊張を和らげる',rest:'体力を補う',water:'水分を補う'
 };
 const names=['動く','集中する','整える'];
 function mount(){
  const el=document.createElement('section');
  el.id='journey';el.setAttribute('aria-labelledby','jr-title');
  el.innerHTML='<div class="jr-panel"><div class="jr-top"><h2 id="jr-title">脳と体のリレー</h2>'+
   '<b id="jr-time"></b></div><div id="jr-signal"></div><div id="jr-stats"></div>'+
   '<p id="jr-goal"></p></div><div class="jr-play"><div id="jr-track"></div>'+
   '<div id="jr-hint"></div><div id="jr-actions"></div>'+
   '<div id="jr-feedback" role="status"></div><div id="jr-journal"></div>'+
   '<div id="jr-notice" role="status"></div><div id="jr-pick"></div><div id="jr-record"></div></div>'+
   '<div id="jr-guide"><details id="jr-paths"><summary id="jr-count"></summary>'+
   '<p>目標のコースをタップ。もう一度押すと解除。途中の休憩や水分補給も制限時間に含みます。完走時に自己記録をこのブラウザに保存し、リセット後も残します。体の状態は「セーブ」で保存。</p>'+
   '<div id="jr-list"></div></details><div id="jr-jumps"><a href="#hero">全身と脳を見る</a>'+
   '<a href="#actions">自由に行動する</a></div></div>';
  el.addEventListener('click',e=>{
   const c=e.target.closest('button[data-course]');
   if(c&&!c.disabled)return RelayBook.select(+c.dataset.course);
   const b=e.target.closest('button[data-cmd]');
   if(b&&!b.disabled)R.handle(b.dataset.cmd);
  });
  $('mainSim').prepend(el);
 }
 const num=value=>Number.isFinite(value)?value:0;
 const medal=n=>'★'.repeat(clamp(n,0,3))+'☆'.repeat(clamp(3-n,0,3));
 const button=(id,s,css='')=>'<button type="button" data-cmd="'+id+'" class="'+css+'">'+s+'</button>';
 function signal(){
  return '<button onclick="uiTab(\'mind\')" title="意識タブの注意・作業記憶を見る">注意効率 ›<b>'+
   Math.round(attentionWorkFactor()*100)+'<small>%</small></b></button>'+
   '<svg viewBox="0 0 166 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
   '<g stroke="#67dfdd" stroke-width="1.6"><path fill="#143d4b" d="M21 9Q37 2 46 15Q59 16 58 26Q67 38 54 46Q52 54 42 52L43 58L36 58L29 44Q19 47 15 39Q1 39 4 27Q2 17 15 16Q15 11 21 9Z"/>'+
   '<path d="M14 37Q10 29 18 27L29 27L37 16L47 16M30 44L30 27L20 16M25 38L39 37L48 27L56 27M42 52L36 45L48 42"/>'+
   '<path d="M57 32H67L72 25L80 48L88 12L93 32H109" stroke="#80cfe3"/></g>'+
   '<path stroke="#ffa69d" stroke-width="2" fill="#502c3e" d="M133 54Q108 35 108 24C108 8 127 8 133 21C139 8 158 8 158 24Q158 35 133 54Z"/>'+
   '<path stroke="#ffbca2" stroke-width="1.8" d="M118 32H127L131 26L135 39L139 32H148"/>'+
   '<g fill="#d5fffc"><circle cx="30" cy="27" r="3"/><circle cx="39" cy="37" r="2.5"/><circle cx="48" cy="27" r="2"/><circle cx="19" cy="16" r="2"/></g></svg>'+
   '<button onclick="uiTab(\'physio\')" title="生理を見る">心拍 ›<b>'+Math.round(S.hr)+'<small> 拍/分</small></b></button>';
 }
 function meters(){
  return R.stats.map(([key,name])=>{
   const v=Math.round(S[key]);
   return '<div class="'+(v<R.target?'jr-low':'')+'">'+name+' <b>'+v+'</b>'+
    '<div class="jr-meter"><i style="width:'+clamp(v)+'%"></i><em style="left:'+R.target+'%"></em></div></div>';
  }).join('');
 }
 function track(r){
  const at=r?r.path.length:0;
  return names.map((s,i)=>'<span class="'+(i<at?'done':i===at&&(!r||R.active(r))?'here':'')+'">'+
   '<i>'+(i<at?'✓':i+1)+'</i>'+(i<at?ACT_JP[r.path[i]]:s)+'</span>').join('');
 }
 function feedback(r){
  const last=r?.history[r.history.length-1];
  if(!last)return '';
  const changes=R.stats.map(([k,label],i)=>{
   const a=num(last.before?.[i]),b=num(last.after?.[i]);
   return '<span class="'+(a<b?'up':a>b?'down':'')+'">'+label+' '+a+'→'+b+'</span>';
  });
  let s='<b>'+ACT_JP[last.id]+'後</b> '+changes.join(' ');
  if(last.id==='work')s+=' <span>開始時の注意効率 '+num(last.att)+'%・仕事の進捗 +'+num(last.work)+'</span>';
  if(!R.active(r)){
   const records=r.history.map(row=>'<tr><th scope="row">'+ACT_JP[row.id]+'</th>'+
    R.stats.map((_,i)=>'<td>'+num(row.after?.[i])+'</td>').join('')+
    '<td>'+(row.id==='work'?'+'+num(row.work):'—')+'</td></tr>');
   return '<table><caption>各行動の直後の記録</caption><thead><tr>'+
    '<th>行動</th><th>集中</th><th>体力</th><th>水分</th><th>仕事</th></tr></thead><tbody>'+
    records.join('')+'</tbody></table>';
  }
  return s;
 }
 function hint(r,d){
  if(r&&!R.active(r)){
   if(r.state==='win'){
    const next=['','次は運動か仕事で星を増やそう。','次は運動と仕事の両方に挑戦。','全区間で最高評価！'];
    return '<strong>'+medal(R.stars(r))+'</strong> 完走！ '+next[R.stars(r)]+
     (RelayBook.failed(d)?'':'<br>手帳を保存しました。体の状態は「セーブ」で保存。');
   }
   if(r.state==='quit')return '挑戦終了。体の状態と記録は残ります。';
   const last=r.history[r.history.length-1];
   const low=R.stats.filter((s,i)=>num(last?.after?.[i])<R.target).map(s=>s[1]);
   return '制限時間内に未達。'+(r.path.length===3&&low.length?'直前は'+low.join('・')+'が不足。補給の順番を変えてみよう。':'短い行動で時間を節約しよう。');
  }
  if(S.speed)return '挑戦中は、ほかの操作で進んだ時間も含みます。';
  if(S.asleep)return '睡眠中です。目覚めたら行動できます。';
  if(S.min<S.busyUntil)return '自律モードの行動が終わるまで待とう。';
  if(!r&&d.bestPath.length)return '最高記録：'+d.bestPath.map(id=>ACT_JP[id]).join(' → ');
  if(!r)return '一手目で開始。運動・仕事は星＋1。';
  const low=R.short().map(s=>s[1]);
  const route=R.routes[r.path.length];
  if(route&&!route.some(id=>R.allowed(r,id))){
   if(route.every(id=>ACT[id].dur>R.left(r)))return 'この区間を進む時間が足りません。';
   return '行動条件が足りません。休憩や水分補給を試そう。';
  }
  if(low.length)return low.join('・')+'が不足。時間を見て整えよう。';
  return ['体を動かそう。','読書で時間を残す？ 仕事で星を狙う？','最後は集中・体力・水分を確認。','最後に数値を整えよう。'][r.path.length];
 }
 function actions(r,d){
  if(r&&!R.active(r))return (RelayBook.failed(d)?button('retry','手帳の保存に失敗。もう一度保存','jr-full'):'')+
   button('again','今の体で次のリレーへ','jr-full');
  if(S.speed)return button('pause','時間を止めて選ぶ','jr-full');
  if(S.asleep)return button('wake','目覚めるまで進める','jr-full');
  if(S.min<S.busyUntil)return button('wait','行動終了まで進める','jr-full');
  const route=R.routes[r?.path.length||0]||[];
  const next=RelayBook.picked(d)?.[r?.path.length||0];
  return R.choices(r).map(id=>{
   const a=ACT[id],primary=route.includes(id);
   const ok=R.allowed(r,id),extra=id==='work'||id==='exercise';
   const margin=RelayBook.budget(r,id);
   const caption=ok?(margin<0?'完走に'+(-margin)+'分不足':tips[id]):(a.dur>R.left(r)?'時間不足':'条件不足');
   return '<button type="button" data-cmd="'+id+'" class="'+(primary?'jr-main':'jr-aid')+(id===next?' jr-route':'')+'"'+
    (ok?'':' disabled')+'><b>'+(id===next?'◆ ':'')+ACT_JP[id]+(extra?' <strong>★</strong>':'')+
    '</b> '+a.dur+'分'+(primary||!ok||margin<0?'<small>'+caption+'</small>':'')+'</button>';
  }).join('');
 }
 return d=>{
  if(!$('journey'))mount();
  const r=d.round;
  setHTML('jr-time',(!r?'制限 ':R.active(r)?'残り ':'経過 ')+(r&&!R.active(r)?R.elapsed(r):R.left(r))+'分');
  setHTML('jr-signal',signal());setHTML('jr-stats',meters());
  setHTML('jr-goal','完走条件：集中・体力・水分を各<b>'+R.target+'以上</b>に。');
  setHTML('jr-track',track(r));setHTML('jr-hint',hint(r,d));
  setHTML('jr-actions',actions(r,d));setHTML('jr-feedback',feedback(r));RelayBook.paint(d);
  setHTML('jr-record','<span>'+(d.runs?'完走 '+d.wins+'/'+d.runs+'回':'達成線はゲーム内だけの基準です')+
   (d.best?'　最高 <strong>'+medal(d.best)+'</strong> '+d.time+'分':'')+'</span>'+
   (R.active(r)?button('quit','今回を終了'):''));
 };
})();
/* すでにある通知をカード内に置き、操作と結果に重ねない。他のタブでは元の位置へ。 */
extReg({name:'relayNotice',render(){
 const notice=$('hzToast'),target=(EXT.tab==='sim'&&$('jr-notice'))||document.body;
 if(notice&&notice.parentNode!==target)target.appendChild(notice);
}});
