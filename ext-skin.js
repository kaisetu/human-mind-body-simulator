/* 皮膚：角層バリア・水分・UV応答（紅斑・メラニン）・創傷修復（簡略化したモデル。診断や助言ではありません）。
   角層の水分は体内の水分から補給され、バリアが低いほど蒸散（TEWL）で失われる。乾燥するとバリアが弱まる。
   日焼けの赤みは数時間で現れ、8〜24時間で最大になり、数日で引く。メラニンは赤みが高いほど増え、紫外線を遮る
   （D'Orazio ほか 2013, Int J Mol Sci 14:12222-48）。表皮ターンオーバーは約28日の目安。
   創傷は炎症期・増殖期・成熟期の順に進む。Guo & DiPietro 2010, J Dent Res 89:219-29 の4相（止血・炎症・増殖・再構築）の
   うち止血期を炎症期に含めて簡略化した。皮膚の三層構造とバリアの役割は Kanitakis 2002, Eur J Dermatol 12:390-9。
   ほかのモジュールの状態には書き込まない（痛み・炎症への配線は窓口 skPainSignal() を読む形で別途行う）。二重計上にしない。
   UV・創傷の発生は窓口 skSun()・skWound() 経由で受ける（屋外・けがイベントとの配線は未接続）。発汗・震えは体温モジュール、
   触覚・痛覚そのものは感覚・痛みモジュールに任せる。係数（しきい値・重み・変化の速さ）はゲーム用。
   index.html への読み込み配線と CHANGELOG.md・出典の記録は統合時に行う
   （このファイル単独のPRでは index.html に触れない。index.html 圧縮が前提）。 */
