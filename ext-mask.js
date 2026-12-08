/* 意識のしきい値：マスキング（簡略化したモデル。作業：Claude。ROADMAP の8「意識へのアクセスを検証する課題」の続き）
   ごく短く出した文字に、少しあとでマスク（模様）を重ねると、見えなくなる。標的とマスクの間隔（SOA）が約 50 ms を境に、「見えた」の報告は
   段階的ではなく急に変わる（シグモイド。しきい値の平均は主観で 43.9 ms・客観で 40.8 ms。Del Cul ほか 2007）。意識に上るかどうかと関係するのは、約270〜300 ms 以降の遅い脳の反応（P3）。
   見えないほど短くても、前の刺激は反応を速めることがある（無意識のプライミング。Dehaene ほか 1998・2001）。
   ここでは本人が数時間おきに（またはボタンで）この課題をし、間隔ごとの「見えた」の割合、2択の正答、反応の速まりを記録する。
   見え始めの間隔は注意の余力（ext-access.js の acRes）が低いと遅くなる（仮説）。傾き 8 ms・反応の速まりの大きさ（最大約 26 ms）はこの作品の仮説（ゲーム用）。
   出典は ext-about3.js と sources/2026-12-07b.md。ゲームの状態には書き込まない（記録だけ）。 */
const MK_SOA=[17,33,50,67,83];
function mkRes(){return typeof acRes==='function'?acRes():0.7}
function mkTh(){return 44+16*(1-mkRes())} /* 見え始めの間隔（ms）：ふつうは約 44〜50 */
function mkSeen(soa){return 1/(1+Math.exp(-(soa-mkTh())/8))}
function mkPrime(soa){return 26*(1-Math.exp(-soa/25))*(0.6+0.4*mkRes())}
function mkRun(n,manual){
 const K=S.mk;if(!K||S.asleep)return false;
 for(let i=0;i<n;i++){
  const j=Math.floor(rnd()*5),p=mkSeen(MK_SOA[j]);
  K.t[j]++;if(rnd()<p)K.s[j]++;
  if(rnd()<0.5+0.48*p)K.c[j]++;
  K.pr[j]+=mkPrime(MK_SOA[j])+(rnd()+rnd()+rnd()-1.5)*40;
 }
 if(K.t.reduce((a,b)=>a+b,0)>600)for(let j=0;j<5;j++){K.t[j]=Math.round(K.t[j]/2);K.s[j]=Math.round(K.s[j]/2);K.c[j]=Math.round(K.c[j]/2);K.pr[j]/=2}
 K.n++;K.last=S.min;
 if(manual)lg('mind','マスクの課題をした。見え始めの間隔は約 '+Math.round(mkTh())+' ms。');
 return true;
}
function uiMkRun(){if(!S.mk)return;if(S.asleep)lg('mind','眠っているので課題はできない。');else mkRun(50,true);render()}
extReg({name:'mk',defaults(){return{t:[0,0,0,0,0],s:[0,0,0,0,0],c:[0,0,0,0,0],pr:[0,0,0,0,0],n:0,last:-9999}},
step(dt){const K=S.mk;if(K&&!S.asleep&&S.min-K.last>=480)mkRun(30,false)},
panel(t){
 if(t!=='mind'||!S.mk)return '';
 const K=S.mk;let bars='',un=0,un_n=0;
 for(let j=0;j<5;j++){
  const n=K.t[j],sp=n?K.s[j]/n:null,cp=n?K.c[j]/n:null,pr=n?K.pr[j]/n:null;
  if(n&&sp<0.3){un+=K.pr[j];un_n+=n}
  bars+='<div style="flex:1;min-width:0;text-align:center"><div style="height:64px;display:flex;align-items:flex-end;justify-content:center;gap:2px"><div title="見えた" style="width:38%;height:'+Math.round((sp||0)*64)+'px;background:#4cc9f0;border-radius:3px 3px 0 0"></div><div title="反応の速まり" style="width:38%;height:'+Math.round(Math.max(0,pr||0)/26*64)+'px;background:#c77dff;border-radius:3px 3px 0 0"></div></div><div class="sub">'+MK_SOA[j]+' ms</div><div class="sub" style="color:#4cc9f0">'+(sp==null?'—':Math.round(sp*100)+'%')+'</div><div class="sub">'+(cp==null?'—':Math.round(cp*100)+'%')+'</div><div class="sub" style="color:#c77dff">'+(pr==null?'—':Math.round(pr)+' ms')+'</div></div>';
 }
 const cards='<div class="cards">'+
  xcard('見え始めの間隔',Math.round(mkTh())+' ms','ふつうは約 50 ms（Del Cul ほか 2007）')+
  xcard('見えなかったのに速まった',un_n?Math.round(un/un_n)+' ms':'—','「見えた」が3割未満の間隔での反応の速まり')+
  xcard('課題の回数',K.n+' 回','数時間おきに自動。ボタンでも')+'</div>';
 const chart='<div class="sub">標的のあと、マスクが出るまでの間隔ごとの記録。各列の数字は上から、間隔・「見えた」の割合（青）・2択の正答（見えなくても選んだ答え。偶然は50%）・反応の速まり（紫。最大約26 ms）。</div><div style="display:flex;gap:2px;margin:6px 0">'+bars+'</div>';
 const btn='<button onclick="uiMkRun()">マスクの課題をやってみる（50試行）</button>';
 const note='<div class="li sub">ごく短く出した文字に、少しあとでマスクを重ねる課題の簡略化したモデルです。間隔が約50 ms より短いと「見えた」が急に減り（段階的ではなく、シグモイドの形）、それでも反応は少し速くなります（見えない刺激の無意識のプライミング）。見え始めの間隔が注意の余力で変わること、傾きと速まりの大きさはこの作品の仮説です。診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('意識のしきい値：マスキング（簡略化したモデル）',cards+chart+btn+note);
}});
