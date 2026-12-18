/* 脳と体のリレー：時間・星・達成線はゲームのルール。生理の値を直接変えない。
   この欄で選んだ行動だけが区間を進める。他の操作や自律行動の経過時間も含める。 */
const BrainRelay=(()=>{
 const routes=[['walk','exercise'],['read','work'],['meditate','rest']];
 const stats=[['focus','集中'],['stamina','体力'],['hydration','水分']];
 const aid=['water','rest','meditate'];
 const limit=125,target=40;
 const traceOK=a=>Array.isArray(a)&&a.length<=25&&a.every(id=>
  aid.includes(id)||routes.some(route=>route.includes(id)));
 const defaults=()=>({runs:0,wins:0,best:0,time:0,bestPath:[],round:null});
 function data(){
  let d=S.relay;
  if(!d||typeof d!=='object'||Array.isArray(d))d=S.relay=defaults();
  for(const k of ['runs','wins','best','time']){
   if(!Number.isSafeInteger(d[k])||d[k]<0)d[k]=0;
  }
  if(d.best>3)d.best=0;
  if(!traceOK(d.bestPath))d.bestPath=[];
  const r=d.round;
  if(r!==null&&(!r||typeof r!=='object'||Array.isArray(r)||!Number.isFinite(r.start)||r.start<0||r.start>S.min||
   !Array.isArray(r.path)||r.path.length>3||!r.path.every((a,i)=>routes[i].includes(a))||
   !['play','win','timeout','quit'].includes(r.state)||
   (r.state!=='play'&&(!Number.isSafeInteger(r.used)||r.used<0))))d.round=null;
  if(d.round&&(!Array.isArray(r.history)||r.history.length>25||
   !traceOK(r.history.map(item=>item?.id))))r.history=[];
  RelayBook.init(d);
  return d;
 }
 const active=r=>r&&r.state==='play';
 const elapsed=r=>r?(active(r)?Math.ceil(S.min-r.start):r.used):0;
 const left=r=>Math.max(0,limit-elapsed(r));
 const short=()=>stats.filter(([k])=>Math.round(S[k])<target);
 const stars=r=>1+Number(r.path[0]==='exercise')+Number(r.path[1]==='work');
 function choices(r){
  const i=r?r.path.length:0;
  if(i===3)return aid;
  return [...routes[i],...(i===2?['water']:['water','rest'])];
 }
 function end(d,status){
  const r=d.round;
  r.used=Math.min(limit,Math.ceil(S.min-r.start));r.state=status;
  d.runs++;
  if(status!=='win')return;
  d.wins++;RelayBook.win(d,r);
  const points=stars(r);
  if(points>d.best||(points===d.best&&(!d.time||r.used<d.time))){
   d.best=points;d.time=r.used;d.bestPath=r.history.map(item=>item.id);
  }
 }
 // 厳密な期限内の最後の一手を先に判定。自律・時間送りだけでは達成しない。
 function expire(d){
  if(active(d.round)&&S.min-d.round.start>=limit)end(d,'timeout');
 }
 const idle=()=>!S.asleep&&!S.speed&&S.min>=S.busyUntil;
 function allowed(r,id){
  return (!r||active(r))&&idle()&&choices(r).includes(id)&&ACT[id].ok()&&
   (!r||ACT[id].dur<=limit-(S.min-r.start));
 }
 function take(id){
  const d=data();expire(d);
  const current=d.round;
  if(!allowed(current,id))return false;
  const r=current||{start:S.min,path:[],history:[],state:'play'};
  const before=stats.map(([key])=>Math.round(S[key]));
  const work=S.goalsDone*100+S.work;
  const att=Math.round(attentionWorkFactor()*100);
  const obs=RelayBook.sample(id);
  if(!doAction(id,false))return false;
  d.round=r;
  r.history.push({id,before,trace:obs.concat(RelayBook.sample(id)),after:stats.map(([k])=>Math.round(S[k])),
   work:Math.round((S.goalsDone*100+S.work-work)*10)/10,att});
  if(routes[r.path.length]?.includes(id))r.path.push(id);
  if(!RelayBook.picked(d))d.pick=-1;
  if(S.min-r.start>limit)end(d,'timeout');
  else if(r.path.length===3&&!short().length&&!S.asleep)end(d,'win');
  else if(limit-(S.min-r.start)<ACT.water.dur)end(d,'timeout');
  return true;
 }
 function handle(cmd){
  const d=data();expire(d);
  if(cmd==='again'&&d.round&&!active(d.round))d.round=null;
  else if(cmd==='retry'&&RelayBook.failed(d))RelayBook.sync(d,true);
  else if(cmd==='quit'&&active(d.round))end(d,'quit');
  else if(cmd==='pause'&&S.speed)uiSpeed(0);
  else if(cmd==='wake'&&S.asleep&&!S.speed)uiSkipWake();
  else if(cmd==='wait'&&!S.speed&&!S.asleep&&S.min<S.busyUntil)uiSkip(S.busyUntil-S.min);
  else take(cmd);
  render();
 }
 return {defaults,data,active,elapsed,left,limit,target,stats,short,stars,
  choices,allowed,expire,handle,routes};
})();
extReg({name:'relay',defaults:BrainRelay.defaults,
 init(){
  // 既存のタブはすべて残し、脳と生理を先頭側、人間関係を末尾へ移す。
  for(const [id,pos] of [['brain',1],['physio',2],['social',EXT_TABS.length-1]]){
   const i=EXT_TABS.findIndex(t=>t[0]===id);
   if(i>=0)EXT_TABS.splice(pos,0,EXT_TABS.splice(i,1)[0]);
  }
 },
 render(){
  const d=BrainRelay.data();BrainRelay.expire(d);
  if(EXT.tab==='sim')renderBrainRelay(d);
 }
});
/* リレーのコース手帳。新たな生理計算なし。行動中の時間経過を含む前後の値を比べる。 */
const RelayBook=(()=>{
 const R=BrainRelay;
 const routes=R.routes[0].flatMap(a=>R.routes[1].flatMap(b=>
  R.routes[2].map(c=>[a,b,c])));
 const length=ids=>ids.reduce((n,id)=>n+ACT[id].dur,0);
 const text=ids=>ids.map(id=>ACT_JP[id]).join(' → ');
 const index=ids=>routes.findIndex(p=>p.every((x,i)=>x===ids[i]));
 const valid=i=>Number.isInteger(i)&&i>=0&&i<routes.length;
 // 手動チェックポイントを変えず、完走した各コースの最短分数だけを端末に保存。
 const key='hmbs_relay_v1',pending=new WeakSet();
 let last;
 function sync(d,write){
  try{
   let old;
   try{old=JSON.parse(localStorage.getItem(key))}catch(e){if(e.name!=='SyntaxError')throw e}
   if(Array.isArray(old))routes.forEach((ids,i)=>{
    const t=old[i];
    if(Number.isInteger(t)&&t>=length(ids)&&t<=R.limit)d.courses[i]=Math.min(d.courses[i]||R.limit,t);
   });
   if(write){
    localStorage.setItem(key,JSON.stringify(d.courses));
    pending.delete(d);
   }
  }catch(e){if(write)pending.add(d)}
 }
 // 以前の試遊版は最速の経路に途中の補助行動も含む。
 function init(d){
  const old=!Array.isArray(d.courses);
  if(old){
   d.courses=[];
   const ids=[];
   for(const id of d.bestPath)if(R.routes[ids.length]?.includes(id))ids.push(id);
   const i=index(ids);
   if(valid(i)&&d.best===R.stars({path:ids}))d.courses[i]=d.time;
  }
  d.courses.length=routes.length;
  for(let i=0;i<routes.length;i++){
   const t=d.courses[i];
   if(!Number.isInteger(t)||t<length(routes[i])||t>R.limit)d.courses[i]=0;
  }
  if(!valid(d.pick))d.pick=-1;
  if(last!==d){last=d;sync(d,false)}
 }
 function win(d,r){
  const i=index(r.path);
  if(valid(i)){d.courses[i]=Math.min(d.courses[i]||R.limit,r.used);sync(d,true)}
 }
 function fits(ids,r){
  return !R.active(r)||r.path.every((id,i)=>ids[i]===id);
 }
 function picked(d){
  return valid(d.pick)&&fits(routes[d.pick],d.round)?routes[d.pick]:null;
 }
 function budget(r,id){
  const k=r?.path.length||0;
  const start=k+(R.routes[k]?.includes(id)?1:0);
  return R.left(r)-ACT[id].dur-R.routes.slice(start).reduce((m,arr)=>
   m+Math.min(...arr.map(x=>ACT[x].dur)),0);
 }
 function select(i){
  const d=R.data();
  if(!valid(i)||!fits(routes[i],d.round))return;
  d.pick=d.pick===i?-1:i;render();
  if($('jr-actions').scrollIntoView)$('jr-actions').scrollIntoView({block:'center'});
 }
 function list(d){
  const r=d.round,done=d.courses.filter(Boolean).length;
  const rows=routes.map((ids,i)=>{
   const t=d.courses[i],sel=i===d.pick;
   return '<button type="button" data-course="'+i+'" aria-pressed="'+sel+'"'+
    (fits(ids,r)?'':' disabled')+'><b>'+(sel?'◆ ':t?'✓ ':'')+text(ids)+'</b>'+
    '<small>'+(t?'自己記録 '+t+'分':'最短 '+length(ids)+'分')+'</small></button>';
  });
  setHTML('jr-count','コース手帳　'+done+' / '+routes.length+(done===routes.length?'　全コース完走！':''));
  setHTML('jr-list',rows.join(''));
  const p=picked(d),k=R.active(r)?r.path.length:0;
  const margin=R.left(R.active(r)?r:null)-(p?length(p.slice(k)):0);
  const note=margin<0?'あと'+(-margin)+'分不足':'予備 '+margin+'分';
  const prep=p&&!r&&margin===0?'<span>時間に余裕がないコース。開始前に「自由に行動する」で水分や体力を整えよう。</span>':'';
  setHTML('jr-pick',p?'<span>◆ '+text(p)+'</span><span>'+note+'</span>'+prep:'');
 }
 // 指標は本体の値のみ。読み取り時に再計算やモジュール駆動をしない。
 const signs={
  heart:['心拍',()=>S.hr,'拍/分'],wake:['覚醒度',()=>S.arousal],
  drive:['飲水指令',()=>S.hypo?.thirst],water:['水分',()=>S.hydration],
  energy:['体力',()=>S.stamina],fatigue:['疲労',()=>S.fatigue],
  attention:['注意効率',()=>100*attentionWorkFactor(),'%'],
  focus:['集中',()=>S.focus],breath:['呼吸',()=>S.ph?.rr,'回/分'],
  sleep:['睡眠圧',()=>S.sleepPressure],stress:['ストレス',()=>S.stress]
 };
 const lenses={
  walk:['heart','wake'],exercise:['heart','wake'],water:['water','drive'],
  read:['sleep','focus'],work:['fatigue','attention'],
  meditate:['breath','stress'],rest:['energy','focus']
 };
 function sample(id){
  return lenses[id].map(k=>{
   const v=signs[k][1]();return Number.isFinite(v)?Math.round(v):null;
  });
 }
 function journal(r){
  const h=r?.history;
  if(!h?.length)return '';
  const row=h[h.length-1],l=lenses[row.id];
  if(!l||!Array.isArray(row.trace)||row.trace.length!==4)return '';
  const pairs=l.map((key,i)=>{
   const [name,,unit='']=signs[key],a=row.trace[i],b=row.trace[i+2];
   if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return '';
   return '<span>'+name+' <b>'+a+' → '+b+'</b> '+unit+'</span>';
  }).filter(Boolean);
  return pairs.length?'<div>'+ACT_JP[row.id]+'の前後を観察</div><div class="jr-pairs">'+pairs.join('')+
   '</div><small>ゲーム内の模擬値。時間経過や出来事の影響も含みます。</small>':'';
 }
 function paint(d){
  list(d);setHTML('jr-journal',journal(d.round));
 }
 return {init,win,picked,budget,select,sample,paint,sync,failed:d=>pending.has(d)};
})();
