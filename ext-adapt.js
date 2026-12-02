/* 快楽順応（簡略化したモデル）：同じ行動を短い間にくり返すと、気分を上げる・ストレスや不安を下げる効果が小さくなる
   （Frederick & Loewenstein 1999, Hedonic adaptation）。8時間以内に n 回目なら効果は 1/(1+0.4n) 倍。
   ストレスは背景ストレス（stFloor）より下がらない。空腹・水分・体力など身体の値には効かない。睡眠と仮眠、会話（相手との関係で決まる）は対象外。 */
extReg({name:'ad',defaults(){return{log:[]}},
init(){
 for(const id of Object.keys(ACT)){
  const a=ACT[id];if(a._ad||id==='sleep'||id==='nap'||id==='talk')continue;a._ad=1;const o=a.do;
  a.do=function(){
   const A=S.ad,m0=S.mood,s0=S.stress,x0=S.anxiety;
   A.log=A.log.filter(e=>S.min-e[0]<480);
   const f=1/(1+0.4*A.log.filter(e=>e[1]===id).length);
   o.call(this);
   if(S.mood>m0)S.mood=m0+(S.mood-m0)*f;
   if(S.stress<s0)S.stress=Math.max(s0+(S.stress-s0)*f,Math.min(s0,stFloor()));
   if(S.anxiety<x0)S.anxiety=x0+(S.anxiety-x0)*f;
   A.log.push([S.min,id]);if(A.log.length>60)A.log.shift();
  };
 }
}});
