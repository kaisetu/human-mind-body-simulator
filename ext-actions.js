extReg({name:'ax',defaults(){return{}},init(){
 const add=(id,jp,o)=>{if(ACT[id])return;ACT[id]=o;ACT_JP[id]=jp;MANUAL_ORDER.push(id)};
 const day=()=>hour()>=7&&hour()<16.5;
 add('shower','入浴',{n:'入浴する',dur:30,ok:()=>!S.asleep&&!sick(),do(){S.stress=clamp(S.stress-8);S.arousal=clamp(S.arousal-6);S.fatigue=clamp(S.fatigue-3);S.mood=clamp(S.mood+4);S.ph.bathAt=S.min;S.ph.core=Math.min(37.6,S.ph.core+0.5);lg('act','入浴した。体が温まり、緊張がほどけた。')},sc(){const h=hour();return[(h>=19&&h<23?25:0)+S.stress*0.3+S.fatigue*0.2-20-(S.min-S.ph.bathAt<1000?40:0),'ゆっくり温まって緊張をほぐしたいから']}});
 add('stretch','ストレッチ',{n:'ストレッチ',dur:15,ok:()=>!S.asleep,do(){S.fatigue=clamp(S.fatigue-3);S.stress=clamp(S.stress-3);S.mood=clamp(S.mood+1);S.ph.strength=Math.min(95,S.ph.strength+0.05);lg('act','ストレッチをした。体がほぐれた。')},sc(){return[S.fatigue*0.2+S.stress*0.15-12+(hour()<9?8:0),'体をほぐしたいから']}});
 add('read','読書',{n:'読書する',dur:45,ok:()=>!S.asleep&&S.focus>=25,do(){S.stress=clamp(S.stress-4);S.mood=clamp(S.mood+3);S.focus=clamp(S.focus-2);S.sleepPressure=clamp(S.sleepPressure+2);S.dopamine=clamp(S.dopamine+3);S.mm.skill.mind=Math.min(100,S.mm.skill.mind+0.2);lg('mind','本を読んだ。気持ちが静かに整った。')},sc(){return[(hour()>=20?20:5)+(S.motivation-40)*0.15+(weekend()?8:0)-S.fatigue*0.15-10,'静かに本を読みたいから']}});
 add('music','音楽',{n:'音楽を聴く',dur:20,ok:()=>!S.asleep,do(){S.mood=clamp(S.mood+6);S.dopamine=clamp(S.dopamine+5);S.stress=clamp(S.stress-5);S.arousal=clamp(S.arousal-2);lg('act','好きな音楽を聴いた。気分が少し上がった。')},sc(){return[(S.mood<55?10:0)+S.stress*0.2-8,'音楽で気分を変えたいから']}});
 add('cook','自炊',{n:'自炊する',dur:60,ok:()=>!S.asleep&&S.hunger>=20&&S.money>=300,do(){S.hunger=clamp(S.hunger-45);phMeal(650);S.money-=300;S.health=clamp(S.health+1.5);S.mood=clamp(S.mood+3);S.stamina=clamp(S.stamina+6);S.mm.skill.cook=Math.min(100,S.mm.skill.cook+0.3);lg('act','自炊した。栄養バランスのよい食事で満足感がある。')},sc(){const h=hour(),meal=(h>=7&&h<9.5)||(h>=12&&h<14)||(h>=18&&h<21);return[S.hunger*1.0+(meal?15:0)-30+(weekend()?12:-8)+(S.money<10000?10:0)+(S.traits.diligent-0.5)*10,'ちゃんとしたものを食べたいから']}});
 add('sun','日光浴',{n:'日光浴',dur:20,ok:()=>!S.asleep&&day(),do(){S.serotonin=clamp(S.serotonin+5);S.mood=clamp(S.mood+4);S.ph.vitD=clamp(S.ph.vitD+6);lg('act','日光を浴びた。体内時計と気分が整う。')},sc(){return[(day()?(14-S.wd.lightDose)*1.5:-30)+(S.mood<50?8:0)-10,'日光を浴びて体内時計を整えたいから']}});
 add('tidy','片付け',{n:'片付ける',dur:30,ok:()=>!S.asleep,do(){S.stress=clamp(S.stress-6);S.motivation=clamp(S.motivation+3);S.fatigue=clamp(S.fatigue+2);S.mood=clamp(S.mood+2);lg('act','部屋を片付けた。頭の中もすっきりした。')},sc(){return[(weekend()?14:2)+S.stress*0.1-10,'環境を整えて気持ちを落ち着けたいから']}});
 add('gift','贈り物',{n:'贈り物をする',dur:30,ok:()=>!S.asleep&&S.money>=3000&&Object.keys(NPC_DEF).some(npcAvail),do(){soGift()},sc(){const m=Math.min(...Object.keys(S.npc).map(k=>S.npc[k].aff));return[Math.max(0,60-m)*0.4+(S.money>40000?8:-10)-18+(S.traits.sociable-0.5)*15,'お世話になった人に気持ちを伝えたいから']}});
 EVENTS.push(
  {t:'パソコンの調子が悪い',w:0.5,wd:true,f(){S.stress=clamp(S.stress+7)},v:-0.4},
  {t:'好きな曲が流れてきた',w:0.7,f(){S.mood=clamp(S.mood+6);S.dopamine=clamp(S.dopamine+5)},v:0.5},
  {t:'懐かしい人を思い出した',w:0.6,f(){S.mood=clamp(S.mood+(rnd()<0.5?4:-3))},v:0.1},
  {t:'夜中にふと不安になった',w:0.5,f(){if(hour()>=22||hour()<5)S.anxiety=clamp(S.anxiety+9)},v:-0.4},
  {t:'ちょっとした親切を受けた',w:0.6,f(){S.mood=clamp(S.mood+6);S.npc.haru.trust=clamp(S.npc.haru.trust+1)},v:0.5},
  {t:'電車が遅れた',w:0.5,wd:true,f(){S.stress=clamp(S.stress+4)},v:-0.3});
 ACHS.push(
  {id:'chef',t:'料理人（自炊5回）',f:()=>(S.counts.cook||0)>=5},
  {id:'reader',t:'読書家（読書5回）',f:()=>(S.counts.read||0)>=5},
  {id:'sunny',t:'日光浴の習慣（5回）',f:()=>(S.counts.sun||0)>=5},
  {id:'fit',t:'持久力50到達',f:()=>S.ph.endurance>=50},
  {id:'dreamer',t:'夢を3回覚えていた',f:()=>S.cs.recalled>=3},
  {id:'zen2',t:'瞑想の達人（10回）',f:()=>(S.counts.meditate||0)>=10},
  {id:'flow',t:'フロー状態に到達',f:()=>S.cs.flowMax>=90});
},
onAction(id,auto){if(typeof metaOnAction==='function')metaOnAction(id,auto)}});
