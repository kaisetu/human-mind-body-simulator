/* 生活費と資金の不安。ゲームの経済の調整であり、実際の家計の値ではない（医学的な意味もない）。
   家賃は毎月1日（暦は ext-world.js と同じ）、光熱・通信・交通などは毎日、日付が変わるときに引かれる。難易度で増減する。
   資金が少ない（3万円未満）と、ストレスと不安がじわじわ増える。お金が足りないときは借りたことになり、マイナス（最大 -3万円）になる。 */
const EC={rent:55000,daily:600,worry:30000,floor:-30000};
function ecDom(dn){return new Date(2026,11,7+dn-1).getDate()}
function ecCharge(dn){
 const E=S.ec,k=Dm()/1.3;let c=Math.round(EC.daily*k/100)*100,t='光熱・通信・交通などの生活費';
 if(ecDom(dn)===1){c+=Math.round(EC.rent*k/1000)*1000;t='家賃と生活費'}
 const before=S.money;S.money=Math.max(EC.floor,S.money-c);E.spent+=before-S.money;
 if(ecDom(dn)===1){lg('sys',t+' ¥'+c.toLocaleString()+' を支払った。');remember('money','家賃を払った',-0.2)}
 if(S.money<0&&before>=0){lg('warn','資金が足りなくなった。出費を抑えて、仕事を進めよう。');remember('money','お金が足りなくなった',-0.5);S.stress=clamp(S.stress+8);S.anxiety=clamp(S.anxiety+6)}
}
/* 家賃の日までの日数（1〜31）。暦は ecDom と同じ */
function ecDaysToRent(){const dn=dayNo();for(let i=1;i<=31;i++)if(ecDom(dn+i)===1)return i;return 31}
/* 家賃の前 10 日で、資金が家賃に足りないほど、自律モードは仕事を選びやすくなる（最大 +14 点。ゲーム用） */
function ecWorkBonus(){const need=EC.rent*Dm()/1.3+EC.daily*10,days=ecDaysToRent();if(days>10)return 0;return clamp((need-S.money)/need,0,1)*14*(1-(days-1)/10)}
/* お金が足りないときの食事（2026-12-07 追加）。食べられないまま空腹で何度も目が覚める悪循環を防ぐ */
if(typeof ACT!=='undefined'&&!ACT.cheap){
 ACT.cheap={n:'あるもので済ませる',dur:20,ok:()=>!S.asleep&&S.hunger>=35&&S.money<600,
  do(){S.hunger=clamp(S.hunger-35);S.glucoseBoost+=15;if(typeof phMeal==='function')phMeal(400);S.money=Math.max(EC.floor,S.money-150);S.mood=clamp(S.mood-1);lg('act','お金が足りないので、家にあるもので食事を済ませた。')},
  sc(){return[S.hunger*1.2-20,'お腹が空いているが、お金が足りないから']}};
 ACT_JP.cheap='あるもので済ませる';MANUAL_ORDER.push('cheap');
 const sc=ACT.work.sc;ACT.work.sc=function(){const r=sc.call(this),b=ecWorkBonus();return[r[0]+b,b>5?'家賃の支払いが近いから':r[1]]};
}
extReg({name:'ec',defaults(){return{last:0,spent:0}},
step(dt){
 const E=S.ec,dn=dayNo();
 if(!E.last)E.last=dn;
 while(E.last<dn&&dn-E.last<40){E.last++;ecCharge(E.last)}
 E.last=dn;
 const w=clamp((EC.worry-S.money)/EC.worry,0,1.6);
 if(w>0&&!S.asleep){S.stress=clamp(S.stress+w*0.03*dt);S.anxiety=clamp(S.anxiety+w*0.015*dt)}
}});
