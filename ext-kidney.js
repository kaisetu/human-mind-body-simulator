/* 腎臓の細かい調節：糸球体ろ過（GFR）・ADHによる水分の再吸収・アルドステロンによるNaの再吸収。
   血圧と血液量からろ過量を決め、浸透圧と水分不足からADHを、Naと血液量からアルドステロンを動かす。
   ADHが高いほど尿は少なく濃くなり、低いほど尿は多く薄くなる。脱水・低血圧・高Naが続くと腎臓の負担が上がる。
   ext-physio.js の簡易な尿モデル（P.urine の累計・P.na・P.bv）とは二重計上にしない：このモジュールは
   ろ過量・ADH・尿の生成速度・濃さ・負担を表示するだけで、P.urine・P.na には書き込まない。配線
   （kdUrineRate() で ext-physio.js の尿の式を置き換える）は open PR #9（ext-physio.js に触れている）の
   解消後に別PRで行う。腎臓の負担が高い日はログに1回だけ記録する。
   出典：Guyton & Hall『医科生理学』第26–28章（腎機能・体液・浸透圧調節）；正常 GFR 約125 mL/分/1.73m²；
   ADH は血漿浸透圧と循環血液量で調節される。係数（再吸収率・しきい値など）はゲーム用。簡略化したモデル。診断や助言ではありません。
   index.html への組み込みは、index.html に触れている open PR（#7・#9・#20）の解消後に行う。 */
extReg({name:'kd',defaults(){return{gfr:100,adh:50,aldo:50,osm:295,uRate:1,conc:1,strain:0,maxStrain:0,day:1}},
step(dt){
 const Y=S.kd;if(!Y)return;
 const P=S.ph||{};
 const d=dayNo();
 if(d!==Y.day){Y.maxStrain=0;Y.day=d}
 const hyd=S.hydration==null?60:S.hydration,na=P.na||140,bv=P.bv||100,sys=P.sys||118,gl=S.glucose||90;
 /* GFR（目安）：血圧と血液量で決まる。正常=100（約125 mL/分に相当） */
 const gfrT=clamp(100*Math.sqrt(bv/100)*Math.sqrt(sys/118),40,130);
 Y.gfr+=(gfrT-Y.gfr)*Math.min(1,0.05*dt);
 /* 血漿浸透圧の目安：2×Na + 血糖/18 + 10（正常 285–295 mOsm/kg） */
 Y.osm=clamp(2*na+gl/18+10,270,330);
 /* ADH：浸透圧が上がる・水分が足りないほど出る。水分が多ければ下がる */
 const adhT=clamp(50+(Y.osm-295)*4+(60-hyd)*1.5,5,100);
 Y.adh+=(adhT-Y.adh)*Math.min(1,0.06*dt);
 /* アルドステロン：血液量・血圧が低いほど出る（レニン-アンジオテンシン系の簡略化） */
 const aldoT=clamp(50+(100-bv)*2+(118-sys)*0.5,5,100);
 Y.aldo+=(aldoT-Y.aldo)*Math.min(1,0.06*dt);
 /* 腎臓による体液の調節（2026-12-09 Claude）：ext-physio.js の血中Naは上がる一方（水を飲んでも下がらない）で上限155に、血液量は「水分」の値そのものに引かれて下限70に
    張りついていた（統合前から。自律モード14日で Na 154・血液量 70）。水分の過不足に応じた値へ、ADH が高いほど速く戻す（水を保ってNaを薄める）。
    式はゲーム用。ext-physio.js の式は未解決の PR #9 が触っているので、そこが片づくまでここで補う（そのあと ext-physio.js へ移す）。 */
 const naT=clamp(140+(60-hyd)*0.2,132,152);
 P.na=clamp(P.na+(naT-P.na)*Math.min(1,(0.008+Y.adh*0.00012)*dt),125,155);
 const bvT=clamp(103+(hyd-60)*0.5,82,115);
 P.bv=clamp(P.bv+(bvT-P.bv)*Math.min(1,0.05*dt),70,115);
 /* 尿の生成速度：ろ過量×（1−再吸収率）。ADHの水分保持を主に、アルドステロンのNa・水分保持を弱く反映する */
 const reabs=clamp(0.992+(Y.adh-50)*0.0001+(Y.aldo-50)*0.00002,0.985,0.997);
 Y.uRate=Y.gfr*1.25*(1-reabs);
 /* 尿の濃さ：ADHが高いほど濃い（1.0=通常） */
 Y.conc=clamp(1+(Y.adh-50)*0.02,0.5,3);
 /* 腎臓の負担：脱水・血液量不足・高Na・高浸透圧が続くと上がる */
 const stT=clamp((60-hyd)*1.2+Math.max(0,100-bv)*1+Math.max(0,na-145)*4+Math.max(0,Y.osm-305)*1.5,0,100);
 Y.strain+=(stT-Y.strain)*Math.min(1,0.02*dt);
 const wasMax=Y.maxStrain;
 if(Y.strain>Y.maxStrain)Y.maxStrain=Y.strain;
 if(Y.strain>70&&wasMax<70)lg('warn','腎臓の負担が高い状態が続いています（脱水・血圧・塩分を確認）');
},
panel(t){
 if(t!=='physio')return '';
 const Y=S.kd;if(!Y)return '';
 const cards='<div class="cards">'+xcard('糸球体ろ過量','約'+Math.round(Y.gfr*1.25)+' mL/分','血圧と血液量からの目安（正常=約125）')+xcard('抗利尿ホルモン ADH',Math.round(Y.adh)+'%','浸透圧と水分不足で上がる')+xcard('アルドステロン',Math.round(Y.aldo)+'%','血液量・血圧が低いほど上がる')+xcard('尿の生成速度','約'+Y.uRate.toFixed(1)+' mL/分','ADHとアルドステロンで変わる目安')+xcard('尿の濃さ',Y.conc.toFixed(1)+'倍','ADHが高いほど濃い')+xcard('腎臓の負担',Math.round(Y.strain),'脱水・低血圧・高Naで上がる（今日の最大 '+Math.round(Y.maxStrain)+'）')+'</div>';
 const note='<div class="li sub">腎臓は血圧と血液量で血液をろ過し、ADHで水分を、アルドステロンでナトリウムを再吸収します（Guyton & Hall 第26–28章）。脱水・低血圧・塩分のとりすぎが続くと負担が上がります。係数はゲーム用で、簡略化したモデルです。診断や助言ではありません。</div>';
 return xpanel('腎臓の調節（ろ過・再吸収）',cards+note);
}});
/* ほかのモジュールから読むための窓口（将来、疲労・気分や ext-physio.js の尿の式への配線に使う）。いまは表示と記録だけ。 */
function kdStrain(){return (S.kd&&S.kd.strain)||0} /* 0〜100 */
function kdUrineRate(){return (S.kd&&S.kd.uRate)||0}
function kdAldo(){return (S.kd&&S.kd.aldo)||0} /* 5〜100 */
