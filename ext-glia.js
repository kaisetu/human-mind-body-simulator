/* グリア細胞・髄鞘（脳の支持環境）：アストロサイトの燃料（グリコーゲン）と
   細胞外の回収余力、ミクログリアの監視活性、オリゴデンドロサイト前駆細胞
   （OPC）の修復余力、髄鞘の健全度と信号伝導速度の目安をモデル化する。
   老廃物の蓄積・排出そのものは ext-glymph.js（S.gl）が担当するため、ここでは
   S.gl.waste を入力として読むだけにし、二重計上を避ける。ほかのモジュールの
   状態へは書き込まない（表示と記録だけ。配線は将来、係数を調整して別PRで）。
   出典：Bélanger・Allaman・Magistretti 2011, Cell Metabolism（脳内グリコーゲンは
   主にアストロサイトに貯蔵され、神経活動に応じて乳酸供給とグルタミン酸回収に
   使われる）；Nave・Werner 2014, Annual Review of Cell and Developmental
   Biology（髄鞘による軸索の代謝支持と、OPC からの再髄鞘化）；Fields 2015,
   Nature Reviews Neuroscience（活動依存的な髄鞘の可塑性はシナプスより遅く
   数日〜数週間かけて進む）；Kettenmann ほか 2011, Physiological Reviews
   （ミクログリアの定常監視と活性化）。伝導速度の代表値（有髄線維で数十 m/s
   級）は教科書的な範囲に基づく。係数・しきい値・時間圧縮はゲーム用。
   簡略化したモデル。診断や助言ではありません。
   index.html への読み込み（配線）と CHANGELOG・出典記録は統合担当が行う。 */
/* 壊れた旧セーブでも例外や NaN 表示にならないよう、入口で型と範囲を修復する。 */
function giaNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function giaDefaults(){return{gly:75,clear:90,micro:15,myelin:92,opc:80,logDay:0}}
function giaRepair(){
 if(!S.gia||typeof S.gia!=='object'||Array.isArray(S.gia))S.gia=giaDefaults();
 const Y=S.gia,D=giaDefaults();
 Y.gly=giaNum(Y.gly,D.gly,0,100);Y.clear=giaNum(Y.clear,D.clear,0,100);
 Y.micro=giaNum(Y.micro,D.micro,0,100);Y.myelin=giaNum(Y.myelin,D.myelin,10,100);
 Y.opc=giaNum(Y.opc,D.opc,0,100);Y.logDay=giaNum(Y.logDay,0,0,1e9);
 return Y;
}
/* 代表的な有髄線維の伝導速度の目安（m/s）。髄鞘が薄いほど非線形に落ち、
   深部体温とアストロサイトの回収余力で即時補正する。 */
