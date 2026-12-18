// node tests/relay-book.cjs — 依存なし。実際の index.html 順の全JSを扱うロジック検査。
// 小さいDOMスタブを使うので、描画・タッチは tests/brain-relay.cjs でも別に確認する。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {initScript}=require('../tools/check-lib.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('index.html'),scripts=[];
for(const [_,src,body] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
 const file=src?.split('?')[0];scripts.push(new vm.Script(file?read(file):body,{filename:file||'index.html'}));
}
function game(saved,book){
 const nodes=new Map(),store=new Map();
 if(saved)store.set('hmbs_v3',saved);
 if(book)store.set('hmbs_relay_v1',book);
 const blank=()=>{};
 function elem(id){
  const o={
   style:{},classList:{add:blank,remove:blank},listeners:{},
   insertAdjacentElement:blank,setAttribute:blank,addEventListener(k,f){this.listeners[k]=f},
   appendChild(el){el.parentNode=this},insertBefore(el){el.parentNode=this},prepend(el){el.parentNode=this},
   set id(s){this.key=s;nodes.set(s,this)},get id(){return this.key},
   set innerHTML(s){this.source=s;register(s)},get innerHTML(){return this.source||''}
  };
  if(id)o.id=id;return o;
 }
 function register(s){for(const a of s.matchAll(/ id="([^"]+)"/g))if(!nodes.has(a[1]))elem(a[1])}
 register(html);
 const document={head:elem(),body:elem(),createElement:()=>elem(),querySelector:()=>null,
  getElementById:id=>nodes.get(id)||null};
 const c=vm.createContext({document,console,setInterval:blank,setTimeout:blank,clearTimeout:blank,
  localStorage:{getItem:k=>store.get(k),setItem:(k,s)=>store.set(k,s)}});
 const run=s=>vm.runInContext(s,c);
 run('window=globalThis;class Navigator{}; ('+initScript.toString()+')(1)');
 for(const script of scripts)script.runInContext(c);
 const state=()=>JSON.parse(run('JSON.stringify(S)'));
 const content=id=>nodes.get('jr-'+id).innerHTML;
 const click=dataset=>{
  const type=Object.keys(dataset)[0];
  nodes.get('journey').listeners.click({target:{closest:q=>q==='button[data-'+type+']'?{dataset}:null}});
  assert.equal(run('EXT.errs'),0);
 };
 return {run,state,content,tap:cmd=>click({cmd}),pin:n=>click({course:String(n)}),
  stored:()=>store.get('hmbs_v3'),book:()=>store.get('hmbs_relay_v1'),
  save(){assert(run('save()'));return store.get('hmbs_v3')}};
}
const g=game();
assert.equal(g.run('EXT.errs'),0);
assert.equal(g.run("EXT_TABS.slice(0,3).map(t=>t[0]).join()"),'sim,brain,physio');
assert.equal(g.run('EXT_TABS.at(-1)[0]'),'social');
assert.equal(g.content('list').match(/data-course=/g).length,8);
assert.match(g.content('count'),/0 \/ 8/);
const legacy=game(g.save()).state();delete legacy.relay;legacy.unknown={untouched:'ok'};
const x=game(JSON.stringify(legacy));
for(const [k,v] of Object.entries(legacy))assert.deepEqual(x.state()[k],v,k);
x.pin(1);
assert.equal(x.state().min,480);
assert.match(x.content('actions'),/jr-route[^>]*><b>◆ 散歩/);
assert.match(x.content('pick'),/予備 30分/);
x.tap('walk');assert.match(x.content('journal'),/心拍.*覚醒度/);
x.pin(5);assert.equal(x.state().relay.pick,1);
x.tap('read');
const resumed=game(x.save());
assert.deepEqual(resumed.state().relay,x.state().relay);
resumed.tap('rest');
assert.equal(resumed.state().relay.round.state,'win');
assert.equal(resumed.state().relay.courses[1],95);
assert.equal(resumed.stored(),x.stored());
const reopened=game(resumed.stored(),resumed.book());
assert.deepEqual(reopened.state().relay.round,x.state().relay.round);
assert.equal(reopened.state().relay.courses[1],95);
assert.match(resumed.content('count'),/1 \/ 8/);
assert.match(resumed.content('journal'),/体力.*集中/);
assert.equal(resumed.state().unknown.untouched,'ok');
resumed.tap('again');resumed.pin(1);
assert.equal(resumed.state().relay.pick,-1);
assert.equal(resumed.content('pick'),'');
assert.equal(resumed.state().min,575);
assert.equal(resumed.state().relay.courses[1],95);
const old=resumed.state();
delete old.relay.courses;delete old.relay.pick;
const migrated=game(JSON.stringify(old));assert.equal(migrated.state().relay.courses[1],95);
const y=game();
y.pin(6);y.tap('exercise');y.tap('water');
assert.match(y.content('journal'),/水分.*飲水指令/);
assert.match(y.content('pick'),/予備 0分/);
y.tap('work');
assert.match(y.content('journal'),/疲労.*注意効率/);
assert.match(y.content('actions'),/時間不足/);
y.tap('meditate');
assert.equal(y.state().relay.courses[6],125);
assert.equal(y.state().relay.best,3);
assert.equal(y.state().relay.round.state,'win');
const z=game();
z.pin(3);z.tap('exercise');assert.equal(z.state().relay.pick,-1);
z.tap('work');z.tap('meditate');z.tap('water');
assert.equal(z.state().relay.round.state,'timeout');
assert.equal(z.state().relay.courses.filter(Boolean).length,0);
const q=game();q.tap('walk');q.tap('quit');assert.equal(q.state().relay.courses.filter(Boolean).length,0);
q.tap('again');q.tap('water');
q.run('uiSkip(125);render()');assert.equal(q.state().relay.round.state,'timeout');
assert.equal(q.state().relay.runs,2);
const bad=game();
for(const junk of [null,-1,'<svg>',[],{pick:9,courses:['<svg>',-7,0,500],bestPath:['<svg>']}]){
 bad.run('S.relay='+JSON.stringify(junk)+';render()');
 assert.equal(bad.run('EXT.errs'),0);assert.equal(bad.state().relay.pick,-1);
 assert.doesNotMatch(bad.content('list'),/<svg>/);
 assert.deepEqual(bad.state().relay.courses,Array(8).fill(0));
}
// 全8経路を実際の手動水分補給から試す。最終経路は125分を使い切る。
const prep=game();prep.pin(7);assert.match(prep.content('pick'),/開始前に「自由に行動する」/);
prep.run("uiAct('water')");assert.equal(prep.state().relay.round,null);
prep.tap('exercise');assert.doesNotMatch(prep.content('pick'),/開始前/);
const sim=game(),control=game();
for(let i=0;i<8;i++){
 const ids=[i&4?'exercise':'walk',i&2?'work':'read',i&1?'rest':'meditate'];
 for(const s of [sim,control])s.run("__reseed(1);reset();render();uiAct('water')");
 sim.pin(i);
 for(const id of ids){
  sim.tap(id);control.run("uiAct('"+id+"')");
  const a=sim.state(),b=control.state();
  delete a.relay;delete b.relay;
  assert.deepEqual(a,b,'same physiology: '+ids.join('→')+' / '+id);
 }
 const {round,courses}=sim.state().relay;
 assert.equal(round.state,'win');assert.equal(courses[i],[90,95,105,110,105,110,120,125][i]);
 assert.equal(courses.filter(Boolean).length,i+1);
 assert.deepEqual(JSON.parse(sim.book()),courses);
}
const fault=game();fault.tap('walk');fault.tap('read');const previous=fault.save();
fault.run("const originalStore=localStorage.setItem;localStorage.setItem=()=>{throw Error('full')}");
fault.tap('rest');assert.match(fault.content('actions'),/保存に失敗/);
assert.equal(fault.stored(),previous);assert.equal(fault.book(),undefined);
fault.run("localStorage.setItem=originalStore");fault.tap('retry');
assert.doesNotMatch(fault.content('actions'),/保存に失敗/);
assert.equal(game(undefined,fault.book()).state().relay.courses[1],95);
assert.equal(fault.state().relay.wins,1);
const other=game(resumed.save(),'[91,115,-7,140,null,"x",1,0]');
assert.deepEqual(other.state().relay.courses,[91,95,0,0,0,0,0,0]);
assert.equal(game(undefined,'not json').content('count').includes('0 / 8'),true);
const timed=game();timed.tap('water');timed.tap('rest');timed.tap('rest');
assert.match(timed.content('actions'),/完走に10分不足/);
timed.run('uiSpeed(2)');timed.tap('pause');assert.equal(timed.state().speed,0);
assert.equal(timed.run('EXT.errs'),0);
console.log('PASS',scripts.length,'scripts;',Object.keys(legacy).length,'legacy fields (incl. sentinel); all 8 routes, 24 action comparisons; pin, pause, resume, deadline, failed/quit, malformed relay.');
