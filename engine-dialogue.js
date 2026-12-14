const ACT_JP={work:'仕事',rest:'休憩',nap:'仮眠',sleep:'就寝',eat:'食事',water:'水分補給',exercise:'運動',coffee:'コーヒー',talk:'会話',journal:'書き出し',meditate:'瞑想',walk:'散歩',shop:'買い物',goal:'目標見直し',idle:'ぼんやり'};
function doAction(id,auto){
 const a=ACT[id];if(!a||!a.ok())return false;
 const before=S.mood;S.curAct=id;a.do();
 const dv=S.mood-before;S.counts[id]=(S.counts[id]||0)+1;
 if(Math.abs(dv)>=2&&id!=='sleep')remember(id,ACT_JP[id]+'で気分が'+(dv>0?'上がった':'下がった'),dv/12);
 if(id==='sleep'||id==='nap')return true;
 if(auto)S.busyUntil=S.min+a.dur;else advance(a.dur,false);
 return true;
}
const STYLES={empathy:'共感してもらう',consult:'相談する',chat:'雑談する',debate:'意見をぶつける'};
/* 意図の読み違え（簡略化）：睡眠不足・疲労・ストレスが強いと、相手の好意的な言葉を冷たく感じ取りやすくなる。
   出典：van der Helm E, Gujar N, Walker MP (2010) "Sleep deprivation impairs the accurate recognition of human emotions", Sleep 33(3):335-342. doi: 10.1093/sleep/33.3.335（PubMed PMID 20337191 で 2026-12-04 に確認）。
   睡眠不足は喜び・怒りの表情の正確な読み取りを鈍らせ、一晩の回復睡眠で改善する。しきい値・重み・確率はゲーム用の模擬値であり、医学的な値ではない。 */
