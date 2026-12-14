/* 有効な0を欠損値と区別する。 */
function icInput(v,fallback){return Number.isFinite(v)?v:fallback}
/* 内受容と感情（簡略化したモデル。作業：Claude。ROADMAP の3「意識・自己モデルは、身体と脳の状態から生じる結果として扱う」）
   脳は、心臓・呼吸・おなか・体温・痛み・疲れなど体の中の信号を受け取り、「いまの体はこのはず」という予測と比べ、そのずれ（予測誤差）から
   感情を組み立てる、という考え方（Seth 2013、Barrett & Simmons 2015）。右の前部島皮質の活動は、心拍を感じ取る正確さを予測する（Critchley ほか 2004）。
   体の感覚には、正確さ・感じやすさ・気づき（自信と正確さの対応）の3つがあり、別々に変わる（Garfinkel ほか 2015）。
   ここでは、体の信号（0〜1）と、約3時間かけて追いかける予測のずれを「身体のサプライズ」とし、同じ高ぶりでも状況の読み方で「わくわく」にも
   「不安」にもなる、とする。正確さ・感じやすさの式、不安への小さな上乗せ、瞑想の効果の大きさはこの作品の仮説（ゲーム用）。
   出典は ext-about3.js と sources/2026-12-07b.md。書き込むのは S.anxiety・S.mood の小さな量だけ（呼吸は ext-resp.js の S.resp.vent を読む）。 */
