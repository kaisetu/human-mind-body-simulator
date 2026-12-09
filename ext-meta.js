/* 遊びの記録（作業：Claude、2026-12-08 の大刷新）。発見図鑑・チャレンジの最高記録・ポイント・連続達成を、
   リセットしても残るように別のキー hmbs_meta_v1 に保存する（ゲームのセーブ hmbs_v3 の名前と形は変えない）。
   保存できない環境（プライベートモードなど）でも動くよう、読み書きは例外処理つき。 */
const META_KEY='hmbs_meta_v1';
function metaLoad(){
 let m=null;try{m=JSON.parse(localStorage.getItem(META_KEY)||'null')}catch(e){m=null}
 if(!m||typeof m!=='object')m={};
 for(const k of ['disc','best'])if(!m[k]||typeof m[k]!=='object'||Array.isArray(m[k]))m[k]={};
 for(const k of ['pts','streak','bestStreak','seen','missions'])m[k]=Number.isFinite(+m[k])?+m[k]:0;
 return m;
}
let META=metaLoad();
function metaSave(){try{localStorage.setItem(META_KEY,JSON.stringify(META))}catch(e){}}
/* ポイントを足して記録する（理由はログにも出す） */
function metaPts(n,why){META.pts+=n;metaSave();if(why&&typeof lg==='function')lg('sys','＋'+n+' pt：'+why)}
/* 画面の下に短い知らせを出す（数秒で消える） */
function metaToast(t){
 try{let e=document.getElementById('hzToast');
  if(!e){e=document.createElement('div');e.id='hzToast';e.className='hz-toast';document.body.appendChild(e)}
  e.textContent=t;e.classList.add('on');clearTimeout(metaToast.tm);metaToast.tm=setTimeout(()=>e.classList.remove('on'),3800);
 }catch(e){}
}
