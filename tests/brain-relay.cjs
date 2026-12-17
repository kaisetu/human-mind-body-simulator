// Node + Playwright：外部サーバー不要。node tests/brain-relay.cjs
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {initScript}=require('../tools/check-lib.js');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP'});
  const errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())});
  page.on('request',q=>{if(!q.url().startsWith('file:'))outside.push(q.url())});
  await page.addInitScript(initScript,1);
  await page.goto(pathToFileURL(resolve(__dirname,'../index.html')).href);
  const at=id=>page.locator('#journey [data-cmd="'+id+'"]');
  const tap=async id=>{assert(await at(id).isEnabled(),id);await at(id).tap()};
  const load=async()=>page.getByRole('button',{name:'ロード',exact:true}).tap();
  const save=async()=>page.getByRole('button',{name:'セーブ',exact:true}).tap();
  const round=()=>page.evaluate(()=>S.relay.round);
  const reset=()=>page.evaluate(()=>{__reseed(1);reset();render()});
  for(const [width,height] of [[320,568],[1190,850],[390,844]]){
   await page.setViewportSize({width,height});
   const x=await page.evaluate(()=>({
    width:document.documentElement.scrollWidth,
    before:document.querySelector('#journey').getBoundingClientRect().top<document.querySelector('#hero').getBoundingClientRect().top,
    nodes:['brain','bodyFig','eeg','npcPanel','hzQuest','memList','daysList'].every(id=>!!document.getElementById(id)),
    tabs:Array.from(document.querySelectorAll('#tabs button'),b=>b.id)
   }));
   assert(x.before&&x.nodes);
   assert(await page.locator('#eeg').isVisible());
   assert(await page.locator('#hzBody .li.sub').isVisible());
   assert(x.width<=width,'overflow: '+JSON.stringify([width,x.width]));
   assert.deepEqual(x.tabs.slice(0,3),['tb_sim','tb_brain','tb_physio']);
   assert.equal(x.tabs.at(-1),'tb_social');
   for(const id of ['walk','exercise']){
    const box=await at(id).boundingBox();
    assert(box.width>=90&&box.height>=44&&box.y+box.height<=height,JSON.stringify(box));
   }
   for(const id of ['btnShare','autoBtn','df_easy','df_normal','df_hard','busy'])assert(await page.locator('#'+id).isVisible());
  }
  // 既存セーブに新しい項目を補い、未知のキーと既存の成長記録を守る。
  await page.evaluate(()=>{
   const old=JSON.parse(JSON.stringify(S));delete old.relay;
   old.savedExtension={sentinel:37};old.mm.skill.mind=44;
   localStorage.setItem('hmbs_v3',JSON.stringify(old));
  });
  await load();
  assert.equal(await round(),null);
  assert.deepEqual(await page.evaluate(()=>[S.savedExtension.sentinel,S.mm.skill.mind]),[37,44]);
  await tap('walk');await tap('read');await save();
  const saved=await round();
  assert.deepEqual(saved.path,['walk','read']);
  assert((await page.evaluate(()=>S.mm.skill.mind))>44);
  await tap('rest');assert.equal((await round()).state,'win');
  assert.equal(await page.evaluate(()=>S.relay.best),1);
  await load();assert.deepEqual(await round(),saved);
  await page.reload();assert.deepEqual(await round(),saved);
  // 手動の中間セーブを維持しつつ、リロード直後にも手帳には完走が残る。
  assert.equal(await page.evaluate(()=>S.relay.courses[1]),95);
  await tap('rest');await tap('again');
  assert.deepEqual(await page.evaluate(()=>[S.relay.best,S.relay.round,S.min,S.savedExtension.sentinel]),[1,null,575,37]);

  // 同じ4行動でも補給順で結果が変わる。期限と同時の達成も有効。
  await page.setViewportSize({width:320,height:568});
  await reset();
  await page.evaluate(()=>{window.scrollTo(0,0);META.disc={};});
  await tap('exercise');
  await page.locator('#jr-notice #hzToast.on').waitFor({state:'visible'});
  for(const id of ['read','work','water']){
   const box=await at(id).boundingBox();
   assert(box.width>=90&&box.height>=44&&box.y+box.height<=568,JSON.stringify(box));
  }
  const noOverlay=()=>page.evaluate(()=>{
   const notice=document.querySelector('#hzToast');
   return notice.parentNode.id==='jr-notice'&&getComputedStyle(notice).position==='static'&&
    notice.getBoundingClientRect().top>=document.querySelector('#jr-actions').getBoundingClientRect().bottom&&
    notice.getBoundingClientRect().top>=document.querySelector('#jr-feedback').getBoundingClientRect().bottom;
  });
  assert(await noOverlay());
  for(const id of ['water','work','meditate'])await tap(id);
  await page.evaluate(()=>{metaToast('レイアウト検証：新しい発見');render()});
  assert(await noOverlay());
  assert(await page.locator('#jr-notice #hzToast').isVisible());
  const win=await round();
  assert.equal(win.state,'win');assert.equal(win.used,125);
  assert(win.history[2].work>0);
  assert.equal(await page.locator('#jr-feedback tbody tr').count(),4);
  assert.deepEqual(await page.evaluate(()=>[S.relay.best,S.relay.wins,S.relay.runs]),[3,1,1]);
  await page.locator('#tb_brain').tap();
  assert(await page.locator('body > #hzToast').isVisible());
  await page.locator('#tb_sim').tap();
  assert.equal(await page.locator('#jr-notice #hzToast').count(),1);
  await tap('again');assert((await page.locator('#jr-hint').innerText()).includes('最高記録'));
  await reset();
  for(const id of ['exercise','work','meditate','water'])await tap(id);
  assert.equal((await round()).state,'timeout');
  assert.equal(await page.evaluate(()=>S.relay.wins),0);
  assert((await page.locator('#jr-hint').innerText()).includes('集中'));

  // 補助行動・時間送り・自律行動で区間や星を偽装できない。
  await reset();await tap('water');
  assert.deepEqual((await round()).path,[]);
  await page.evaluate(()=>{doAction('walk',true);render()});
  assert.deepEqual((await round()).path,[]);
  await tap('wait');
  await page.evaluate(()=>{uiSkip(125);render();render()});
  assert.equal((await round()).state,'timeout');
  assert.equal(await page.evaluate(()=>S.relay.runs),1);
  await reset();await tap('walk');await tap('quit');await tap('again');
  assert.deepEqual(await page.evaluate(()=>[S.min,S.relay.runs,S.relay.wins]),[510,1,0]);
  await page.evaluate(()=>{S.hydration=100;render()});
  assert(await at('water').isDisabled());
  await page.evaluate(()=>{BrainRelay.handle('water');BrainRelay.handle('work')});
  assert.equal(await round(),null);
  // 本体の行動を二重に実行せず、独自の生理値も加算しない。
  const parity=await page.evaluate(()=>{
   __reseed(8);reset();S.work=99;render();
   const snapshot=()=>JSON.stringify([S.min,S.counts,S.focus,S.stamina,S.stress,
    S.sleepPressure,S.hr,S.hydration,S.work,S.goalsDone]);
   const orig=doAction,calls=[],values=[];
   doAction=(id,auto)=>{
    const before=snapshot(),ok=orig(id,auto);
    calls.push({id,auto,before,after:snapshot()});
    return ok;
   };
   try{
    for(const id of ['walk','work','rest']){
     const before=snapshot();BrainRelay.handle(id);
     values.push({id,auto:false,before,after:snapshot()});
    }
   }finally{doAction=orig}
   return {calls,values,best:S.relay.best};
  });
  assert.deepEqual(parity.calls,parity.values);
  assert.equal(parity.best,2);
  assert((await round()).history[1].work>0);
  await page.evaluate(()=>{
   for(const value of [false,'bad',{},[],{path:['<svg>'],start:0,state:'play'}]){
    S.relay.round=value;render();
   }
  });
  assert.equal(await round(),null);assert.equal(await page.evaluate(()=>EXT.errs),0);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log('PASS: 320×568 first/next controls and inline notices; 3 sizes; touch; legacy/resume; 1/2/3-star paths; deadline; timing; action parity; no external requests.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
