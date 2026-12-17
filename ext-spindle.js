/* 筋紡錘・ゴルジ腱器官：筋の長さ・伸張速度と腱の張力を
   読む深部感覚センサーと、脊髄レベルの反射をモデル化
   する。筋紡錘のIa群は伸張の速さ、II群は静的な筋長・
   姿勢を報告し、γ運動ニューロンが感度（張り）を調整
   する。随意運動ではα-γ連関で筋が短縮しても感度が
   保たれる。ゴルジ腱器官のIb群は能動収縮の張力に
   敏感で、張力が警戒域に入るとIb抑制（自己抑制）が
   出力にブレーキをかけて筋・腱を守る。レム睡眠中は
   下降性抑制でγ駆動と反射ゲインが大きく下がる
   （筋アトニア）。長時間の不動では紡錘がこわばり
   （チキソトロピー／スラック）、動き出しの精度が
   一時的に下がる。運動強度・疲労・ストレス・
   カフェイン・睡眠圧・血糖・筋肉痛は各系統の値を
   読むだけ。ほかの状態へは書き込まない。筋力・
   筋量は筋肉系、運動の誤差修正は小脳系、皮膚の
   触覚は感覚系が担当する。
   出典：Proske・Gandevia 2012, Physiol Rev
   92:1651-1697（Ia/II・Ibの役割分担、スラック、
   疲労での精度低下）；Kandelほか編 2021,
   Principles of Neural Science 6th ed.（伸張反射・
   Ib抑制・γ調節・脊髄小脳路）；Hall・Hall 2021,
   Guyton and Hall Textbook of Medical Physiology
   14th ed.（姿勢維持とレム睡眠の筋アトニア）；
   Heckman・Enoka 2012, Compr Physiol 2:2629-2682
   （モノアミンによる運動ニューロンゲイン増幅）。
   係数・しきい値はゲーム用。簡略化したモデル。
   診断や助言ではありません。
   index.html への読み込みと出典記録は統合担当が行う
   （未配線の間は表示もされない）。 */
function spNum(v,def,lo,hi){const n=typeof v==='number'?v:NaN;return Number.isFinite(n)?clamp(n,lo,hi):def}
function spDefaults(){return{ia:20,ii:35,gamma:40,ib:15,
 gain:1,inhib:5,prec:90,tone:18,slack:0,logDay:0}}
