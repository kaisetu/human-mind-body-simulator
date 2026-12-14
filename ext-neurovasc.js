/* 有効な0を欠損値と区別する。 */
function nvInput(v,fallback){return Number.isFinite(v)?v:fallback}
/* 脳の血流と酸素：神経血管カップリング（神経活動→血流増加→酸素・栄養の供給）。
   脳の活動（SNN の平均発火率）が上がると、その分だけ血流が増えて酸素と栄養が届く。
   供給が需要に追いつかないとき（脱水・低酸素・低血圧など）は「脳のぼんやり感」が上がる。
   需要は脳シミュ（ext-snn-core.js）が読めないときは覚醒・集中からの推定に切り替える。
   出典：Roy & Sherrington (1890) J Physiol「脳の血流調節」；Attwell ほか (2010) Nature 468:232-243
   「グリアと神経による脳血流の制御」；Iadecola (2017) Neuron 96:17-42「神経血管ユニット（The neurovascular unit coming of age）」（書誌は2026-12-09にClaudeが訂正）。
   係数（12Hz=需要1倍、血流の上限+40%、追従の速さなど）はゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への組み込みは、index.html に触れている open PR（#7・#9）の解消と、
   ext-snn-core.js の読み込み復旧（pr-body-index-restore.md）の後に行う。 */
extReg({name:'nv',defaults(){return{cbf:100,o2:100,fog:0,dem:1,maxFog:0,day:1}},
step(dt){
 const Y=S.nv;if(!Y)return;
 const P=S.ph||{};
 const d=dayNo();
 if(d!==Y.day){Y.maxFog=0;Y.day=d}
 /* 需要：脳シミュの平均発火率（12Hz で 1倍）。読めないときは覚醒・集中から推定する */
 let dem,src='推定';
 if(typeof SNN!=='undefined'&&SNN.ready&&SNN.rate){
  let s=0,n=0;for(const k in SNN.rate){const v=SNN.rate[k];if(typeof v==='number'&&Number.isFinite(v)){s+=v;n++}}
  if(n){dem=clamp((s/n)/12,0.3,2.0);src='脳シミュ'}
 }
 if(dem===undefined){
  const aw=!S.asleep,st=aw?null:sleepStage(S.min-S.sleepStart);
  dem=aw?clamp(0.6+0.4*(nvInput(S.arousal,50))/100+0.3*(nvInput(S.focus,50))/100,0.3,2.0):(st==='d'?0.55:st==='r'?1.0:0.75);
 }
 Y.dem=dem;Y.src=src;
 /* 供給力：血液量・酸素飽和度・収縮期血圧の重み付き（脱水や低酸素で下がる） */
 const sup=clamp((P.bv||100)/100*0.5+(P.spo2||98)/98*0.3+(P.sys||118)/118*0.2,0.5,1.2);
 /* 血流は需要を追うが、供給力の上限（安静時の140%まで）を超えられない。遅れて追従する */
 const cbfT=Math.min(100*dem,140*sup);
 Y.cbf+=(cbfT-Y.cbf)*Math.min(1,0.08*dt);
 /* 酸素・栄養の届き具合：血流×酸素飽和度×血糖（安静時=100）。100超えは飽和度ではなく届き具合の指数 */
 const gl=clamp((S.glucose||90)/90,0.7,1.1);
 Y.o2=Y.cbf*(P.spo2||98)/98*gl;
 /* 需要に対して届きが足りない分だけ「脳のぼんやり感」が上がり、足りれば下がる */
 const fogT=clamp(100*dem-Y.o2,0,50)*2;
 Y.fog+=(fogT-Y.fog)*Math.min(1,0.05*dt);
 if(Y.fog>Y.maxFog)Y.maxFog=Y.fog;
},
panel(t){
 if(t!=='brain')return '';
 const Y=S.nv;if(!Y)return '';
 const cards='<div class="cards">'+xcard('脳血流',Math.round(Y.cbf)+'%','安静時=100%。活動で増える')+xcard('酸素・栄養の届き具合',Math.round(Y.o2)+'%','血流×酸素飽和度×血糖')+xcard('脳の需要',Y.dem.toFixed(2)+'倍','脳シミュの平均発火率から')+xcard('脳のぼんやり感',Math.round(Y.fog),'血流不足で上がる（今日の最大 '+Math.round(Y.maxFog)+'）')+'</div>';
 const srcNote=(Y.src==='脳シミュ')?'需要は脳シミュの平均発火率（12Hz=1倍）から計算しています。':'脳シミュの読み込みがまだのため、需要は覚醒・集中からの推定です。';
 const note='<div class="li sub">脳が働くと、その場所の血流が増えて酸素と栄養が届きます（神経血管カップリング：Roy & Sherrington 1890；Attwell ほか 2010）。脱水・低酸素・低血圧では供給が需要に追いつかず、ぼんやり感が上がります。'+srcNote+'簡略化したモデルで、診断や助言ではありません。</div>';
 return xpanel('脳の血流と酸素（神経血管カップリング）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、注意・意識への配線に使う）。いまは表示と記録だけ。 */
function nvFog(){return (S.nv&&S.nv.fog)||0}
