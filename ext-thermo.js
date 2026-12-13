/* 体温調節の仕組み（簡略化したモデル。作業：muse。ROADMAP の1「体温」・TODO「病気の行動の続き」の「発熱の設定温度」）
   ext-physio.js がすでに深部体温（P.core）・震え（P.shiver）・発汗（P.sweat）を
   計算しているので、このモジュールはその仕組みの層だけを足す：視床下部の
   バランスポイント（設定温度）、皮膚温、血管運動、発汗量（ml/分）、熱産生と
   熱放散（W）。P.core・S.wd・S.exBoost・S.caffeine を読むだけで、ほかの
   状態には書き込まない（二重計上を避ける。表示と記録だけ）。
   出典：Romanovsky AA (2018) The thermoregulation system and how it works.
   Handb Clin Neurol 156:3-43（PMID 30454596。バランスポイント＝設定温度では
   なく調節される水準、しきい値のあいだの帯（interthreshold zone）、効果器
   ごとの独立したループ、という考え方。睡眠中の設定温度 −0.3℃ は
   ext-physio.js と同じ決め方）。発汗 1 ml/分がすべて蒸発すれば約 40 W の
   冷却になるが、ここでは半分が蒸発するとして 20 W で計算（ゲーム用）。
   係数はゲーム用。診断や助言ではありません。
   index.html への組み込みは、AGENTS.md の決まりで Claude が毎日の更新で行う。 */
