/* カフェインの耐性と離脱（簡略化したモデル。作業：Claude、2026-12-08。ROADMAP の2「カフェインの半減期・個人差・離脱」の続き）
   ふだんからカフェインをとる人は、同じ量でも効きが弱くなり（耐性）、とらない時間が続くと離脱の症状（頭痛・だるさ・眠気・集中しにくさ・
   気分の落ち込みなど）が出る。症状は最後の摂取の12〜24時間後に始まり、20〜51時間でピークになり、2〜9日続く（Juliano & Griffiths 2004）。
   頻繁にとる人では耐性が生じ、カフェインをとっても覚醒度は高まらず、離脱は午前の成績を下げた（Rogers ほか 2013）。
   反復摂取への適応（Weibel ほか 2020）、アデノシンの受け手の増加（Fredholm ほか 1999。動物の研究が中心）が考え方の背景。
   習慣の時定数・耐性の最大値 0.6・離脱の大きさ（覚醒度−20・頭痛 +14 など）・300 mg/日で満たされるという目盛りは、この作品の仮説（ゲーム用）。
   覚醒度（alertness）の式を包むので、集中・覚醒・警戒テスト・自律モードの「コーヒーを飲む」判断にも自然に響く。診断や助言ではありません。 */
const CF={habitDay:300,tolMax:0.6,wdAl:20,wdPain:0.7,wdFat:0.012,wdMood:0.015};
function cfWdCurve(h){return h<10?0:h<26?(h-10)/16:h<51?1:Math.exp(-(h-51)/48)} /* 最後の摂取からの時間（h）→ 離脱の強さ 0〜1：10h から上がり、26〜51h がピーク、そのあと約2日の時定数で薄れる */
function cfTol(){const C=typeof S!=='undefined'&&S?S.cf:null;return C?C.tol:0}
function cfWd(){const C=typeof S!=='undefined'&&S?S.cf:null;return C?C.wd/100:0}
/* 覚醒度から引く分（点）：耐性＝カフェインの効きの低下、離脱＝切れたあとの低下。ext-causal.js の「なぜ？」にも出す */
function cfTolPts(){return cfTol()*Math.min(20,((typeof S!=='undefined'&&S?S.caffeine:0)||0)/5)}
function cfWdPts(){return CF.wdAl*cfWd()}
function cfLastH(){const C=S.cf;return C&&C.last>-9999?Math.max(0,(S.min-C.last)/60):-1}
extReg({name:'cf',defaults(){return{habit:0,tol:0,wd:0,dayIn:0,day:1,last:-99999,prev:-1,peak:0,hits:0,hitDay:0,eased:0}},
init(){
 if(typeof alertness==='function'&&!alertness._cf){const o=alertness;alertness=function(){return clamp(o()-cfTolPts()-cfWdPts())};alertness._cf=1}
 if(typeof czReg==='function')czReg(k=>k==='focus'?[['カフェインへの耐性',-0.85*cfTolPts()],['カフェインの離脱',-0.85*cfWdPts()]]:k==='mood'?[['カフェインの離脱',-5*cfWd()]]:null);
},
step(dt){
 const C=S.cf;if(!C)return;
 /* 摂取の検出（コーヒーなどでカフェイン量が、自然に減る分より増えたとき） */
 const cur=S.caffeine||0;if(C.prev<0)C.prev=cur;
 const exp=C.prev*Math.pow(0.5,dt/300);
 if(cur>exp+30){C.dayIn+=cur-exp;if(C.wd>25&&!S.asleep){C.eased++;lg('body','コーヒーで、離脱のだるさ・頭の重さがやわらいだ。')}C.last=S.min}
 C.prev=cur;
 /* 日がかわるごとに、1日の摂取量の移動平均（約5日）から習慣と耐性を更新 */
 const d=dayNo();
 if(d!==C.day){C.habit+=(C.dayIn-C.habit)*0.2;C.dayIn=0;C.day=d;C.tol=+(CF.tolMax*clamp(C.habit/CF.habitDay,0,1)).toFixed(3)}
 /* 離脱：習慣があり、最後の摂取から時間がたつほど強い。上がるのはゆっくり、コーヒーで下がるのは速い */
 const dep=clamp(C.habit/CF.habitDay,0,1),h=C.last>-9999?(S.min-C.last)/60:0;
 const tg=cur>30?0:100*dep*cfWdCurve(h);
 C.wd=clamp(C.wd+(tg-C.wd)*Math.min(1,(tg>C.wd?0.02:0.1)*dt));
 if(C.wd>C.peak)C.peak=+C.wd.toFixed(1);
 const w=C.wd/100;
 if(w>0.02&&!S.asleep){
  S.fatigue=clamp(S.fatigue+CF.wdFat*w*dt);S.mood=clamp(S.mood-CF.wdMood*w*dt);
  if(S.ph&&typeof S.ph.pain==='number')S.ph.pain=clamp(S.ph.pain+CF.wdPain*w*dt);
  if(C.wd>=30&&C.hitDay!==d){C.hitDay=d;C.hits++;lg('body','カフェインが切れて、頭が重くだるい（離脱の症状）。')}
 }
},
panel(t){
 if(t!=='brain'||!S.cf)return '';
 const C=S.cf,h=cfLastH(),dep=clamp(C.habit/CF.habitDay,0,1);
 const st=C.wd>=30?'離脱の症状が出ている':C.habit>=60?'習慣がある（切れると症状が出やすい）':C.habit>=15?'少し習慣がある':'ほとんど習慣がない';
 const body='<div class="cards">'+xcard('1日の摂取の習慣',Math.round(C.habit),'mg/日（約5日の平均）')+xcard('耐性（効きの低下）',Math.round(C.tol/CF.tolMax*100)+'%','覚醒度の上がりが弱まる')+xcard('離脱の強さ',Math.round(C.wd),h>=0?'最後の摂取から '+h.toFixed(1)+' 時間':'まだ摂っていません')+'</div>'+
  hbar('離脱の強さ',C.wd,Math.round(C.wd),'#e76f51')+hbar('習慣（依存の目安）',dep*100,Math.round(dep*100),'#f4a261')+
  '<div class="li">いま：'+st+'。覚醒度への影響：耐性 −'+cfTolPts().toFixed(1)+'、離脱 −'+cfWdPts().toFixed(1)+'（離脱で頭の痛みと疲れも少し増え、気分が少し下がる）。ピーク '+Math.round(C.peak)+'、離脱がやわらいだ回数 '+C.eased+'。</div>'+
  '<div class="li sub">簡略化したモデルです。ふだんからカフェインをとる人は同じ量でも効きが弱まり、とらない時間が続くと、頭痛・疲れ・眠気・集中しにくさ・気分の落ち込みなどの離脱の症状が、最後の摂取の12〜24時間後から出て、20〜51時間でピークになり、2〜9日続くことがあります（Juliano & Griffiths 2004）。頻繁にとる人では耐性が生じ、カフェインをとっても覚醒度は高まらず、離脱は午前の成績を下げました（Rogers ほか 2013）。ゲームでは耐性で効きが最大6割弱まります。習慣の長さ・耐性の最大・症状の大きさは仮説（ゲーム用）で、診断や助言ではありません。</div>';
 return xpanel('カフェインの耐性と離脱（簡略化したモデル）',body);
}});
