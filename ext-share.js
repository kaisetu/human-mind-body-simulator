/* シェア：いまの心と体の様子を短い文にして、SNS などに共有する（rebirth-odds の「シェア」と同じ形）。
   スマホでは共有メニュー、ない・使えないとき（PC や枠の中）は X・Bluesky・LINE・Misskey へのリンクとコピーを出す。
   itch.io の中で遊んでいるときは itch.io のページ（SHARE_ITCH に入れたとき）、それ以外は公開ページの URL を付ける。
   ボタンと、リンクを出す枠（#shareBox。スクロールしても見えるようヘッダーの中）は、このファイルがヘッダーに足す。ゲームの動きは変えない。
   このファイルと index.html の <script src="ext-share.js"> は消さないこと（AGENTS.md の4）。 */
const SHARE_PAGE='https://kaisetu.github.io/human-mind-body-simulator/';
const SHARE_ITCH='';/* itch.io のページができたら、その URL（例 https://kaisetu.itch.io/human-mind-body-simulator）を入れる */
const SHARE_TAG='#HumanMindBodySimulator';
function shareUrl(){return SHARE_ITCH&&/(^|\.)itch\.(io|zone)$|hwcdn\.net$/.test(location.hostname)?SHARE_ITCH:SHARE_PAGE}
function shareCut(t,n){t=String(t);return t.length>n?t.slice(0,n-1)+'…':t}
/* 共有する文（ハッシュタグと URL は付けない）。例：「Human Mind-Body Simulator」で Day 8(月) 07:30。気分 64（穏やか・満足）・… */
function shareText(){
 const got=ACHS.filter(a=>S.ach[a.id]).length,sq=S.sleepHist.length?S.sleepHist[0].q:null;
 let now='';
 if(S.asleep)now='いまは眠っている（'+({l:'浅い眠り',d:'深い眠り',r:'レム睡眠'}[sleepStage(S.min-S.sleepStart)]||'睡眠中')+'）';
 else if(S.cs&&S.cs.cur&&S.cs.cur.t)now='いま考えていること：'+shareCut(S.cs.cur.t,28);
 return '「Human Mind-Body Simulator」で '+fmt(S.min)+'。気分 '+Math.round(S.mood)+'（'+emotion()+'）・健康 '+Math.round(S.health)+(sq===null?'':'・睡眠の質 '+sq)+'・実績 '+got+'/'+ACHS.length+(S.collapses?'・倒れた回数 '+S.collapses:'')+'。'+(now?now+'。':'');
}
function shareBox(txt,url){
 const box=$('shareBox');if(!box)return;
 const q=encodeURIComponent,all=txt+'\n'+url;
 const L=[['X','https://x.com/intent/tweet?text='+q(txt)+'&url='+q(url)],['Bluesky','https://bsky.app/intent/compose?text='+q(all)],['LINE','https://line.me/R/share?text='+q(all)],['Misskey','https://misskey-hub.net/share/?text='+q(txt)+'&url='+q(url)]];
 box.innerHTML='<div class="sh-t" id="shareTxt"></div><div class="ctl">'+L.map(l=>'<a class="sh-a" href="'+l[1]+'" target="_blank" rel="noopener">'+l[0]+'</a>').join('')+'<button id="btnShareCopy" onclick="uiShareCopy()">コピー</button>'+(SHARE_ITCH?'<a class="sh-a" href="'+SHARE_ITCH+'" target="_blank" rel="noopener">itch.io で応援</a>':'')+'<button onclick="uiShareClose()">閉じる</button></div>';
 $('shareTxt').textContent=all;
 box.hidden=false;
}
function uiShare(){
 const txt=shareText()+' '+SHARE_TAG,url=shareUrl();
 try{
  if(navigator.share)navigator.share({text:txt,url:url}).then(null,function(e){if(!e||e.name!=='AbortError')shareBox(txt,url)});
  else shareBox(txt,url);
 }catch(e){shareBox(txt,url)}
}
function uiShareCopy(){
 const t=$('shareTxt'),b=$('btnShareCopy');if(!t)return;
 const sel=()=>{try{const r=document.createRange();r.selectNodeContents(t);const s=window.getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}};
 try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.textContent).then(()=>{if(b)b.textContent='コピーしました'},sel);else sel()}catch(e){sel()}
}
function uiShareClose(){const box=$('shareBox');if(box)box.hidden=true}
(function(){
 if(typeof document==='undefined'||!document.createElement||$('btnShare'))return;
 const st=document.createElement('style');
 st.textContent='#btnShare{margin-left:auto}#shareBox{flex:1 1 100%;max-height:60vh;overflow:auto;padding:10px 12px;background:var(--panel);border:1px solid var(--line);border-radius:12px}#shareBox[hidden]{display:none}.sh-t{font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:8px;color:var(--sub)}.sh-a{display:inline-block;background:#182531;color:var(--txt);border:1px solid var(--line);border-radius:9px;padding:9px 12px;font-size:13px;text-decoration:none}.sh-a:hover{border-color:var(--a)}';
 document.head.appendChild(st);
 const btn=document.createElement('button');btn.id='btnShare';btn.type='button';btn.textContent='シェア';btn.title='いまの心と体の様子を共有する';btn.onclick=uiShare;
 const hdr=document.querySelector('header'),emo=$('emo');
 if(emo&&emo.parentNode===hdr)emo.insertAdjacentElement('afterend',btn);else if(hdr)hdr.appendChild(btn);else document.body.insertBefore(btn,document.body.firstChild);
 const box=document.createElement('div');box.id='shareBox';box.hidden=true;
 if(hdr)hdr.appendChild(box);else btn.insertAdjacentElement('afterend',box);
})();
