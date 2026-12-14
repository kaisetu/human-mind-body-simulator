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
 S.sleepPressure=clamp(S.sleepPressure*Math.exp(-dt/SL_DN));
 S.fatigue=clamp(S.fatigue-(st==='d'?0.28:st==='l'?0.14:0.1)*dt);
 S.stamina=clamp(S.stamina+0.2*dt);
 S.stress=Math.max(Math.min(S.stress,stFloor()),S.stress-(st==='r'?0.1:0.04)*dt);
 S.anxiety=clamp(S.anxiety-(st==='r'?0.1:0.02)*dt);
 if(st==='d')S.health=clamp(S.health+0.012*dt);
 if(sick())S.health=clamp(S.health+0.004*dt);
 if(st==='r'){for(const m of S.mem){if(m.v<0)m.v*=(1-0.003*dt)}}
 S.hunger=clamp(S.hunger+0.025*dt);S.hydration=clamp(S.hydration-0.015*dt);
 S.arousal=clamp(S.arousal-0.3*dt,5,100);
 S.focus=clamp(S.focus-0.2*dt);
 if(S.hunger>=95||S.hydration<=8){wake(true);lg('warn','空腹や喉の渇きで目が覚めた。');return}
 if(S.napUntil!==null){if(S.min+dt>=S.napUntil)wake(false)}
 else if((el>=300&&S.sleepPressure<=slL(h)&&h>=5.5&&h<21)||el>=600)wake(false);
}
function awakeStep(dt,h){
 const D=Dm(),sk=sick();
 S.sleepPressure=clamp(S.sleepPressure+(125-S.sleepPressure)*(1-Math.exp(-dt/SL_UP)));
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
 const adrSpike=typeof endoAdvanceSpike==='function'?endoAdvanceSpike(dt):0;
 drift('adrenaline',clamp(12+S.arousal*0.3+S.stress*0.25+S.exBoost*0.5+adrSpike,5,100),0.05,dt);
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