function dlgStrain(){
 const s1=Math.max(0,S.sleepPressure-70)/30,s2=Math.max(0,S.fatigue-60)/40,s3=Math.max(0,S.stress-60)/40;
 return clamp(s1*0.5+s2*0.3+s3*0.2,0,1);
}
const REPLY={
 miki:{ok:['「それ、わかるよ。話してくれてありがとう」','「大丈夫、ちゃんと味方だよ」','「ふふ、それ最高だね」'],ng:['「ごめん、ちょっと今余裕なくて…」','「うーん、そうは思わないかな」']},
 taka:{ok:['「なるほど、その視点は参考になります」','「じゃあ一緒に進めましょう」','「それは助かります」'],ng:['「今は手一杯で…また後で」','「それは少し違うんじゃないですか」']},
 haru:{ok:['「無理しないでね。ご飯ちゃんと食べてる？」','「いつでも話聞くからね」','「そっか、えらいね」'],ng:['「ちゃんと休んでる？心配だよ」','「もう、そういう言い方しないで」']}
};
function talk(k,style,auto){
 const n=S.npc[k],d=NPC_DEF[k];if(!npcAvail(k)||S.asleep)return false;
 let p=0.55+(n.aff-50)/200+(S.mood-50)/300-S.stress/400-(S.focus<30?0.1:0);
 if(style==='chat')p+=0.1;if(style==='debate')p-=0.15;if(style==='consult')p+=(n.trust-50)/150;if(style==='empathy')p+=0.05;
 const ok=rnd()<clamp(p,0.1,0.95);
 const misread=ok&&rnd()<dlgStrain()*0.35;/* 心身の負担が大きいほど、好意的な返事を読み違えやすい。読み違えても好意自体は受け取るため、上昇は小さいまま（通常の好意的な返事より薄いプラス）で、ペナルティにはしない */
 const line=(ok?REPLY[k].ok:REPLY[k].ng);const text=line[Math.floor(rnd()*line.length)];
 if(ok){
  if(misread){n.aff=clamp(n.aff+1);n.trust=clamp(n.trust+1);S.mood=clamp(S.mood+3);S.stress=clamp(S.stress-3);S.anxiety=clamp(S.anxiety-2);S.dopamine=clamp(S.dopamine+1);
   lg('warn',d.name+'（'+d.role+'）と'+STYLES[style]+'：'+text+'（疲れているせいか、言葉の裏を読み違えた気がする）');remember('talk',d.name+'との会話で言葉の裏を読み違えた気がした',-0.2)}
  else{n.aff=clamp(n.aff+(style==='chat'?4:3));n.trust=clamp(n.trust+(style==='consult'?5:2));S.mood=clamp(S.mood+8);S.stress=clamp(S.stress-8);S.anxiety=clamp(S.anxiety-(style==='consult'?10:5));S.dopamine=clamp(S.dopamine+3);
   lg('soc',d.name+'（'+d.role+'）と'+STYLES[style]+'：'+text);remember('talk',d.name+'との会話が良かった',0.5)}}
 else{n.aff=clamp(n.aff-(style==='debate'?4:2));S.mood=clamp(S.mood-4);S.stress=clamp(S.stress+4);
  lg('warn',d.name+'（'+d.role+'）と'+STYLES[style]+'：'+text);remember('talk',d.name+'との会話がうまくいかなかった',-0.4)}
 S.lastSocial=S.min;S.curAct='talk';S.counts.talk=(S.counts.talk||0)+1;
 const dur=style==='debate'?40:30;
 if(auto)S.busyUntil=S.min+dur;else advance(dur,false);
 checkAch();
 return true;
}
function autoTalk(){
 const av=Object.keys(NPC_DEF).filter(npcAvail);if(!av.length)return false;
 const pen=typeof lrNpcPenalty==='function'?lrNpcPenalty:()=>0; /* 恐れている相手は避ける（ext-learn.js） */
 av.sort((a,b)=>(S.npc[b].aff-pen(b))-(S.npc[a].aff-pen(a)));const k=av[0];
 const style=(S.stress>60||S.anxiety>55)?'consult':(S.mood<45?'empathy':'chat');
 return talk(k,style,true);
}
function autoDecide(){
 if(S.asleep||S.min<S.busyUntil)return;
 let best=null,bs=-1e9,why='';
 for(const id of Object.keys(ACT)){
  const a=ACT[id];if(id!=='talk'&&!a.ok())continue;
  const r=a.sc();let s=r[0]+memBias(id)*3+(rnd()*16-8);
  if(s>bs){bs=s;best=id;why=r[1]}
 }
 if(!best)return;
 if(best==='talk'){if(autoTalk())lg('mind','（'+why+'）');return}
 lg('mind','考え：'+ACT_JP[best]+'にしよう。'+why+'。');
 doAction(best,true);
 if(S.min-S.lastMono>=120){S.lastMono=S.min;lg('mind',monologue())}
}
function monologue(){
 const t=[];
 if(sick())t.push('体がだるい。熱っぽくて何もしたくない。');
 if(S.sleepPressure>80)t.push('まぶたが重い。頭が回らない。');
 if(dlgStrain()>0.6)t.push('疲れていて、人の言葉の裏が読めない気がする。');
 if(S.hunger>70)t.push('お腹が鳴っている。食べ物のことばかり考えてしまう。');
 if(S.hydration<30)t.push('喉がカラカラだ。');
 if(S.stress>65)t.push('やることが重なって息が詰まる。');
 if(S.anxiety>55)t.push('嫌な想像が頭をぐるぐる回る。');
 if(S.mood<35)t.push('何をしても気が乗らない。');
 if(S.mood>70)t.push('今日は調子がいい。何でもできそうだ。');
 if(loneliness()>60)t.push('最近、誰とも話していない気がする。');
 if(weekend()&&S.mood>50)t.push('今日は休みだ。少しゆっくりしよう。');
 const bad=S.mem.find(m=>m.v<=-0.4&&S.min-m.m<1440),good=S.mem.find(m=>m.v>=0.5&&S.min-m.m<1440);
 if(bad)t.push('「'+bad.t+'」のことが頭から離れない。');
 if(good)t.push('「'+good.t+'」を思い出すと少し気が楽になる。');
 if(!t.length)t.push('特に気になることはない。静かな時間だ。');
 return '内心：'+t.slice(0,2).join('');
}
function diagList(){
 const d=[];
 if(sick())d.push('風邪：運動は不可。休息・睡眠・水分で回復を待つ（約2日）');
 if(S.sleepPressure>75)d.push('睡眠圧が高い：集中力・判断力が低下し、不安が増える');
 if(S.hunger>70)d.push('空腹：気分と集中力が落ち、衝動的になりやすい');
 if(S.hydration<30)d.push('水分不足：疲労感と注意力低下');
 if(S.stress>65)d.push('ストレス高：不安・消耗・健康悪化につながる');
 if(S.anxiety>60)d.push('不安が強い：書き出しや瞑想、相談が有効');
 if(S.fatigue>70)d.push('疲労蓄積：休息と良質な睡眠が必要');
 if(S.mood<35)d.push('気分が低い：散歩・会話・小さな達成が有効');
 if(loneliness()>70)d.push('孤立気味：誰かと話すと気分とストレスが改善');
 if(S.caffeine>150&&hour()>=15)d.push('カフェインが残っている：今夜の入眠と深い睡眠を妨げる');
 return d;
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));lg('sys','セーブしました。');return true}catch(e){return false}}
/* 既存の未知フィールドを残し、既定値が示す型・形状を復元する。配列の記録要素は各モデルで検証する。 */
function extDeep(d,t){
 if(d===null)return t===undefined?null:t;
 if(Array.isArray(d)){if(!Array.isArray(t))t=[];for(let i=0;i<d.length;i++)t[i]=extDeep(d[i],t[i]);return t}
 if(d&&typeof d==='object'){if(!t||typeof t!=='object'||Array.isArray(t))t={};for(const k of Object.keys(d))t[k]=extDeep(d[k],t[k]);return t}
 if(typeof d==='number')return Number.isFinite(t)?t:d;
 return typeof t===typeof d?t:d;
}
function load(){try{const r=localStorage.getItem(SAVE_KEY);if(!r)return false;const p=JSON.parse(r);if(!p||typeof p!=='object'||Array.isArray(p))return false;const next=extDeep(newState(),p);next.speed=0;S=next;return true}catch(e){return false}}
function reset(){const keep=S?S.diff:'normal',kt=S?S.traits:null;S=newState();S.diff=keep;if(kt)S.traits=kt;lg('sys','新しいシミュレーションを開始しました。');lg('mind',monologue())}
