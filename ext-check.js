/* 自動チェック用のフック window.__hmbs（tools/check.js と tools/store-images.js が使う）。ゲームの動きは変えない。
   ゲームの関数の名前を変えたときは、ここも合わせて直す。このファイルと index.html の script タグは消さないこと（AGENTS.md の4）。 */
window.__hmbs={
 /* いまの様子のまとめ */
 state(){
  const sl=S.sleepHist,sq=sl.length?Math.round(sl.reduce((a,s)=>a+s.q,0)/sl.length):null;
  return{day:dayNo(),min:S.min,time:fmt(S.min),asleep:S.asleep,auto:S.auto,speed:S.speed,diff:S.diff,tab:typeof EXT!=='undefined'?EXT.tab:null,
   mood:Math.round(S.mood),health:Math.round(S.health),stamina:Math.round(S.stamina),stress:Math.round(S.stress),money:Math.round(S.money),emotion:emotion(),sick:sick(),
   collapses:S.collapses,ach:Object.keys(S.ach).length,achTotal:ACHS.length,sleeps:sl.length,sleepQ:sq,days:S.days.length,log:S.log.length,mem:S.mem.length,counts:Object.assign({},S.counts)};
 },
 /* 自律モードで days 日すすめる（画面の更新を待たないので速い）。終わったら自律モードを元に戻す */
 run(days){const was=S.auto;S.auto=true;try{for(let i=0;i<days;i++)advance(DAY,true)}finally{S.auto=was}render();return this.state()},
 /* 状態の中の、数でない値（NaN・Infinity）の場所。空なら正常 */
 bad(){const out=[];const walk=(o,p,d)=>{if(d>6||out.length>=20)return;for(const k in o){const v=o[k];if(typeof v==='number'&&!isFinite(v))out.push(p+k+'='+v);else if(v&&typeof v==='object')walk(v,p+k+'.',d+1)}};walk(S,'',0);return out},
 /* シェアする文と URL */
 share(){return typeof shareText==='function'?{text:shareText()+' '+SHARE_TAG,url:shareUrl()}:null},
 /* 保存データの大きさ（文字数） */
 saveSize(){try{return JSON.stringify(S).length}catch(e){return -1}}
};
