const SO_TXT={miki:{care:['最近どう？無理してない？','ちゃんとご飯食べてる？'],chat:['今日寒いね〜','この前の話、続き聞かせて！'],ask:['ちょっと相談したいことがあるんだけど…'],invite:['週末ごはん行かない？']},taka:{care:['お疲れさまです。体調は大丈夫ですか？'],chat:['来週の件、ざっくり共有しておきます'],ask:['すみません、ひとつ確認させてください'],invite:['今度ランチでもどうですか']},haru:{care:['ちゃんと寝てる？心配だよ','風邪ひいてない？'],chat:['今日の晩ごはん何がいい？'],ask:['ちょっと電話できる？'],invite:['週末うちにおいで']}};
function soPush(k,kind,text){const O=S.so;if(O.inbox.length>=5||O.inbox.some(x=>x.k===k))return;const a=SO_TXT[k][kind]||SO_TXT[k].chat,t=text||a[Math.floor(rnd()*a.length)];O.inbox.push({id:++O.nid,k:k,kind:kind,t:t,m:S.min,exp:S.min+480});lg('soc',NPC_DEF[k].name+'からメッセージ：'+t)}
function soReply(id,act,auto){const O=S.so,i=O.inbox.findIndex(x=>x.id===id);if(i<0)return;const x=O.inbox[i];O.inbox.splice(i,1);const n=S.npc[x.k],d=NPC_DEF[x.k];
 if(act==='ignore'){n.aff=clamp(n.aff-1);if(x.kind==='care')S.anxiety=clamp(S.anxiety+2);O.empathy=clamp(O.empathy-2);O.intent[x.k]='不明';lg('warn',d.name+'のメッセージを見送った。');return}
 if(x.kind==='invite'){if(S.money<3000){lg('warn','お金が足りず誘いを断った。');n.aff=clamp(n.aff-1);return}n.aff=clamp(n.aff+4);n.trust=clamp(n.trust+2);S.mood=clamp(S.mood+12);S.stress=clamp(S.stress-12);S.money-=3000;S.lastSocial=S.min;lg('soc',d.name+'（'+d.role+'）と出かけた。楽しい時間だった。');remember('talk',d.name+'と出かけた',0.7);O.replied++;if(auto)S.busyUntil=S.min+120;else advance(120,false);return}
 n.aff=clamp(n.aff+3);n.trust=clamp(n.trust+2);S.mood=clamp(S.mood+5);S.stress=clamp(S.stress-4);S.lastSocial=S.min;lg('soc',d.name+'に返信した：'+x.t);remember('talk',d.name+'と連絡を取り合った',0.4);O.replied++;O.empathy=clamp(O.empathy+2);if(!auto)advance(10,false)}
function soGift(){const av=Object.keys(NPC_DEF).filter(npcAvail);if(!av.length)return;av.sort((a,b)=>S.npc[a].aff-S.npc[b].aff);const k=av[0],n=S.npc[k],d=NPC_DEF[k];n.aff=clamp(n.aff+6);n.trust=clamp(n.trust+2);S.money-=3000;S.mood=clamp(S.mood+4);S.lastSocial=S.min;lg('soc',d.name+'（'+d.role+'）に贈り物をした。喜んでもらえた。');remember('talk',d.name+'に贈り物をした',0.6)}
/* 心身の負担（0〜1）：睡眠圧・疲労・ストレスが高いほど、他者の気分の推定がぶれやすくなり、共感しにくくなる。
   出典：van der Helm, Gujar & Walker (2010) Sleep 33(3):335-342 — 睡眠不足は他者の表情（怒り・喜び）の正確な読み取りを鈍らせる。係数はゲーム用の簡略化。 */
