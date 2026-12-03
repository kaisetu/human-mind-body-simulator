/* 報酬予測誤差による行動価値の学習と、恐怖条件づけ・消去（簡略化したモデル。出典は SOURCES.md。係数はゲーム用）。
   結果と期待の差（予測誤差）で期待を更新し（Rescorla & Wagner 1972：ΔV=αβ(λ−ΣV)）、ドーパミンが一時的に増減する（Schultz ほか 1997）。
   嫌な結果は扁桃体で手がかりと結びつき（LeDoux 2000）、安全にくり返し経験すると消去の学習で弱まるが、消えたわけではなく時間がたつと戻る（Quirk & Mueller 2008）。避けると消去が進まない。
   恐怖は似た手がかりへも広がる（般化。Dunsmoor & Paz 2015；Dunsmoor & Murphy 2015）。 */
const LR={a:0.12,af:0.35,ax:0.08,skip:['sleep','nap','talk']};
const lrCtx=()=>{const h=hour();return(h<5?'n':h<11?'m':h<17?'d':h<22?'e':'n')+(weekend()?'休':'平')};
const lrFear=c=>Math.max(0,(S.lr.F[c]||0)-(S.lr.X[c]||0));
/* 似た手がかり（同じ種類の行動・人。概念にもとづく般化。Dunsmoor & Murphy 2015）。係数はゲーム用 */
const LR_SIM={rest:['nap','sleep'],nap:['rest','sleep'],sleep:['rest','nap'],eat:['water','coffee'],water:['eat','coffee'],coffee:['eat','water'],exercise:['walk'],walk:['exercise'],journal:['meditate'],meditate:['journal']};
function lrSimilar(c){
 if(c.indexOf('npc:')===0)return Object.keys(NPC_DEF).filter(k=>'npc:'+k!==c).map(k=>'npc:'+k);
 if(c.indexOf('act:')===0)return(LR_SIM[c.slice(4)]||[]).map(id=>'act:'+id);
 return[];
}
/* 恐怖の般化：元の手がかりの恐怖の増分の半分を、似た手がかりにも広げる（元の強さを超えない）。安全の学習も少し弱める */
function lrGeneralize(c,dF){
 const L=S.lr;
 for(const s of lrSimilar(c)){
  const cur=L.F[s]||0,cap=L.F[c];
  if(cur>=cap)continue;
  const nv=Math.min(cap,cur+dF*0.5);
  if(nv-cur<0.02)continue;
  L.F[s]=+nv.toFixed(3);L.X[s]=+((L.X[s]||0)*0.7).toFixed(3);
  if(L.F[s]>0.15&&L.mem['gen:'+s]!==dayNo()){L.mem['gen:'+s]=dayNo();lg('mind','「'+lrName(s)+'」も少し怖くなった（似た経験への広がり）。')}
 }
}
const lrName=c=>c.indexOf('act:')===0?(ACT_JP[c.slice(4)]||c):(NPC_DEF[c.slice(4)]?NPC_DEF[c.slice(4)].name:c);
function lrNpcPenalty(k){return lrFear('npc:'+k)*40}
function lrTalkFear(){const av=Object.keys(NPC_DEF).filter(npcAvail);return av.length?Math.min(...av.map(k=>lrFear('npc:'+k))):0}
function lrBias(id){return(S.lr.V['act:'+id+'@'+lrCtx()]||0)*8-lrFear('act:'+id)*12}
/* 嫌な結果（0〜1）を手がかりに結びつける。扁桃体が活発なほど速く学び、新しい嫌な経験は安心の学習を弱める（再燃） */
function lrAcq(c,us){
 const L=S.lr,F=L.F[c]||0,g=0.6+0.8*(S.rg?S.rg.amy:0.3);
 L.F[c]=+Math.min(1,F+LR.af*g*(us-F)).toFixed(3);L.X[c]=+((L.X[c]||0)*0.7).toFixed(3);
 const dF=L.F[c]-F;if(dF>0&&L.F[c]>0.15)lrGeneralize(c,dF);
 if(L.F[c]>0.15&&L.mem[c]!==dayNo()){L.mem[c]=dayNo();remember('fear','「'+lrName(c)+'」が怖くなった（嫌な経験の条件づけ）',-0.5);lg('mind','「'+lrName(c)+'」に嫌な印象が結びついた。')}
}
/* 安全な経験をくり返すと、安心（消去）の学習が進む */
function lrSafe(c){const L=S.lr,F=L.F[c]||0,X=L.X[c]||0;if(F>0.05&&X<F)L.X[c]=+(X+LR.ax*(F-X)).toFixed(3)}
/* 行動・会話の結果 r（-1〜1）：期待 V との差 δ で V を更新し、ドーパミンを増減し、嫌な結果は恐怖、そうでなければ安心の学習へ */
function lrOutcome(c,r){
 const L=S.lr,k=c+'@'+lrCtx(),V=L.V[k]||0,d=r-V;
 L.V[k]=+(V+LR.a*d).toFixed(3);S.dopamine=clamp(S.dopamine+6*d);
 if(Math.abs(d)>0.5&&S.cs)S.cs.surp=Math.max(S.cs.surp,Math.abs(d)*60);
 L.rec.unshift({m:S.min,c:c,r:+r.toFixed(2),d:+d.toFixed(2)});if(L.rec.length>8)L.rec.length=8;
 if(r<-0.45)lrAcq(c,-r);else if(r>-0.2)lrSafe(c);
}
function lrPanelHTML(){
 const L=S.lr,vs=Object.keys(L.V).map(k=>[k,L.V[k]]).filter(x=>Math.abs(x[1])>0.05).sort((a,b)=>b[1]-a[1]);
 const nm=k=>{const p=k.split('@');return lrName(p[0])+'（'+p[1]+'）'};
 const bv=x=>'<div class="li">'+hbar(nm(x[0]),50+x[1]*50,(x[1]>0?'+':'')+x[1].toFixed(2),x[1]>=0?'#2a9d8f':'#e76f51')+'</div>';
 const ex=vs.slice(0,4).map(bv).join('')+vs.slice(-3).reverse().filter(x=>x[1]<0).map(bv).join('')||'<div class="sub">まだ学習していません</div>';
 const fr=Object.keys(L.F).map(c=>[c,lrFear(c),L.F[c],L.X[c]||0]).sort((a,b)=>b[2]-a[2]).slice(0,5).map(x=>'<div class="li">'+hbar(lrName(x[0]),x[1]*100,Math.round(x[1]*100),'#e76f51')+'<div class="sub">恐怖 '+Math.round(x[2]*100)+'／安心の学習 '+Math.round(x[3]*100)+(L.mem['gen:'+x[0]]?'／似た経験から広がった':'')+'</div></div>').join('')||'<div class="sub">いまのところ、避けたい経験はありません</div>';
 const rc=L.rec.map(x=>'<div class="li"><span class="sub">'+hh(x.m)+'</span> '+lrName(x.c)+'：結果 '+(x.r>0?'+':'')+x.r+'／期待との差 '+(x.d>0?'+':'')+x.d+'</div>').join('')||'<div class="sub">行動すると記録されます</div>';
 const note='<div class="li sub">簡略化したモデルです。行動の結果が期待より良ければ期待が上がり（ドーパミンが一時的に増える）、悪ければ下がります（Schultz ほか 1997）。嫌な経験は手がかり（行動や人）と結びついて恐怖になり、避けたくなります（LeDoux 2000）。安全な経験をくり返すと安心の学習が進んで薄れますが、記憶が消えるわけではなく、時間がたつと戻ることがあります（Quirk & Mueller 2008）。避け続けると薄れません。また、怖くなった経験と似た行動や人にも、少しだけ恐怖が広がることがあります（Dunsmoor & Paz 2015）。診断や助言ではありません。</div>';
 return xpanel('学習した期待（時間帯別）',ex)+xpanel('恐怖と安心の学習',fr)+xpanel('直近の結果と予測誤差',rc+note);
}
extReg({name:'lr',defaults(){return{V:{},F:{},X:{},rec:[],mem:{},day:0}},
panel(t){return t==='memory'?lrPanelHTML():''},
init(){
 for(const id of Object.keys(ACT)){
  const a=ACT[id];if(a._lr)continue;a._lr=1;const sk=LR.skip.indexOf(id)>=0,sc=a.sc;
  a.sc=function(){const r=sc.call(this);return[r[0]+(id==='talk'?-lrTalkFear()*12:sk?0:lrBias(id)),r[1]]};
  if(sk)continue;
  const o=a.do;
  a.do=function(){
   const c='act:'+id,f=lrFear(c),L=S.lr;
   if(f>0.1){S.anxiety=clamp(S.anxiety+f*4);S.stress=clamp(S.stress+f*2);if(f>0.25&&S.min-(L.mem['cr:'+c]||-999)>180){L.mem['cr:'+c]=S.min;lg('mind','「'+lrName(c)+'」に、嫌な感じがよみがえった。')}}
   const m0=S.mood,s0=S.stress,x0=S.anxiety,w0=S.work+S.goalsDone*100;
   o.call(this);
   lrOutcome(c,clamp(((S.mood-m0)+0.6*(s0-S.stress)+0.4*(x0-S.anxiety)+0.3*(S.work+S.goalsDone*100-w0))/12,-1,1));
  };
 }
 const d=diagList;
 diagList=function(){const L=d();for(const c in S.lr.F){if(lrFear(c)>0.3)L.push('「'+lrName(c)+'」への恐れが残っている：避けたくなる。安全な経験をくり返すと薄れる')}return L};
},
onTalk(k,st){
 const nm=NPC_DEF[k].name+'（',e=S.log.slice(0,14).find(l=>l.t.indexOf(nm)===0),c='npc:'+k,f=lrFear(c);
 if(f>0.1)S.anxiety=clamp(S.anxiety+f*6);
 lrOutcome(c,e&&e.c==='soc'?0.6:-0.6);
},
/* 仕事に関わる嫌な出来事（平日の出来事）は「仕事」の手がかりと結びつく */
onRemember(a,t,v){if(a==='event'&&v<=-0.5){const e=EVENTS.find(x=>x.t===t);if(e&&e.wd)lrAcq('act:work',-v)}},
/* 1日ごとに、恐怖はゆっくり、安心の学習は少し速く薄れる（自然回復）。小さくなったものは捨てる */
step(){
 const L=S.lr,dn=dayNo();if(L.day===dn)return;L.day=dn;
 for(const c in L.F){L.F[c]*=0.995;if(L.F[c]<0.02)delete L.F[c]}
 for(const c in L.X){L.X[c]*=0.98;if(!L.F[c]||L.X[c]<0.005)delete L.X[c]}
}});
