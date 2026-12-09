/* 今日の目標の追加（作業：Claude、2026-12-09）。運動のエネルギー代謝（ext-energy.js）と海馬の符号化（ext-hippo.js）につながる目標を、
   ext-quest.js の QS_POOL の末尾に足す（保存してある目標の番号は変わらない）。どちらも「本睡眠に入るとき」に判定する（end）。 */
QS_POOL.body.push(['gly','筋グリコーゲン85%以上で眠りにつく','end',()=>!S.en||enGlyPct()>=85]);
QS_POOL.brain.push(['encode','記憶のつくりやすさ90%以上で眠りにつく','end',()=>!S.hp||S.hp.enc>=0.9]);