function spRepair(){
 if(!S.sp||typeof S.sp!=='object'||Array.isArray(S.sp))S.sp=spDefaults();
 const E=S.sp,D=spDefaults();
 E.ia=spNum(E.ia,D.ia,0,100);E.ii=spNum(E.ii,D.ii,0,100);
 E.gamma=spNum(E.gamma,D.gamma,0,100);
 E.ib=spNum(E.ib,D.ib,0,100);
 E.gain=spNum(E.gain,D.gain,0.15,2.5);
 E.inhib=spNum(E.inhib,D.inhib,0,100);
 E.prec=spNum(E.prec,D.prec,10,100);
 E.tone=spNum(E.tone,D.tone,0,100);
 E.slack=spNum(E.slack,D.slack,0,24);
 E.logDay=Math.floor(spNum(E.logDay,0,0,1e9));
 return E;
}
extReg({name:'spindle',defaults:spDefaults,
step(dt){
 const E=spRepair();
 if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,10080); /* 7日分で上限 */
 const asleep=!!S.asleep;
 const stage=asleep&&typeof sleepStage==='function'
  ?sleepStage(Math.max(0,spNum(S.min,0,0,1e9)
   -spNum(S.sleepStart,0,0,1e9))):null;
 const rem=stage==='r';
 const act=asleep?0:spNum(S.exBoost,0,0,100);
 const fatigue=spNum(S.fatigue,20,0,100);
 const stress=spNum(S.stress,25,0,100);
 const pressure=spNum(S.sleepPressure,30,0,100);
 const caffeine=spNum(S.caffeine,0,0,1000);
 const glucose=spNum(S.glucose,90,40,300);
 const pn=(S.pn&&typeof S.pn==='object'&&!Array.isArray(S.pn))?S.pn:null;
 const sore=spNum(pn?pn.sore:0,0,0,100);
 const lag=(v,t,tau)=>v+(t-v)*(1-Math.exp(-dt/tau));
 /* γ駆動：覚醒の構え＋α-γ連関（運動に比例）＋
    ストレス・カフェイン・筋肉痛の保護性緊張。
    睡眠で下がり、レム睡眠ではほぼ止まる。 */
 const gammaT=rem?3:asleep?15:clamp(40+0.35*act
  +0.3*Math.max(0,stress-50)+Math.min(10,0.02*caffeine)
  +0.15*sore,0,100);
 E.gamma=lag(E.gamma,gammaT,rem?5:20);
 /* 伸張反射ゲイン：レム睡眠で最小、覚醒・ストレス・
    カフェイン（モノアミン増幅）で上がる。 */
 const gainT=rem?0.15:asleep?0.5:clamp(1
  +0.006*Math.max(0,stress-50)
  +Math.min(0.3,0.001*caffeine)+0.002*sore,0.15,2.5);
 E.gain=lag(E.gain,gainT,rem?5:30);
 /* 不動スラック：覚醒中に動きが乏しいと蓄積し、
    動くと数分で解ける。 */
 if(!asleep&&act<5)E.slack=clamp(E.slack+dt/60,0,24);
 else E.slack=lag(E.slack,0,10);
 /* Ia（伸張速度）：運動の速さとγ感度に比例し、
    スラックで鈍る。II（筋長・姿勢）は緩やか。 */
 const iaT=asleep?5:clamp((15+0.65*act)*(E.gamma/40)
  *(1-Math.min(0.4,0.05*E.slack)),0,100);
 E.ia=lag(E.ia,iaT,5);
 const iiT=asleep?10:clamp(35+0.2*act,0,100);
 E.ii=lag(E.ii,iiT,15);
 /* Ib（腱張力）：能動収縮の出力にほぼ比例する。
    受動的な伸びだけでは大きく上がらない。 */
 const ibT=asleep?5:clamp(10+0.85*act,0,100);
 E.ib=lag(E.ib,ibT,5);
 /* Ib抑制：張力が警戒域（65）を超えると非線形に
    立ち上がる安全ブレーキ。 */
 const inhibT=clamp(Math.max(0,E.ib-65)*2.2,0,100);
 E.inhib=lag(E.inhib,inhibT,10);
 /* 固有受容の精度：疲労・睡眠圧・低血糖・スラックで
    下がる。小脳・体性感覚野への信号品質の目安。 */
 const precT=clamp(90-0.35*fatigue
  -0.2*Math.max(0,pressure-60)
  -0.3*Math.max(0,75-glucose)
  -Math.min(12,2*E.slack),10,100);
 E.prec=lag(E.prec,precT,30);
 /* 姿勢保持の反射的負荷：運動と精度低下で増える。 */
 const toneT=asleep?3:clamp(18+0.3*act
  +0.3*Math.max(0,90-E.prec),0,100);
 E.tone=lag(E.tone,toneT,20);
 E.ia=clamp(E.ia,0,100);E.ii=clamp(E.ii,0,100);
 E.gamma=clamp(E.gamma,0,100);E.ib=clamp(E.ib,0,100);
 E.gain=clamp(E.gain,0.15,2.5);
 E.inhib=clamp(E.inhib,0,100);
 E.prec=clamp(E.prec,10,100);E.tone=clamp(E.tone,0,100);
 const dn=typeof dayNo==='function'?dayNo():NaN;
 const day=Number.isFinite(dn)?dn:E.logDay;
 if(!asleep&&E.prec<60&&E.logDay!==day&&typeof lg==='function'){
  E.logDay=day;
  lg('mind','体の位置感覚がぼやけやすい目安（筋のセンサー精度が下がっている状態です）');
 }
},
panel(t){
 if(t!=='physio')return '';
 const E=spRepair();
 const gainTag=E.gain>=1.4?'反射が敏感な目安'
  :E.gain>=0.7?'標準的な反応性の目安':'反射が抑えられた目安';
 const precTag=E.prec>=80?'位置感覚が鮮明な目安'
  :E.prec>=60?'ややぼやけた目安':'ぼやけやすい目安';
 const cards='<div class="cards">'
  +xcard('伸張センサー Ia',Math.round(E.ia)+' %','筋が伸びる速さへの反応の目安')
  +xcard('姿勢長モニタ II',Math.round(E.ii)+' %','静的な筋長・姿勢の報告の目安')
  +xcard('感度バイアス γ駆動',Math.round(E.gamma)+' %','筋の張り・構えの強さの目安')
  +xcard('腱の張力センサー Ib',Math.round(E.ib)+' %','能動収縮の張力の目安')
  +'</div><div class="cards">'
  +xcard('伸張反射ゲイン','x'+E.gain.toFixed(2),gainTag)
  +xcard('安全ブレーキ Ib抑制',Math.round(E.inhib)+' %','張力が高いときに筋・腱を守る目安')
  +xcard('深部位置覚の精度',Math.round(E.prec)+' %',precTag)
  +xcard('姿勢保持の負荷',Math.round(E.tone)+' %','反射的な筋緊張のコストの目安')
  +'</div>';
 const note='<div class="li sub">筋紡錘は筋の長さと伸びる速さを、ゴルジ腱器官は腱の張力を読み取り、脊髄の反射と小脳へのフィードバックに使われます（Proske・Gandevia 2012、Kandelほか編 2021）。随意運動ではγ駆動が感度を保ち（α-γ連関）、張力が強すぎるとIb抑制が出力を抑えます。レム睡眠中は反射が大きく抑えられます（Hall・Hall 2021）。各系統の値は読み取るだけで、ここでは再計算しません。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('深部感覚・反射（筋紡錘／ゴルジ腱器官）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、小脳系の
   フィードバック精度や筋出力リミッターへ配線する
   場合に使う。spRepair 経由のため読み取りでも
   S.sp の生成・修復という副作用がある。
   いまは表示と記録だけ）。 */
function spindleCmd(){const E=spRepair();
 return{ia:E.ia,ii:E.ii,gamma:E.gamma,ib:E.ib,
  gain:E.gain,inhib:E.inhib,prec:E.prec,tone:E.tone}}
