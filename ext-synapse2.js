/* シナプス動態の拡張：形成・刈り込み・学習・睡眠恒常性（代表集団モデル）。
   既存 ext-synapse.js（PR #24、S.sy）の拡張。総数は S.sy と共有し、こちらは
   領域別シェア・新規性による形成ブースト・発達段階別の刈り込み倍率・
   レム／深睡眠の違い・恒常性負荷（debt）の追跡と表示を担当する。
   S.sy がまだ無い場合（#24 未マージ）は S.syn2.total を自立した総数として動かす。
   出典：Azevedo ほか 2009（成人男性脳のニューロン平均 86.1±8.1 billion。シナプス数は測定していない）。
   総シナプス数 1e14 は Institute of Medicine 1991（National Academies Press）の概算（約1,000億ニューロン×約1,000接続）を参考にした桁の目安で、直接計測値ではない。
   Huttenlocher 1979・Huttenlocher & Dabholkar 1997（幼児期の過剰産生と刈り込み）、
   Bliss & Lømo 1973（LTP）、Tononi & Cirelli 2006・2014（シナプス恒常性仮説 SHY）、
   McEwen 2007・Burke & Barnes 2006（ストレス・加齢と可塑性）。
   係数・領域シェアはゲーム用（領域シェア 78/16/2/4 は仮の配分）。簡略化したモデル。
   診断や助言ではありません。eff の書き込みは既存モジュールに任せ、こちらは表示しない。
   index.html への組み込みは、index.html に触れている open PR（#7・#9・#32）の解消後に行う。
   dt はゲーム内「分」（engine-sim.js の advance() は 0〜5 分刻み）。 */
