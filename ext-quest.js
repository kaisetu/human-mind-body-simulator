/* 今日の目標とチャレンジ（作業：Claude、2026-12-08 の大刷新）。毎日3つの目標（体・眠りと脳・行動から1つずつ）と、
   今の状態から始める数日間のチャレンジ（ランク S〜C。最高記録とポイントは hmbs_meta_v1 に残る）。
   進み具合は S.qs（ゲームのセーブ hmbs_v3 に入る。古いセーブには defaults が補われる）。
   目標の「1日」は、目覚めてから次の本睡眠（2時間以上。仮眠は除く）で目覚めるまで（30時間で打ち切り）。種類：
   keep＝その間ずっと守る、end＝本睡眠に入るときに判定、wake＝その本睡眠から目覚めたときに判定、do＝その行動をする、
   talk＝会話する、work＝仕事を50進める、nocaf＝15時以降にコーヒーを飲まない。チャレンジの日数は暦の日で数える。 */
const QS_POOL={
 body:[['hyd','水分を30以上に保つ','keep',()=>S.asleep||S.hydration>=30],['hunger','強い空腹（80以上）を避ける','keep',()=>S.asleep||S.hunger<80],['health','健康90以上で眠りにつく','end',()=>S.health>=90],['nocaf','15時以降にコーヒーを飲まない','nocaf'],['sp','睡眠圧を90未満に保つ','keep',()=>S.sleepPressure<90],['core','体温を36.0〜37.2℃に保つ','keep',()=>S.asleep||!S.ph||(S.ph.core>=36&&S.ph.core<=37.2)],['pain','痛みを30未満に保つ','keep',()=>S.asleep||!S.ph||S.ph.pain<30]],
 brain:[['sleepq','睡眠の質75以上で目覚める','wake',l=>l.q>=75],['sleep7','7時間以上眠って目覚める','wake',l=>l.tot>=420],['deep','深い眠り1.5時間以上で目覚める','wake',l=>l.d>=90],['mood','気分60以上で眠りにつく','end',()=>S.mood>=60],['calm','ストレス35以下で眠りにつく','end',()=>S.stress<=35],['pvt','眠りにつく前の警戒テストで、反応の遅れ（ラプス）が2回以下','end',()=>!S.pv||!S.pv.T.length||S.pv.T[0].lap<=2]],
 act:[['ex','運動する','do','exercise'],['walk','散歩する','do','walk'],['talk','誰かと話す','talk'],['cook','自炊する','do','cook'],['sun','日光浴をする','do','sun'],['work','仕事を50進める','work'],['breath','呼吸を整える','do','meditate'],['stretch','ストレッチをする','do','stretch'],['read','本を読む','do','read'],['bath','入浴する','do','shower']]
};
const QS_CH=[
 {id:'exam',n:'試験前の7日間',days:7,t:'仕事（勉強）の区切り3回・睡眠の質の平均70以上・倒れない'},
 {id:'rhythm',n:'生活リズムの立て直し',days:3,t:'3夜とも7時間以上眠り、8時半までに起きる'},
 {id:'calm',n:'ストレスに負けない1週間',days:7,t:'毎日、ストレス35以下・気分55以上で1日を終える'},
 {id:'cold',n:'風邪をひかない5日間',days:5,t:'5日間病気にならず、健康85以上を保つ'}
];
function qsDef(m){const L=QS_POOL[m.k]||QS_POOL.act;return L[m.i%L.length]}
function qsWork(){return S.goalsDone*100+S.work}
function qsNew(d){const Q=S.qs;Q.d=d;Q.t0=S.min;Q.w0=qsWork();Q.n=(Q.n||0)+1;Q.m=['body','brain','act'].map((k,c)=>({k:k,i:(Q.n*(c+3)+c+d)%QS_POOL[k].length,st:0}))}
function qsDone(m,ok){
 if(m.st!==0)return;m.st=ok?1:-1;
 if(ok){const n=qsDef(m)[1];metaPts(10,'今日の目標「'+n+'」を達成');metaToast('目標達成！「'+n+'」')}
}
function qsEndDay(){
 const Q=S.qs;
 for(const m of Q.m){if(m.st!==0)continue;const f=qsDef(m);
  if(f[2]==='keep'||f[2]==='nocaf')qsDone(m,true);else if(f[2]==='end')qsDone(m,!!f[3]());else qsDone(m,false)}
 if(Q.m.length&&Q.m.every(m=>m.st===1)){Q.streak++;META.streak=Q.streak;if(Q.streak>META.bestStreak)META.bestStreak=Q.streak;metaPts(10,'今日の目標をすべて達成（連続 '+Q.streak+' 日）')}
 else{Q.streak=0;META.streak=0;metaSave()}
}
function qsChDef(id){return QS_CH.find(c=>c.id===id)}
function qsStart(id){
 const Q=S.qs,def=qsChDef(id);if(!Q||Q.ch||!def)return;
 Q.ch={id:id,d0:dayNo(),g0:S.goalsDone,c0:S.collapses,sl:[],ok:0,sick:false,hmin:S.health};
 lg('sys','チャレンジ「'+def.n+'」を始めた（'+def.days+'日間。今の状態から）');metaToast('チャレンジ開始：'+def.n);
}
function qsQuit(){const Q=S.qs;if(Q&&Q.ch){lg('sys','チャレンジ「'+qsChDef(Q.ch.id).n+'」をやめた');Q.ch=null}}
function qsScore(C){
 const sl=C.sl,n=sl.length,avg=n?sl.reduce((a,x)=>a+x.q,0)/n:0;
 if(C.id==='exam')return 40*Math.min(1,(S.goalsDone-C.g0)/3)+40*clamp((avg-40)/30,0,1)+(S.collapses===C.c0?20:0);
 if(C.id==='rhythm'){const a=sl.slice(0,3);return 50*a.filter(x=>x.tot>=420).length/3+50*a.filter(x=>x.w<=510).length/3}
 if(C.id==='calm')return 100*Math.min(7,C.ok)/7;
 return (C.sick?0:60)+40*clamp((C.hmin-70)/15,0,1);
}
function qsRank(s){return s>=90?'S':s>=75?'A':s>=55?'B':'C'}
function qsChEnd(){
 const Q=S.qs,C=Q.ch;if(!C)return;const def=qsChDef(C.id),s=Math.round(qsScore(C)),r=qsRank(s);
 Q.last={id:C.id,s:s,r:r,d:dayNo()};Q.ch=null;
 const b=META.best[C.id];if(!b||s>b.s)META.best[C.id]={s:s,r:r};
 metaPts(Math.round(s/5),'チャレンジ「'+def.n+'」ランク '+r+'（'+s+'点）');metaToast('チャレンジ終了：'+def.n+'　ランク '+r);
}
extReg({name:'qs',defaults(){return{d:0,t0:0,cd:0,n:0,m:[],w0:0,streak:0,ch:null,last:null}},
step(dt){
 const Q=S.qs;if(!Q)return;const d=dayNo();
 if(!Q.m.length||!Q.d){qsNew(d);Q.cd=d;return}
 if(!S.asleep&&S.min-Q.t0>1800){qsEndDay();qsNew(d)}
 for(const m of Q.m){if(m.st!==0)continue;const f=qsDef(m);
  if(f[2]==='keep'&&!f[3]())qsDone(m,false);else if(f[2]==='work'&&qsWork()-Q.w0>=50)qsDone(m,true)}
 const C=Q.ch;if(C){if(typeof sick==='function'&&sick())C.sick=true;if(S.health<C.hmin)C.hmin=S.health}
 if(d!==Q.cd){Q.cd=d;if(C){if(C.id==='calm'&&S.stress<=35&&S.mood>=55)C.ok++;const def=qsChDef(C.id);if(d-C.d0>=def.days+(C.id==='rhythm'?1:0))qsChEnd()}}
},
onAction(id){
 const Q=S.qs;if(!Q)return;
 for(const m of Q.m){if(m.st!==0)continue;const f=qsDef(m);
  if(f[2]==='do'&&f[3]===id)qsDone(m,true);else if(f[2]==='nocaf'&&id==='coffee'&&hour()>=15)qsDone(m,false)}
},
onTalk(){const Q=S.qs;if(Q)for(const m of Q.m)if(m.st===0&&qsDef(m)[2]==='talk')qsDone(m,true)},
onSleep(nap){const Q=S.qs;if(!Q||nap)return;for(const m of Q.m){const f=qsDef(m);if(m.st===0&&f[2]==='end')qsDone(m,!!f[3]())}},
onWake(){
 const Q=S.qs,l=S.sleepHist&&S.sleepHist[0];if(!Q||!l||l.m!==S.min)return;
 for(const m of Q.m){const f=qsDef(m);if(m.st===0&&f[2]==='wake')qsDone(m,!!f[3](l))}
 const C=Q.ch;if(C&&(C.id==='rhythm'||C.id==='exam')){C.sl.push({tot:l.tot,q:l.q,w:Math.floor(S.min%DAY)});if(C.id==='rhythm'&&C.sl.length>=3)qsChEnd()}
 qsEndDay();qsNew(dayNo());
}});
