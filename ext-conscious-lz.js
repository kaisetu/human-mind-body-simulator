/* 摂動テストの複雑さ（lz）を意識の4指標へ、状態としてつなぐ（簡略化したモデル。診断や助言ではありません）。
   TODO「脳シミュと意識をつなぐ（残り）」の一歩。表示だけの反映（ext-regions.js の rgIdx() が報告可能性に
   lz を入れること、ext-regions-ui.js の「神経回路の複雑さ」カード）は済んでいるので、ここでは状態としてつなぐ。
   出典：Casali ほか 2013, Sci Transl Med 5(198):198ra105, DOI 10.1126/scitranslmed.3006294（TMS-EEGによる実測PCIの考え方）。
   ただし本作の SNN は人工回路への刺激と正規化Lempel-Ziv複雑さを使う独自の簡略指標で、論文の臨床PCIそのものではない。論文のPCI数値を本作のlzへ直接移すことはできない。
   本作の閾値0.44〜0.67はゲーム用の暫定帯であり、Casali論文の実測範囲を再現したものではない。Dehaene & Changeux 2011, Neuron 70:200-227（報告可能性の理論的背景）。Laureys 2005（意識の覚醒と気づきの区別）。
   考え方：脳の応答が分化しているとき（lz が覚醒時の帯にあるとき）、注意は散りにくく、自己認識の精度は上がりやすい
   目安として扱う。応答が単調なとき（lz が帯より低いとき）は逆に注意が散りやすい目安として扱う。
   これはゲーム用の簡略化であり、PCI が注意を直接決めるという実証ではない。係数はゲーム用。
   覚醒度には触らない。覚醒度への反映は ext-snn-feedback.js（PR #35）が視床の発火率から行っているため、ここでは重ねない。
   支配的な感情にも触らない。複雑さは内容へのアクセス（分化度）の目安であり、感情の価とは別だから。
   集中への反映は、ext-snn-feedback.js の DMN／前頭前野の比からの反映（1回あたり最大±0.4）とは別の信号
   （ネットワークの優位ではなく応答の分化度）で、1回あたり最大−0.3／+0.2と小さくする。
   書き込みは睡眠中はしない（csCycle が回らない睡眠中に集中を動かすのはおかしいため）。lz の記録だけは睡眠中も続ける。
   注意ログは出さない。覚醒中に lz が低い日の注意ログは ext-snn-feedback.js がすでに出しているため、ここでは重ねない。
   index.html への読み込み行の追加は、index.html に触れている open PR #7・#9・#32 の解消後に別PRで行う。
   SOURCES.md への追記（Casali 2013）は、SOURCES.md に触れている #11 の解消後に別途行う。 */
extReg({name:'cxl',defaults(){return{lz:0,lzState:'',lastMin:-9999,focusDelta:0}},
init(){const X=S.cxl;if(X&&X.lastMin<0)X.lastMin=S.min},
step(dt){
 const X=S.cxl;if(!X)return;
 if(!Number.isFinite(S.min))return;
 if(Number.isFinite(X.lastMin)&&S.min>=X.lastMin&&S.min-X.lastMin<5)return;
 X.lastMin=S.min;
 /* 最新の lz を読む。rgLatestLz()（ext-regions.js）があればそれを使い、なければ S.sfb.lz（PR #35）を見る。どちらも無ければ未測定として何もしない */
 let lz=null,st=typeof snnStateName==='function'?snnStateName():'';
 if(typeof rgLatestLz==='function'){try{lz=rgLatestLz()}catch(e){lz=null}if(typeof snnStateName==='function'){try{st=snnStateName()}catch(e){}}}
 if(!Number.isFinite(lz)&&st&&S.sfb&&S.sfb.lzState===st&&Number.isFinite(S.sfb.lz)){lz=S.sfb.lz}
 X.focusDelta=0;
 if(!Number.isFinite(lz)){X.lz=0;X.lzState='';return;}
 X.lz=clamp(lz,0,1.2);X.lzState=st;
 if(S.asleep)return;
 /* 覚醒時の暫定帯 0.44〜0.67（ゲーム用。Casali 2013の実測範囲ではない）。帯より低ければ集中が散りやすく、帯より高ければ集中が保たれやすい目安（1回あたり最大−0.3／+0.2） */
 let d=0;
 if(lz<0.44)d=-0.3*clamp((0.44-lz)/0.44,0,1);
 else if(lz>0.67)d=0.2*clamp((lz-0.67)/0.53,0,1);
 X.focusDelta=d;
 if(d&&Number.isFinite(S.focus))S.focus=clamp(S.focus+d);
},
panel(t){
 if(t!=='brain')return'';
 const X=S.cxl;if(!X)return'';
 let idx=null;
 if(typeof rgIdx==='function'){try{idx=rgIdx()}catch(e){idx=null}}
 const dir=!X.lzState?'現在の状態では未測定':S.asleep?'睡眠中は集中への反映なし':X.focusDelta<0?'複雑さが低く、注意が散りやすい目安（集中へ小さく反映）':X.focusDelta>0?'複雑さが高く、注意が保たれやすい目安（集中へ小さく反映）':'覚醒時の帯の範囲内（集中への反映なし）';
 const cards='<div class="cards">'+xcard('摂動テストの複雑さ',X.lzState&&Number.isFinite(X.lz)?X.lz.toFixed(2):'未測定',X.lzState||'')+xcard('注意（4指標）',idx?Math.round(idx.att):'—','集中と切替えコストから')+xcard('自己モデル（4指標）',idx?Math.round(idx.slf):'—','自己認識の精度と集中から')+xcard('報告可能性（4指標）',idx?Math.round(idx.rep):'—','内容へのアクセス')+'</div>';
 const note='<div class="li sub">脳シミュの摂動テストの複雑さ（lz）が、意識の4指標のうち注意・自己モデル・報告可能性へ、集中を通して小さく反映されます。覚醒度には視床の発火率からの反映（ext-snn-feedback.js）があり、ここでは重ねません。覚醒時の暫定帯 0.44〜0.67はゲーム用の設定で、Casali ほか 2013 の実測範囲ではありません。ゲーム内の lz は正規化が異なるため、暫定帯として使っています。簡略化したモデルです。係数はゲーム用。診断や助言ではありません。</div>';
 return xpanel('摂動テストの複雑さと意識の4指標',cards+'<div class="li">'+dir+'</div>'+note);
}});
