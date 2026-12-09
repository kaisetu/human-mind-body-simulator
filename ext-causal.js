/* 因果の内訳（作業：Claude、2026-12-08 の大刷新）。集中・気分・ストレスが「いま何に引っぱられているか」を、
   engine-sim.js と同じ式・係数で分けて見せる（集中＝awakeStep の ft、気分とストレス＝common の目標）。値はその目標へ
   ゆっくり近づく。ほかの拡張も少しずつ動かすので、内訳は「体の基本モデルの分」の目安。式を変えたらここも直す。
   新しいつながり：睡眠不足→食欲。Spiegel et al. 2004（Ann Intern Med 141:846-850）では、2晩の4時間睡眠で
   グレリン+28%・レプチン-18%・空腹感+24%。ここでは睡眠の不足（ext-pvt.js の pvDebt）や前の夜の短さに応じて、
   起きている間の空腹の進みを最大2割速める（簡略化したモデル）。診断や助言ではありません。 */
const CZ_NAME={focus:'集中',mood:'気分',stress:'ストレス'};
/* 拡張モデルからの影響（目安）：各拡張が czReg(k=>[[名前, 目標への寄与（点）],…]) で登録する（k は 'focus'・'mood'・'stress'）。
   基本モデルの内訳とは別に表示し、「なぜ？」の上位（czTop）にも出る。エラーや数でない値は無視する。 */
