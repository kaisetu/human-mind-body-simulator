const $=id=>document.getElementById(id);
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const rnd=()=>Math.random();
const DAY=1440;
const SAVE_KEY='hmbs_v3';
let S=null;
const SPEEDS=[0,10,40,150];
const DIFF={easy:1,normal:1.3,hard:1.7};
const DOW=['月','火','水','木','金','土','日'];
const NPC_DEF={
 miki:{name:'ミキ',role:'友人',av:(h,we)=>we?(h>=10&&h<24):(h>=18&&h<23)},
 taka:{name:'タカ',role:'同僚',av:(h,we)=>!we&&h>=9&&h<18},
 haru:{name:'ハル',role:'家族',av:(h,we)=>h>=6&&h<23}
};
function newState(){return{
 min:8*60,asleep:false,sleepStart:0,napUntil:null,sleepAcc:{l:0,d:0,r:0},busyUntil:0,
 stamina:80,hunger:35,hydration:55,glucose:90,glucoseBoost:0,stress:25,fatigue:20,health:85,money:30000,
 sleepPressure:25,caffeine:0,exBoost:0,sickUntil:0,
 cortisol:60,melatonin:5,adrenaline:20,dopamine:50,serotonin:55,hr:68,
 mood:60,focus:70,motivation:55,anxiety:25,arousal:45,
 work:0,goalsDone:0,lastSocial:8*60-360,lastEvent:0,lastMono:0,exDay:-1,curAct:'',
 npc:{miki:{aff:50,trust:50},taka:{aff:40,trust:40},haru:{aff:60,trust:60}},
 mem:[],hist:[],log:[],sleepHist:[],counts:{},collapses:0,
 auto:false,speed:0,diff:'normal',traits:{impulsive:0.4,sociable:0.5,diligent:0.5},
 dayAcc:{m:0,n:0},days:[],ach:{}
}}
const Dm=()=>DIFF[S.diff]||1.3;
const hour=()=>(S.min%DAY)/60;
const dayNo=()=>Math.floor(S.min/DAY)+1;
const dow=()=>(dayNo()-1)%7;
const weekend=()=>dow()>=5;
const sick=()=>S.min<S.sickUntil;
const fmt=m=>{const d=Math.floor(m/DAY)+1,mm=Math.floor(m%DAY);return 'Day '+d+'('+DOW[(d-1)%7]+') '+String(Math.floor(mm/60)).padStart(2,'0')+':'+String(mm%60).padStart(2,'0')};
const circ=h=>50+40*Math.cos(2*Math.PI*(h-16)/24)-8*Math.exp(-Math.pow(h-14,2)/2);
const nightF=h=>Math.max(0,Math.cos(2*Math.PI*(h-3)/24));
function alertness(){return clamp(0.45*circ(hour())+0.45*(100-S.sleepPressure)+Math.min(20,S.caffeine/5)-0.15*S.fatigue+10)}
function drift(k,t,r,dt){S[k]+=(t-S[k])*Math.min(1,r*dt)}
function lg(c,t){S.log.unshift({m:S.min,c:c,t:t});if(S.log.length>150)S.log.length=150}
function remember(a,text,v){S.mem.unshift({m:S.min,a:a,t:text,v:clamp(v,-1,1)});if(S.mem.length>80)S.mem.length=80}
function memTone(){let sw=0,w=0;for(const m of S.mem.slice(0,12)){const k=Math.exp(-(S.min-m.m)/1440);sw+=m.v*k;w+=k}return clamp(sw/(w+1),-1,1)}
function memBias(id){const l=S.mem.filter(m=>m.a===id).slice(0,6);if(!l.length)return 0;return l.reduce((s,m)=>s+m.v,0)/l.length}
function loneliness(){return clamp((S.min-S.lastSocial)/60*2)}
function emotion(){
 if(S.asleep)return '睡眠中';
 if(sick())return '体調不良';
 if(S.fatigue>78||S.stamina<15)return '疲弊';
 if(S.stress>72)return '強いストレス';
 if(S.anxiety>62)return '不安・緊張';
 if(S.mood<32)return '憂うつ';
 if(S.mood>76&&S.arousal>55)return '高揚';
 if(S.mood>62)return '穏やか・満足';
 return '平静';
}
function sleepStage(el){
 const k=Math.floor(el/90),p=el%90;
 const remLen=Math.min(35,15+6*k),deepLen=Math.max(0,40-12*k),remStart=90-remLen;
 if(p<15)return 'l';if(p<15+deepLen)return 'd';if(p<remStart)return 'l';return 'r';
}
function startSleep(nap,why){
 S.asleep=true;S.sleepStart=S.min;S.sleepAcc={l:0,d:0,r:0};S.napUntil=nap?S.min+30:null;S.busyUntil=S.min;
 lg('body',(nap?'仮眠に入った。':'就寝した。')+(why?'（'+why+'）':''));
}
function wake(forced){
 const a=S.sleepAcc,tot=a.l+a.d+a.r;
 S.asleep=false;S.cortisol=clamp(S.cortisol+15);
 if(S.napUntil===null&&tot>=120){
  const q=clamp(Math.min(1,tot/450)*50+Math.min(1,a.d/80)*25+Math.min(1,a.r/90)*25);
  S.sleepHist.unshift({m:S.min,tot:tot,d:a.d,r:a.r,q:Math.round(q)});if(S.sleepHist.length>14)S.sleepHist.length=14;
  S.mood=clamp(S.mood+(q-60)*0.15);S.focus=clamp(S.focus-8);
  lg('body','起床。睡眠 '+(tot/60).toFixed(1)+'時間／深い '+(a.d/60).toFixed(1)+'h／REM '+(a.r/60).toFixed(1)+'h／質 '+Math.round(q));
  remember('sleep','睡眠の質 '+Math.round(q),(q-60)/60);
 }else{
  S.focus=clamp(S.focus-4);lg('body',S.napUntil!==null?'仮眠から起きた。少しすっきりした。':'短い睡眠で目が覚めた。');
 }
 S.napUntil=null;S.busyUntil=S.min;
}
function collapse(why){
 S.collapses++;lg('warn','体が限界を迎えて倒れた（'+why+'）。回復のため強制的に休養。');
 S.money=Math.max(0,S.money-8000);S.health=Math.max(S.health,35);S.stamina=Math.max(S.stamina,30);S.hydration=Math.max(S.hydration,50);S.hunger=Math.min(S.hunger,60);
 remember('collapse','倒れてしまった',-0.9);S.stress=clamp(S.stress+10);
 startSleep(false,'強制休養');
}
const ACHS=[
 {id:'week',t:'1週間生存',f:()=>dayNo()>=8},
 {id:'sleep3',t:'睡眠マスター（質90以上を3夜連続）',f:()=>S.sleepHist.length>=3&&S.sleepHist.slice(0,3).every(s=>s.q>=90)},
 {id:'social',t:'社交家（会話10回）',f:()=>(S.counts.talk||0)>=10},
 {id:'worker',t:'仕事人（区切り5回）',f:()=>S.goalsDone>=5},
 {id:'zen',t:'心身良好（健康95以上・ストレス25以下）',f:()=>!S.asleep&&S.health>=95&&S.stress<=25},
 {id:'friend',t:'親友（親密度90以上）',f:()=>Object.keys(S.npc).some(k=>S.npc[k].aff>=90)},
 {id:'steady',t:'無事故2週間',f:()=>dayNo()>=15&&S.collapses===0},
 {id:'recover',t:'風邪を乗り越えた',f:()=>S.sickUntil>0&&!sick()}
];
function checkAch(){
 for(const a of ACHS){if(!S.ach[a.id]&&a.f()){S.ach[a.id]=S.min;lg('sys','実績解除：'+a.t);remember('ach','実績「'+a.t+'」',0.6);S.mood=clamp(S.mood+4)}}
}
function dailySummary(dn){
 const d=S.dayAcc,avg=d.n?d.m/d.n:S.mood;
 const sq=S.sleepHist.length&&S.min-S.sleepHist[0].m<1440?S.sleepHist[0].q:null;
 S.days.unshift({d:dn,mood:Math.round(avg),sq:sq,goals:S.goalsDone,col:S.collapses,money:Math.round(S.money)});
 if(S.days.length>14)S.days.length=14;
 lg('sys','Day '+dn+' まとめ：平均気分 '+Math.round(avg)+'／睡眠の質 '+(sq===null?'記録なし':sq)+'／資金 ¥'+Math.round(S.money).toLocaleString());
 S.dayAcc={m:0,n:0};checkAch();
}
function step(dt){
 const h=hour(),d0=Math.floor(S.min/DAY);
 if(S.asleep)sleepStep(dt,h);else awakeStep(dt,h);
 common(dt,h);
 S.dayAcc.m+=S.mood;S.dayAcc.n++;
 S.min+=dt;
 const d1=Math.floor(S.min/DAY);if(d1>d0)dailySummary(d0+1);
 if(Math.floor(S.min/30)!==Math.floor((S.min-dt)/30)){
  S.hist.push({m:S.min,mood:S.mood,focus:S.focus,fatigue:S.fatigue,sp:S.sleepPressure,stress:S.stress});
  if(S.hist.length>96)S.hist.shift();checkAch();
 }
 if(S.min-S.lastEvent>=60){S.lastEvent=S.min;maybeEvent()}
}
function sleepStep(dt,h){
 const el=S.min-S.sleepStart,st=sleepStage(el);S.sleepAcc[st]+=dt;
 const dec=st==='d'?0.22:0.15;
 S.sleepPressure=clamp(S.sleepPressure-dec*dt);
 S.fatigue=clamp(S.fatigue-(st==='d'?0.28:st==='l'?0.14:0.1)*dt);
 S.stamina=clamp(S.stamina+0.2*dt);
 S.stress=clamp(S.stress-(st==='r'?0.1:0.04)*dt);
 S.anxiety=clamp(S.anxiety-(st==='r'?0.1:0.02)*dt);
 if(st==='d')S.health=clamp(S.health+0.012*dt);
 if(sick())S.health=clamp(S.health+0.004*dt);
 if(st==='r'){for(const m of S.mem){if(m.v<0)m.v*=(1-0.003*dt)}}
 S.hunger=clamp(S.hunger+0.025*dt);S.hydration=clamp(S.hydration-0.015*dt);
 S.arousal=clamp(S.arousal-0.3*dt,5,100);
 S.focus=clamp(S.focus-0.2*dt);
 if(S.hunger>=95||S.hydration<=8){wake(true);lg('warn','空腹や喉の渇きで目が覚めた。');return}
 if(S.napUntil!==null){if(S.min+dt>=S.napUntil)wake(false)}
 else if((el>=360&&S.sleepPressure<=10&&h>=5.5&&h<21)||el>=600)wake(false);
}
function awakeStep(dt,h){
 const D=Dm(),sk=sick();
 S.sleepPressure=clamp(S.sleepPressure+0.07*dt);
 S.hunger=clamp(S.hunger+0.08*D*dt);S.hydration=clamp(S.hydration-0.05*D*dt);
 S.fatigue=clamp(S.fatigue+(0.025*D+(sk?0.02:0))*dt);S.stamina=clamp(S.stamina-(0.03*D+(sk?0.015:0))*dt);
 const A=alertness();
 drift('arousal',clamp(20+A*0.45+S.adrenaline*0.2),0.03,dt);
 let ft=A*0.85+(S.hydration<30?-10:0)+(S.hunger>75?-10:0)+(S.anxiety>70?-10:0)+(sk?-10:0)+(S.motivation-50)*0.1+8;
 drift('focus',clamp(ft),0.025,dt);
 const good=S.stamina>30&&S.hydration>25&&S.hunger<85&&S.stress<75&&!sk;
 S.health=clamp(S.health+(good?0.002:sk?-0.004:-0.012)*dt);
 if(S.sleepPressure>=98&&!S.asleep){startSleep(false,'意識が途切れた');lg('warn','強い眠気で意識が途切れた。')}
 if(S.stamina<=0)collapse('体力切れ');else if(S.health<=3)collapse('健康悪化');
}
function common(dt,h){
 const aw=!S.asleep;
 drift('cortisol',clamp(50+45*Math.cos(2*Math.PI*(h-8)/24)+S.stress*0.25-20,5,100),0.01,dt);
 drift('melatonin',clamp(nightF(h)*85-S.caffeine*0.05-(aw&&S.arousal>60?10:0),2,100),0.01,dt);
 drift('adrenaline',clamp(12+S.arousal*0.3+S.stress*0.25+S.exBoost*0.5,5,100),0.05,dt);
 drift('dopamine',clamp(40+S.motivation*0.25+(S.mood-50)*0.3,10,95),0.01,dt);
 drift('serotonin',clamp(35+S.mood*0.3+((h>=8&&h<17&&aw)?6:0),10,95),0.005,dt);
 S.exBoost*=Math.pow(0.5,dt/20);S.caffeine*=Math.pow(0.5,dt/300);S.glucoseBoost*=Math.pow(0.5,dt/60);
 drift('hr',aw?62+S.arousal*0.15+S.adrenaline*0.15+S.exBoost*0.6+(sick()?6:0):52+S.adrenaline*0.05,0.1,dt);
 S.glucose=clamp(95-S.hunger*0.3+S.glucoseBoost,50,180);
 const lone=loneliness(),D=Dm();
 const moodT=57+(S.serotonin-50)*0.3+(S.dopamine-50)*0.2-S.stress*0.2-S.anxiety*0.12-S.fatigue*0.1-(S.hunger>80?10:0)-(S.hydration<25?5:0)-(sick()?8:0)+memTone()*8-(lone>40?(lone-40)*0.12:0);
 drift('mood',clamp(moodT),0.003,dt);
 drift('stress',clamp(20+(D-1)*10+(S.sleepPressure>70?(S.sleepPressure-70)*0.5:0)+(S.cortisol-50)*0.1+(S.hunger>85?8:0)),0.004,dt);
 drift('anxiety',clamp(12+S.stress*0.3+(S.sleepPressure>75?8:0)+Math.max(0,-memTone())*15),0.004,dt);
 drift('motivation',clamp(50+(S.mood-50)*0.3+(S.dopamine-50)*0.2-(S.fatigue>70?15:0)),0.003,dt);
}
const EVENTS=[
 {t:'同僚から急な依頼が入った',w:1.2,wd:true,f(){S.stress=clamp(S.stress+8);S.anxiety=clamp(S.anxiety+4);S.npc.taka.trust=clamp(S.npc.taka.trust+1)},v:-0.5},
 {t:'締め切りが前倒しになった',w:0.6,wd:true,f(){S.stress=clamp(S.stress+12);S.motivation=clamp(S.motivation-4)},v:-0.6},
 {t:'友人から嬉しい連絡が来た',w:1,f(){S.mood=clamp(S.mood+8);S.npc.miki.aff=clamp(S.npc.miki.aff+3);S.lastSocial=S.min},v:0.6},
 {t:'近所の騒音が気になった',w:0.8,f(){S.stress=clamp(S.stress+5);if(S.asleep&&rnd()<0.3){wake(true)}},v:-0.3},
 {t:'仕事ぶりを褒められた',w:0.8,wd:true,f(){S.mood=clamp(S.mood+10);S.motivation=clamp(S.motivation+6)},v:0.7},
 {t:'悪いニュースを目にした',w:0.7,f(){S.anxiety=clamp(S.anxiety+10);S.mood=clamp(S.mood-6)},v:-0.7},
 {t:'気持ちのよい天気だった',w:1,f(){S.mood=clamp(S.mood+5);S.serotonin=clamp(S.serotonin+4)},v:0.3},
 {t:'小さなミスをした',w:0.9,f(){S.stress=clamp(S.stress+6);S.mood=clamp(S.mood-5)},v:-0.4},
 {t:'臨時収入があった',w:0.4,f(){S.money+=3000;S.mood=clamp(S.mood+5)},v:0.4},
 {t:'風邪をひいてしまった',w:0.35,f(){if(sick())return;S.health=clamp(S.health-8);S.stamina=clamp(S.stamina-10);S.sickUntil=S.min+2880},v:-0.6}
];
function maybeEvent(){
 if(rnd()>(S.asleep?0.03:0.09)*Dm())return;
 const pool=EVENTS.filter(e=>!e.wd||!weekend());
 let tw=pool.reduce((s,e)=>s+e.w,0),r=rnd()*tw,ev=pool[0];
 for(const e of pool){r-=e.w;if(r<=0){ev=e;break}}
 ev.f();lg(ev.v>=0?'soc':'warn','出来事：'+ev.t);remember('event',ev.t,ev.v);
}
function advance(minutes,fromLoop){
 let r=minutes;
 while(r>0){const d=Math.min(5,r);step(d);r-=d;if(fromLoop&&S.auto)autoDecide()}
}
function npcAvail(k){return NPC_DEF[k].av(hour(),weekend())}
const ACT={
 work:{n:'仕事に集中',dur:60,ok:()=>!S.asleep&&S.focus>=15,
  do(){const q=clamp((S.focus*0.6+S.motivation*0.3-S.fatigue*0.2)/100,0,1);const p=25*q;S.work+=p;S.fatigue=clamp(S.fatigue+6);S.stress=clamp(S.stress+5);S.hunger=clamp(S.hunger+3);S.hydration=clamp(S.hydration-3);S.motivation=clamp(S.motivation+q*2-1);S.mood=clamp(S.mood+(q-0.4)*4);S.arousal=clamp(S.arousal+5);
   lg('act','仕事に集中した。進捗 +'+p.toFixed(0)+'（質 '+Math.round(q*100)+'%）');
   if(S.work>=100){S.work-=100;S.goalsDone++;S.money+=5000;S.mood=clamp(S.mood+12);S.motivation=clamp(S.motivation+8);lg('sys','仕事の区切りを達成。報酬 +5,000、達成感で気分上昇。');remember('goal','仕事を一区切り達成',0.8);checkAch()}},
  sc(){const h=hour(),biz=!weekend()&&h>=9&&h<18;return[(biz?35:3)+S.motivation*0.3+(S.focus-50)*0.4-S.fatigue*0.25-S.stress*0.1+(S.traits.diligent-0.5)*24,biz?'勤務時間で、集中できる状態だから':'進めておきたいことがあるから']}},
 rest:{n:'休憩する',dur:20,ok:()=>!S.asleep,
  do(){S.fatigue=clamp(S.fatigue-5);S.stress=clamp(S.stress-4);S.focus=clamp(S.focus+3);S.arousal=clamp(S.arousal-5);S.stamina=clamp(S.stamina+3);lg('act','休憩した。疲労とストレスが少し和らいだ。')},
  sc(){return[S.fatigue*0.5+S.stress*0.35-25+(sick()?15:0),'疲れとストレスが溜まっているから']}},
 nap:{n:'仮眠する',dur:30,ok:()=>!S.asleep,
  do(){startSleep(true,'短い仮眠')},
  sc(){const h=hour();return((h>=12&&h<17&&S.sleepPressure>55)||(sick()&&S.sleepPressure>35))?[S.sleepPressure*0.8-30,'眠気があり、体を休めたいから']:[-99,'']}},
 sleep:{n:'就寝する',dur:0,ok:()=>!S.asleep,
  do(){startSleep(false,'')},
  sc(){const h=hour();const night=(h>=21.5||h<4);if(night)return[S.sleepPressure*1.2+20-45,'睡眠圧が高く、夜の時間帯だから'];if(S.sleepPressure>88)return[45,'眠気が限界に近いから'];return[-99,'']}},
 eat:{n:'食事をとる',dur:30,ok:()=>!S.asleep&&S.hunger>=20&&S.money>=600,
  do(){S.hunger=clamp(S.hunger-45);S.glucoseBoost+=25;S.stamina=clamp(S.stamina+6);S.mood=clamp(S.mood+4);S.serotonin=clamp(S.serotonin+2);S.money-=600;lg('act','食事をとった。空腹が満たされた。')},
  sc(){const h=hour(),meal=(h>=7&&h<9.5)||(h>=12&&h<14)||(h>=18&&h<21);return[S.hunger*1.1+(meal?15:0)-30,'お腹が空いていて食事の時間だから']}},
 water:{n:'水を飲む',dur:5,ok:()=>!S.asleep&&S.hydration<90,
  do(){S.hydration=clamp(S.hydration+35);S.focus=clamp(S.focus+2);lg('act','水分を補給した。')},
  sc(){return[(55-S.hydration)*1.6-5,'喉が渇いてきたから']}},
 exercise:{n:'運動する',dur:45,ok:()=>!S.asleep&&S.stamina>=30&&S.hunger<80&&S.hydration>20&&!sick(),
  do(){S.stamina=clamp(S.stamina-12);S.fatigue=clamp(S.fatigue+5);S.stress=clamp(S.stress-12);S.mood=clamp(S.mood+8);S.health=clamp(S.health+1.5);S.hunger=clamp(S.hunger+8);S.hydration=clamp(S.hydration-10);S.dopamine=clamp(S.dopamine+8);S.arousal=clamp(S.arousal+15);S.exBoost=60;S.exDay=dayNo();lg('act','運動した。ストレスが減り、気分が上がった。')},
  sc(){const h=hour();return[-10+(S.stamina>55?15:-30)+(((h>=6&&h<9)||(h>=17&&h<20.5)||(weekend()&&h>=9&&h<17))?20:0)+S.stress*0.3+(S.health<70?10:0)-S.fatigue*0.3-(S.exDay===dayNo()?35:0)+(S.traits.impulsive-0.4)*10,'体を動かしてストレスを減らしたいから']}},
 coffee:{n:'コーヒー',dur:5,ok:()=>!S.asleep&&S.caffeine<250&&S.money>=300,
  do(){S.caffeine+=100;S.money-=300;S.arousal=clamp(S.arousal+10);S.mood=clamp(S.mood+1);lg('act','コーヒーを飲んだ。覚醒度が上がった（夜は睡眠に影響）。')},
  sc(){const h=hour();return h<15?[(60-alertness())*1.3-S.caffeine*0.3-10,'頭がぼんやりしているから']:[-99,'']}},
 talk:{n:'誰かと話す',dur:30,ok:()=>false,do(){},
  sc(){const l=loneliness();const any=Object.keys(NPC_DEF).some(npcAvail);return any?[l*0.7+(S.mood<45?10:0)+(S.stress>60?10:0)-20+(S.traits.sociable-0.5)*30,'人と話したい気持ちが強いから']:[-99,'']}},
 journal:{n:'不安を書き出す',dur:15,ok:()=>!S.asleep,
  do(){S.anxiety=clamp(S.anxiety-12);S.stress=clamp(S.stress-6);S.focus=clamp(S.focus+2);for(const m of S.mem.slice(0,10)){if(m.v<0)m.v*=0.7}lg('mind','気持ちを書き出して整理した。嫌な記憶の重さが和らいだ。')},
  sc(){return[S.anxiety*0.9-22,'不安が頭から離れないから']}},
 meditate:{n:'呼吸を整える',dur:15,ok:()=>!S.asleep,
  do(){S.arousal=clamp(S.arousal-10);S.stress=clamp(S.stress-8);S.anxiety=clamp(S.anxiety-6);S.focus=clamp(S.focus+2);lg('mind','深呼吸と瞑想で気持ちが落ち着いた。')},
  sc(){return[S.stress*0.5+S.anxiety*0.3-20,'気持ちを落ち着けたいから']}},
 walk:{n:'散歩する',dur:30,ok:()=>!S.asleep&&S.stamina>20,
  do(){const h=hour(),day=h>=7&&h<17;S.serotonin=clamp(S.serotonin+(day?4:1));S.stress=clamp(S.stress-6);S.mood=clamp(S.mood+(day?6:3));S.stamina=clamp(S.stamina-3);S.hydration=clamp(S.hydration-3);S.health=clamp(S.health+0.3);if(!day)S.anxiety=clamp(S.anxiety+2);lg('act','散歩した。'+(day?'日光を浴びて気分転換になった。':'夜道を静かに歩いた。'))},
  sc(){const h=hour();return[10+((h>=7&&h<17)?10:0)+(weekend()?8:0)+S.stress*0.2-S.fatigue*0.25+(S.serotonin<45?8:0),'外の空気で気分を変えたいから']}},
 shop:{n:'衝動買い',dur:30,ok:()=>!S.asleep&&S.money>=5000,
  do(){S.money-=5000;S.mood=clamp(S.mood+10);S.dopamine=clamp(S.dopamine+10);S.anxiety=clamp(S.anxiety-3);if(S.money<20000)S.stress=clamp(S.stress+5);lg('act','衝動的に買い物をした。一瞬気分が上がった。');if(S.money<15000)remember('shop','使いすぎたかもしれない',-0.3)},
  sc(){return(S.mood<42&&S.money>=10000)?[10+(50-S.mood)*0.9*S.traits.impulsive*2,'気分が沈んで、何かで埋めたいから']:[-99,'']}},
 goal:{n:'目標を見直す',dur:10,ok:()=>!S.asleep,
  do(){S.motivation=clamp(S.motivation+8);S.anxiety=clamp(S.anxiety-4);lg('mind','目標を小さく分解した。やる気が戻ってきた。')},
  sc(){return S.motivation<40?[(40-S.motivation)*1.5,'やる気が落ちているから']:[-99,'']}},
 idle:{n:'ぼんやり過ごす',dur:20,ok:()=>!S.asleep,
  do(){S.arousal=clamp(S.arousal-3);S.stress=clamp(S.stress-1)},
  sc(){return[10,'特にやるべきことがないから']}}
};
const MANUAL_ORDER=['work','rest','nap','sleep','eat','water','exercise','coffee','journal','meditate','walk','shop','goal'];
const ACT_JP={work:'仕事',rest:'休憩',nap:'仮眠',sleep:'就寝',eat:'食事',water:'水分補給',exercise:'運動',coffee:'コーヒー',talk:'会話',journal:'書き出し',meditate:'瞑想',walk:'散歩',shop:'買い物',goal:'目標見直し',idle:'ぼんやり'};
function doAction(id,auto){
 const a=ACT[id];if(!a||!a.ok())return false;
 const before=S.mood;S.curAct=id;a.do();
 const dv=S.mood-before;S.counts[id]=(S.counts[id]||0)+1;
 if(Math.abs(dv)>=2&&id!=='sleep')remember(id,ACT_JP[id]+'で気分が'+(dv>0?'上がった':'下がった'),dv/12);
 if(id==='sleep'||id==='nap')return true;
 if(auto)S.busyUntil=S.min+a.dur;else advance(a.dur,false);
 return true;
}
const STYLES={empathy:'共感してもらう',consult:'相談する',chat:'雑談する',debate:'意見をぶつける'};
const REPLY={
 miki:{ok:['「それ、わかるよ。話してくれてありがとう」','「大丈夫、ちゃんと味方だよ」','「ふふ、それ最高だね」'],ng:['「ごめん、ちょっと今余裕なくて…」','「うーん、そうは思わないかな」']},
 taka:{ok:['「なるほど、その視点は参考になります」','「じゃあ一緒に進めましょう」','「それは助かります」'],ng:['「今は手一杯で…また後で」','「それは少し違うんじゃないですか」']},
 haru:{ok:['「無理しないでね。ご飯ちゃんと食べてる？」','「いつでも話聞くからね」','「そっか、えらいね」'],ng:['「ちゃんと休んでる？心配だよ」','「もう、そういう言い方しないで」']}
};
function talk(k,style,auto){
 const n=S.npc[k],d=NPC_DEF[k];if(!npcAvail(k)||S.asleep)return false;
 let p=0.55+(n.aff-50)/200+(S.mood-50)/300-S.stress/400-(S.focus<30?0.1:0);
 if(style==='chat')p+=0.1;if(style==='debate')p-=0.15;if(style==='consult')p+=(n.trust-50)/150;if(style==='empathy')p+=0.05;
 const ok=rnd()<clamp(p,0.1,0.95);
 const line=(ok?REPLY[k].ok:REPLY[k].ng);const text=line[Math.floor(rnd()*line.length)];
 if(ok){n.aff=clamp(n.aff+(style==='chat'?4:3));n.trust=clamp(n.trust+(style==='consult'?5:2));S.mood=clamp(S.mood+8);S.stress=clamp(S.stress-8);S.anxiety=clamp(S.anxiety-(style==='consult'?10:5));S.dopamine=clamp(S.dopamine+3);
  lg('soc',d.name+'（'+d.role+'）と'+STYLES[style]+'：'+text);remember('talk',d.name+'との会話が良かった',0.5)}
 else{n.aff=clamp(n.aff-(style==='debate'?4:2));S.mood=clamp(S.mood-4);S.stress=clamp(S.stress+4);
  lg('warn',d.name+'（'+d.role+'）と'+STYLES[style]+'：'+text);remember('talk',d.name+'との会話がうまくいかなかった',-0.4)}
 S.lastSocial=S.min;S.curAct='talk';S.counts.talk=(S.counts.talk||0)+1;
 const dur=style==='debate'?40:30;
 if(auto)S.busyUntil=S.min+dur;else advance(dur,false);
 checkAch();
 return true;
}
function autoTalk(){
 const av=Object.keys(NPC_DEF).filter(npcAvail);if(!av.length)return false;
 av.sort((a,b)=>S.npc[b].aff-S.npc[a].aff);const k=av[0];
 const style=(S.stress>60||S.anxiety>55)?'consult':(S.mood<45?'empathy':'chat');
 return talk(k,style,true);
}
function autoDecide(){
 if(S.asleep||S.min<S.busyUntil)return;
 let best=null,bs=-1e9,why='';
 for(const id of Object.keys(ACT)){
  const a=ACT[id];if(id!=='talk'&&!a.ok())continue;
  const r=a.sc();let s=r[0]+memBias(id)*3+(rnd()*16-8);
  if(s>bs){bs=s;best=id;why=r[1]}
 }
 if(!best)return;
 if(best==='talk'){if(autoTalk())lg('mind','（'+why+'）');return}
 lg('mind','考え：'+ACT_JP[best]+'にしよう。'+why+'。');
 doAction(best,true);
 if(S.min-S.lastMono>=120){S.lastMono=S.min;lg('mind',monologue())}
}
function monologue(){
 const t=[];
 if(sick())t.push('体がだるい。熱っぽくて何もしたくない。');
 if(S.sleepPressure>80)t.push('まぶたが重い。頭が回らない。');
 if(S.hunger>70)t.push('お腹が鳴っている。食べ物のことばかり考えてしまう。');
 if(S.hydration<30)t.push('喉がカラカラだ。');
 if(S.stress>65)t.push('やることが重なって息が詰まる。');
 if(S.anxiety>55)t.push('嫌な想像が頭をぐるぐる回る。');
 if(S.mood<35)t.push('何をしても気が乗らない。');
 if(S.mood>70)t.push('今日は調子がいい。何でもできそうだ。');
 if(loneliness()>60)t.push('最近、誰とも話していない気がする。');
 if(weekend()&&S.mood>50)t.push('今日は休みだ。少しゆっくりしよう。');
 const bad=S.mem.find(m=>m.v<=-0.4&&S.min-m.m<1440),good=S.mem.find(m=>m.v>=0.5&&S.min-m.m<1440);
 if(bad)t.push('「'+bad.t+'」のことが頭から離れない。');
 if(good)t.push('「'+good.t+'」を思い出すと少し気が楽になる。');
 if(!t.length)t.push('特に気になることはない。静かな時間だ。');
 return '内心：'+t.slice(0,2).join('');
}
function diagList(){
 const d=[];
 if(sick())d.push('風邪：運動は不可。休息・睡眠・水分で回復を待つ（約2日）');
 if(S.sleepPressure>75)d.push('睡眠圧が高い：集中力・判断力が低下し、不安が増える');
 if(S.hunger>70)d.push('空腹：気分と集中力が落ち、衝動的になりやすい');
 if(S.hydration<30)d.push('水分不足：疲労感と注意力低下');
 if(S.stress>65)d.push('ストレス高：不安・消耗・健康悪化につながる');
 if(S.anxiety>60)d.push('不安が強い：書き出しや瞑想、相談が有効');
 if(S.fatigue>70)d.push('疲労蓄積：休息と良質な睡眠が必要');
 if(S.mood<35)d.push('気分が低い：散歩・会話・小さな達成が有効');
 if(loneliness()>70)d.push('孤立気味：誰かと話すと気分とストレスが改善');
 if(S.caffeine>150&&hour()>=15)d.push('カフェインが残っている：今夜の入眠と深い睡眠を妨げる');
 return d;
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));lg('sys','セーブしました。');return true}catch(e){return false}}
function load(){try{const r=localStorage.getItem(SAVE_KEY);if(!r)return false;const p=JSON.parse(r);S=Object.assign(newState(),p);S.traits=Object.assign(newState().traits,p.traits||{});S.speed=0;return true}catch(e){return false}}
function reset(){const keep=S?S.diff:'normal',kt=S?S.traits:null;S=newState();S.diff=keep;if(kt)S.traits=kt;lg('sys','新しいシミュレーションを開始しました。');lg('mind',monologue())}
