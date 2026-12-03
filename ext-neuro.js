/* 神経伝達物質・脳ネットワーク・脳波（簡略化したモデル）。
   アデノシンとカフェインのA1/A2A受容体拮抗：Fredholm et al. (1999) Pharmacol Rev 51(1):83-133、Bjorness & Greene (2009)。
   数値・係数はゲーム用の模擬値であり、医学的な値ではない。 */
extReg({name:'nm',defaults(){return{ne:40,ach:50,gaba:50,glu:50,oxy:40,endo:30,orexin:60,hist:60,cen:50,dmn:30,sn:30,ade:20,adeEff:20,band:{d:3,t:12,a:55,b:25,g:5}}},
step(dt){
 const N=S.nm,aw=!S.asleep,h=hour(),st=aw?null:sleepStage(S.min-S.sleepStart),rem=st==='r',deep=st==='d',r=Math.min(1,0.05*dt);
 const aff=(S.npc.miki.aff+S.npc.taka.aff+S.npc.haru.aff)/3,cf=0.6+0.4*circ(h)/90;
 const deh=Math.max(0,60-(S.hydration||60)),naErr=Math.abs((S.ph&&S.ph.na||140)-140);
 const gl=S.glucose||90,glLow=Math.max(0,80-gl),glHigh=Math.max(0,gl-140),fat=S.fatigue||0;
 const adeTarget=aw?clamp(20+S.sleepPressure*0.5,0,100):clamp(Math.max(0,(N.ade||20)-2),0,100);
 N.ade+=(adeTarget-N.ade)*Math.min(1,0.05*dt);
 const caf=S.caffeine||0;
 const adeEff=(N.ade||20)/(1+caf/100);
 N.adeEff=adeEff;
 const T={ne:aw?20+S.arousal*0.4+S.stress*0.2+caf*0.05+deh*0.15+naErr*0.2+glLow*0.08+fat*0.04:(rem?15:5),ach:aw?40+S.focus*0.4-deh*0.15-glLow*0.12-fat*0.08-adeEff*0.1:(rem?85:deep?15:35),gaba:aw?40+S.sleepPressure*0.2-S.anxiety*0.15-naErr*0.1+fat*0.05:(deep?85:65),glu:aw?45+S.arousal*0.3+deh*0.1+glHigh*0.05:25,oxy:30+((S.min-S.lastSocial)<120?35:0)+aff*0.1,endo:25+S.exBoost*0.6,orexin:aw?(70-S.sleepPressure*0.3-deh*0.3-glLow*0.15-fat*0.12-adeEff*0.15)*cf:5,hist:aw?60+(alertness()-50)*0.4-deh*0.2-fat*0.08-adeEff*0.1:5};
 for(const k in T)N[k]+=(clamp(T[k])-N[k])*r;
 const working=S.curAct==='work'&&S.min<S.busyUntil,q=Math.min(1,0.2*dt);
 const cen=aw?clamp(20+S.focus*0.6+(working?20:0)-deh*0.1-glLow*0.05-fat*0.05-adeEff*0.05):5,dmn=aw?clamp(70-cen*0.5+(S.mood<40?10:0)+(S.anxiety>50?10:0)):(rem?80:40),sn=clamp(20+S.anxiety*0.4+S.stress*0.3+(sick()?10:0)+(S.cs?S.cs.surp*0.3:0)+deh*0.1+glLow*0.05);
 N.cen+=(cen-N.cen)*q;N.dmn+=(dmn-N.dmn)*q;N.sn+=(sn-N.sn)*q;
 if(N.cen>60)N.dmn=clamp(N.dmn-(N.cen-60)*0.2);
 let b;
 if(!aw)b=deep?{d:70,t:15,a:5,b:3,g:1}:rem?{d:8,t:40,a:12,b:30,g:10}:{d:25,t:45,a:15,b:8,g:2};
 else if(S.sleepPressure>75||S.arousal<35||deh>25||glLow>10||fat>70||adeEff>60)b={d:5,t:40,a:35,b:15,g:5};
 else if(S.focus>55)b={d:2,t:8,a:20,b:50,g:20};
 else b={d:3,t:12,a:55,b:25,g:5};
 for(const k in b)N.band[k]+=(b[k]-N.band[k])*Math.min(1,0.3*dt);
}});
function nmLabel(){const N=S.nm;if(S.asleep)return N.dmn>70?'夢見（DMN優位）':'睡眠中';if(N.cen>60&&N.dmn<40)return '課題集中（実行系優位）';if(N.dmn>60&&N.cen<40)return S.anxiety>50?'反すう（DMN優位・不安）':'マインドワンダリング';if(N.sn>60)return '警戒・顕著性ネットワーク優位';return 'バランス状態'}