function skNum(v,d){return typeof v==='number'&&isFinite(v)?v:d}
function skFix(Y){Y.bar=clamp(skNum(Y.bar,90),0,100);Y.hyd=clamp(skNum(Y.hyd,65),0,100);Y.uv=clamp(skNum(Y.uv,0),0,100);Y.mel=clamp(skNum(Y.mel,20),0,100);Y.wsev=clamp(skNum(Y.wsev,0),0,100);Y.wprog=clamp(skNum(Y.wprog,0),0,100);Y.turn=clamp(skNum(Y.turn,0),0,100);if([0,1,2,3].indexOf(Y.wph)<0)Y.wph=Y.wsev>0?1:0;Y.day=skNum(Y.day,1);Y.logDay=skNum(Y.logDay,0);return Y}
extReg({name:'sk',defaults(){return{bar:90,hyd:65,uv:0,mel:20,wsev:0,wph:0,wprog:0,turn:0,day:1,logDay:0}},
step(dt){
 const Y=S.sk;if(!Y||typeof dt!=='number'||!isFinite(dt)||!(dt>0))return;skFix(Y);
 const H=clamp(skNum(S.hydration,60),0,100),d=skNum(dayNo(),Y.day);
 if(d!==Y.day){Y.day=d}
 /* 角層水分：体内の水分から補給され、バリアが低いほど蒸散で失われる。目標へ時定数約2時間で寄る */
 const hydT=clamp(30+H*0.55-(100-Y.bar)*0.25+(S.asleep?3:0),5,95);
 Y.hyd+=(hydT-Y.hyd)*Math.min(1,0.0083*dt);
 /* バリア：乾燥・UV・創傷で下がり、水分が十分なときと睡眠で回復する */
 let dBar=0;
 if(Y.hyd<20)dBar-=0.01*dt*(20-Y.hyd)/20;
 dBar-=Y.uv*0.0002*dt;
 dBar-=Y.wsev*0.0003*dt;
 if(Y.hyd>=40)dBar+=0.005*dt*(S.asleep?2:1);
 Y.bar=clamp(Y.bar+dBar,0,100);
 /* ターンオーバー：約28日で1周。角層が入れ替わり、バリアが少し回復し、メラニンが初期値へ近づく */
 Y.turn+=dt/(28*24*60)*100;
 if(Y.turn>=100){Y.turn=0;Y.bar=clamp(Y.bar+3,0,100);Y.mel+=(20-Y.mel)*0.1}
 /* UV紅斑：半減期約36時間で減衰。メラニン：紅斑が高いほど増え、UVがなければ初期値へゆっくり戻る */
 Y.uv*=Math.pow(0.5,dt/(36*60));
 if(Y.uv>30)Y.mel=clamp(Y.mel+0.0015*dt*(Y.uv/50),0,100);
 else Y.mel+=(20-Y.mel)*0.000035*dt;
 /* 創傷修復：炎症期→増殖期→成熟期。睡眠・水分・コルチゾールが進み具合に影響する（ゲーム用の係数） */
 if(Y.wsev>0){
  if(Y.wph===0)Y.wph=1;
  const f=(S.asleep?1.3:1)*(skNum(S.cortisol,0)>70?0.6:1)*(H<40?0.7:1);
  if(Y.wph===1){Y.wprog+=0.02*dt*f;if(Y.wprog>=100){Y.wph=2;Y.wprog=0}}
  else if(Y.wph===2){Y.wsev=clamp(Y.wsev-0.01*dt*f,0,100);Y.wprog=100-Y.wsev;if(Y.wsev<10){Y.wph=3;Y.wprog=0}}
  else if(Y.wph===3){Y.wprog+=0.005*dt*f;Y.bar=clamp(Y.bar+0.01*dt,0,100);if(Y.wprog>=100){Y.wph=0;Y.wsev=0;Y.wprog=0;Y.bar=clamp(Y.bar+5,0,100)}}
 }
 if(Y.uv>=60&&Y.logDay!==d){Y.logDay=d;lg('warn','紫外線による皮膚への影響が大きくなっています（日焼けの目安）')}
},
panel(t){
 if(t!=='physio')return '';
 const Y=S.sk;if(!Y)return '';skFix(Y);
 const barTag=Y.bar>=80?'良好':Y.bar>=60?'やや低下':Y.bar>=40?'低下':'組織損傷あり';
 const hydTag=Y.hyd>=50?'十分':Y.hyd>=20?'乾燥傾向':'高度な乾燥';
 const uvTag=Y.uv<15?'低':Y.uv<40?'中度（赤み・熱感の目安）':'高度（組織ダメージ累積）';
 const melTag=Y.mel<30?'標準':Y.mel<50?'紫外線防御応答中':'強い紫外線防御応答中';
 const phTag=['正常','修復プロセス進行中（炎症期目安）','修復プロセス進行中（組織形成期目安）','再構築中（成熟期目安）'][Y.wph]||'正常';
 const cards='<div class="cards">'+xcard('バリア健全性',Math.round(Y.bar)+' %',barTag)+xcard('角層水分目安',Math.round(Y.hyd)+' %',hydTag)+xcard('UVストレス',Math.round(Y.uv)+' / 100',uvTag)+xcard('メラニン応答',Math.round(Y.mel)+' / 100',melTag)+xcard('組織修復状況',phTag,Y.wsev>0?('損傷の目安 '+Math.round(Y.wsev)+' / 100・進行 '+Math.round(Y.wprog)+' %'):'損傷なし')+xcard('表皮ターンオーバー',Math.round(Y.turn)+' %','約28日で1周の目安')+'</div>';
 const note='<div class="li sub">皮膚のバリア・水分・紫外線応答・修復の目安です。角層の水分は体内の水分とバリアの状態で変わり、乾燥するとバリアが弱まります。日焼けの赤みは数日で引き、メラニンはゆっくり増えて紫外線を遮ります。創傷は炎症期・増殖期・成熟期の順に進み、睡眠・水分・ストレスが進み具合に影響します。数値や係数はゲーム用の仮説を含む簡略化したモデルで、診断や助言ではありません。出典は「データについて」。</div>';
 return xpanel('皮膚',cards+note);
}});
/* ほかのモジュール・将来のイベントから呼ぶ窓口（いまは表示と記録だけ。UV・創傷の発生イベントとの配線は未接続）。 */
function skSun(uv,minutes){const Y=S.sk;if(!Y||!isFinite(uv)||!isFinite(minutes)||!(uv>0)||!(minutes>0))return 0;skFix(Y);const add=uv*minutes*0.02*(1-Y.mel/100*0.7);Y.uv=clamp(Y.uv+add,0,100);return Math.round(add)}
function skWound(sev){const Y=S.sk;if(!Y||!isFinite(sev)||!(sev>0))return 0;skFix(Y);Y.wsev=clamp(sev,0,100);Y.wph=1;Y.wprog=0;return Math.round(Y.wsev)}
function skPainSignal(){const Y=S.sk;if(!Y)return 0;skFix(Y);return Math.round(Math.max(0,100-Y.bar)*0.3+Y.wsev*0.5+Math.max(0,Y.uv-50)*0.4)}
function skBarrier(){return S.sk?skFix(S.sk).bar:0}
function skHydration(){return S.sk?skFix(S.sk).hyd:0}
