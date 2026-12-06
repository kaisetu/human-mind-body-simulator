/* 感覚入力と視床の門番・順応・網様体賦活系（簡略化モデル）。
   ROADMAP 2「脳を、身体状態と行動の結果を受け取るシステムとして強化する」の一歩。
   出典：Kandel, Schwartz & Jessell『神経科学の原理』第5版（視床中継・感覚順応）、
   Saper ほか 2005（睡眠・覚醒の調節、視床と網様体賦活系のはたらき）。
   視床は嗅覚を除く感覚を中継し、注意・覚醒に応じて信号を選ぶ。
   係数はゲーム用。画面では「簡略化したモデル」「表示値は実測値・医学的基準・診断値ではありません」と明記している。
   配線（index.html への <script> 追加）は index.html を触る open PR #7・#9・#32 が片付いてから別途行う。
   読み込み順は ext-attention.js の後（attentionInterrupt を使うため）。 */
extReg({name:'sens',defaults(){return{vis:50,aud:35,tac:30,olf:25,gate:0.85,adapt:0,novel:0,load:40,ras:50,ovMin:0,lastNovel:0,prevLoad:40}},
step(dt){
 const U=S.sens||{},h=hour(),aw=!S.asleep,st=aw?null:sleepStage(S.min-S.sleepStart);
 const k=(r)=>Math.min(1,r*dt);
 const lag=(v,t,r)=>v+(t-v)*k(r);
 const work=S.curAct==='work'&&S.min<S.busyUntil;
 /* 感覚入力の目安（行動・時刻・体内状態から。実測ではなく模擬値） */
 const visT=aw?(h>=6&&h<18?75:25):5;
 const audT=aw?(work?55:35):8;
 const tacT=aw?clamp(30+(S.exBoost||0)*0.4,0,100):15;
 const olfT=aw?clamp(25+(S.hunger||0)*0.3,0,100):10;
 U.vis=lag(typeof U.vis==='number'?U.vis:50,visT,0.1);
 U.aud=lag(typeof U.aud==='number'?U.aud:35,audT,0.1);
 U.tac=lag(typeof U.tac==='number'?U.tac:30,tacT,0.1);
 U.olf=lag(typeof U.olf==='number'?U.olf:25,olfT,0.1);
 /* 視床の門番：深い睡眠で閉じ、覚醒で開く。レム睡眠では中間 */
 const gateT=!aw?(st==='d'?0.15:st==='r'?0.45:0.3):clamp(0.7+(typeof alertness==='function'?(alertness()-50)/200:0),0.5,1);
 U.gate=lag(typeof U.gate==='number'?U.gate:0.85,gateT,0.08);
 /* 新規性：入力の変化が大きいと上がる。順応：入力が安定すると上がり、知覚を鈍らせる */
 const raw=(U.vis+U.aud+U.tac+U.olf)/4;
 const chg=Math.abs(raw-(typeof U.prevLoad==='number'?U.prevLoad:raw));
 U.novel=lag(typeof U.novel==='number'?U.novel:0,clamp(chg*2,0,100),0.2);
 U.adapt=lag(typeof U.adapt==='number'?U.adapt:0,chg<2?1:0,0.02);
 U.prevLoad=raw;
 /* 知覚される負荷：視床ゲートと順応で絞られたもの。嗅覚は視床を経ないのでゲートの影響を半分にする */
 const perc=((U.vis+U.aud+U.tac)/3)*U.gate*(1-U.adapt*0.45)+U.olf*(1-U.adapt*0.45)*(0.5+0.5*U.gate);
 U.load=lag(typeof U.load==='number'?U.load:40,clamp(perc,0,100),0.15);
 /* 網様体賦活系の駆動：知覚負荷と新規性で上がり、睡眠圧で下がる */
 const rasT=clamp(U.load*0.6+(U.novel>40?20:0)+(aw?10:0)-(S.sleepPressure||0)*0.2,0,100);
 U.ras=lag(typeof U.ras==='number'?U.ras:50,rasT,0.1);
 /* 新しい刺激が急に入ると注意がそちらへ向く（2時間に1回まで） */
 if(aw&&U.novel>55&&typeof attentionInterrupt==='function'&&(S.min-(U.lastNovel||0)>120)){U.lastNovel=S.min;attentionInterrupt('新しい刺激に気づいた','interrupt')}
 /* 感覚過負荷が続くと疲れやすくなる */
 if(U.load>75)U.ovMin=(U.ovMin||0)+dt;else U.ovMin=Math.max(0,(U.ovMin||0)-dt);
 if((U.ovMin||0)>30)S.fatigue=clamp(S.fatigue+(U.ovMin-30)*0.002*dt,0,100);
},
panel(t){
 if(t!=='brain')return '';
 const U=S.sens||{};
 const n=(v,d)=>(typeof v==='number'?v:d);
 return xpanel('感覚入力と視床の門番（簡略化モデル）','<div class="cards">'
 +xcard('視覚',Math.round(n(U.vis,50)),'昼は強く、夜・睡眠中は弱い（模擬値）')
 +xcard('聴覚',Math.round(n(U.aud,35)),'作業中は高め、睡眠中は低い（模擬値）')
 +xcard('触覚・固有感覚',Math.round(n(U.tac,30)),'運動で上がる（模擬値）')
 +xcard('嗅覚',Math.round(n(U.olf,25)),'空腹時は食べ物の匂いに敏感（模擬値）')
 +'</div><div class="cards">'
 +xcard('視床ゲート',n(U.gate,0.85).toFixed(2),'深い睡眠で閉じ、覚醒で開く')
 +xcard('順応',Math.round(n(U.adapt,0)*100)+'%','同じ刺激が続くと知覚が鈍る')
 +xcard('新規性',Math.round(n(U.novel,0)),'入力の変化の大きさ')
 +xcard('感覚負荷',Math.round(n(U.load,40)),'知覚される刺激の総量（模擬値）')
 +'</div><div class="cards">'
 +xcard('網様体賦活系の駆動',Math.round(n(U.ras,50)),'覚醒を支える脳幹からの信号（模擬値）')
 +'</div><div class="li sub">視床は嗅覚を除く感覚を中継し、覚醒度に応じて信号を選びます。同じ刺激が続くと受容体と神経回路が順応して感じにくくなり、急な変化は網様体賦活系を通じて覚醒と注意を高めます。表示値は実測値・医学的基準・診断値ではありません。</div>');
}});
