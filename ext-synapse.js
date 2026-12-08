/* シナプス総数：人間の脳と同数（約100兆個）を実数で保持し、増減の動態を表すスケールモデル。
   10^14 個を1つずつ逐次計算することはできないため、総数と増減を実数で保持し、計算は代表値で行う。
   ニューロン数 約860億個（Azevedo ほか 2009）。シナプス総数 約100兆個。
   睡眠中の整理はシナプス恒常性仮説（Tononi & Cirelli 2003; 2014）による。簡略化したモデル。診断や助言ではありません。
   index.html への組み込みは、index.html に触れている open PR（#7・#9）の解消後に行う。 */
extReg({name:'sy',defaults(){return{total:1e14,eff:0.5,prev:1e14,d1:0,day:1}},
step(dt){
 const Y=S.sy;if(!Y)return;
 const d=dayNo();
 if(d!==Y.day){Y.d1=Y.total-Y.prev;Y.prev=Y.total;Y.day=d}
 const aw=!S.asleep,st=aw?null:sleepStage(S.min-S.sleepStart);
 /* 集中した学びで新しい結合が生まれる。仕事は集中、書き出し・会話は弱めの学びとする */
 const learn=(S.curAct==='work'?1:(S.curAct==='journal'||S.curAct==='talk')?0.4:0)*(S.focus/100);
 if(aw&&learn>0)Y.total+=8e6*learn*dt;
 /* 深い睡眠中に弱い結合を刈り込み、全体を少し絞る（恒常性ダウンセリング）。総数はわずかに減る */
 if(st==='d')Y.total*=1-2e-7*dt;
 /* 強い疲労・ストレスが続くと、使われない結合からゆっくり減る */
 if(aw&&(S.fatigue>70||S.stress>70))Y.total*=1-2e-8*dt;
 Y.total=clamp(Y.total,9.5e13,1.05e14);
 /* 有効結合率：学びと睡眠の整理で上がり、疲労・ストレス・睡眠不足で下がる */
 const tg=clamp(0.5+0.15*learn+(st==='d'?0.1:0)-0.15*(S.fatigue/100)-0.1*(S.stress/100)-0.1*(S.sleepPressure/100),0.1,0.95);
 Y.eff+=(tg-Y.eff)*Math.min(1,0.02*dt);
},
/* 印象の強い出来事は結合を強めるきっかけになる（1回あたり最大で約5億個） */
onRemember(a,t,v){
 const Y=S.sy;if(!Y||!v)return;
 Y.total=clamp(Y.total+Math.abs(v)*5e8,9.5e13,1.05e14);
},
panel(t){
 if(t!=='brain')return '';
 const Y=S.sy;if(!Y)return '';
 const tot=(Y.total/1e12).toFixed(2),d1=Y.d1/1e8,tr=(Y.d1>=0?'+':'')+d1.toFixed(1);
 const cards='<div class="cards">'+xcard('シナプス総数','約'+tot+'兆個','人間の脳と同数（約100兆個）')+xcard('有効結合率',Math.round(Y.eff*100)+'%','学びと睡眠の整理で上がる')+xcard('前日からの増減',tr+'億個','1日あたりの正味の変化')+'</div>';
 const note='<div class="li sub">約860億個のニューロン（Azevedo ほか 2009）が、約100兆個のシナプスで結ばれています。10^14 個を1つずつ計算することはできないため、ここでは総数と増減を実数で保持し、代表値で動かすスケールモデルです。集中した学びで新しい結合が生まれ、深い睡眠中に弱い結合が整理されます（シナプス恒常性仮説：Tononi & Cirelli 2003）。簡略化したモデルで、診断や助言ではありません。</div>';
 return xpanel('シナプス総数（人間の脳と同数）',cards+note);
}});

