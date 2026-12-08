/* 「データについて」の追加分（2026-12-08 の大刷新。作業：Claude）：睡眠不足→食欲のつながり（ext-causal.js）、
   因果の内訳、発見図鑑（ext-discover-data.js）、目標とチャレンジ（ext-quest.js）。出典の一覧は sources/2026-12-08.md にも。
   v 確認済み／p 一部のみ確認／i 考え方のみ／g ゲーム用／u 整理中（ext-about.js の AB_ST） */
(function(){
 if(typeof AB==='undefined')return;
 const add=[
 ['睡眠不足と食欲・因果の内訳（2026-12-08）',[
  ['2晩の4時間睡眠（10時間睡眠と比べて）で、レプチン−18%、グレリン+28%、空腹感+24%（健康な若い男性12人）','Spiegel ほか 2004 Ann Intern Med 141:846（要旨で確認）','v'],
  ['睡眠の不足（直近7夜の不足が2時間を超えた分、または前の夜が6時間より短い分）に応じて、起きている間の空腹の進みを最大2割速める','この作品の簡略化したモデル（ゲーム用）','g'],
  ['「なぜ？」の内訳（集中・気分・ストレスの目標値を、体の基本モデルの式と同じ係数で項目ごとに分けたもの）','engine-sim.js の式（ゲーム用）','g']]],
 ['からだと脳の発見図鑑（2026-12-08）',[
  ['睡眠圧と体内時計、カフェイン、深い眠りとレム睡眠、夢の想起、起床時のコルチゾール、夜のメラトニン（説明の考え方のみ。数値は使っていない）','Borbély 1982 Hum Neurobiol 1:195／Fredholm ほか 1999 Pharmacol Rev 51:83／Carskadon & Dement（Principles and Practice of Sleep Medicine）／Dement & Kleitman 1957 J Exp Psychol 53:339／Fries ほか 2009 Int J Psychophysiol 72:67／Brzezinski 1997 N Engl J Med 336:186','i'],
  ['水分不足と集中、運動と気分、注意の空白、寝不足と風邪、フロー、孤独感、呼吸と心拍、朝の光、眠りと記憶、快楽順応、痛みと注意（説明の考え方のみ）','Adan 2012 J Am Coll Nutr 31:71／Basso & Suzuki 2017 Brain Plast 2:127／Van Dongen ほか 2003 Sleep 26:117／Prather ほか 2015 Sleep 38:1353／Csikszentmihalyi 1990／Cacioppo & Hawkley 2009 Trends Cogn Sci 13:447／Zaccaro ほか 2018 Front Hum Neurosci 12:353／Khalsa ほか 2003 J Physiol 549:945／Rasch & Born 2013 Physiol Rev 93:681／Frederick & Loewenstein 1999／Eccleston & Crombez 1999 Psychol Bull 125:356','i'],
  ['今日の目標・チャレンジの点数とランク、ポイント、連続達成','この作品の決まり（ゲーム用）','g']]]
 ];
 AB.splice(Math.max(0,AB.length-1),0,...add);
})();
