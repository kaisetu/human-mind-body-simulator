const CS_W=['明日の予定','昔の友人','夕飯のメニュー','来年の目標','空の色','最近読んだ本','遠い国への旅','子どもの頃の夏休み','好きな音楽'];
const CS_S=['空を飛ぶ','知らない部屋','追いかけられる','試験に遅れる','もう会えない人','海の底','終わらない階段','言葉が出ない','見知らぬ街'];
function csCands(){
 const c=[],lone=loneliness(),h=hour();
 const add=(k,t,s,v,ref)=>{if(s>5)c.push({k:k,t:t,s:s+rnd()*8,v:v,ref:ref})};
 add('body',S.hunger>70?'お腹が空いて何も考えられない':'お腹が空いてきた',S.hunger>45?S.hunger*0.9:0,-0.2);
 add('body','喉が渇いた',S.hydration<45?(60-S.hydration)*1.3:0,-0.2);
 add('body',S.sleepPressure>80?'まぶたが重い。もう限界だ':'少し眠い',S.sleepPressure>50?(S.sleepPressure-30)*1.1:0,-0.2);
 add('body','体がだるい。熱がある気がする',sick()?60:0,-0.5);
 add('body','疲れが抜けない',S.fatigue>55?S.fatigue*0.8:0,-0.3);
 add('emo',S.anxiety>60?'胸がざわつく。最悪の事態ばかり浮かぶ':'どこか嫌な予感がする',S.anxiety>35?S.anxiety:0,-0.6);
 add('emo','やることが多すぎて息が詰まる',S.stress>50?S.stress*0.9:0,-0.5);
 add('emo','気分が沈んでいる',S.mood<42?(55-S.mood)*1.6:0,-0.5);
 add('emo','今日はいい気分だ',S.mood>64?(S.mood-55)*1.5:0,0.6);
 const biz=!weekend()&&h>=9&&h<18,wk=S.curAct==='work'&&S.min<S.busyUntil;
 add('task',wk?'この作業に集中している':biz?'仕事を進めなければ':'やっておきたいことがある',wk?70:(biz?35+S.motivation*0.2:15),0.1);
 add('soc','誰かと話したい',lone>40?lone*0.8:0,-0.2);
 const nIn=S.so&&S.so.inbox?S.so.inbox.length:0;
 add('soc','届いたメッセージが気になる',nIn?25+nIn*15:0,0.2);
 const rc=typeof mmRecall==='function'?mmRecall():null;
 if(rc)add('mem',rc.v<0?'「'+rc.t+'」が頭をよぎる':'「'+rc.t+'」を思い出して少し和らぐ',Math.abs(rc.v)*55*rc.s+10,rc.v,rc);
 add('wander','ふと「'+CS_W[Math.floor(rnd()*CS_W.length)]+'」のことを考えた',15+rnd()*12,0.1);
 if(h>=23||h<4)add('body','夜が更けてきた。早く寝たい',30+S.sleepPressure*0.2,-0.1);
 return c;
}
function csCycle(){
 const C=S.cs,N=S.nm,c=csCands();if(!c.length)return;
 const T=clamp(0.35+(100-S.focus)/120+(N.dmn-40)/200,0.15,1.2);
 const w=c.map(x=>Math.exp(x.s/(T*30))),tot=w.reduce((a,b)=>a+b,0);let r=rnd()*tot,win=c[0];
 for(let i=0;i<c.length;i++){r-=w[i];if(r<=0){win=c[i];break}}
 const sc=c.map(x=>x.s).sort((a,b)=>b-a);C.conf=Math.round(sc.length>1?clamp(100*Math.pow(sc[1]/Math.max(sc[0],1),3)*Math.min(1,sc[0]/60)):0); /* 葛藤＝上位2つの候補が強く拮抗しているほど大きい（帯状回の葛藤監視、ext-regions.js） */
 C.cur={t:win.t,k:win.k,s:Math.round(win.s),v:win.v};
 for(const x of C.wm)x.st*=0.85;
 const ex=C.wm.find(x=>x.t===win.t);if(ex)ex.st=1;else C.wm.unshift({t:win.t,k:win.k,v:win.v,st:1});
 const cap=typeof attCapacity==='function'?attCapacity():4; /* 作業記憶の容量は約4項目（3〜5。Cowan 2001）。注意のモデルと同じ値を使う */
 C.wm=C.wm.filter(x=>x.st>0.2).sort((a,b)=>b.st-a.st).slice(0,cap);
 C.stream.unshift({m:S.min,t:win.t,k:win.k,s:Math.round(win.s),v:win.v});if(C.stream.length>60)C.stream.length=60;
 for(const k in C.attn)C.attn[k]*=0.9;C.attn[win.k]=(C.attn[win.k]||0)+10;
 if((win.k==='emo'||win.k==='mem')&&win.v<0){S.anxiety=clamp(S.anxiety+0.5);S.mood=clamp(S.mood-0.3)}else if(win.v>0.3)S.mood=clamp(S.mood+0.3);
 if(win.k==='wander'||(win.k==='mem'&&win.v<0))S.focus=clamp(S.focus-0.6);
 if(win.k==='task')S.focus=clamp(S.focus+0.4);
 if(win.ref&&typeof mmRecalled==='function')mmRecalled(win.ref);
}
function csDream(){const C=S.cs,pool=S.mem.slice(0,15),m=pool.length?pool[Math.floor(rnd()*pool.length)]:null,sr=CS_S[Math.floor(rnd()*CS_S.length)];
 const v=(m?m.v:0)*0.8-(S.anxiety>55?0.3:0);C.dreams.unshift({m:S.min,t:(m?'「'+m.t+'」と':'')+'「'+sr+'」が混ざった夢',v:v});if(C.dreams.length>12)C.dreams.length=12}
