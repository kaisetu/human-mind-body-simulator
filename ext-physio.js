function phMeal(kcal){const P=S.ph;P.gut+=60*(kcal/700);P.fatMass+=kcal*0.85/7700;P.dayIn+=kcal;P.na=clamp(P.na+2,125,155);S.hydration=clamp((S.hydration==null?60:S.hydration)+8,0,100)}
extReg({name:'ph',defaults(){return{core:36.6,sys:118,dia:76,hrv:55,rr:14,spo2:98,gl:90,gut:0,insulin:8,glucagon:10,ghrelin:40,leptin:30,fatMass:13.6,leanMass:51.4,endurance:40,strength:38,immune:70,inflam:5,vitD:60,lastInf:0,dayIn:0,dayOut:0,day:1,hist:[],recovAt:0,bathAt:-9999,bathSleep:0,na:140,bv:100,sweat:0,comfort:60,shiver:0,urine:0,thirst:40,pain:0,bladder:20}},
init(){const i=EVENTS.findIndex(e=>e.t.indexOf('風邪')>=0);if(i>=0)EVENTS.splice(i,1)},
step(dt){
 const P=S.ph,h=hour(),aw=!S.asleep,sk=sick(),w=P.fatMass+P.leanMass,fp=P.fatMass/w*100;
 const k=(r)=>Math.min(1,r*dt);
 const deh=Math.max(0,60-(S.hydration||60)),naErr=Math.abs(P.na-140);
 P.core+=((36.6+0.35*Math.cos(2*Math.PI*(h-18)/24)+(sk?1.3:0)+S.exBoost*0.012-(S.asleep?0.3:0)+Math.max(0,P.inflam-30)*0.01)-P.core)*k(0.05);
 const W=S.wd||{},outT=W.temp||20,indoorT=W.indoorTemp||22,cloth=W.clothing||1,wind=W.wind||0,hum=W.humidity||50;
 const indoors=(W.loc==='自宅'||W.loc==='寝室'||W.loc==='職場');
 const effT=indoors?indoorT:outT-wind*0.5-(hum-50)*0.02;
 const feelT=effT+cloth*2;
 P.comfort=clamp(100-Math.abs(P.core-36.6)*30-Math.abs(feelT-20)*1.2-deh*0.3-(P.bladder>70?(P.bladder-70)*0.3:0),0,100);
 P.shiver=clamp(Math.max(0,(16-feelT))*2+Math.max(0,36.0-P.core)*20,0,100);
 const heat=Math.max(0,feelT-28)*1.5;
 const painTarget=clamp((sk?30:0)+Math.max(0,P.inflam-20)*0.5+Math.max(0,S.fatigue-60)*0.5,0,100);
 P.pain+=(painTarget-P.pain)*k(0.05);
 P.sys+=((108+S.stress*0.12+S.exBoost*0.3+S.caffeine*0.03-(S.asleep?10:0)+Math.max(0,fp-22)*0.4-(P.endurance-40)*0.08+deh*0.15+P.shiver*0.05)-P.sys)*k(0.08);
 P.dia=P.sys*0.6+4;
 P.hrv+=((clamp((S.asleep?72:52)-S.stress*0.3-S.exBoost*0.4+(P.endurance-40)*0.3-(sk?10:0)-S.sleepPressure*0.08-deh*0.2,15,110))-P.hrv)*k(0.05);
 P.rr+=((14+S.exBoost*0.1+(sk?3:0)-(S.asleep?2:0)+(S.anxiety>60?2:0)+heat*0.05)-P.rr)*k(0.1);
 P.spo2=clamp(98.2-(sk?1.4:0)-(S.asleep&&sk?0.8:0)+(rnd()-0.5)*0.2,90,100);
 const ab=P.gut*(1-Math.exp(-0.03*dt));P.gut-=ab;
 P.gl+=((clamp(90+P.gut*0.9-(P.insulin-8)*0.7-(S.hunger-35)*0.1-S.exBoost*0.1+(S.stress>60?4:0),55,200))-P.gl)*k(0.12);
 P.insulin+=((8+Math.max(0,P.gl-95)*0.5+P.gut*0.15)-P.insulin)*k(0.04);
 P.glucagon+=((10+Math.max(0,85-P.gl)*1.2)-P.glucagon)*k(0.05);
 S.glucose=P.gl;
 if(aw){if(P.gl<72){S.mood=clamp(S.mood-0.04*dt);S.focus=clamp(S.focus-0.1*dt)}if(P.gl>150){S.fatigue=clamp(S.fatigue+0.02*dt);S.focus=clamp(S.focus-0.05*dt)}}
 P.ghrelin+=((30+S.hunger*0.7+(P.gl<80?15:0)-P.gut*0.3)-P.ghrelin)*k(0.05);
 P.leptin=P.fatMass*2.2;
 const bmr=(1400+(w-65)*14+(P.leanMass-51)*20)/1440,out=bmr*(1+S.exBoost/60*1.5+(aw?0.25:0)+(sk?0.1:0)+P.shiver*0.004)*dt;
 P.fatMass=clamp(P.fatMass-out*0.85/7700,6,40);P.dayOut+=out;
 const sweatRate=(S.exBoost*0.02+heat*0.05*(1+(hum-50)*0.01)+(aw?0.01:0))*dt;
 P.sweat=clamp(P.sweat+sweatRate,0,100);
 S.hydration=clamp((S.hydration==null?60:S.hydration)-sweatRate*0.8+0.02*dt,0,100);
 P.na=clamp(P.na-sweatRate*0.06+0.004*dt,125,155);
 P.bv=clamp(P.bv+((S.hydration||60)-P.bv)*0.02*dt/5,70,115);
 const hyd=S.hydration||60;
 const thirstTarget=clamp((60-hyd)*2+Math.max(0,P.na-140)*3,0,100);
 P.thirst+=(thirstTarget-P.thirst)*k(0.05);
 const urineRate=clamp((hyd-40)*0.02+(P.na-140)*0.01+(S.caffeine||0)*0.0005,0,2)*dt;
 P.urine+=urineRate;
 P.bladder=clamp((P.bladder==null?20:P.bladder)+urineRate*3,0,100);
 if(aw&&P.bladder>=85){P.bladder=5}
 if(aw){S.focus=clamp(S.focus-deh*0.004*dt-naErr*0.02*dt-(100-P.comfort)*0.002*dt-(P.thirst>60?(P.thirst-60)*0.01*dt:0)-(P.pain>30?(P.pain-30)*0.03*dt:0)-(P.bladder>70?(P.bladder-70)*0.015*dt:0));S.fatigue=clamp(S.fatigue+deh*0.003*dt+(100-P.comfort)*0.001*dt+(P.pain>30?(P.pain-30)*0.002*dt:0));if(deh>25||P.comfort<40||P.thirst>70||P.pain>40)S.mood=clamp(S.mood-0.01*dt)}
 P.immune+=((clamp(72+(P.endurance-40)*0.2-S.stress*0.25-Math.max(0,S.sleepPressure-60)*0.3-(S.hunger>80?5:0)+(S.hydration>40?3:-3)+(P.vitD-50)*0.1,15,100))-P.immune)*k(0.002);
 P.inflam+=(((sk?60:5)+(S.stress>70?10:0)+(fp>30?8:0))-P.inflam)*k(0.005);
 P.vitD=clamp(P.vitD-0.0008*dt,10,100);
 P.endurance=Math.max(30,P.endurance-0.00001*dt);P.strength=Math.max(25,P.strength-0.00001*dt);
 if(S.min-P.lastInf>=60){P.lastInf=S.min;if(!sk){const cold=Math.max(0,8-feelT)/12;if(rnd()<0.0012*Dm()*(1+(60-P.immune)/35)*(1+cold)){const dur=1440*clamp(2*(1+(70-P.immune)/60),1.2,4);S.sickUntil=S.min+dur;P.recovAt=S.sickUntil;S.health=clamp(S.health-6);S.stamina=clamp(S.stamina-8);P.inflam=clamp(P.inflam+30);lg('warn','出来事：風邪をひいてしまった（免疫 '+Math.round(P.immune)+'）');remember('event','風邪をひいてしまった',-0.6)}}}
 if(P.recovAt&&S.min>=P.recovAt){P.recovAt=0;P.immune=clamp(P.immune+5)}
 if(P.day!==dayNo()){P.hist.unshift({d:P.day,i:Math.round(P.dayIn),o:Math.round(P.dayOut),w:+w.toFixed(1)});if(P.hist.length>14)P.hist.length=14;P.day=dayNo();P.dayIn=0;P.dayOut=0;P.urine=0}
},
onAction(id){const P=S.ph;
 if(id==='eat')phMeal(700);
 if(id==='water'){P.thirst=clamp(P.thirst-35,0,100);P.na=clamp(P.na-1,125,155)}
 if(id==='exercise'){P.endurance=Math.min(95,P.endurance+0.45*(1-P.endurance/110));P.strength=Math.min(95,P.strength+0.2);P.leanMass+=0.0015;P.fatMass=Math.max(6,P.fatMass-350*0.85/7700);P.dayOut+=350}
 if(id==='walk'){P.endurance=Math.min(95,P.endurance+0.08);P.fatMass=Math.max(6,P.fatMass-100*0.85/7700);P.dayOut+=100;if(hour()>=7&&hour()<16.5)P.vitD=clamp(P.vitD+2.5)}
 if(id==='bath'){S.hydration=clamp((S.hydration||60)+3,0,100);P.comfort=clamp(P.comfort+10,0,100);P.pain=clamp(P.pain-5,0,100)}
},
onSleep(n){if(!n&&S.min-S.ph.bathAt<150)S.ph.bathSleep=1},
onWake(){const P=S.ph;if(P.bathSleep&&S.sleepHist[0]&&S.min-S.sleepHist[0].m<5){S.sleepHist[0].q=Math.min(100,S.sleepHist[0].q+4)}P.bathSleep=0},
panel(t){
 if(t!=='physio')return '';
 const P=S.ph;if(!P)return '';
 const W=S.wd||{};
 return xpanel('水分・電解質・体温・環境・痛み（簡略化したモデル）','<div class="cards">'+xcard('水分',Math.round(S.hydration||60),'体内の水分の模擬値')+xcard('ナトリウム',Math.round(P.na),'血中ナトリウムの模擬値')+xcard('血液量',Math.round(P.bv),'相対的な血液量の模擬値')+xcard('発汗',Math.round(P.sweat),'直近の発汗の模擬値')+'</div><div class="cards">'+xcard('快適さ',Math.round(P.comfort),'気温・体温・水分・衣服からの快適さ')+xcard('震え',Math.round(P.shiver),'寒さへの反応')+xcard('深部体温',P.core.toFixed(1)+'℃','模擬値')+xcard('のどの渇き',Math.round(P.thirst),'水分不足・ナトリウムからの渇き')+xcard('尿量（累計）',Math.round(P.urine),'簡易な腎臓モデル')+xcard('膀胱',Math.round(P.bladder||0)+'%','排尿反射の簡易モデル')+xcard('痛み',Math.round(P.pain),'炎症・疲労・病気からの痛み')+'</div><div class="cards">'+xcard('室内温度',(W.indoorTemp||22)+'℃','簡易な室内気候')+xcard('衣服',(W.clothing||1),'寒さへの防護')+xcard('風',(W.wind||0),'屋外の風')+xcard('湿度',(W.humidity||50)+'%','発汗の蒸発に影響')+'</div><div class="li sub">水分不足・電解質のずれ・暑さ・寒さ・渇き・膀胱・風・湿度・痛みは、集中・疲労・気分・心拍数に影響します。数値は模擬値であり、医学的な値ではありません。</div>');
}});
