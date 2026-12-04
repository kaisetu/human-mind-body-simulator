function metaPanelHTML(){
 const C=S.cs,M=C.meta;if(!M)return '';
 const logs=M.log.slice(0,8).map(x=>'<div class="li"><span class="sub">'+hh(x.m)+'</span> '+x.t+'</div>').join('')||'<div class="sub">まだ内省の記録はありません</div>';
 return xpanel('メタ認識（自分の判断の見直し）','<div class="cards">'+xcard('自信',Math.round(M.confidence),'判断の確からしさの模擬値')+xcard('誤り検出',Math.round(M.errorSense),'違和感や誤りに気づきやすさ')+xcard('内省',Math.round(M.introspection),'自分の状態を言葉にするしやすさ')+'</div><div class="ctl"><button onclick="metaIntrospect()">内省する</button><button onclick="metaReview()">判断を見直す</button></div><div class="panel"><h2>内省ログ</h2>'+logs+'</div><div class="li sub">これらは模擬値であり、医学的な値ではありません。</div>');
}
