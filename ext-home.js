extReg({name:'home',panel(t){
 if(t!=='body')return '';
 const P=S.ph||{};
 const st=emotion();
 const tips=[];
 if(S.sleepPressure>70)tips.push('眠気が強いので、睡眠をとると回復します。');
 if(S.fatigue>70)tips.push('疲労が高いので、休息をとると回復します。');
 if(S.stress>60)tips.push('ストレスが高いので、瞑想や会話で落ち着けます。');
 if((S.hydration||60)<40)tips.push('水分が少なめです。');
 if(S.hunger>70)tips.push('空腹です。');
 if(!tips.length)tips.push('大きな問題は見られません。');
 return xpanel('はじめに見る情報（簡易まとめ）','<div class="cards">'+xcard('状態',st,'いまの様子')+xcard('気分',Math.round(S.mood),'今の気分')+xcard('集中',Math.round(S.focus),'今の集中')+xcard('疲労',Math.round(S.fatigue),'今の疲労')+xcard('睡眠圧',Math.round(S.sleepPressure),'眠気の目安')+xcard('水分',Math.round(S.hydration||60),'体内の水分')+xcard('痛み',Math.round(P.pain||0),'炎症・疲労・病気からの痛み')+'</div><div class="li sub">アドバイス：'+tips.join(' ')+'</div><div class="li sub">詳細は「脳・神経」「生理」「環境」「記憶・習慣」「人間関係」などのタブで見られます。数値は模擬値であり、医学的な値ではありません。</div>');
}});