function soStrain(){return clamp(Math.max(0,S.sleepPressure-70)/30*0.5+Math.max(0,S.fatigue-60)/40*0.3+Math.max(0,S.stress-60)/40*0.2,0,1)}
extReg({name:'so',defaults(){return{inbox:[],nid:0,last:0,strainDay:-1,tom:{miki:60,taka:60,haru:60},mood:{miki:60,taka:55,haru:62},topics:{miki:[],taka:[],haru:[]},replied:0,intent:{miki:'不明',taka:'不明',haru:'不明'},empathy:50,eval:{miki:50,taka:50,haru:50}}},
step(dt){const O=S.so,sdv={miki:10,taka:18,haru:6},st=soStrain();
 for(const k in O.tom){O.tom[k]+=(clamp(S.mood+(rnd()-0.5)*2*sdv[k]*(1+st*1.5))-O.tom[k])*Math.min(1,0.05*(1+st)*dt);O.mood[k]=clamp(O.mood[k]+(rnd()-0.5)*0.6*dt/5+(60-O.mood[k])*0.002*dt);O.eval[k]=clamp(O.eval[k]+((S.npc[k].aff*0.6+S.npc[k].trust*0.4)-O.eval[k])*0.02*dt/5)}
 O.empathy=clamp(O.empathy+((50-20*st)-O.empathy)*0.002*dt);
 if(st>=0.6&&O.strainDay!==dayNo()){O.strainDay=dayNo();lg('soc','心身の負担が大きく、他者の気持ちを読み取りにくくなっている。')}
 if(S.min-O.last>=60){O.last=S.min;if(!S.asleep){for(const k in NPC_DEF){let p=0.03*(0.5+S.npc[k].aff/100)*(0.7+O.eval[k]/150);if(O.tom[k]<45)p*=2;if(rnd()<p){const kind=O.tom[k]<45?'care':(rnd()<0.2&&weekend()?'invite':rnd()<0.2?'ask':'chat');O.intent[k]={'care':'世話や心配','chat':'会話や近況共有','ask':'相談や確認','invite':'誘い'}[kind]||'不明';soPush(k,kind)}}}}
 O.inbox=O.inbox.filter(x=>{if(x.exp>S.min)return true;S.npc[x.k].aff=clamp(S.npc[x.k].aff-(x.kind==='care'||x.kind==='invite'?1.5:0.5));return false});
 if(S.auto&&!S.asleep){for(const x of O.inbox.slice()){if(S.min-x.m>=20&&rnd()<0.2)soReply(x.id,(x.kind==='invite'&&S.money<5000)||rnd()>0.85?'ignore':'reply',true)}}
},
onTalk(k,st){const O=S.so,nm=NPC_DEF[k].name+'（',e=S.log.slice(0,14).find(l=>l.t.indexOf(nm)===0),ok=e&&e.c==='soc';O.mood[k]=clamp(O.mood[k]+(ok?5:-3));if(ok){const T=['仕事','趣味','悩み','将来','思い出話','食べ物'],t=T[Math.floor(rnd()*T.length)];if(O.topics[k].indexOf(t)<0){O.topics[k].push(t);if(O.topics[k].length>8)O.topics[k].shift()}O.intent[k]='会話や近況共有'}},
panel(t){
 if(t!=='social')return '';
 const O=S.so;if(!O)return '';
 const rows=Object.keys(NPC_DEF).map(k=>{const d=NPC_DEF[k],n=S.npc[k];return '<div class="li"><b>'+d.name+'</b>：推定した意図 '+O.intent[k]+'、気分の推定 '+Math.round(O.tom[k])+'、信頼 '+Math.round(n.trust)+'、関係 '+Math.round(n.aff)+'、社会的評価 '+Math.round(O.eval[k])+'</div>'}).join('');
 return xpanel('心の理論（簡略化したモデル）','<div class="cards">'+xcard('共感',Math.round(O.empathy),'他者の状態への寄り添いやすさ')+xcard('読み取りのぶれ',Math.round(soStrain()*100),'睡眠不足・疲労・ストレスによる他者理解のぶれやすさ')+'</div><div class="panel"><h2>他者の推定</h2>'+rows+'</div><div class="li sub">意図・気分・評価は簡略化した模擬値であり、実際の他者の心を測るものではありません。睡眠不足では他者の表情の読み取りが鈍ることが報告されています（van der Helm ほか 2010）。</div>');
}});

