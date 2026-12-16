/* 脳シミュ（SNN）の状態を、意識の流れと覚醒度へ戻すフィードバック（簡略化したモデル。診断や助言ではありません）。
   TODO「脳シミュと意識をつなぐ（残り）」のうち、表示だけ済んでいた部分を状態としてつなぐ：
   - 視床の発火率 → 覚醒度（Saper ほか 2005。覚醒系は視床と大脳皮質を活性化する）。
   - DMNと前頭前野の発火率の比 → 集中の漂い（Raichle ほか 2001。DMNは課題遂行中に抑制され、休息時に優位）。
     集中が下がると意識の流れの温度が上がり（ext-conscious.js の csCycle）、弱い内容も意識に上りやすくなる。
   - 最新の摂動テストの複雑さ lz → 記録と注意ログ（Casali ほか 2013 の PCI の考え方。報告可能性は ext-regions.js の rgIdx() で表示にも入っている）。
   既存ファイルは触らない。ext-conscious.js（#7）・ext-neuro.js（#9）とは、共有する状態変数（S.arousal・S.focus）を通してだけ関わる。
   辺縁系→不安の経路は ext-regions.js の扁桃体ゲインが扱うため、ここでは重ねない（二重計上の回避）。
   係数はゲーム用。SNNの発火率は1ニューロンあたりのHz目安（snnRun の SNN.rate）。
   index.html への読み込み行の追加は、index.html に触れている open PR #7・#9・#32 の解消後に別PRで行う。
   SOURCES.md への追記（Raichle 2001・Casali 2013）は、SOURCES.md に触れている #11 の解消後に別途行う。
   Geminiレビュー（2026-12-06 11:45 JST、指定枠「開発連携の始動」）を反映：lz注意しきい値を0.5→0.4に緩め、sm() に Number.isFinite ガードを追加、
   領域配列を定数化し、ロード直後の即サンプリングを避けるため init() で lastMin を S.min に初期化する。
   clamp() の上下限は main の定義（engine.js:2、既定で0〜100）のため明示しない（既存モジュールと同じ書き方）。
   snnRun は内部で rec を直近500msに刈り込み、bins は200上限のため、バッファ肥大の心配はない。 */
const SFB_REG=['sen','thal','pfc','par','dmn','lim','mot'];
/* 2026-12-09（Claude）：脳シミュを動かす間隔を5分→15分にして処理を約1/3に（20日分で約15秒→約5秒）。1回の反映を3倍にし、1ゲーム時間あたりの強さは変えない */
const SFB_EVERY=15,SFB_K=SFB_EVERY/5;
extReg({name:'sfb',defaults(){return{thal:0,pfc:0,dmn:0,lim:0,sen:0,par:0,mot:0,rate:0,lz:0,lzState:'',lastMin:-9999,loggedLow:0}},
init(){const F=S.sfb;if(F&&F.lastMin<0)F.lastMin=S.min},
step(dt){
 const F=S.sfb;if(!F||!Number.isFinite(S.min)||!Number.isFinite(dt)||dt<=0)return;
 const p=typeof snnLatestPCI==='function'?snnLatestPCI():null;
 F.lz=p?clamp(p.lz,0,1.2):0;F.lzState=p?p.s:'';
 if((Number.isFinite(F.lastMin)&&S.min>=F.lastMin&&S.min-F.lastMin<SFB_EVERY)||typeof SNN==='undefined'||typeof snnRun!=='function'||SNN.pause)return;
 F.lastMin=S.min;
 try{if(!SNN.ready)snnBuild();snnRun(120)}catch(e){return}
 const R=SNN.rate;if(!R)return;
 const sm=k=>{const v=R[k];if(!Number.isFinite(F[k]))F[k]=0;if(!Number.isFinite(v))return;F[k]+=(v-F[k])*0.3};
 for(const k of SFB_REG)sm(k);
 let s=0,n=0;for(const k of SFB_REG){s+=F[k];n++}
 F.rate=n?s/n:0;
 if(!S.asleep){
  /* 視床の発火率 → 覚醒度。6Hz付近を中立とし、そこからのずれを小さく戻す（5分相当で最大±0.5、15分の更新1回で±1.5） */
  S.arousal=clamp(S.arousal+clamp((F.thal-6)*0.25,-0.5,0.5)*SFB_K);
  /* DMN優位 → 集中が漂い、意識の流れの温度が上がる。PFC優位 → 集中が戻る（5分相当で最大±0.4、15分の更新1回で±1.2） */
  S.focus=clamp(S.focus-clamp((F.dmn-F.pfc)/12,-1,1)*0.4*SFB_K);
 }
 /* 覚醒中に複雑さが低い日は1回だけ注意ログ（0.4はゲーム用しきい値。実測PCIとは異なる）。 */
 if(!S.asleep&&p&&F.lz<0.4&&F.loggedLow!==dayNo()){
  F.loggedLow=dayNo();
  lg('brain','摂動テストの複雑さが低い（'+F.lz.toFixed(2)+'）：いま考えていることがぼやけやすい目安です。');
 }
},
panel(t){
 if(t!=='brain')return'';
 const F=S.sfb;if(!F)return'';
 const bal=clamp((F.dmn-F.pfc)/12,-1,1);
 const dir=bal>0.3?'DMN優位で集中が漂いやすい':bal<-0.3?'前頭前野優位で集中が戻りやすい':'バランス状態';
 return xpanel('脳シミュからのフィードバック（目安）','<div class="li">視床の発火率 '+F.thal.toFixed(1)+' Hz → 覚醒度へ小さく反映</div><div class="li">DMN '+F.dmn.toFixed(1)+' Hz ／ 前頭前野 '+F.pfc.toFixed(1)+' Hz：'+dir+'</div><div class="li">平均発火率 '+F.rate.toFixed(1)+' Hz ／ 摂動テストの複雑さ '+(F.lzState&&Number.isFinite(F.lz)?F.lz.toFixed(2)+'（'+F.lzState+'）':'未測定')+'</div><div class="sub">簡略化したモデルです。係数はゲーム用。診断や助言ではありません。</div>');
}});