const IC_K=['h','b','g','t','p','f'],IC_W={h:1.2,b:1,g:0.6,t:0.8,p:1,f:0.4},IC_N={h:'心臓の鼓動',b:'呼吸',g:'おなか・のどの渇き',t:'体温・寒さ',p:'痛み',f:'疲れ'};
const IC_L={calm:'平静',ex:'運動後',anx:'不安・緊張',exc:'わくわく',unk:'理由が不明'};
function icTr(){return 1-Math.exp(-((S.counts&&S.counts.meditate)||0)/40)}
function icSig(){
 const P=S.ph||{},R=S.resp||{},z=S.asleep;
 return{h:clamp(((S.hr||62)-(z?52:62))/40,0,1),b:clamp(Math.abs((icInput(R.vent,1))-(z?0.88:1))/1.2,0,1),
  g:clamp(Math.max((S.hunger||0)-45,0)/55+Math.max((P.thirst||0)-40,0)/60,0,1),t:clamp(Math.abs((P.core||36.6)-36.6)/1.5+(P.shiver||0)/100,0,1),
  p:clamp((P.pain||0)/60,0,1),f:clamp(((S.fatigue||0)-45)/55,0,1)};
}
function icAcc(){return clamp(0.4+0.2*(icInput(S.focus,50))/100+0.25*icTr()+0.15*icSig().h-0.15*(S.sleepPressure||0)/100,0.1,0.95)}
function icSens(){return clamp(0.3+0.4*(S.anxiety||0)/100+0.15*icTr(),0.1,0.95)}
/* 体の高ぶり（心拍・呼吸）の解釈：運動のせいならそれと分かり、そうでなければ気分や記憶の調子で「楽しみ」にも「危ない」にも読まれる（仮説） */
function icLabel(){
 const s=icSig();
 if((s.h+s.b)/2<0.18)return{k:'calm',t:'体は落ち着いている'};
 if((S.exBoost||0)>15)return{k:'ex',t:'体を動かした後の高ぶり（原因がはっきりしている）'};
 const v=clamp((S.mood-50)/50+(typeof memTone==='function'?memTone():0)*0.5,-1,1);
 if(S.anxiety>45||v<-0.1)return{k:'anx',t:'同じ高ぶりを「危ない」と読んでいる'};
 if(v>0.15)return{k:'exc',t:'同じ高ぶりを「楽しみ」と読んでいる'};
 return{k:'unk',t:'高ぶりの理由がはっきりしない'};
}
/* 気づき（自信が正確さの高低に合って動く度合い）：練習・注意で上がり、眠気で下がる。不安（感じやすさ）では変わらない（仮説。3つは別々に変わる） */
function icMeta(){return clamp(0.3+0.45*icTr()+0.2*(icInput(S.focus,50))/100-0.2*(S.sleepPressure||0)/100,0.05,0.95)}
/* 心拍を数える課題（25・35・45 秒）：正確さ＝1−|実際−数えた|÷両者の平均 の平均。自信は感じやすさ（不安）で偏る */
function icRun(manual){
 const I=S.ic;if(!I||S.asleep)return false;
 const hr=S.hr||62,ac=icAcc(),rows=[];let a=0;
 for(const sec of [25,35,45]){
  const real=Math.max(1,Math.round(hr*sec/60)),cnt=Math.max(0,Math.round(real*(0.55+0.45*ac)*(1+(rnd()+rnd()-1)*0.2*(1.2-ac))));
  a+=1-Math.abs(real-cnt)/((real+cnt)/2);rows.push(sec+'秒：実際 '+real+'／数えた '+cnt);
 }
 a/=3;
 const cf=clamp(0.25+0.6*icSens()+0.2*ac+(rnd()-0.5)*0.1,0,1),aw=clamp(icMeta()+(rnd()-0.5)*0.12,0.05,0.95);
 I.T.unshift({m:S.min,acc:+a.toFixed(2),cf:+cf.toFixed(2),aw:+aw.toFixed(2),hr:Math.round(hr),rows:rows.join('、')});
 if(I.T.length>12)I.T.length=12;
 I.n++;I.last=S.min;
 if(manual)lg('mind','心臓の鼓動を数えてみた（正確さ '+Math.round(a*100)+'%）。');
 return true;
}
function uiIcRun(){if(!S.ic)return;if(S.asleep)lg('mind','眠っているので課題はできない。');else icRun(true);render()}
extReg({name:'ic',defaults(){return{q:{h:0,b:0,g:0,t:0,p:0,f:0},pe:0,T:[],n:0,last:-9999,logAt:-9999,lb:'calm'}},
step(dt){
 const I=S.ic;if(!I)return;
 const s=icSig(),a=1-Math.exp(-dt/180);let e=0,w=0;
 for(const k of IC_K){e+=IC_W[k]*Math.abs(s[k]-I.q[k]);w+=IC_W[k];I.q[k]+=(s[k]-I.q[k])*a}
 I.pe=clamp(100*e/(w*0.55));
 if(S.asleep)return;
 const lb=icLabel(),se=icSens();I.lb=lb.k;
 if(lb.k==='anx'&&I.pe>25)S.anxiety=clamp(S.anxiety+0.03*(I.pe/100)*(0.5+se)*dt); /* 高ぶりを危ないと読むと、不安が少し増える（仮説。上限は小さい） */
 else if(lb.k==='exc'&&I.pe>25)S.mood=clamp(S.mood+0.01*(I.pe/100)*dt);
 if(I.pe>55&&S.min-I.logAt>=180&&(lb.k==='anx'||lb.k==='exc')){I.logAt=S.min;lg('mind',lb.k==='anx'?'鼓動や呼吸の変化が気になって、胸がざわつく。':'胸が高鳴っている。悪くない感じだ。')}
 if(S.min-I.last>=720)icRun(false);
},
panel(t){
 if(t!=='mind'||!S.ic)return '';
 const I=S.ic,s=icSig(),a=I.T[0],lb=icLabel();
 const cards='<div class="cards">'+
  xcard('身体のサプライズ',Math.round(I.pe),'体の信号と予想のずれ（0〜100）')+
  xcard('いまの解釈',IC_L[lb.k],lb.t)+
  xcard('正確さ',a?Math.round(a.acc*100)+'%':'—','心拍を数える課題の最新の成績')+
  xcard('感じやすさ',Math.round(icSens()*100),'体の感覚に注意が向く度合い（不安で上がる仮説）')+
  xcard('気づき',a?Math.round(a.aw*100)+'%':'—','自信が正確さに合って動く度合い（不安では変わらない仮説）')+
  xcard('自信のずれ',a?(a.cf>=a.acc?'+':'−')+Math.round(Math.abs(a.cf-a.acc)*100):'—','自信が正確さより高い（＋）・低い（−）')+'</div>';
 const bars=IC_K.map(k=>hbar(IC_N[k],s[k]*100,Math.round(s[k]*100)+'（予想 '+Math.round(I.q[k]*100)+'）','#c77dff')).join('');
 const last=a?'<div class="li sub">最新の心拍を数える課題（心拍 '+a.hr+'）：'+a.rows+'</div>':'';
 const btn='<button onclick="uiIcRun()">心拍を数える課題をやってみる</button>';
 const note='<div class="li sub">脳は、体の中の信号（心臓・呼吸・おなか・体温・痛み・疲れ）を、「いまの体はこのはず」という予想と比べ、そのずれから感情をつくる、という考え方の簡略化したモデルです。同じ体の高ぶりでも、状況の読み方で「わくわく」にも「不安」にもなります。体の感覚の「正確さ」「感じやすさ」「気づき」は別々に変わります。式と効果の大きさはこの作品の仮説です。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('内受容と感情（簡略化したモデル）',cards+bars+last+btn+note);
}});
