/* けが・頭痛・慢性的な痛み：痛みの3つの目安を分けてモデル化する。
   頭痛は睡眠不足・ストレス・脱水から（緊張型頭痛の目安）。筋肉痛は運動の12〜24時間後に出て
   24〜72時間で最も強くなり、5〜7日で消える遅発性筋肉痛（DOMS）の目安。慢性痛はストレス・疲労・
   睡眠不足が続くとゆっくり上がり、なかなか下がらない長引く痛みの目安。
   ext-physio.js の P.pain（炎症・疲労・病気からの痛みの合計）には書き込まない：このモジュールは
   痛みの内訳の表示と記録だけで、二重計上にしない。配線（pnTotal() で集中・疲労・睡眠へ反映）は
   open PR #9（ext-physio.js に触れている）の解消後に別PRで行う。
   出典：ICHD-3（国際頭痛分類第3版）緊張型頭痛；遅発性筋肉痛は運動後12〜24時間で出現し24〜72時間で
   ピーク、5〜7日で消失（Gulick & Kimura 1996）；慢性痛は IASP の定義（3か月以上続く痛み）を簡略化。
   係数（しきい値・重みなど）はゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への組み込みは、index.html に触れている open PR（#7・#9・#20）の解消後に行う。 */
extReg({name:'pn',defaults(){return{head:0,sore:0,load:0,cond:0,exAt:-99999,chronic:0,logDay:0,maxHead:0,maxSore:0,maxChr:0,day:1}},
step(dt){
 const Y=S.pn;if(!Y)return;
 const P=S.ph||{};
 const d=dayNo();
 if(d!==Y.day){Y.maxHead=0;Y.maxSore=0;Y.maxChr=0;Y.day=d}
 const sp=S.sleepPressure||0,st=S.stress||0,fa=S.fatigue||0;
 Y.cond=(Y.cond||0)*Math.pow(0.5,dt/(21*1440)); /* 運動への慣れは運動をやめると半減期21日で薄れる（ゲーム用） */
 const hyd=S.hydration==null?60:S.hydration,deh=Math.max(0,60-hyd);
 const infl=P.inflam||0;
 /* 頭痛の目安：睡眠不足・ストレス・脱水・炎症が重なると上がる（緊張型頭痛の目安） */
 const headT=clamp(Math.max(0,sp-60)*1.2+Math.max(0,st-60)*0.8+deh*0.8+Math.max(0,infl-30)*0.3,0,100);
 Y.head+=(headT-Y.head)*Math.min(1,0.03*dt);
 /* 筋肉痛（DOMS）：運動の12時間後から出始め、24〜72時間で最も強く、7日で消える */
 const h=(S.min-Y.exAt)/60;
 let soreT=0;
 if(h>=12&&h<24)soreT=Y.load*(h-12)/12;
 else if(h>=24&&h<=72)soreT=Y.load;
 else if(h>72)soreT=Y.load*Math.max(0,1-(h-72)/96);
 Y.sore+=(soreT-Y.sore)*Math.min(1,0.05*dt);
 if(Y.load>0&&h>168)Y.load=0;
 /* 慢性痛の目安：負担が続くとゆっくり上がり、休んでもなかなか下がらない（下がりは上がりの1/10の速さ） */
 const chrT=clamp(5+Math.max(0,st-50)*0.4+Math.max(0,fa-60)*0.4+Math.max(0,sp-70)*0.3+Math.max(0,infl-30)*0.2,0,60);
 Y.chronic+=(chrT-Y.chronic)*Math.min(1,(chrT>Y.chronic?0.002:0.0002)*dt);
 if(Y.head>Y.maxHead)Y.maxHead=Y.head;
 if(Y.sore>Y.maxSore)Y.maxSore=Y.sore;
 if(Y.chronic>Y.maxChr)Y.maxChr=Y.chronic;
 if((Y.head>70||Y.chronic>50)&&Y.logDay!==d){Y.logDay=d;lg('warn','痛みが強い状態が続いています（睡眠・ストレス・水分を確認）')}
},
onAction(id){
 const Y=S.pn;if(!Y)return;
 /* 繰り返し効果（2026-12-09 Claude）：運動を続けているほど、同じ運動でも筋肉痛が起きにくい（McHugh 2003）。
    毎日運動する自律モードで筋肉痛が常に最大になる不具合を直した。前の負荷は半減期2日で減ってから足し、足す量は慣れ cond で減らす。 */
 const addLoad=(amt,fit)=>{
  const gap=Y.exAt>-9999?Math.max(0,(S.min-Y.exAt)/1440):99;
  const old=Y.load*Math.pow(0.5,gap/2),inc=clamp(old+amt*(1-(Y.cond||0)),0,100)-old;
  if(old<=0.5||Y.exAt<0||S.min-Y.exAt>168*60)Y.exAt=S.min;
  else if(inc>0)Y.exAt=(Y.exAt*old+S.min*inc)/(old+inc);
  Y.load=old+inc;Y.cond=Math.min(0.85,(Y.cond||0)+fit);
 };
 if(id==='exercise')addLoad(40,0.3);
 if(id==='walk')addLoad(8,0.03);
},
panel(t){
 if(t!=='physio')return '';
 const Y=S.pn;if(!Y)return '';
 const total=Math.round(Math.max(Y.head,Y.sore,Y.chronic));
 const cards='<div class="cards">'+xcard('頭痛の目安',Math.round(Y.head),'睡眠不足・ストレス・脱水で上がる')+xcard('筋肉痛',Math.round(Y.sore),'運動の1〜3日後に最も強い')+xcard('慢性痛の目安',Math.round(Y.chronic),'負担が続くとゆっくり上がる')+xcard('運動への慣れ',Math.round((Y.cond||0)*100)+'%','続けるほど筋肉痛が起きにくい')+xcard('痛み（最も強いもの）',total,'今日の最大 頭痛 '+Math.round(Y.maxHead)+'／筋肉痛 '+Math.round(Y.maxSore))+'</div>';
 const note='<div class="li sub">頭痛は緊張型頭痛（ICHD-3）の目安、筋肉痛は遅発性筋肉痛（運動後24〜72時間でピーク、5〜7日で消失）の目安、慢性痛は長引く痛みの目安です。運動を続けていると同じ運動でも筋肉痛が起きにくくなります（繰り返し効果：McHugh 2003。ゲームでは最大85%減）。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('痛みの内訳（頭痛・筋肉痛・慢性痛）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、集中・疲労・睡眠への配線に使う）。いまは表示と記録だけ。 */
function pnHead(){return (S.pn&&S.pn.head)||0}
function pnSore(){return (S.pn&&S.pn.sore)||0}
function pnChronic(){return (S.pn&&S.pn.chronic)||0}
function pnTotal(){return Math.max(pnHead(),pnSore(),pnChronic())} /* 二重計上を避けるため合計ではなく最大値。配線時に合算するなら上限と係数を再調整する */