const CZ_EXT=[];
function czReg(f){CZ_EXT.push(f)}
function czExt(k){const o=[];for(const f of CZ_EXT){try{const r=f(k);if(r)for(const x of r)if(x&&isFinite(x[1])&&Math.abs(x[1])>=0.05)o.push(x)}catch(e){}}return o}
function czRows(k){
 const sk=typeof sick==='function'&&sick();
 if(k==='focus'){
  const c=typeof circ==='function'?circ(hour()):50,cf=Math.min(20,(S.caffeine||0)/5);
  /* ft＝0.85×覚醒度＋…＋8、覚醒度＝0.45×体内時計＋0.45×(100−睡眠圧)＋カフェイン−0.15×疲労＋10 */
  return{base:73.9,rows:[['体内時計（時刻）',0.3825*(c-50)],['睡眠圧（眠気）',-0.3825*S.sleepPressure],['カフェイン',0.85*cf],['疲労',-0.1275*S.fatigue],['水分不足',S.hydration<30?-10:0],['強い空腹',S.hunger>75?-10:0],['強い不安',S.anxiety>70?-10:0],['体調不良',sk?-10:0],['やる気',(S.motivation-50)*0.1]]};
 }
 if(k==='mood'){
  const lone=typeof loneliness==='function'?loneliness():0,mt=typeof memTone==='function'?memTone():0;
  return{base:57,rows:[['セロトニン',(S.serotonin-50)*0.3],['ドーパミン',(S.dopamine-50)*0.2],['ストレス',-S.stress*0.2],['不安',-S.anxiety*0.12],['疲労',-S.fatigue*0.1],['強い空腹',S.hunger>80?-10:0],['脱水',S.hydration<25?-5:0],['体調不良',sk?-8:0],['最近の記憶',mt*8],['孤独感',lone>40?-(lone-40)*0.12:0]]};
 }
 const D=typeof Dm==='function'?Dm():1.3;
 return{base:20,rows:[['難易度',(D-1)*10],['睡眠圧（70超）',S.sleepPressure>70?(S.sleepPressure-70)*0.5:0],['コルチゾール',(S.cortisol-50)*0.1],['強い空腹',S.hunger>85?8:0]]};
}
function czTarget(k){const r=czRows(k);let t=r.base;for(const x of r.rows)t+=x[1];return clamp(t)}
/* 体に「悪い向き」に強く効いているものから n 個（集中・気分は下げる向き、ストレスは上げる向き）。なければ良い向きの大きいもの */
function czTop(n){
 const all=[];
 for(const k of ['focus','mood','stress']){if(k==='focus'&&S.asleep)continue;
  for(const x of czRows(k).rows.concat(czExt(k))){const bad=k==='stress'?x[1]:-x[1];if(Math.abs(x[1])>=2)all.push({k:k,v:CZ_NAME[k],lab:x[0],d:x[1],bad:bad})}}
 const b=all.filter(x=>x.bad>0).sort((a,c)=>c.bad-a.bad);
 return(b.length?b:all.sort((a,c)=>Math.abs(c.d)-Math.abs(a.d))).slice(0,n);
}
function czFmt(d){return(d>=0?'+':'−')+Math.abs(d).toFixed(Math.abs(d)<10?1:0)}
/* 睡眠不足の強さ 0〜1（直近7夜の不足が2時間を超えた分、または前の夜が6時間より短い分） */
function czSleepLoss(){
 const debt=typeof pvDebt==='function'?pvDebt():0,l=S.sleepHist&&S.sleepHist[0];
 const short=l&&S.min-l.m<16*60?Math.max(0,6-l.tot/60)/3:0;
 return clamp(Math.max((debt-2)/8,short),0,1);
}
extReg({name:'cz',defaults(){return{loss:0,extra:0,day:1}},
step(dt){
 const Z=S.cz;if(!Z)return;const d=dayNo();if(d!==Z.day){Z.day=d;Z.extra=0}
 if(S.asleep){Z.loss=0;return}
 Z.loss=czSleepLoss();
 if(Z.loss>0.01){const x=0.016*(typeof Dm==='function'?Dm():1.3)*Z.loss*dt;S.hunger=clamp(S.hunger+x);Z.extra+=x}
},
panel(t){
 if(t!=='mind')return '';
 let h='<div class="cols">';
 for(const k of ['focus','mood','stress']){
  const r=czRows(k),rows=r.rows.filter(x=>Math.abs(x[1])>=0.5).sort((a,c)=>Math.abs(c[1])-Math.abs(a[1]));
  const cur=Math.round(S[k]),tg=Math.round(czTarget(k));
  let b='<div class="li sub">いま '+cur+'。体の基本モデルでは '+tg+' に向かって'+(tg>cur+1?'上がって':tg<cur-1?'下がって':'落ち着いて')+'います（基準 '+r.base+'）。</div>';
  const rw=x=>{const good=k==='stress'?x[1]<0:x[1]>0,w=Math.min(100,Math.abs(x[1])*3.3);
   return '<div class="cz-row"><span>'+x[0]+'</span><span class="cz-bar"><i style="width:'+w+'%;background:'+(good?'#2a9d8f':'#e76f51')+'"></i></span><b>'+czFmt(x[1])+'</b></div>'};
  b+=rows.map(rw).join('')||'<div class="li sub">大きく効いているものはありません。</div>';
  const ex=czExt(k).filter(x=>Math.abs(x[1])>=0.5).sort((a,c)=>Math.abs(c[1])-Math.abs(a[1]));
  if(ex.length)b+='<div class="li sub">ほかのしくみから（目安。目標に足した寄与）</div>'+ex.map(rw).join('');
  if(k==='focus'&&S.asleep)b='<div class="li sub">眠っている間は集中は下がり、目覚めると上の式で戻ります。</div>'+b;
  h+=xpanel('なぜ？ '+CZ_NAME[k]+'の内訳',b);
 }
 const Z=S.cz||{loss:0,extra:0};
 h+='</div>'+xpanel('睡眠不足→食欲のつながり','<div class="li">睡眠不足の強さ '+Math.round(Z.loss*100)+'%：起きている間の空腹の進みを '+Math.round(Z.loss*20)+'% 速めています（今日の上乗せ '+Z.extra.toFixed(1)+'）。</div><div class="li sub">Spiegel ほか 2004（Ann Intern Med）：2晩の4時間睡眠で、食欲を高めるグレリンが28%増え、満腹を伝えるレプチンが18%減り、空腹感が24%増えた。係数はゲーム用で、簡略化したモデルです。</div>');
 return h;
}});
