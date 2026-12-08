/* 発見図鑑のしくみ（作業：Claude、2026-12-08 の大刷新）。ext-discover-data.js の DC_LIST の条件を
   ゲーム内5分ごとに確かめ、満たしたら記録する（hmbs_meta_v1。リセットしても残る＝何度も遊ぶ理由）。 */
function dcHas(id){return !!(META.disc&&META.disc[id])}
function dcCount(){let n=0;for(const e of DC_LIST)if(dcHas(e.id))n++;return n}
function dcFound(e){
 if(!e||dcHas(e.id))return;
 META.disc[e.id]=dayNo();metaSave();
 lg('sys','発見：「'+e.n+'」— '+e.t);metaToast('発見！「'+e.n+'」（図鑑 '+dcCount()+'/'+DC_LIST.length+'）');metaPts(5);
 if(S.dc){S.dc.recent=e.id;S.dc.at=S.min}
}
extReg({name:'dc',defaults(){return{recent:'',at:-9999,chk:0}},
step(dt){
 const D=S.dc;if(!D)return;D.chk+=dt;if(D.chk<5)return;D.chk=0;
 for(const e of DC_LIST){if(!e.c||dcHas(e.id))continue;let ok=false;try{ok=!!e.c()}catch(x){ok=false}if(ok)dcFound(e)}
},
onAction(id){for(const e of DC_LIST){if(e.a===id&&!dcHas(e.id)){let ok=true;try{ok=!e.c2||!!e.c2()}catch(x){ok=false}if(ok)dcFound(e)}}},
onTalk(){for(const e of DC_LIST)if(e.ev==='talk')dcFound(e)}});
/* 図鑑の画面（「目標・図鑑」タブの下半分） */
function dcPanelHTML(){
 const n=dcCount();
 const cards=DC_LIST.map(e=>dcHas(e.id)?'<div class="dc-card got"><b>'+e.n+'</b><div>'+e.t+'</div><div class="sub">出典：'+e.s+'</div></div>':'<div class="dc-card"><b>？？？</b><div class="sub">ヒント：'+e.h+'</div></div>').join('');
 return xpanel('からだと脳の発見図鑑（'+n+'/'+DC_LIST.length+'）','<div class="li sub">体と脳の現象を、遊びながら見つけると記録されます。記録はリセットしても残ります。数値はゲーム用の模擬値で、診断や助言ではありません。</div><div class="dc-grid">'+cards+'</div>');
}
/* 最近の発見（開始画面の上の欄で使う） */
function dcRecent(){const D=S.dc;if(!D||!D.recent||S.min-D.at>720)return null;return DC_LIST.find(e=>e.id===D.recent)||null}
