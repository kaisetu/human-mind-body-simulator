const EXT={mods:[],tab:'sim',errs:0};
function extReg(m){EXT.mods.push(m)}
function extErr(m,e){EXT.errs++;if(EXT.errs<6&&typeof console!=='undefined')console.warn('ext:'+m.name,e)}
function extEach(f){for(const m of EXT.mods){try{f(m)}catch(e){extErr(m,e)}}}
function extDeep(d,t){for(const k in d){const v=d[k];if(t[k]===undefined||t[k]===null)t[k]=JSON.parse(JSON.stringify(v));else if(v&&typeof v==='object'&&!Array.isArray(v)&&typeof t[k]==='object')extDeep(v,t[k])}}
/* 各拡張の panel(タブ名) が返す HTML を、そのタブの下に足す（画面は ext-ui.js の x…。ファイルを増やしても ext-ui.js は大きくならない） */
function extPanels(t){let h='';extEach(m=>{if(m.panel)h+=m.panel(t)||''});return h}
function ensureExt(s){for(const m of EXT.mods){if(!m.defaults)continue;if(!s[m.name])s[m.name]={};extDeep(m.defaults(),s[m.name])}return s}
const EXT_TABS=[['sim','シミュレーション'],['physio','生理'],['mind','意識'],['brain','脳・神経'],['memory','記憶・習慣'],['world','環境'],['social','人間関係'],['data','データ']];
function uiTab(id){EXT.tab=id;for(const t of EXT_TABS){const e=$('tab_'+t[0]);if(e)e.style.display=(t[0]===id&&id!=='sim')?'block':'none'}const m=$('mainSim');if(m)m.style.display=id==='sim'?'':'none';render()}
function extInstall(){
 if(EXT.installed)return;EXT.installed=true;
 const _ns=newState;newState=function(){return ensureExt(_ns())};
 const _st=step;step=function(dt){_st(dt);extEach(m=>{if(m.step)m.step(dt)})};
 const _da=doAction;doAction=function(id,auto){const ok=_da(id,auto);if(ok)extEach(m=>{if(m.onAction)m.onAction(id,!!auto)});return ok};
 const _tk=talk;talk=function(k,s,auto){const ok=_tk(k,s,auto);if(ok)extEach(m=>{if(m.onTalk)m.onTalk(k,s)});return ok};
 const _rm=remember;remember=function(a,t,v){_rm(a,t,v);extEach(m=>{if(m.onRemember)m.onRemember(a,t,v)})};
 const _wk=wake;wake=function(f){const was=S.asleep;_wk(f);if(was)extEach(m=>{if(m.onWake)m.onWake()})};
 const _ss=startSleep;startSleep=function(n,w){_ss(n,w);extEach(m=>{if(m.onSleep)m.onSleep(n)})};
 const _rd=render;render=function(){_rd();extEach(m=>{if(m.render)m.render()})};
 extEach(m=>{if(m.init)m.init()});
 ensureExt(S);
 setHTML('tabs',EXT_TABS.map(t=>'<button id="tb_'+t[0]+'" onclick="uiTab(\''+t[0]+'\')">'+t[1]+'</button>').join(''));
 uiTab('sim');
}
