/* 状態変化の簡易ログ（1時間ごと）。睡眠圧・水分・空腹・痛み・ストレスを時系列で記録する。数値は模擬値であり医学的な値ではない。 */
extReg({name:'slog',defaults(){return{hist:[],last:-9999}},
step(dt){
 const L=S.slog;if(!L)return;
 if(S.min-L.last>=60){
  L.last=S.min;
  const P=S.ph||{};
  const hyd=S.hydration==null?60:S.hydration;
  const pain=P.pain==null?0:P.pain;
  L.hist.unshift({m:S.min,sl:Math.round(S.sleepPressure),hy:Math.round(hyd),hu:Math.round(S.hunger),pa:Math.round(pain),st:Math.round(S.stress)});
  if(L.hist.length>24)L.hist.length=24;
 }
},
panel(t){
 if(t!=='physio')return '';
 const L=S.slog;if(!L)return '';
 const rows=L.hist.slice(0,12).map(x=>'<tr><td>'+fmt(x.m)+'</td><td>'+x.sl+'</td><td>'+x.hy+'</td><td>'+x.hu+'</td><td>'+x.pa+'</td><td>'+x.st+'</td></tr>').join('');
 const body=rows?'<table class="slog-tbl"><thead><tr><th>時刻</th><th>睡眠圧</th><th>水分</th><th>空腹</th><th>痛み</th><th>ストレス</th></tr></thead><tbody>'+rows+'</tbody></table>':'<div class="sub">時間を1時間進めると時系列ログが記録されます。</div>';
 return xpanel('状態変化の簡易ログ（1時間ごと）',body+'<div class="li sub">直近の主要指標を1時間ごとに記録します。数値は模擬値であり、医学的な値ではありません。</div>');
}});
