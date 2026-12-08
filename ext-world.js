const WD_CAL={19:'クリスマス',25:'大晦日',26:'元日'};
function wdDate(dn){const d=new Date(2026,11,7+dn-1);return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()}
extReg({name:'wd',defaults(){return{weather:'晴れ',temp:8,lux:0,sun:0,lightDose:0,lightDay:0,day:0,dayOff:0,lastW:-9999,loc:'自宅',indoorTemp:22,clothing:1,wind:0,humidity:50}},
init(){const w=ACT.walk;if(w&&!w._w){w._w=1;const o=w.sc;w.sc=function(){const r=o.call(this);return[r[0]-(S.wd.weather==='雨'||S.wd.weather==='雪'?15:0)-(S.wd.temp<4?6:0),r[1]]}}},
step(dt){
 const W=S.wd,h=hour(),aw=!S.asleep;
 if(S.min-W.lastW>=180){W.lastW=S.min;if(rnd()<0.35){const r=rnd();W.weather=r<0.45?'晴れ':r<0.75?'曇り':r<0.92?'雨':'雪'}}
 const dn=dayNo();
 if(W.day!==dn){W.day=dn;W.lightDay=W.lightDose;W.lightDose=0;W.dayOff=(rnd()-0.5)*4;if(WD_CAL[dn]){lg('sys','今日は'+WD_CAL[dn]+'。街の空気がいつもと違う。');S.mood=clamp(S.mood+4);if(typeof soPush==='function')soPush(['miki','haru','taka'][dn%3],'chat',WD_CAL[dn]+'だね。元気にしてる？')}}
 W.temp=+(8+4*Math.cos(2*Math.PI*(h-14)/24)+({'晴れ':0,'曇り':-1,'雨':-1.5,'雪':-4}[W.weather]||0)+W.dayOff).toFixed(1);
 W.indoorTemp=+(20+4*Math.cos(2*Math.PI*(h-15)/24)).toFixed(1);
 W.clothing=+clamp(1+(18-W.temp)*0.08,0.5,3).toFixed(2);
 W.wind=+(W.weather==='晴れ'?1:W.weather==='曇り'?2:3+rnd()).toFixed(1);
 W.humidity=Math.round({'晴れ':45,'曇り':60,'雨':80,'雪':75}[W.weather]||50);
 const sunEl=(h>7&&h<16.8)?Math.sin(Math.PI*(h-7)/9.8):0,cloud={'晴れ':0.1,'曇り':0.55,'雨':0.8,'雪':0.85}[W.weather]||0.3;
 W.sun=sunEl;W.lux=Math.round(100000*sunEl*sunEl*(1-cloud*0.85));
 const out=aw&&S.min<S.busyUntil&&(S.curAct==='walk'||S.curAct==='exercise'||S.curAct==='sun');
 W.loc=S.asleep?'寝室':out?'屋外':(S.curAct==='work'&&S.min<S.busyUntil&&!weekend()?'職場':'自宅');
 if(out){W.lightDose+=Math.min(1,W.lux/10000)*dt*0.08;S.serotonin=clamp(S.serotonin+Math.min(1,W.lux/20000)*0.05*dt);if(W.temp<6){S.ph.immune=clamp(S.ph.immune-0.01*dt);S.stamina=clamp(S.stamina-0.02*dt)}}
 else if(aw&&sunEl>0.1)W.lightDose+=0.004*dt*(W.lux/50000);
 if(aw&&h>=12&&h<20&&W.lightDose<12)S.mood=clamp(S.mood-0.0015*dt);
 if(aw&&(W.weather==='雨'||W.weather==='雪'))S.mood=clamp(S.mood-0.001*dt);
}});
/* 予測と世界モデル（簡略化）：身体・外界・他者の変化を予測し、予測誤差を驚きと学習に反映する。
   出典：K. Friston, “The free-energy principle: a unified brain theory?” (2010)。
   他者の気分の予測は、心の理論の考え方に基づく簡略化（C. D. Frith, “The social brain?”, Phil Trans R Soc B 362:671-678 (2007)）。
   数値・係数はゲーム用の模擬値であり、医学的な値ではない。 */