function giaConduction(){
 const Y=giaRepair();
 const core=giaNum(S.ph&&S.ph.core,36.6,30,42);
 const m=clamp((Y.myelin-10)/82,0.05,1.08);
 let t=1+0.05*(core-37);
 if(core>39.5)t*=Math.max(0.4,1-0.15*(core-39.5));
 const e=0.7+0.3*(Y.clear/100);
 return clamp(5+58*Math.pow(m,1.6)*t*e,2,120);
}
extReg({name:'gia',defaults:giaDefaults,
step(dt){
 const Y=giaRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,43200); /* 30日分で上限 */
 const h=dt/60,hs=Math.min(h,48); /* 構造変化は2日分まで（時間圧縮の上限） */
 const asleep=!!S.asleep;
 const focus=giaNum(S.focus,50,0,100),arousal=giaNum(S.arousal,50,0,100);
 const stress=giaNum(S.stress,25,0,100),pressure=giaNum(S.sleepPressure,30,0,100);
 const glucose=giaNum(S.glucose,90,40,250);
 const waste=giaNum(S.gl&&S.gl.waste,20,0,100);
 const act=asleep?0.25:0.4+0.4*(focus/100)+0.2*(arousal/100);
 /* アストロサイトのグリコーゲン：睡眠と血糖の充足で戻り、神経活動で減る */
 Y.gly=clamp(Y.gly+h*((asleep?6:(glucose>=80?3:-4))-5*act),0,100);
 /* ミクログリア：老廃物・ストレス・睡眠圧で上がり、沈静化は立ち上がりより遅い */
 const microT=clamp(15+0.25*waste+0.3*Math.max(0,stress-50)+0.2*Math.max(0,pressure-70),0,95);
 Y.micro+=(microT-Y.micro)*(1-Math.exp(-h/(microT>Y.micro?4:12)));
 /* 細胞外の回収余力：燃料に比例し、強いミクログリア活性で下がる */
 const clearT=clamp(35+0.65*Y.gly-0.3*Math.max(0,Y.micro-50),5,100);
 Y.clear+=(clearT-Y.clear)*(1-Math.exp(-h));
 /* OPC の修復余力：睡眠で戻り、強い活性が続くと消耗する */
 Y.opc=clamp(Y.opc+hs*((asleep?0.3:0.05)-(Y.micro>65?0.5:0)),0,100);
 /* 髄鞘：修復は緩やか（睡眠・反復活動で少し速まる）、強い活性で劣化する */
 if(Y.micro<45&&Y.gly>40)Y.myelin+=0.15*(Y.opc/100)*(asleep?1.5:(act>0.85?1.3:1))*hs;
 if(Y.micro>60)Y.myelin-=0.4*((Y.micro-60)/40)*hs;
 Y.myelin=clamp(Y.myelin,10,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const d=Number.isFinite(dn)?dn:Y.logDay;
 if((Y.micro>=60||Y.gly<25)&&Y.logDay!==d&&typeof lg==='function'){
  Y.logDay=d;
  lg('warn',Y.micro>=60?'ミクログリアの活性の目安が高くなっています（脳内の清掃・応答が優先されている状態です）':'アストロサイトの燃料（グリコーゲン）の目安が低くなっています（神経細胞への供給と回収の余力が下がっています）');
 }
},
panel(t){
 if(t!=='brain')return '';
 const Y=giaRepair(),vel=giaConduction();
 const microLabel=Y.micro>=60?'過敏応答の目安':Y.micro>=31?'清掃・修復中の目安':'定常監視の目安';
 const cards='<div class="cards">'
  +xcard('髄鞘の健全度（目安）',Math.round(Y.myelin),'修復余力（OPC）'+Math.round(Y.opc))
  +xcard('信号伝導の目安',vel.toFixed(1)+' m/s','代表的な有髄線維の目安')
  +xcard('アストロサイト支持',Math.round(Y.clear),'燃料（グリコーゲン）'+Math.round(Y.gly)+'／回収余力')
  +xcard('ミクログリア活性',Math.round(Y.micro),microLabel)
  +'</div>';
 const note='<div class="li sub">グリア細胞は神経細胞を支える細胞群です。アストロサイトは燃料の貯蔵と細胞外の回収、ミクログリアは脳内環境の監視と清掃、オリゴデンドロサイトは髄鞘による絶縁と軸索の支持を担います（Bélanger ほか 2011；Kettenmann ほか 2011；Nave・Werner 2014）。髄鞘の変化はシナプスより遅く、数日〜数週間かけて進むため、ここでも緩やかに動きます（Fields 2015）。老廃物の蓄積・排出はグリンパティック系のパネルが担当し、ここでは入力として読むだけです。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('グリア細胞・髄鞘（脳の支持環境）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、反応速度・集中への配線に使う）。
   いまは表示と記録だけ。 */
function giaSupport(){const Y=giaRepair();return{clear:Y.clear,gly:Y.gly,micro:Y.micro,myelin:Y.myelin,opc:Y.opc,conduction:giaConduction()}}
