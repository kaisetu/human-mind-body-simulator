const WD_CAL={19:'クリスマス',25:'大晦日',26:'元日'};
function wdDate(dn){const d=new Date(2026,11,7+dn-1);return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()}
extReg({name:'wd',defaults(){return{weather:'晴れ',temp:8,lux:0,sun:0,lightDose:0,lightDay:0,day:0,dayOff:0,lastW:-9999,loc:'自宅'}},
init(){const w=ACT.walk;if(w&&!w._w){w._w=1;const o=w.sc;w.sc=function(){const r=o.call(this);return[r[0]-(S.wd.weather==='雨'||S.wd.weather==='雪'?15:0)-(S.wd.temp<4?6:0),r[1]]}}},
step(dt){
 const W=S.wd,h=hour(),aw=!S.asleep;
 if(S.min-W.lastW>=180){W.lastW=S.min;if(rnd()<0.35){const r=rnd();W.weather=r<0.45?'晴れ':r<0.75?'曇り':r<0.92?'雨':'雪'}}
 const dn=dayNo();
 if(W.day!==dn){W.day=dn;W.lightDay=W.lightDose;W.lightDose=0;W.dayOff=(rnd()-0.5)*4;if(WD_CAL[dn]){lg('sys','今日は'+WD_CAL[dn]+'。街の空気がいつもと違う。');S.mood=clamp(S.mood+4);if(typeof soPush==='function')soPush(['miki','haru','taka'][dn%3],'chat',WD_CAL[dn]+'だね。元気にしてる？')}}
 W.temp=+(8+4*Math.cos(2*Math.PI*(h-14)/24)+({'晴れ':0,'曇り':-1,'雨':-1.5,'雪':-4}[W.weather]||0)+W.dayOff).toFixed(1);
 const sunEl=(h>7&&h<16.8)?Math.sin(Math.PI*(h-7)/9.8):0,cloud={'晴れ':0.1,'曇り':0.55,'雨':0.8,'雪':0.85}[W.weather]||0.3;
 W.sun=sunEl;W.lux=Math.round(100000*sunEl*sunEl*(1-cloud*0.85));
 const out=aw&&S.min<S.busyUntil&&(S.curAct==='walk'||S.curAct==='exercise'||S.curAct==='sun');
 W.loc=S.asleep?'寝室':out?'屋外':(S.curAct==='work'&&S.min<S.busyUntil&&!weekend()?'職場':'自宅');
 if(out){W.lightDose+=Math.min(1,W.lux/10000)*dt*0.08;S.serotonin=clamp(S.serotonin+Math.min(1,W.lux/20000)*0.05*dt);if(W.temp<6){S.ph.immune=clamp(S.ph.immune-0.01*dt);S.stamina=clamp(S.stamina-0.02*dt)}}
 else if(aw&&sunEl>0.1)W.lightDose+=0.004*dt*(W.lux/50000);
 if(aw&&h>=12&&h<20&&W.lightDose<12)S.mood=clamp(S.mood-0.0015*dt);
 if(aw&&(W.weather==='雨'||W.weather==='雪'))S.mood=clamp(S.mood-0.001*dt);
}});
