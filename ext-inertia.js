/* 睡眠慣性＝寝起きのぼんやり（簡略化したモデル。作業：Claude、2026-12-08。ROADMAP の2・3）
   眠りから覚めた直後は、注意・反応・気分が落ち、時間とともに薄れる。強い睡眠不足がなければ多くは30分以内だが、睡眠不足や
   体内時計の夜の底で起きたときは強く長い。深い眠り（徐波睡眠）から起きるほど強いという報告が多いが、結果は割れている
   （Tassi & Muzet 2000；Hilditch & McHill 2019）。夜の仮眠は10分では出ず、30分では出る（Hilditch ほか 2016）。
   薄れる時定数は、主観的な覚醒度で約0.67時間、認知課題で約1.17時間（Jewett ほか 1999）。持続的な少量のカフェインは、
   仮眠後の警戒の低下を消した（Van Dongen ほか 2001）。起きた直後の強さ・時定数の式、覚醒度から引く量（最大35点）、
   カフェインの効き（最大60%）は、この作品の仮説（ゲーム用）。覚醒度（alertness）の式を包むので、集中・覚醒・警戒テストにも響く。
   診断や助言ではありません。 */
const SI={k:35,base:0.28,deep:0.35,rem:0.08,loss:0.25,night:0.2,cafe:0.6};
function siNow(){
 const I=typeof S!=='undefined'&&S?S.si:null;if(!I||S.asleep||I.a0<=0.01)return 0;
 const el=S.min-I.t0;if(el<0)return 0;
 const a=I.a0*Math.exp(-el/I.tau)*(1-SI.cafe*clamp((S.caffeine||0)/100,0,1));
 return a<0.02?0:a;
}
function siPts(){return SI.k*siNow()}
/* 薄れて 5% 未満になるまでの、およその分数 */
function siLeft(){const I=S.si,a=siNow();return a>0.05?Math.round(I.tau*Math.log(a/0.05)):0}
extReg({name:'si',defaults(){return{a0:0,t0:-9999,tau:30,stage:'',peak:0,hits:0,n:0}},
init(){
 if(typeof alertness==='function'&&!alertness._si){const o=alertness;alertness=function(){return clamp(o()-siPts())};alertness._si=1}
 if(typeof czReg==='function')czReg(k=>k==='focus'?[['睡眠慣性（寝起き）',-0.85*siPts()]]:null);
},
onSleep(){if(S.si)S.si.a0=0},
onWake(){
 const I=S.si;if(!I)return;
 const a=S.sleepAcc||{l:0,d:0,r:0},tot=a.l+a.d+a.r,loss=typeof pvDebt==='function'?clamp((pvDebt()-2)/8,0,1):0;
 let a0,st='';
 if(tot<120){a0=clamp((tot-10)/20,0,1)*(0.4+0.3*loss)} /* 仮眠・短い睡眠：10分までは出ず、30分で出る */
 else{st=typeof sleepStage==='function'?sleepStage(S.min-S.sleepStart):'l';a0=SI.base+(st==='d'?SI.deep:st==='r'?SI.rem:0)+SI.loss*loss+SI.night*(typeof nightF==='function'?nightF(hour()):0)}
 I.a0=+clamp(a0,0,1).toFixed(3);I.t0=S.min;I.tau=+(30+30*loss).toFixed(1);I.stage=st;I.n++;
 if(I.a0>I.peak)I.peak=I.a0;
 if(I.a0>=0.45){I.hits++;lg('body','起きた直後で、頭がぼんやりする（睡眠慣性）。')}
},
panel(t){
 if(t!=='mind'||!S.si)return '';
 const I=S.si,a=siNow(),L=siLeft(),stn={l:'浅い眠り',d:'深い眠り',r:'レム睡眠','':'仮眠・短い睡眠'}[I.stage]||'';
 const body='<div class="cards">'+xcard('寝起きのぼんやり',Math.round(a*100)+'%',a>0?'あと約'+L+'分で薄れる':'いまはなし')+xcard('直近の起床の強さ',Math.round(I.a0*100)+'%',I.n?stn+'から':'まだ起きていません')+xcard('強い寝起き',I.hits+'回','45%以上')+'</div>'+
  hbar('寝起きのぼんやり',a*100,Math.round(a*100),'#9b5de5')+
  '<div class="li">覚醒度から引かれている分：'+siPts().toFixed(1)+' 点（集中に約 −'+(0.85*siPts()).toFixed(1)+'）。カフェインがあると弱まり、睡眠不足だと長引きます。</div>'+
  '<div class="li sub">簡略化したモデルです。眠りから覚めた直後は注意や反応が落ち、ふつうは30分ほどで、長いと1時間以上かけて戻ります（Tassi & Muzet 2000；Hilditch & McHill 2019）。睡眠不足や体内時計の夜の底、深い眠りから起きたときに強く出やすく（結果は割れています）、夜の仮眠は10分では出ず30分では出ます（Hilditch ほか 2016）。薄れ方の時定数は0.67〜1.17時間（Jewett ほか 1999）。持続的なカフェインは仮眠後の警戒の低下を消しました（Van Dongen ほか 2001）。式の係数はゲーム用の仮説で、診断や助言ではありません。</div>';
 return xpanel('寝起きのぼんやり＝睡眠慣性（簡略化したモデル）',body);
}});