extReg({name:'pw',defaults(){return{predTemp:8,predWeather:'晴れ',predMood:60,errTemp:0,errMood:0,surprise:0,last:-9999,log:[],predNpc:{miki:60,taka:55,haru:62},errNpc:{miki:0,taka:0,haru:0}}},
step(dt){
 const P=S.pw,W=S.wd;if(!W)return;
 if(S.min-P.last>=180){
  P.last=S.min;
  const eT=W.temp-P.predTemp,eW=W.weather!==P.predWeather?3:0;
  P.errTemp=clamp(P.errTemp*0.7+eT*0.3,-20,20);
  const pm=clamp(S.mood+(50-S.fatigue)*0.15+(30-S.stress)*0.12,0,100);
  const eM=S.mood-P.predMood;
  P.errMood=clamp(P.errMood*0.7+eM*0.3,-40,40);
  P.surprise=clamp(P.surprise+Math.min(10,Math.abs(eT)*0.8+eW+Math.abs(eM)*0.06),0,100);
  P.predTemp=+(W.temp*0.8+P.predTemp*0.2).toFixed(1);
  P.predWeather=W.weather;
  P.predMood=Math.round(pm);
  P.log.unshift({m:S.min,t:'気温のずれ '+(eT>=0?'+':'')+eT.toFixed(1)+'℃、天候'+(eW?'外れ':'通り')+'、気分のずれ '+(eM>=0?'+':'')+eM.toFixed(1)});
  if(S.so&&S.so.mood){if(!P.predNpc)P.predNpc={miki:60,taka:55,haru:62};if(!P.errNpc)P.errNpc={miki:0,taka:0,haru:0};let mx=0,bk=null,be=0;for(const k in S.so.mood){const a=S.so.mood[k],pr=typeof P.predNpc[k]==='number'?P.predNpc[k]:60,e=a-pr;P.errNpc[k]=clamp((P.errNpc[k]||0)*0.7+e*0.3,-40,40);if(Math.abs(e)>mx){mx=Math.abs(e);bk=k;be=e}P.predNpc[k]=Math.round(clamp(a*0.6+60*0.4,0,100))}P.surprise=clamp(P.surprise+Math.min(4,mx*0.08),0,100);if(bk){const nm=(typeof NPC_DEF!=='undefined'&&NPC_DEF[bk])?NPC_DEF[bk].name:bk;P.log[0].t+='、'+nm+'の気分のずれ '+(be>=0?'+':'')+be.toFixed(1)}}
  if(P.log.length>8)P.log.length=8;
  if(S.cs&&typeof S.cs.surp==='number')S.cs.surp=clamp(S.cs.surp+P.surprise*0.02);
 }
 P.surprise=clamp(P.surprise-dt*0.05,0,100);
},
panel(t){
 if(t!=='world')return '';
 const P=S.pw;if(!P)return '';
 const logs=P.log.slice(0,6).map(x=>'<div class="li"><span class="sub">'+hh(x.m)+'</span> '+x.t+'</div>').join('')||'<div class="sub">まだ予測の記録はありません</div>';
 let npc='';
 if(S.so&&S.so.mood&&P.predNpc){const rows=Object.keys(P.predNpc).map(k=>{const d=(typeof NPC_DEF!=='undefined'&&NPC_DEF[k])?NPC_DEF[k].name:k,a=S.so.mood[k];return '<div class="li"><b>'+d+'</b>：次の3時間の気分の予測 '+Math.round(P.predNpc[k])+'、いまの気分 '+(typeof a==='number'?Math.round(a):'—')+'、予測誤差 '+((P.errNpc&&P.errNpc[k])||0).toFixed(1)+'</div>'}).join('');npc=xpanel('他者の気分の予測（簡略化したモデル）','<div class="panel">'+rows+'</div><div class="li sub">他者の気分は、関係タブの心の理論の推定とは別に、世界モデルが3時間ごとに予測したものです。予測が外れるほど驚きが少し増えます。数値は模擬値であり、実際の他者の心を測るものではありません。</div>')}
 return xpanel('予測と予測誤差（簡略化したモデル）','<div class="cards">'+xcard('気温の予測',P.predTemp+'℃','次の3時間の見通し')+xcard('天候の予測',P.predWeather,'次の3時間の見通し')+xcard('気分の予測',P.predMood,'疲労とストレスからの見通し')+'</div><div class="cards">'+xcard('気温の予測誤差',P.errTemp.toFixed(1)+'℃','実際とのずれ')+xcard('気分の予測誤差',P.errMood.toFixed(1),'実際とのずれ')+xcard('驚き',Math.round(P.surprise),'予測からのずれの強さ')+'</div><div class="panel"><h2>直近の予測誤差</h2>'+logs+'</div><div class="li sub">予測・予測誤差・驚きは簡略化した模擬値であり、医学的な値ではありません。</div>')+npc;
}});