function syn2Regions(Y){const D={ctx:0.78,cb:0.16,hip:0.02,ot:0.04};if(!Y.regions||typeof Y.regions!=='object'||Array.isArray(Y.regions))Y.regions={...D};else{for(const k in D)Y.regions[k]=clamp(Number.isFinite(Y.regions[k])?Y.regions[k]:D[k],0,1);const s=Object.values(D).reduce((a,_,i)=>a+Y.regions[Object.keys(D)[i]],0);if(s>0)for(const k in D)Y.regions[k]/=s;else Y.regions={...D}}return Y.regions}
function syn2Validate(Y){
 if(!Y||typeof Y!=='object'||Array.isArray(Y))return null;
 for(const [k,v] of Object.entries({total:1e14,debt:0,novelty:0,formed:0,pruned:0,logDay:0}))if(!Number.isFinite(Y[k]))Y[k]=v;
 Y.total=clamp(Y.total,9.5e13,1.05e14);Y.debt=clamp(Y.debt,0,100);Y.novelty=clamp(Y.novelty,0,1);
 Y.formed=clamp(Y.formed,0,1e14);Y.pruned=clamp(Y.pruned,0,1e14);
 if(!Number.isFinite(Y.day))Y.day=dayNo();Y.day=Math.max(1,Math.floor(Y.day));
 Y.logDay=Math.max(0,Math.floor(Y.logDay));
 if(!['infant','child','adol','adult','elder'].includes(Y.stage))Y.stage='adult';
 syn2Regions(Y);return Y;
}
extReg({name:'syn2',defaults(){return{total:1e14,regions:{ctx:0.78,cb:0.16,hip:0.02,ot:0.04},debt:0,novelty:0,formed:0,pruned:0,stage:'adult',logDay:0,day:1}},
step(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 const Y=syn2Validate(S.syn2);if(!Y)return;
 dt=Math.min(dt,5);
 const focus=clamp(Number.isFinite(S.focus)?S.focus:50,0,100);
 const d=dayNo();
 if(d!==Y.day){Y.formed=0;Y.pruned=0;Y.day=d}
 /* 発達段階：ゲームに年齢の入力が無いため現状は成人固定。倍率は設計の記録。 */
 const stages={infant:1.8,child:1.8,adol:1.3,adult:1,elder:1.15};const sm=Object.prototype.hasOwnProperty.call(stages,Y.stage)?stages[Y.stage]:1;
 /* 経験の新規性：直近6時間の記憶の行動の種類数から。強い印象は新規性を押し上げる */
 let nov=0;const acts=Object.create(null);const mem=Array.isArray(S.mem)?S.mem:[];let rec=0;
 for(const m of mem){if(!m||!Number.isFinite(m.m)||m.m>S.min)continue;if(S.min-m.m>360)break;rec++;acts[m.a]=1;if(S.min-m.m<=120&&Math.abs(m.v||0)>=0.7)nov=Math.max(nov,0.7)}
 nov=Math.max(nov,clamp(Object.keys(acts).length/5,0,1));
 Y.novelty=nov;
 const learn=(S.curAct==='work'?1:(S.curAct==='journal'||S.curAct==='talk')?0.4:0)*(focus/100);
 /* 覚醒中の恒常性負荷：学びと新規性で少し上がり、疲労・ストレスが高いとさらに上がる */
 const sf=Math.max(0,((Number.isFinite(S.stress)?S.stress:0)-50)/50),ff=Math.max(0,((Number.isFinite(S.fatigue)?S.fatigue:0)-50)/50);
 if(!S.asleep)Y.debt=clamp(Y.debt+(0.05*learn*(0.5+nov)+0.3*sf+0.4*ff)*dt,0,100);
 /* 共有する総数：S.sy があればそちら、無ければ自立した S.syn2.total */
 const sy=typeof EXT!=='undefined'&&EXT.mods.some(m=>m.name==='sy')&&S.sy&&Number.isFinite(S.sy.total)?S.sy:null;
 let tot=sy?sy.total:Y.total;
 /* 新規性による形成ブースト（既存モジュールの学びによる形成とは別の、新規経験の分） */
 const dF=2e6*nov*learn*dt;
 /* 未使用の刈り込み：発達段階倍率×未使用度。未使用度は集中度の低さと近況の乏しさから */
 const unused=clamp(0.5*(1-focus/100)+0.5*(1-Math.min(1,rec/6)),0,1);
 const dP=tot*Math.min(0.002,1e-8*sm*(0.3+0.7*unused)*dt);
 tot=clamp(tot+dF-dP,9.5e13,1.05e14);
 Y.total=tot;if(sy)sy.total=tot;
 Y.formed=clamp(Y.formed+dF,0,1e14);Y.pruned=clamp(Y.pruned+dP,0,1e14);
 /* 睡眠時の恒常性：深い睡眠で負荷を大きく減らし、レム睡眠では小さく減らす
    （シナプス恒常性仮説。総数のダウンセリング自体は既存モジュールに任せる） */
 if(S.asleep&&typeof sleepStage==='function'&&S.sleepStart!=null){
  const st=sleepStage(S.min-S.sleepStart);
  if(st==='d')Y.debt=Math.max(0,Y.debt-1.5*dt);
  else if(st==='r')Y.debt=Math.max(0,Y.debt-0.5*dt);
 }
 if(Y.debt>80&&Y.logDay!==d){Y.logDay=d;lg('warn','睡眠恒常性の負荷の目安が高くなっています（深い睡眠や休息で整理されます）')}
},
panel(t){
 if(t!=='brain')return '';
 const Y=syn2Validate(S.syn2);if(!Y)return '';
 const r=syn2Regions(Y);
 const fmt=function(v){return (Y.total*v/1e12).toFixed(1)};
 const cards='<div class="cards">'+xcard('大脳皮質のシナプス','約'+fmt(r.ctx)+'兆個','全体の '+Math.round(r.ctx*100)+'%（仮の配分）')+xcard('小脳のシナプス','約'+fmt(r.cb)+'兆個','全体の '+Math.round(r.cb*100)+'%（仮の配分）')+xcard('海馬のシナプス','約'+fmt(r.hip)+'兆個','全体の '+Math.round(r.hip*100)+'%（仮の配分）')+xcard('その他のシナプス','約'+fmt(r.ot)+'兆個','全体の '+Math.round(r.ot*100)+'%（仮の配分）')+xcard('睡眠恒常性の負荷',Math.round(Y.debt)+' / 100','深い睡眠で減る')+xcard('今日の形成','+'+(Y.formed/1e8).toFixed(1)+'億個','新規性のある学びで増える')+xcard('今日の刈り込み','-'+(Y.pruned/1e8).toFixed(1)+'億個','未使用の結合が整理される')+xcard('経験の新規性',Math.round(Y.novelty*100)+'%','直近の記憶の種類から')+'</div>';
 const note='<div class="li sub">シナプス動態の拡張です。覚醒中の学びや新規経験で結合の形成が進み、睡眠中（特に深い睡眠）の恒常性維持で負荷が整理される仕組みを模しています（シナプス恒常性仮説：Tononi & Cirelli 2006, 2014。発達期の過剰産生と刈り込み：Huttenlocher 1979）。領域配分と係数はゲーム用の仮定で、実測値ではありません。簡略化したモデルで、診断や助言ではありません。</div>';
 return xpanel('シナプス動態（形成・刈り込み・睡眠恒常性）',cards+note);
}});
