/* 睡眠中に同じ記憶を2回強めないため、このstepで固定した記録を覚える（保存しない）。 */
let MM_FIXED=new Set();
function mmValid(e){return e&&typeof e==='object'&&Number.isFinite(e.id)&&Number.isFinite(e.m)&&Number.isFinite(e.s)&&Number.isFinite(e.v)}
function mmRecords(M){return M&&Array.isArray(M.ep)?M.ep.filter(mmValid):[]}
function mmWasFixed(e){return MM_FIXED.has(e)}
function mmCtx(){const h=Math.floor(hour()/3)*3;return String(h).padStart(2,'0')+(weekend()?'休':'平')}
function mmHabit(id){return (S.mm.habit[id+'@'+mmCtx()]||0)*0.12}
function mmRecall(){const M=S.mm;let best=null,bs=0;for(const e of mmRecords(M)){if(S.min-e.m<30)continue;const sc=e.s*Math.abs(e.v)*(e.cx===mmCtx()?1.5:1)*(S.min-e.lr>240?1:0.2)*(0.6+rnd()*0.8);if(sc>bs){bs=sc;best=e}}return bs>0.08?{t:best.t,v:best.v,s:best.s,id:best.id}:null}
function mmRecalled(ref){if(!ref||!S.mm)return;const e=mmRecords(S.mm).find(x=>x.id===ref.id);if(e){e.rec=(Number.isFinite(e.rec)?e.rec:0)+1;e.s=Math.min(1,e.s+0.1);e.lr=S.min;S.mm.nRec=(Number.isFinite(S.mm.nRec)?S.mm.nRec:0)+1}}
extReg({name:'mm',defaults(){return{ep:[],skill:{work:10,social:10,cook:5,fit:5,mind:5},habit:{},nid:0,nRec:0,cons:0}},
init(){for(const id of Object.keys(ACT)){const a=ACT[id];if(a._h||id==='sleep')continue;a._h=1;const o=a.sc;a.sc=function(){const r=o.call(this);return[r[0]+mmHabit(id),r[1]]}}},
onRemember(a,t,v){const M=S.mm;if(!M)return;M.ep=mmRecords(M);if(!Number.isFinite(M.nid))M.nid=0;M.ep.unshift({id:++M.nid,m:S.min,t:t,a:a,v:v,s:clamp(0.4+Math.abs(v)*0.8,0,1),rec:0,cx:mmCtx(),lr:-9999});if(M.ep.length>150){M.ep.sort((x,y)=>y.s-x.s);M.ep.length=150}},
onAction(id,auto){const M=S.mm,k=id+'@'+mmCtx();M.habit[k]=(M.habit[k]||0)+(100-(M.habit[k]||0))*0.06;
 if(id==='work'){M.skill.work=Math.min(100,M.skill.work+0.15*(1-M.skill.work/130));S.work+=M.skill.work/100*3}
 if(id==='exercise'||id==='stretch')M.skill.fit=Math.min(100,M.skill.fit+0.1);
 if(id==='meditate'||id==='journal')M.skill.mind=Math.min(100,M.skill.mind+0.2)},
onTalk(k,s){const M=S.mm;M.skill.social=Math.min(100,M.skill.social+0.2*(1-M.skill.social/130))},
step(dt){MM_FIXED=new Set();const M=S.mm;
 if(!M||!Number.isFinite(dt)||dt<=0||!Number.isFinite(S.min))return;dt=Math.min(dt,5);
 M.ep=mmRecords(M);
 for(const e of M.ep){if(e.m>S.min)continue;e.s=clamp(e.s,0,1);e.v=clamp(e.v,-1,1);e.rec=Number.isFinite(e.rec)?Math.max(0,e.rec):0;e.s*=Math.exp(-dt/(1440*3*(1+Math.abs(e.v))*(1+e.rec*0.3)))}
 if(S.asleep&&sleepStage(S.min-S.sleepStart)==='d'){const top=M.ep.filter(e=>e.m<=S.min).sort((a,b)=>b.s*Math.abs(b.v)-a.s*Math.abs(a.v)).slice(0,5);for(const e of top){e.s=Math.min(1,e.s+0.004*dt);MM_FIXED.add(e)}M.cons=(Number.isFinite(M.cons)?M.cons:0)+dt/60}
 M.ep=M.ep.filter(e=>e.s>0.05);
 for(const k in M.habit){if(!Number.isFinite(M.habit[k])){delete M.habit[k];continue}M.habit[k]*=1-0.00004*dt;if(M.habit[k]<0.5)delete M.habit[k]}
}});
