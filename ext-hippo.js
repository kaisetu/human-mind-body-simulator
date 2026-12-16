/* 海馬の符号化と、睡眠中の記憶の固定（簡略化したモデル。作業：Claude、2026-12-09）。
   睡眠をとらないと、新しい記憶をつくるときの海馬の活動が有意に下がる（Yoo ほか 2007。要旨に％はなく、約2割という数字は報道。ゲームの最大−28%（睡眠圧で−20%、睡眠不足の積もりで−8%）は仮の値）。眠ると、徐波睡眠で海馬に依存する記憶が新皮質へ再活性化・再配分され（固定）、
   レム睡眠はそれを安定させる（Diekelmann & Born 2010）。運動技能は一晩の睡眠で速さが約20%上がり、上達は浅い睡眠（ステージ2）の長さと相関した（Walker ほか 2002）。レム睡眠による感情の整理は未決着の仮説（Walker & van der Helm 2009）。
   既存の記憶（ext-memory.js の S.mm。出来事の強さ s と感情の強さ v）につなぐ：新しい出来事の強さに符号化の効率をかけ、徐波睡眠で弱い出来事を少し強め、
   レム睡眠で強い嫌な出来事の感情を少し弱め、起きたとき前日の技能の伸びが、浅い睡眠の長さに応じて少し上乗せされる。
   係数はゲーム用の仮説（実測値ではない）。診断や助言ではありません。出典の確認は sources/2026-12-09b.md。 */
function hpEnc(){return S.hp?S.hp.enc:1}
extReg({name:'hp',defaults(){return{enc:1,weak:0,sw:0,rem:0,lt:0,boost:0,last:null,snap:null,pend:null}},
onRemember(a,t,v){const Y=S.hp,M=S.mm;if(!Y||!M||!M.ep||!M.ep.length||Y.enc>=0.97)return;
 const e=mmRecords(M).find(x=>x.id===M.nid);if(e&&e.t===t){e.s=Math.max(0.1,e.s*Y.enc);if(Y.enc<0.9)Y.weak++}},
onSleep(){const Y=S.hp,M=S.mm;if(!Y||!M)return;
 const p={};for(const k in M.skill)p[k]=Math.max(0,M.skill[k]-(Y.snap&&typeof Y.snap[k]==='number'?Y.snap[k]:M.skill[k]));
 Y.pend=p;Y.sw=0;Y.rem=0;Y.lt=0;Y.boost=0},
onWake(){const Y=S.hp,M=S.mm;if(!Y||!M)return;
 const tot=Y.sw+Y.rem+Y.lt;
 if(tot>=30){
  /* 前日に伸びた技能が、浅い睡眠（ステージ2。約200分で満点）の長さに応じて、伸びの20%だけ上乗せされる（Walker ほか 2002：睡眠をはさむと運動技能の速さが約20%上がり、ステージ2の長さと相関） */
  const sf=clamp(Y.lt/200,0,1);let gain=0;
  for(const k in (Y.pend||{})){const g=0.2*Y.pend[k]*sf;if(g>0){M.skill[k]=Math.min(100,M.skill[k]+g);gain+=g}}
  Y.last={sw:Math.round(Y.sw),rem:Math.round(Y.rem),lt:Math.round(Y.lt),boost:Math.round(Y.boost),gain:+gain.toFixed(2)};
 }
 Y.snap=Object.assign({},M.skill);Y.pend=null},
step(dt){
 const Y=S.hp,M=S.mm;if(!Y||!M||!Number.isFinite(dt)||dt<=0||!Number.isFinite(S.min))return;dt=Math.min(dt,5);
 if(!Y.snap)Y.snap=Object.assign({},M.skill);
 if(!S.asleep){
  /* 符号化の効率：起きている時間が長い（睡眠圧が高い）ほど、また最近の睡眠の不足が積もるほど下がる（最低72%） */
  const lack=clamp((S.sleepPressure-50)/50,0,1),debt=typeof pvDebt==='function'?clamp(pvDebt()/10,0,1):0;
  Y.enc+=(clamp(1-0.2*lack-0.08*debt,0.72,1)-Y.enc)*Math.min(1,0.05*dt);
  return;
 }
 const st=sleepStage(S.min-S.sleepStart);
 if(st==='d')Y.sw+=dt;else if(st==='r')Y.rem+=dt;else Y.lt+=dt;
 /* 徐波睡眠のリプレイ：ext-memory.js がこのstepで強めた上位5件は除き、2日以内の弱い出来事を補完する。 */
 if(st==='d'){let n=0;for(const e of mmRecords(M)){if(e.m<=S.min&&S.min-e.m<2880&&e.s>0.1&&e.s<0.6&&!mmWasFixed(e)){e.s=Math.min(1,e.s+0.0006*dt*(0.5+Math.abs(e.v)));n++}}if(n)Y.boost+=dt}
 /* レム睡眠：2日以内の強い嫌な出来事の感情を、ごく少し弱める（仮説。感情の強さ v は -0.3 までしか弱めない） */
 if(st==='r')for(const e of mmRecords(M))if(e.m<=S.min&&S.min-e.m<2880&&e.v<-0.3)e.v=Math.min(-0.3,e.v+0.0008*dt);
},
panel(t){
 if(t!=='memory')return '';
 const Y=S.hp;if(!Y)return '';
 const L=Y.last;
 const cards='<div class="cards">'+xcard('記憶のつくりやすさ',Math.round(Y.enc*100)+'%','睡眠不足で下がる（最低72%）')+xcard('弱く残った出来事',Y.weak+' 件','符号化が90%を下回るときにつくった記憶')+xcard('昨夜の徐波睡眠',L?L.sw+' 分':'—','海馬から新皮質へ記憶が移される')+xcard('昨夜の浅い睡眠',L?L.lt+' 分':'—','技能の上達と相関（ステージ2）')+xcard('弱い記憶を強めた時間',L?L.boost+' 分':'—','徐波睡眠のリプレイ')+xcard('夜の技能の上達',L?'+'+L.gain:'—','前日の練習が睡眠をはさんで少し伸びる（昨夜のレム '+(L?L.rem:'—')+' 分）')+'</div>';
 const note='<div class="li sub">睡眠をとらないと、新しい記憶をつくる力が落ち、海馬の活動も下がります（Yoo ほか 2007）。眠ると、徐波睡眠で海馬に依存する記憶が新皮質へ再活性化・再配分され、レム睡眠がそれを安定させます（Diekelmann & Born 2010）。運動技能は一晩の睡眠で上達し、浅い睡眠（ステージ2）の長さと関係しました（Walker ほか 2002）。15〜19歳の若者の睡眠を1晩5時間に減らして7晩続けると、詰め込んで覚えた英単語の再生が落ちました（Huang ほか 2016）。レム睡眠が感情の強さを弱めるという考えは、まだ未決着の仮説です（Walker & van der Helm 2009）。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('海馬と睡眠中の記憶の固定（簡略化したモデル）',cards+note);
}});