function metaLog(t){const C=S.cs,M=C.meta;if(!M)return;M.log.unshift({m:S.min,t:t});if(M.log.length>20)M.log.length=20;if(S.mm&&S.mm.meta&&S.mm.meta.log){S.mm.meta.log.unshift({m:S.min,t:t});if(S.mm.meta.log.length>20)S.mm.meta.log.length=20}}
function metaIntrospect(){const C=S.cs,M=C.meta;if(!M)return;M.introspection=clamp(M.introspection+3);M.errorSense=clamp(M.errorSense+2);metaLog('内省した：いまの状態を言葉にした');lg('mind','内省した。自分の状態を少し整理できた。');S.focus=clamp(S.focus+1);render()}
function metaReview(){const C=S.cs,M=C.meta;if(!M)return;M.confidence=clamp(M.confidence-3);M.errorSense=clamp(M.errorSense+4);metaLog('判断を見直した：自信を少し下げて誤りを探した');lg('mind','判断を見直した。思い込みを疑った。');render()}
function metaOnAction(id,auto){const C=S.cs,M=C.meta;if(!M)return;M.lastAct=id;const good=(id==='meditate'||id==='journal'||id==='exercise'||id==='read');M.confidence=clamp(M.confidence+(good?2:-1));metaLog((auto?'自律で':'自分で')+'「'+(ACT_JP[id]||id)+'」を行った');}
function csLevel(){if(S.asleep){const s=sleepStage(S.min-S.sleepStart);return s==='d'?'深い睡眠（意識ほぼなし）':s==='r'?'レム睡眠（夢）':'浅い睡眠（夢の断片）'}if(S.cs.flow>60)return '没入（フロー）';const a=alertness();return a>70?'明晰':a>45?'通常':a>25?'眠気':'朦朧'}
extReg({name:'cs',defaults(){return{wm:[],cur:null,stream:[],attn:{task:20,body:20,emo:20,mem:15,soc:10,wander:15},sb:{mood:60,fatigue:20,stress:25},acc:60,meta:{confidence:55,errorSense:40,introspection:50,log:[],lastAct:null},dreams:[],flow:0,flowMax:0,conf:0,lastGW:0,lastDream:0,recalled:0,surp:0,disg:0,emo:{joy:0,trust:0,fear:0,surprise:0,sadness:0,disgust:0,anger:0,anticipation:0},dom:'平静'}},
step(dt){
 const C=S.cs,N=S.nm,aw=!S.asleep;
 C.surp*=Math.pow(0.9,dt/5);C.disg*=Math.pow(0.95,dt/5);
 const acc=clamp(55+(S.focus-50)*0.4+(N.ach-50)*0.2-S.anxiety*0.2,10,95);C.acc=acc;
  const M=C.meta;if(M){M.confidence=clamp(M.confidence+(acc-M.confidence)*0.02*dt/5);M.errorSense=clamp(M.errorSense+((S.stress*0.2+S.anxiety*0.2+S.fatigue*0.1)/3-M.errorSense)*0.02*dt/5);M.introspection=clamp(M.introspection+((N.dmn-40)*0.3+(100-S.focus)*0.2-M.introspection)*0.02*dt/5)}
 const sd=(100-acc)/6,nz=()=>(rnd()+rnd()+rnd()-1.5)*2*sd/1.2,r=Math.min(1,0.05*dt);
 C.sb.mood+=(clamp(S.mood+nz())-C.sb.mood)*r;C.sb.fatigue+=(clamp(S.fatigue+nz())-C.sb.fatigue)*r;C.sb.stress+=(clamp(S.stress+nz())-C.sb.stress)*r;
 const aff=(S.npc.miki.aff+S.npc.taka.aff+S.npc.haru.aff)/3,E=C.emo;
 E.joy=clamp((S.mood-55)*2.2);E.sadness=clamp((45-S.mood)*2.2);E.fear=clamp((S.anxiety-25)*1.6+(N.sn-40)*0.3);
 E.anger=clamp((S.stress-45)*1.2+(S.hunger>70?15:0)+(S.fatigue>70?10:0)-(S.mood>60?20:0));E.trust=clamp(aff-45+(N.oxy-40)*0.8);
 E.surprise=clamp(C.surp);E.disgust=clamp(C.disg);E.anticipation=clamp((S.motivation-50)*1.4+(S.dopamine-50)*0.8);
 const J={joy:'喜び',trust:'信頼',fear:'恐れ',surprise:'驚き',sadness:'悲しみ',disgust:'嫌悪',anger:'怒り',anticipation:'期待'};let dk='平静',dv=20;for(const k in E){if(E[k]>dv){dv=E[k];dk=J[k]}}C.dom=dk;
 const wk=S.curAct==='work'&&S.min<S.busyUntil;
 C.flow=(aw&&wk&&S.focus>70&&S.arousal>=45&&S.arousal<=75&&N.cen>60)?Math.min(100,C.flow+dt*1.5):Math.max(0,C.flow-dt*3);
 C.flowMax=Math.max(C.flowMax,C.flow);if(C.flow>60)S.mood=clamp(S.mood+0.03*dt);
 if(aw){if(S.min-C.lastGW>=10){C.lastGW=S.min;csCycle()}}
 else if(sleepStage(S.min-S.sleepStart)==='r'&&S.min-C.lastDream>=25){C.lastDream=S.min;csDream()}
},
onRemember(a,t,v){const C=S.cs;if(a==='event')C.surp=60;if(v<-0.5)C.disg=Math.min(100,C.disg+20)},
onWake(){const C=S.cs;if(!C.dreams.length)return;const d=C.dreams[0];if(S.min-d.m>120||d.rec)return;if(rnd()<0.45){d.rec=true;C.recalled++;lg('mind','夢を覚えている：'+d.t);S.mood=clamp(S.mood+d.v*4);if(d.v<-0.3)S.anxiety=clamp(S.anxiety+3);remember('dream','夢：'+d.t,d.v*0.5)}}
});
