/* 有効な0を欠損値と区別する。 */
function glInput(v,fallback){return Number.isFinite(v)?v:fallback}
/* 脳の老廃物排出（グリンパティック系）：覚醒中は神経活動の副産物が脳の細胞間隙に
   たまり、睡眠中は脳脊髄液と間質液の交換が増えて排出が進む、という流れを目安として
   モデル化する。表示と記録だけを行い、集中・疲労・睡眠圧へは書き込まない
   （二重計上を避ける。配線は将来、係数を調整したうえで別PRで行う）。
   出典：Xie et al. 2013, Science 342:373-377（マウスの研究。自然な睡眠では細胞間隙が
   約60%広がり、脳脊髄液と間質液の交換とβアミロイドの排出が増えた）。人への外挿は
   確立していないため、画面でも「マウス研究に基づく目安」と明記する。
   係数（蓄積・排出の速さ、流れの目安値）はゲーム用。簡略化したモデル。
   診断や助言ではありません。
   index.html への組み込みは、index.html に触れている open PR（#7・#9・#32）の
   解消後に行う。 */
extReg({name:'gl',defaults(){return{waste:20,flow:10,cleared:0,sleepMin:0,peak:20,logDay:0,day:1}},
step(dt){
 const Y=S.gl;if(!Y)return;
 const d=dayNo();
 if(d!==Y.day){Y.cleared=0;Y.sleepMin=0;Y.peak=Y.waste;Y.day=d}
 if(S.asleep){
  /* 睡眠中：細胞間隙が広がり、排出の流れが強まる（マウス研究の目安） */
  Y.flow+=(70-Y.flow)*Math.min(1,0.02*dt);
  const before=Y.waste;
  Y.waste*=Math.max(0,1-0.0018*dt*(Y.flow/70));
  Y.cleared+=before-Y.waste;
  Y.sleepMin+=dt;
 }else{
  /* 覚醒中：排出の流れは弱く、神経活動に比例して副産物がたまる */
  Y.flow+=(10-Y.flow)*Math.min(1,0.02*dt);
  const act=0.6+((glInput(S.arousal,50))/100)+((glInput(S.focus,50))/200);
  Y.waste=clamp(Y.waste+0.018*act*dt,0,100);
 }
 if(Y.waste>Y.peak)Y.peak=Y.waste;
 if(Y.waste>85&&Y.logDay!==d){Y.logDay=d;lg('warn','脳の老廃物の蓄積の目安が高くなっています（睡眠が不足しているかもしれません）')}
},
panel(t){
 if(t!=='brain')return '';
 const Y=S.gl;if(!Y)return '';
 const cards='<div class="cards">'+xcard('老廃物の蓄積（目安）',Math.round(Y.waste),'覚醒中にたまり、睡眠中に排出される')+xcard('排出の流れ（目安）',Math.round(Y.flow),S.asleep?'睡眠中で流れが強い':'覚醒中で流れは弱い')+xcard('今日の睡眠中の排出量',Math.round(Y.cleared),'今日の睡眠 '+Math.round(Y.sleepMin)+' 分')+xcard('今日の蓄積の最大',Math.round(Y.peak),'')+'</div>';
 const note='<div class="li sub">グリンパティック系の目安です。マウスの研究（Xie et al. 2013, Science）では、睡眠中に細胞間隙が約60%広がり、脳脊髄液との交換と老廃物の排出が増えました。人への外挿は確立していません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('脳の老廃物排出（グリンパティック系）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、集中・疲労への配線に使う）。いまは表示と記録だけ。 */
function glWaste(){return (S.gl&&S.gl.waste)||0}
function glFlow(){return (S.gl&&S.gl.flow)||0}
