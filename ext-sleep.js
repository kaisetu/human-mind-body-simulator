/* 睡眠の調節（二過程モデル）の画面と、睡眠の乱れ。簡略化したモデル。出典は CHANGELOG.md と「データについて」タブ。
   モデルの式（SL_UP・SL_DN・slC・slL・slH・sleepStage）は engine.js、睡眠圧の増減と目覚めは engine-sim.js。 */
/* いまのまま過ごした場合に、眠くなる（S が H に達する）／目覚める（S が L に下がる）時刻の目安（15分刻みで最大48時間） */
function slPredict(){
 let s=S.sleepPressure,m=S.min;
 for(let i=0;i<192;i++){
  const h=(m%DAY)/60;
  if(S.asleep){s*=Math.exp(-15/SL_DN);const el=m-S.sleepStart;if((el>=300&&s<=slL(h)&&h>=5.5&&h<21)||el>=600)return m}
  else{s+=(125-s)*(1-Math.exp(-15/SL_UP));if(s>=slH(h))return m}
  m+=15;
 }
 return null;
}
function slPanelHTML(){
 const h=hour(),nap=S.napUntil!=null,a=S.sleepHist[0],p=S.asleep&&nap?S.napUntil:slPredict();
 const cards='<div class="cards">'+xcard('睡眠圧 S',Math.round(S.sleepPressure),'起きている間に増え、眠ると減る')+xcard('体内時計 C',Math.round(circ(h)),'覚醒度の日内リズム')+xcard('眠くなる閾値 H',Math.round(slH(h)),'S が超えると眠くなる')+xcard('起きる閾値 L',Math.round(slL(h)),'S が下回ると目覚める')+'</div>';
 const nx=p===null?'':'<div class="li">'+(S.asleep?(nap?'仮眠が終わる時刻：':'自然な目覚めの目安：'):'いまのまま起きていた場合に眠くなる目安：')+'<b>'+fmt(p)+'</b></div>';
 const last=a&&a.tot>0?'<div class="li">直近の睡眠：'+(a.tot/60).toFixed(1)+'時間／深い '+Math.round(a.d/a.tot*100)+'%・レム '+Math.round(a.r/a.tot*100)+'%／睡眠効率 '+(a.e||'-')+'%／質 '+a.q+'</div>':'';
 const note='<div class="li sub">簡略化したモデルです。睡眠圧は起きている間に飽和しながら増え（時定数 18.2 時間）、眠ると指数的に減ります（4.2 時間）。体内時計が H・L を上下させます（二過程モデル）。深い睡眠は夜の前半、レム睡眠は後半に多くなります。カフェイン・不安・ストレスは深い睡眠と睡眠効率を下げます。診断や助言ではありません。</div>';
 return xpanel('睡眠の調節（二過程モデル）',cards+nx+last+note);
}
extReg({name:'sl',defaults(){return{s0:70,dm:1,rm:1,eff:0.95}},
panel(t){return t==='physio'?slPanelHTML():''},
/* 入眠時の睡眠圧 s0 を覚え、睡眠の乱れ（深い睡眠・レムの量 dm・rm、睡眠効率 eff）を決める。カフェイン 400mg は就寝6時間前でも睡眠を1時間以上減らした（Drake 2013） */
onSleep(nap){
 const L=S.sl;L.s0=S.sleepPressure;if(nap)return;
 const cf=S.caffeine,an=Math.max(0,S.anxiety-45),st=Math.max(0,S.stress-55);
 L.dm=1-Math.min(0.5,cf/600+an/150+st/200);L.rm=1-Math.min(0.3,cf/1200+an/250);
 L.eff=0.97-Math.min(0.25,cf/1000+an/300+st/300+(sick()?0.05:0))-rnd()*0.05;
}});
