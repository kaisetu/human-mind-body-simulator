/* 発見図鑑の項目（作業：Claude、2026-12-08 の大刷新）。体と脳の現象を、遊びながら見つけると記録される。
   c＝状態の条件、a＝その行動をしたとき（c2 は追加の条件）、ev:'talk'＝会話したとき。n 名前・h ヒント・t 説明・s 出典。
   数値はゲーム用の模擬値で、診断や助言ではない。新しい項目は末尾に足す（id は変えない＝記録が消えないように）。 */
const DC_LIST=[
{id:'sp',n:'眠気の正体',h:'長く起き続けてみる',c:()=>!S.asleep&&S.sleepPressure>=70,t:'起きている時間が長いほど睡眠圧がたまり、覚醒度と集中が下がる。眠ると減る。',s:'Borbély 1982（睡眠の二過程モデル）'},
{id:'circ',n:'体内時計の谷',h:'真夜中から明け方に起きている',c:()=>!S.asleep&&hour()>=2&&hour()<6,t:'明け方は体内時計のはたらきで覚醒度が下がる。眠気は睡眠圧と体内時計の2つで決まる。',s:'Borbély 1982'},
{id:'caf',n:'カフェインのごまかし',h:'眠いときにコーヒー',c:()=>!S.asleep&&S.caffeine>=40&&S.sleepPressure>=55,t:'カフェインはアデノシンの受け手をふさぎ、眠気を一時的に感じにくくする。睡眠圧そのものは減らない。',s:'Fredholm ほか 1999（Pharmacol Rev）'},
{id:'hungry',n:'空腹と気分',h:'食事を抜いてみる',c:()=>!S.asleep&&S.hunger>=82,t:'空腹が強いと血糖が下がり、気分が落ちてストレスが増える（このモデルでは空腹80超で気分−10）。',s:'簡略化したモデル'},
{id:'dehyd',n:'水分不足と集中',h:'水を飲まずに過ごす',c:()=>!S.asleep&&S.hydration<30,t:'体の水分が足りないと集中が落ちやすい。',s:'Adan 2012（J Am Coll Nutr）'},
{id:'ex',n:'運動のあとの気分',h:'体を動かす',a:'exercise',t:'運動の直後は心拍が上がり、しばらく気分が上向きやすい。',s:'Basso & Suzuki 2017（Brain Plast）'},
{id:'deep',n:'深い眠り',h:'夜に眠る',c:()=>S.asleep&&sleepStage(S.min-S.sleepStart)==='d',t:'眠りの前半は深いノンレム睡眠（徐波睡眠）が多く、体の回復が進む。',s:'Carskadon & Dement（睡眠医学の教科書）'},
{id:'rem',n:'レム睡眠',h:'朝まで眠る',c:()=>S.asleep&&sleepStage(S.min-S.sleepStart)==='r',t:'明け方に近づくほどレム睡眠が増える。脳は活発に働き、夢を見やすい。',s:'Carskadon & Dement'},
{id:'dream',n:'夢を覚えている',h:'レム睡眠のあとに目覚める',c:()=>S.cs&&S.cs.recalled>0,t:'レム睡眠の途中や直後に目覚めると、夢を覚えていやすい。',s:'Dement & Kleitman 1957（J Exp Psychol）'},
{id:'car',n:'朝のコルチゾール',h:'朝に目覚めている',c:()=>!S.asleep&&hour()>=6&&hour()<10&&S.cortisol>=72,t:'目覚めてしばらくはコルチゾールが高く、体を活動へ向けて準備する（起床時コルチゾール反応）。',s:'Fries ほか 2009（Int J Psychophysiol）'},
{id:'mel',n:'夜のメラトニン',h:'夜まで起きている',c:()=>S.melatonin>=60,t:'暗い夜にはメラトニンが増え、眠りの準備が進む。カフェインや強い興奮で減る。',s:'Brzezinski 1997（N Engl J Med）'},
{id:'appetite',n:'睡眠不足と食欲',h:'睡眠を削る日を続ける',c:()=>S.cz&&S.cz.loss>=0.35,t:'睡眠不足が続くと、食欲を高めるグレリンが増え、満腹を伝えるレプチンが減る。空腹が早く進む。',s:'Spiegel ほか 2004（Ann Intern Med）'},
{id:'lapse',n:'注意の空白',h:'寝不足の日を重ねる',c:()=>typeof pvDebt==='function'&&pvDebt()>=6,t:'睡眠の不足がたまると、注意が一瞬途切れる「ラプス」が増える。本人は気づきにくい。',s:'Van Dongen ほか 2003（Sleep）'},
{id:'cold',n:'寝不足と風邪',h:'短い睡眠が続く',c:()=>typeof sick==='function'&&sick(),t:'睡眠が短い日が続くと風邪をひきやすい。病気のときはだるく、人と会いたくなくなる。',s:'Prather ほか 2015（Sleep）'},
{id:'flow',n:'フロー',h:'集中して仕事を続ける',c:()=>S.cs&&S.cs.flow>60,t:'難しさと腕前がつりあうと、時間を忘れて没頭するフロー状態になる。',s:'Csikszentmihalyi 1990（Flow）'},
{id:'lonely',n:'孤独感',h:'誰とも話さずに過ごす',c:()=>typeof loneliness==='function'&&loneliness()>=70,t:'人と話さない時間が長いと孤独感が増し、気分を下げる。',s:'Cacioppo & Hawkley 2009（Trends Cogn Sci）'},
{id:'talk',n:'会話のちから',h:'誰かと話す',ev:'talk',t:'人と話すと孤独感がやわらぎ、信頼が育つ。疲れていると言葉の受け取り方も変わる。',s:'簡略化したモデル'},
{id:'collapse',n:'限界',h:'無理を続ける',c:()=>S.collapses>=1,t:'体力や健康が尽きると倒れる。回復には時間がかかる。',s:'簡略化したモデル'},
{id:'breath',n:'呼吸と心拍',h:'呼吸を整える',a:'meditate',t:'ゆっくりした呼吸は心拍を落ち着かせ、不安をやわらげる。',s:'Zaccaro ほか 2018（Front Hum Neurosci）'},
{id:'sun',n:'朝の光',h:'午前中に日光浴',a:'sun',c2:()=>hour()<11,t:'朝の光は体内時計を前へ進め、夜に早く眠くなる。',s:'Khalsa ほか 2003（J Physiol）'},
{id:'memory',n:'眠りと記憶',h:'深く眠る夜を過ごす',c:()=>S.mm&&S.mm.cons>=1,t:'深い眠りの間に、その日の記憶が定着しやすい。',s:'Rasch & Born 2013（Physiol Rev）'},
{id:'adapt',n:'快楽順応',h:'同じ楽しみを繰り返す',c:()=>S.counts&&S.counts.shop>=3,t:'同じ楽しみを繰り返すと、うれしさが小さくなっていく。',s:'Frederick & Loewenstein 1999'},
{id:'pain',n:'痛みと注意',h:'痛みを抱えたまま過ごす',c:()=>!S.asleep&&S.ph&&S.ph.pain>30,t:'痛みは注意を引きつけ、集中を下げる。',s:'Eccleston & Crombez 1999（Psychol Bull）'},
{id:'badsleep',n:'浅い眠り',h:'ストレスが高いまま眠る',c:()=>{const l=S.sleepHist&&S.sleepHist[0];return !!l&&l.q<55&&S.min-l.m<60},t:'ストレスや遅い時間のカフェインが残ると、眠りが浅くなり質が下がる。',s:'簡略化したモデル'}
];
