/* ホーム概要（簡易まとめ・状態アドバイス・行動ガイド）。既存データは削らない。数値は模擬値であり医学的な値ではない。 */
function homeOverviewHTML(){
 const P=S.ph||{};
 const hyd=S.hydration==null?60:S.hydration;
 const pain=P.pain==null?0:P.pain;
 const st=emotion();
 const tips=[];
 if(S.sleepPressure>70)tips.push('眠気が強いので、睡眠をとると回復します。');
 if(S.fatigue>70)tips.push('疲労が高いので、休息をとると回復します。');
 if(S.stress>60)tips.push('ストレスが高いので、瞑想や会話で落ち着けます。');
 if(hyd<40)tips.push('水分が少なめです。食事や入浴などでこまめに整えましょう。');
 if(S.hunger>70)tips.push('空腹です。食事や自炊でエネルギーを補えます。');
 if(!tips.length)tips.push('大きな問題は見られません。');
 const guide='<details class="home-guide"><summary>行動の簡易ガイド（体と脳への影響）</summary><ul>'
  +'<li><b>休息・睡眠</b>：疲労と睡眠圧を下げ、前頭前野の制御力や記憶の定着を助けます。</li>'
  +'<li><b>散歩・日光浴</b>：持久力やビタミンD、セロトニンに働きかけ、午後の気分低下を抑えます。</li>'
  +'<li><b>入浴</b>：深部体温を一時的に上げ、緊張・ストレス・痛みを和らげて入眠を助けます。</li>'
  +'<li><b>食事・自炊</b>：空腹・血糖・水分・電解質を補い、集中力や体力の維持につながります。</li>'
  +'</ul></details>';
 return xpanel('はじめに見る情報（簡易まとめ）','<div class="cards">'
  +xcard('状態',st,'いまの様子')
  +xcard('気分',Math.round(S.mood),'今の気分')
  +xcard('集中',Math.round(S.focus),'今の集中')
  +xcard('疲労',Math.round(S.fatigue),'今の疲労')
  +xcard('睡眠圧',Math.round(S.sleepPressure),'眠気の目安')
  +xcard('水分',Math.round(hyd),'体内の水分')
  +xcard('痛み',Math.round(pain),'炎症・疲労・病気からの痛み')
  +'</div><div class="li sub">アドバイス：'+tips.join(' ')+'</div>'
  +guide
  +'<div class="li sub">詳細は「生理」「意識」「脳・神経」「記憶・習慣」「環境」「人間関係」「データ」タブで見られます。数値は模擬値であり、医学的な値ではありません。</div>');
}
extReg({name:'home',render(){
 if(EXT.tab!=='sim'||typeof document==='undefined')return;
 const col=$('colC');if(!col)return;
 let box=$('homeOverview');
 if(!box){box=document.createElement('div');box.id='homeOverview';col.insertBefore(box,col.firstChild)}
 setHTML('homeOverview',homeOverviewHTML());
}});
