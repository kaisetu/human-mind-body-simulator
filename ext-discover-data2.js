/* 発見図鑑の項目の続き（作業：Claude、2026-12-08 の毎日の更新）。形は ext-discover-data.js と同じ（id は変えない）。
   カフェインの耐性と離脱（ext-caffeine.js）、睡眠慣性（ext-inertia.js）、統合した PR #12（恐怖の般化）・#13・#16（睡眠不足と他者の読み取り）・
   #18（驚きが注意を奪う）の現象。数値はゲーム用の模擬値で、診断や助言ではない。 */
DC_LIST.push(
{id:'cfwd',n:'カフェインが切れたとき',h:'毎日コーヒーを飲んでから、やめてみる',c:()=>!S.asleep&&!!S.cf&&S.cf.wd>=25,t:'ふだんカフェインをとる人は、切れて半日〜1日たつと、頭痛・疲れ・眠気・集中しにくさなどの離脱の症状が出る。20〜51時間でピークになり、2〜9日続くことがある。',s:'Juliano & Griffiths 2004（Psychopharmacology）'},
{id:'cftol',n:'カフェインの効きが弱くなる',h:'コーヒーを数日続けて飲む',c:()=>!!S.cf&&S.cf.tol>=0.2,t:'ふだんから頻繁にとる人は、耐性のために、同じ量でも覚醒度が上がりにくい。そのうえ、切れると離脱で朝の成績が下がる。',s:'Rogers ほか 2013（Psychopharmacology）'},
{id:'inertia',n:'寝起きのぼんやり',h:'睡眠不足や、夜の底の時間に起きる',c:()=>!S.asleep&&!!S.si&&typeof siNow==='function'&&siNow()>=0.25,t:'眠りから覚めた直後は注意や反応が落ちる（睡眠慣性）。ふつうは30分ほどで戻るが、睡眠不足や体内時計の夜の底では長く強い。カフェインで弱まる。',s:'Tassi & Muzet 2000／Hilditch & McHill 2019／Van Dongen ほか 2001'},
{id:'fgen',n:'恐怖の広がり（般化）',h:'嫌な経験をした行動や人に、似たものがある',c:()=>!!S.lr&&!!S.lr.mem&&Object.keys(S.lr.mem).some(k=>k.indexOf('gen:')===0),t:'怖くなった経験は、似た行動や人にも少し広がる。広がりすぎることは不安と関わる。',s:'Dunsmoor & Paz 2015（Biol Psychiatry）'},
{id:'misread',n:'疲れて人の気持ちを読み違える',h:'寝不足・疲れ・ストレスが強いときに話す',c:()=>(!!S.so&&S.so.strainDay>=0)||(S.mem||[]).some(m=>m.t&&m.t.indexOf('読み違え')>=0),t:'睡眠不足だと、他の人の表情や言葉の気持ちを正確に読み取りにくくなる（怒りや喜びの認識が落ちる）。一晩眠ると戻る。',s:'van der Helm ほか 2010（Sleep）'},
{id:'surpatt',n:'予想外に注意を奪われる',h:'予測とずれることが続く（天気や気温の急変など）',c:()=>!!S.attention&&S.attention.surpHits>0,t:'予測と大きくずれた出来事（驚き）は、注意を引きつけて割り込む。',s:'Friston 2010（Nat Rev Neurosci）'}
);
