/* 意識の4指標の画面（意識タブ）と、脳領域の役割の画面（脳・神経タブ）。モデルは ext-regions.js。簡略化したモデル。 */
const RG_ROLE=[
 ['pfc','前頭前野','実行制御・作業記憶・感情の調節。扁桃体の反応を抑える。集中で上がり、眠気と疲労で下がる。','Ochsner & Gross 2005','#4cc9f0'],
 ['acc','前部帯状回','注意の競合（葛藤）や誤りの監視。迷い・驚き・ストレスで上がる。','Botvinick ほか 2001','#f9c74f'],
 ['amy','扁桃体','脅威と感情の重みづけ。不安とストレスで上がり、睡眠不足で反応が強まる。感情の強い記憶を定着させやすくする。','LeDoux 2000；McGaugh 2004；Yoo ほか 2007','#e76f51'],
 ['hip','海馬','出来事の記憶の符号化。深い睡眠中に再活性化して、記憶が定着する。','Diekelmann & Born 2010','#9b5de5'],
 ['thal','視床','感覚の中継と覚醒の門番。覚醒度に応じて活動し、深い睡眠で低い。','Saper ほか 2005','#ffd166'],
 ['rew','報酬系','ドーパミンと動機づけ。期待と報酬で上がる。','Schultz ほか 1997','#2a9d8f']];
function rgMindHTML(){
 const x=rgIdx(),R=S.rg,pc=(typeof snnStateName==='function'&&S.sn&&S.sn.pci)?S.sn.pci.find(p=>p.s===snnStateName()):null;
 const lab=x.all>=70?'明晰':x.all>=45?'通常':x.all>=25?'低下':'ほぼなし';
 const bars=hbar('覚醒（脳幹・視床）',x.aro,undefined,'#ffd166')+hbar('注意（選択と維持）',x.att,undefined,'#9b5de5')+hbar('自己モデル（自分の状態の把握）',x.slf,undefined,'#4cc9f0')+hbar('報告可能性（内容へのアクセス）',x.rep,undefined,'#2a9d8f');
 const cards='<div class="cards">'+xcard('総合',x.all,lab)+xcard('考えの競合',Math.round(R.conf),'高いと迷いやすい（帯状回）')+xcard('感情の反応性','×'+R.gain.toFixed(2),'睡眠不足で上がる（扁桃体）')+xcard('神経回路の複雑さ',pc?pc.lz.toFixed(2):'未測定','脳シミュの摂動テスト')+'</div>';
 const note='<div class="li sub">意識は、覚醒（起きていること）と気づき（内容を持つこと）の2つの成分で考えられます（Laureys 2005）。単一のレベルではなく多次元で見る立場もあります（Bayne ほか 2016）。ここでは、覚醒・注意・自己モデル・報告可能性の4つで表します。報告可能性は、内容が脳全体で共有されて報告できる状態を指す（グローバル・ワークスペース理論：Dehaene & Changeux 2011）の考え方を簡略化したものです。睡眠中の値は段階ごとの目安です。覚醒度には脳シミュの平均発火率を、報告可能性には最新の摂動テストの複雑さを少し反映しています（未測定のときは反映しません）。意識の有無を判定するものではなく、診断や助言ではありません。</div>';
 return xpanel('意識の状態を4つの指標で見る（簡略化したモデル）',cards+bars+note);
}
function rgRolesHTML(){
 const rows=RG_ROLE.map(r=>{const v=Math.min(100,(BI[r[0]]||0)*100);return '<div class="li">'+hbar(r[1],v,Math.round(v),r[4])+'<div class="sub">'+r[2]+'（'+r[3]+'）</div></div>'}).join('');
 const con='<div class="li sub">結びつき：前頭前野 → 扁桃体（抑えて感情を調節。睡眠不足と疲労で弱まる）／前部帯状回 ⇄ 前頭前野（競合を見つけて制御を強める）／扁桃体 → 海馬（感情の強い出来事を覚えやすくする）／海馬 → 大脳皮質（深い睡眠中の再活性化で定着）／視床 ⇄ 大脳皮質（感覚の中継と覚醒の維持）</div>';
 const note='<div class="li sub">脳活動マップの値は、体の状態から決めた模擬値に、脳シミュ（300個の簡易ニューロン）の発火率を3割混ぜたものです。実際の脳の領域は、ここで書いた役割よりずっと多くのはたらきを持ちます。診断や助言ではありません。</div>';
 return xpanel('脳領域の役割と結びつき（簡略化したモデル）',rows+con+note);
}
extReg({name:'rgui',panel(t){return t==='mind'?rgMindHTML():t==='brain'?rgRolesHTML():''}});