function thDefaults(){return{bp:37.0,skin:33.0,sweat:0,shiver:0,vaso:0,heat:80,loss:80,day:1,logDay:0,peakSw:0,minSkin:33}}
function thNum(v,d=0){return Number.isFinite(v)?v:d}
function thState(){let Y=S.thermo;if(!Y||typeof Y!=='object'||Array.isArray(Y))Y=S.thermo=thDefaults();const D=thDefaults();for(const k in D)if(!Number.isFinite(Y[k]))Y[k]=D[k];Y.bp=clamp(Y.bp,35,40);Y.skin=clamp(Y.skin,20,40);Y.sweat=clamp(Y.sweat,0,20);Y.shiver=clamp(Y.shiver,0,1);Y.vaso=clamp(Y.vaso,-1,1);Y.heat=clamp(Y.heat,50,500);Y.loss=clamp(Y.loss,0,500);Y.day=Math.max(1,Math.floor(Y.day));Y.logDay=Math.max(0,Math.floor(Y.logDay));Y.peakSw=clamp(Y.peakSw,0,20);Y.minSkin=clamp(Y.minSkin,20,40);return Y}
extReg({name:'thermo',defaults:thDefaults,
step(dt){
 if(!Number.isFinite(dt)||dt<=0||!S.ph)return;dt=Math.min(dt,5);
 const T=thState(),P=S.ph,W=S.wd;
 const k=r=>Math.min(1,r*dt),d=dayNo();
 if(d!==T.day){T.day=d;T.peakSw=0;T.minSkin=T.skin}
 const core=Number.isFinite(P.core)?P.core:36.6;
 const sk=typeof sick==='function'&&sick();
 /* バランスポイント：ふつう 37.0℃。眠ると −0.3℃、病気のとき ＋1.0℃（発熱は
    設定温度が上がること。炎症が高いときは少しだけ上乗せ）。 */
 const bpt=37.0-(S.asleep?0.3:0)+(sk?1.0:0)+clamp(Math.max(0,thNum(P.inflam,5)-30)*0.01,0,0.3);
 T.bp+=(bpt-T.bp)*k(0.05);
 /* 体感温度（ext-physio.js と同じ決め方。読むだけ） */
 const num=thNum;
 const outT=num(W?.temp,20),indoorT=num(W?.indoorTemp,22),cloth=num(W?.clothing,1),wind=num(W?.wind,0),hum=num(W?.humidity,50);
 const indoors=W&&(W.loc==='自宅'||W.loc==='寝室'||W.loc==='職場');
 const feelT=(indoors?indoorT:outT-wind*0.5-(hum-50)*0.02)+cloth*2;
 /* 震えは ext-physio.js の P.shiver（0〜100）をそのまま読む。熱産生への上乗せは最大 150 W（ゲーム用） */
 T.shiver=clamp(thNum(P.shiver)/100,0,1);
 T.heat=clamp(80+thNum(S.exBoost)*8+T.shiver*150+Math.min(4,thNum(S.caffeine)*0.02),50,500);
 /* 血管運動：深部体温が設定温度より高ければ拡張（＋1）、低ければ収縮（−1）。
    皮膚温が低いときも収縮ぎみにする。 */
 let vt=clamp((core-T.bp)*1.5,-1,1);
 if(T.skin<28)vt=Math.min(vt,-0.5);
 T.vaso+=(vt-T.vaso)*k(0.05);
 /* 皮膚温：体感温度・血管運動・深部体温から決まる目安へ、ゆっくり近づく */
 const skt=clamp(33+(feelT-22)*0.35+T.vaso*2+(core-36.6)*1.2,20,40);
 T.skin+=(skt-T.skin)*k(0.03);
 if(T.skin<T.minSkin)T.minSkin=T.skin;
 /* 発汗量：設定温度より深部体温が高いほど増え、運動でも増える（最大 20 ml/分＝1.2 L/時） */
 const swt=clamp(Math.max(0,core-T.bp-0.1)*8+thNum(S.exBoost)*0.12,0,20);
 T.sweat+=(swt-T.sweat)*k(0.08);
 if(T.sweat>T.peakSw)T.peakSw=T.sweat;
 /* 熱放散：皮膚と環境の温度差・発汗の蒸発・血管拡張からの目安（ゲーム用） */
 T.loss=clamp(45+Math.max(0,T.skin-feelT)*3.5+T.sweat*20+Math.max(0,T.vaso)*10,0,500);
 if(core>=38&&T.logDay!==d){T.logDay=d;lg('warn','深部体温の目安が 38℃ 以上です。発汗・血管運動は体温調節の欄に表示されます。')}
 else if(core<=35.8&&T.logDay!==d){T.logDay=d;lg('warn','深部体温の目安が下がっています。血管運動・震えは体温調節の欄に表示されます。')}
},
panel(t){
 if(t!=='physio'||!S.thermo)return '';
 const T=thState(),P=S.ph,core=P&&Number.isFinite(P.core)?P.core:36.6;
 const bal=T.heat-T.loss;
 const vaso=T.vaso<=-0.5?'収縮ぎみ':T.vaso>=0.5?'拡張ぎみ':'ふつう';
 const cards='<div class="cards">'+
  xcard('設定温度（バランスポイント）',T.bp.toFixed(1)+'℃','睡眠中 −0.3℃、病気のとき ＋1.0℃')+
  xcard('深部体温',core.toFixed(1)+'℃','ext-physio.js の値')+
  xcard('皮膚温',T.skin.toFixed(1)+'℃','今日の最低 '+T.minSkin.toFixed(1)+'℃')+
  xcard('発汗量',T.sweat.toFixed(1)+' ml/分','今日の最大 '+T.peakSw.toFixed(1)+' ml/分')+'</div><div class="cards">'+
  xcard('震え',Math.round(T.shiver*100),'熱産生の上乗せ（ext-physio.js の値）')+
  xcard('血管運動',vaso+'（'+T.vaso.toFixed(2)+'）','−1＝収縮、＋1＝拡張')+
  xcard('熱産生',Math.round(T.heat)+' W','運動・震え・カフェインで増える')+
  xcard('熱放散',Math.round(T.loss)+' W','皮膚からの放熱と発汗の蒸発')+
  xcard('熱収支',(bal>=0?'+':'')+Math.round(bal)+' W',bal===0?'均衡':bal>0?'熱がたまる方向':'熱が逃げる方向')+'</div>';
 const note='<div class="li sub">体温調節の仕組みの目安です。視床下部のバランスポイント（設定温度）を中心に、皮膚温・血管運動・発汗・震え・熱産生と熱放散の収支を追います（Romanovsky 2018, Handb Clin Neurol 156:3-43。発汗 1 ml/分がすべて蒸発すれば約 40 W の冷却。係数はゲーム用）。深部体温・震え・発汗の土台は ext-physio.js のもので、ここではほかの状態に書き込みません。簡略化したモデルで、診断や助言ではありません。</div>';
 return xpanel('体温調節の仕組み（設定温度・皮膚温・血管運動）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、睡眠・疲労への配線に使う）。いまは表示と記録だけ。 */
function thBalancePoint(){return thNum(S.thermo?.bp,37)}
function thSkin(){return thNum(S.thermo?.skin,33)}
function thSweat(){return thNum(S.thermo?.sweat)}
function thVaso(){return thNum(S.thermo?.vaso)}
