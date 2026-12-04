function xcard(l,v,s){return '<div class="card"><div class="sub">'+l+'</div><div class="cv">'+v+'</div>'+(s?'<div class="sub">'+s+'</div>':'')+'</div>'}
function xlab(m){return m<35?'元気がなさそう':m<50?'少し疲れていそう':m<70?'普通そう':'元気そう'}
function xpanel(t,b){return '<div class="panel"><h2>'+t+'</h2>'+b+'</div>'}
function uiSo(id,a){soReply(id,a,false);render()}
function xPhysio(){
 const P=S.ph,w=P.fatMass+P.leanMass,fp=P.fatMass/w*100,rhr=Math.round(S.hr-(P.endurance-40)*0.15);
 const cards='<div class="cards">'+xcard('深部体温',P.core.toFixed(1)+' ℃',sick()?'発熱中':'')+xcard('血圧',Math.round(P.sys)+'/'+Math.round(P.dia),'mmHg')+xcard('心拍',rhr+' bpm','')+xcard('HRV',Math.round(P.hrv)+' ms','高いほど回復良好')+xcard('呼吸数',P.rr.toFixed(0)+' /分','')+xcard('SpO2',P.spo2.toFixed(1)+' %','')+xcard('血糖',Math.round(P.gl),P.gut>20?'食後の吸収中':P.gl<75?'低血糖ぎみ':'mg/dL')+xcard('インスリン',P.insulin.toFixed(0),'相対値')+xcard('体重',w.toFixed(1)+' kg','体脂肪率 '+fp.toFixed(1)+'%')+xcard('持久力',P.endurance.toFixed(0),'筋力 '+P.strength.toFixed(0))+xcard('免疫',P.immune.toFixed(0),'炎症 '+P.inflam.toFixed(0))+xcard('ビタミンD',P.vitD.toFixed(0),'日光で上昇')+'</div>';
 const hor=hbar('グレリン（空腹）',P.ghrelin,undefined,'#f4a261')+hbar('レプチン（満腹）',P.leptin,undefined,'#4cc9f0')+hbar('インスリン',P.insulin,undefined,'#ffd166')+hbar('グルカゴン',P.glucagon,undefined,'#e76f51')+hbar('炎症',P.inflam,undefined,'#e76f51')+hbar('免疫',P.immune,undefined,'#2a9d8f');
 const en='<div class="li">今日の摂取 '+Math.round(P.dayIn)+' kcal ／ 消費 '+Math.round(P.dayOut)+' kcal</div>'+P.hist.slice(0,7).map(x=>'<div class="li">Day '+x.d+'：摂取 '+x.i+' ／ 消費 '+x.o+' ／ 体重 '+x.w+' kg</div>').join('');
 setHTML('tab_physio',cards+'<div class="cols">'+xpanel('代謝・ホルモン',hor)+xpanel('エネルギー収支',en)+'</div>'+extPanels('physio'));
}
function xMind(){
 const C=S.cs,E=C.emo,J={joy:'喜び',trust:'信頼',fear:'恐れ',surprise:'驚き',sadness:'悲しみ',disgust:'嫌悪',anger:'怒り',anticipation:'期待'},KJ={task:'課題',body:'身体',emo:'感情',mem:'記憶',soc:'社会',wander:'さまよい'};
 const a=xpanel('意識の状態','<div class="cards">'+xcard('意識レベル',csLevel(),'')+xcard('支配的な感情',C.dom,'')+xcard('フロー',Math.round(C.flow),'没入度')+xcard('自己認識の精度',Math.round(C.acc)+'%','')+'</div>'+'<div class="li">いま意識に上がっている内容：<b>'+(C.cur?C.cur.t:'—')+'</b></div>'+Object.keys(J).map(k=>hbar(J[k],E[k],undefined,'#4cc9f0')).join(''));
 const b=xpanel('作業記憶（容量 '+attCapacity()+'）',C.wm.map(x=>'<span class="wm" style="opacity:'+(0.4+x.st*0.6)+'">'+x.t+'</span>').join('')||'<div class="sub">空</div>')+xpanel('注意の配分',Object.keys(KJ).map(k=>hbar(KJ[k],(C.attn[k]||0)*1.6,Math.round(C.attn[k]||0),'#9b5de5')).join(''))+xpanel('自己認識と実際（メタ認知）',['mood','fatigue','stress'].map(k=>{const n={mood:'気分',fatigue:'疲労',stress:'ストレス'}[k],ac=S[k],bl=C.sb[k];return '<div class="li">'+n+'：実際 '+Math.round(ac)+' ／ 本人の認識 '+Math.round(bl)+'（ずれ '+Math.round(bl-ac)+'）</div>'}).join(''));
 const c=xpanel('意識の流れ',C.stream.slice(0,14).map(x=>'<div class="li"><span class="sub">'+hh(x.m)+'</span> ['+KJ[x.k]+'] '+x.t+'</div>').join('')||'<div class="sub">時間を進めると記録されます</div>')+xpanel('夢の記録',C.dreams.slice(0,6).map(d=>'<div class="li"><span class="sub">'+fmt(d.m)+'</span> '+d.t+(d.rec?' ★覚えている':'')+'</div>').join('')||'<div class="sub">まだ夢を見ていません</div>');
 setHTML('tab_mind','<div class="cols"><div>'+a+'</div><div>'+b+'</div><div>'+c+'</div></div>'+(typeof attentionPanelHTML==='function'?attentionPanelHTML():'')+(typeof metaPanelHTML==='function'?metaPanelHTML():'')+extPanels('mind'));
}
function xBrain(){
 const N=S.nm,B=N.band,tot=B.d+B.t+B.a+B.b+B.g;
 const nt=hbar('ノルアドレナリン（覚醒・注意）',N.ne,undefined,'#e76f51')+hbar('アセチルコリン（学習・REM）',N.ach,undefined,'#4cc9f0')+hbar('GABA（抑制・鎮静）',N.gaba,undefined,'#9b5de5')+hbar('グルタミン酸（興奮）',N.glu,undefined,'#f4a261')+hbar('オキシトシン（絆）',N.oxy,undefined,'#ff7eb6')+hbar('エンドルフィン（快・鎮痛）',N.endo,undefined,'#2a9d8f')+hbar('オレキシン（覚醒維持）',N.orexin,undefined,'#ffd166')+hbar('ヒスタミン（覚醒）',N.hist,undefined,'#c9a227')+hbar('ドーパミン',S.dopamine,undefined,'#2a9d8f')+hbar('セロトニン',S.serotonin,undefined,'#4cc9f0')+hbar('コルチゾール',S.cortisol,undefined,'#f4a261')+hbar('メラトニン',S.melatonin,undefined,'#9b5de5')+hbar('アデノシン（睡眠圧）',S.sleepPressure,undefined,'#8fa3b5');
 const nw=hbar('実行系ネットワーク（課題集中）',N.cen,undefined,'#4cc9f0')+hbar('デフォルトモード（内省・さまよい）',N.dmn,undefined,'#9b5de5')+hbar('顕著性ネットワーク（警戒）',N.sn,undefined,'#e76f51')+'<div class="li">状態：<b>'+nmLabel()+'</b></div>';
 const bd=[['δ（デルタ）','d','#8fa3b5'],['θ（シータ）','t','#9b5de5'],['α（アルファ）','a','#4cc9f0'],['β（ベータ）','b','#2a9d8f'],['γ（ガンマ）','g','#f4a261']].map(x=>hbar(x[0],B[x[1]]/tot*100,Math.round(B[x[1]]/tot*100)+'%',x[2])).join('');
 setHTML('tab_brain','<div class="cols">'+xpanel('神経伝達物質・ホルモン',nt)+'<div>'+xpanel('脳ネットワーク',nw)+xpanel('脳波の帯域パワー',bd)+'</div></div>'+extPanels('brain'));
}
function xMemory(){
 const M=S.mm,eps=M.ep.slice().sort((a,b)=>b.s-a.s).slice(0,12);
 const ep=eps.map(e=>'<div class="li"><span class="sub">'+fmt(e.m)+'</span> '+(e.v>0.15?'＋':e.v<-0.15?'－':'・')+' '+e.t+'<div class="bar"><i style="width:'+Math.round(e.s*100)+'%;background:'+(e.v<0?'#e76f51':'#2a9d8f')+'"></i></div></div>').join('')||'<div class="sub">まだ記憶がありません</div>';
 const sk=hbar('仕事',M.skill.work,Math.round(M.skill.work),'#4cc9f0')+hbar('社交',M.skill.social,Math.round(M.skill.social),'#ff7eb6')+hbar('料理',M.skill.cook,Math.round(M.skill.cook),'#f4a261')+hbar('体力づくり',M.skill.fit,Math.round(M.skill.fit),'#2a9d8f')+hbar('心の整え方',M.skill.mind,Math.round(M.skill.mind),'#9b5de5');
 const hb=Object.keys(M.habit).map(k=>[k,M.habit[k]]).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>{const p=x[0].split('@');return '<div class="li">'+(ACT_JP[p[0]]||p[0])+'（'+p[1]+'）'+hbar('',x[1],Math.round(x[1]),'#4cc9f0')+'</div>'}).join('')||'<div class="sub">同じ時間帯に同じ行動を繰り返すと習慣になります</div>';
 setHTML('tab_memory','<div class="cols">'+xpanel('エピソード記憶（強い順）',ep+'<div class="li sub">想起 '+M.nRec+' 回／深い睡眠での定着 '+M.cons.toFixed(1)+' 時間</div>')+'<div>'+xpanel('スキル',sk)+'</div>'+xpanel('習慣（時間帯×行動）',hb)+'</div>'+extPanels('memory'));
}
function xWorld(){
 const W=S.wd,dn=dayNo(),nx=Object.keys(WD_CAL).map(Number).filter(d=>d>=dn).slice(0,3).map(d=>'<div class="li">Day '+d+'（'+wdDate(d)+'）：'+WD_CAL[d]+'</div>').join('');
 setHTML('tab_world','<div class="cards">'+xcard('日付',wdDate(dn),'Day '+dn+'（'+DOW[(dn-1)%7]+'）'+(weekend()?'休日':'平日'))+xcard('天気',W.weather,'')+xcard('外気温',W.temp+' ℃','')+xcard('屋外の明るさ',W.lux.toLocaleString()+' lx','日の出7:00／日没16:50')+xcard('今日の光量',W.lightDose.toFixed(1),'目安12以上')+xcard('現在地',W.loc,'')+'</div><div class="cols">'+xpanel('これからの予定',nx||'<div class="sub">特別な日はありません</div>')+xpanel('環境の影響','<div class="li">寒さと雨は気分と免疫に、日光は体内時計とセロトニンに影響します。光量が少ない日は午後の気分が下がりやすくなります。</div>')+'</div>');
}
function xSocial(){
 const O=S.so;
 const inbox=O.inbox.map(x=>'<div class="msg"><b>'+NPC_DEF[x.k].name+'</b>（'+NPC_DEF[x.k].role+'）<span class="sub"> '+hh(x.m)+'</span><div>'+x.t+'</div><button onclick="uiSo('+x.id+',\'reply\')">'+(x.kind==='invite'?'誘いに乗る（¥3,000）':'返信する')+'</button><button onclick="uiSo('+x.id+',\'ignore\')">見送る</button></div>').join('')||'<div class="sub">新しいメッセージはありません</div>';
 const npc=Object.keys(NPC_DEF).map(k=>{const d=NPC_DEF[k],n=S.npc[k];return '<div class="msg"><b>'+d.name+'</b>（'+d.role+'）<div class="li">親密 '+Math.round(n.aff)+'／信頼 '+Math.round(n.trust)+'／相手の気分 '+Math.round(O.mood[k])+'</div><div class="li">'+d.name+'から見たあなた：'+xlab(O.tom[k])+'（実際：'+xlab(S.mood)+'）</div><div class="li">共有した話題：'+(O.topics[k].join('・')||'まだありません')+'</div></div>'}).join('');
 setHTML('tab_social','<div class="cols">'+xpanel('受信箱',inbox+'<div class="li sub">返信した数：'+O.replied+'</div>')+xpanel('相手の視点と関係',npc)+'</div>');
}
extReg({name:'ui2',render(){
 for(const t of EXT_TABS){const b=$('tb_'+t[0]);if(b)b.className=EXT.tab===t[0]?'on':''}
 const f={physio:xPhysio,mind:xMind,brain:xBrain,memory:xMemory,world:xWorld,social:xSocial}[EXT.tab];if(f)f();
}});
