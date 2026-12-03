/* 初期画面（シミュレーションタブ）の上部に、一般向けの簡易まとめ・状態診断・アドバイスを表示する。
   既存のデータ・機能は一切削除・削減しない。数値は模擬値であり、医学的な値ではない。 */
extReg({name:'home',render(){
 if(typeof document==='undefined'||EXT.tab!=='sim')return;
 const main=$('mainSim');if(!main)return;
 let box=$('homeSummary');
 if(!box){
  box=document.createElement('section');
  box.id='homeSummary';
  box.style.gridColumn='1 / -1';
  main.insertBefore(box,main.firstChild);
 }
 const P=S.ph||{};
 const st=emotion();
 const tips=[];
 if(S.sleepPressure>70)tips.push('眠気が強いので、睡眠をとると回復します。');
 if(S.fatigue>70)tips.push('疲労が高いので、休息をとると回復します。');
 if(S.stress>60)tips.push('ストレスが高いので、瞑想や会話で落ち着けます。');
 if((S.hydration||60)<40)tips.push('水分が少なめです。水を飲むと回復します。');
 if(S.hunger>70)tips.push('空腹です。食事をとると回復します。');
 if((P.bladder||0)>70)tips.push('尿意が高まっています。');
 if(!tips.length)tips.push('大きな問題は見られません。');
 setHTML('homeSummary','<div class="panel"><h2>はじめに見る情報（簡易まとめ）</h2><div class="cards">'+xcard('状態',st,'いまの様子')+xcard('気分',Math.round(S.mood),'今の気分')+xcard('集中',Math.round(S.focus),'今の集中')+xcard('疲労',Math.round(S.fatigue),'今の疲労')+xcard('睡眠圧',Math.round(S.sleepPressure),'眠気の目安')+xcard('水分',Math.round(S.hydration||60),'体内の水分')+xcard('痛み',Math.round(P.pain||0),'炎症・疲労・病気からの痛み')+'</div><div class="li sub">アドバイス：'+tips.join(' ')+'</div><div class="li sub">詳細は「生理」「意識」「脳・神経」「記憶・習慣」「環境」「人間関係」「データ」タブで見られます。数値は模擬値であり、医学的な値ではありません。</div></div>');
}});
