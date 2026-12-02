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
const stFloor=()=>6+(Dm()-1)*10; /* 背景ストレス：睡眠や行動で下げられる下限（簡略化。ストレスは0にならない） */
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
/* 睡眠の二過程モデル（簡略化）：S=睡眠圧（上昇の時定数 18.2h・減衰 4.2h）、C=概日リズム。Daan, Beersma & Borbély 1984 の値。
   S の上限 1 を 125 とし 0〜100 に収める。眠くなる閾値 H（中心 0.60）・起きる閾値 L（中心 0.17）は C で上下する（振幅 0.10） */
const SL_UP=1092,SL_DN=252;
const slC=h=>(circ(h)-50)/40,slL=h=>21+12.5*slC(h),slH=h=>75+12.5*slC(h);
/* 睡眠段階（l=浅い・d=深い・r=レム）：約95分の周期。深い睡眠は入眠時の S が高いほど長く、夜の後半ほど短い（SWA は指数的に減る）。
   レムは周期ごとに長くなり、体内時計が朝に近いほど長い（深部体温の最低の少し後が最大） */
function sleepStage(el){
 if(S.napUntil!=null)return 'l';
 const L=S.sl||{s0:70,dm:1,rm:1},k=Math.floor(el/95),p=el%95,hk=((S.sleepStart%DAY)/60+(k+0.5)*95/60)%24;
 const deep=clamp(36*L.s0/80*Math.pow(0.69,k)*L.dm-2,0,45),rem=Math.min(48,(8+7*k)*(1+0.25*Math.cos(2*Math.PI*(hk-6)/24))*L.rm);
 if(p<18)return 'l';if(p<18+deep)return 'd';if(p<95-rem)return 'l';return 'r';
}
function startSleep(nap,why){
 S.asleep=true;S.sleepStart=S.min;S.sleepAcc={l:0,d:0,r:0};S.napUntil=nap?S.min+30:null;S.busyUntil=S.min;
 lg('body',(nap?'仮眠に入った。':'就寝した。')+(why?'（'+why+'）':''));
}
function wake(forced){
 const a=S.sleepAcc,tot=a.l+a.d+a.r;
 S.asleep=false;S.cortisol=clamp(S.cortisol+15);
 if(S.napUntil===null&&tot>=120){
  /* 質＝長さ（4〜8.5時間で 0→満点）40＋深い睡眠が約20%に近いほど 20＋レムが約24%に近いほど 20＋睡眠効率 20（睡眠の乱れは ext-sleep.js） */
  const n3=a.d/tot*100,rp=a.r/tot*100,ef=S.sl?S.sl.eff:0.95;
  const q=clamp(40*clamp((tot-240)/270,0,1)+20*(1-Math.min(1,Math.abs(n3-20)/20))+20*(1-Math.min(1,Math.abs(rp-24)/24))+20*clamp((ef-0.7)/0.25,0,1));
  S.sleepHist.unshift({m:S.min,tot:tot,d:a.d,r:a.r,q:Math.round(q),e:Math.round(ef*100),b:S.sleepStart});if(S.sleepHist.length>14)S.sleepHist.length=14;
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