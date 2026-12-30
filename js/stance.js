// Оба назначения используют один жест. Время удержания отсчитываем независимо
// от замедления при попаданиях. На паузе и при потере фокуса жест отменяется.
const STANCE_SECONDS=2,PRONE_H=.56,PRONE_EYE=.426;
function cancelStanceInput(){
 P.stanceHold=null;
 for(const code of ['Stance','KeyC'])K[code]=E[code]=0;
}
function resetStance(){
 cancelStanceInput();P.prone=false;P.proneK=0;P.crawlPhase=0;P.lowBlocked=0;
}
function changeStance(prone,crouch){
 const before=P.prone;
 const h=prone?PRONE_H:crouch?1.15:1.8;
 if(h>P.h&&hits(P.p,PR_,h)){
  if(!crouch&&P.prone&&!hits(P.p,PR_,1.15))return changeStance(false,true);
  P.lowBlocked=.95;return false;
 }
 P.lowBlocked=0;P.prone=prone;P.cr=prone||crouch;P.autoCr=false;P.slide=0;
 P.runOn=P.tacOn=P.sprint=P.wasS=false;P.tac=0;P.lunge=null;
 if(before!==prone){
  play('foley',{v:.53,r:prone?.82:1.01});
  gunJolt([.11,prone?.4:-.23,.12],[.48,-.09,prone?-.63:.46]);
  if(prone){P.sp=Math.min(1.32,P.sp);P.step=0}
 }
 return true
}
function beginCrouch(sp){
 const v=P.v;
 if((P.sprint||P.run>.5)&&P.ground&&P.slideCd<=0&&sp>5){
  P.slide=P.slideT=.88;P.slideCd=.95;P.slideD.set(v.x,0,v.z).normalize();
  // Переносим часть разгона на первые шаги симуляции, сохраняя скорость входа.
  const q=Math.max(sp+1.85,10.2),initial=lerp(sp,q,.53);
  v.x=P.slideD.x*initial;v.z=P.slideD.z*initial;
  P.slideV=q;P.cr=true;play('slide',{v:1});
  jolt([0,-2.16,1.42],[.52,0,1.12]);gunJolt([.32,.68,.66],[1.83,-.54,3.28]);
  P.trauma=Math.min(1,P.trauma+.185)
 }else changeStance(false,true);
}
function updateStance(dt,sp){
 P.lowBlocked=Math.max(0,(P.lowBlocked||0)-dt);
 if(HK.st){P.stanceHold=null;return}
 const key=E.KeyC?'KeyC':E.Stance?'Stance':null;
 if(key&&!P.stanceHold&&G.state==='play'){
  P.stanceHold={key,start:performance.now(),age:0,done:false,
   from:P.prone?'prone':P.slide>0?'slide':P.cr?'crouch':'stand'}
 }
 const g=P.stanceHold;
 if(g){
  const released=!K[g.key];
  g.age=Math.max((performance.now()-g.start)*.001,g.age+(released?0:dt));
  // Пауза в начале нажатия модификатора оставляет системные сочетания свободными.
  const wait=g.key==='Stance'&&/^(Meta|Control)/.test(BIND.Stance)?.16:0;
  if(!g.started&&(released||g.age>=wait)){
   g.started=true;
   if(g.from==='stand')beginCrouch(sp);
   if(g.from==='slide')changeStance(false,true)
  }
  if(!g.done&&g.age+1e-7>=STANCE_SECONDS&&P.ground){
   g.done=true;if(!P.prone)changeStance(true,true)
  }
  if(released){
   if(!g.done&&g.from==='prone')changeStance(false,true);
   if(!g.done&&g.from==='crouch')changeStance(false,false);
   P.stanceHold=null
  }
 }
 if(P.prone&&(E.Space||E.ShiftLeft||E.ShiftRight)){
  P.stanceHold=null;
  changeStance(false,false);E.Space=0
 }
 if(P.prone){P.tacOn=P.runOn=P.sprint=false;P.cr=true;P.slide=0}
}
function stanceHeight(dt){
 P.slideCd-=dt;
 P.proneK=clamp(P.proneK+(P.prone?dt/.31:-dt/.34),0,1);
 let h=P.slide>0?.95:P.prone?lerp(1.15,PRONE_H,sm(P.proneK)):P.cr?1.15:1.8;
 if(P.autoCr&&!P.prone&&!hits(P.p,PR_,1.8)){P.cr=P.autoCr=false;h=1.8}
 if(h<=P.h||!hits(P.p,PR_,h))P.h=h;
 else if(P.h<1.5)P.cr=true;
}
function stanceEye(dt){
 const lo=P.proneK||0,base=P.slide>0?.76:P.cr||P.h<1.5?1.05:1.66;
 const goal=lerp(base,PRONE_EYE,sm(lo));
 P.eye=damp(P.eye,goal,lo>0?19:P.slide>0?17:11,dt);
 if(P.prone)P.eye=Math.min(P.eye,P.h-.064);
}
function crawlStep(dt,sp){
 const at=P.crawlPhase||0;P.crawlPhase=at+dt*Math.min(sp,1.5)*Math.PI/.61;
 if(Math.floor(at/Math.PI)!==Math.floor(P.crawlPhase/Math.PI)){
  play('foley',{r:rand(.72,.93),v:.31,rv:.04});footstep(.105)
 }
}
// Модель касаний с ящиками и гранатами также опускается вместе с игроком.
const stanceShapes=new Map();
function updatePlayerBody(){
 const h=P.prone?PRONE_H:P.slide>0?.95:P.cr?1.15:1.8;
 if(!stanceShapes.size)stanceShapes.set(1.8,PB.shapes[0]);
 if(!stanceShapes.has(h))stanceShapes.set(h,new CANNON.Cylinder(PR_,PR_,h-.06,8));
 const shape=stanceShapes.get(h);
 if(PB.shapes[0]!==shape){PB.removeShape(PB.shapes[0]);PB.addShape(shape)}
 PB.position.set(P.p.x,P.p.y+(h===1.8?.78:h*.5),P.p.z);
 PB.aabbNeedsUpdate=true
}

// Вид со стороны. Голова остаётся рядом с точкой обзора, корпус вытягивается
// назад. Координаты этих же суставов участвуют в проверке попаданий.
function poseProne(e,dt){
 const n=e.proneK,k=sm(n),J=e.j,A=SLEN;
 const f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),r=V3(Math.cos(e.yaw),0,-Math.sin(e.yaw)),up=V3(0,1,0);
 const at=(x,y,z)=>e.p.clone().addScaledVector(r,x).addScaledVector(up,y).addScaledVector(f,z);
 const pitch=clamp(e.aimP||0,-.35,.7);
 const look=f.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(up,Math.sin(pitch));
 // Перевод из обычной анимации в положение лёжа занимает треть секунды.
 if(n<1){e.proneK=0;pose(e,dt);e.proneK=n}
 const set=(name,p)=>J[name].lerp(p,k);
 const sway=Math.sin(e.ph*2*Math.PI)*clamp(e.spd/1.3,0,1);
 const breath=Math.sin(G.t*2.5)*.004;
 e.pO={hands:{},feet:{},look};
 set('pelvis',at(.034*sway,.177,-.526));
 set('chest',at(.016*sway,.285+breath,-.073));
 set('head',at(.01,.434+breath+.054*Math.sin(pitch),.098));
 const gun=at(.06,.353+breath+.20*Math.sin(pitch),.321-.03*(e.kick||0));
 const prev=e.gun.quaternion.clone();
 gunAt(e,e.gun.position.clone().lerp(gun,k),look,up);
 e.gun.quaternion.slerp(prev,1-k);
 for(const [h,s] of [['L',-1],['R',1]]){
  const lift=Math.max(0,s*sway);
  set('sh'+h,at(.215*s,.286+breath,-.123+.065*s+.039*sway*s));
  set('hip'+h,at(.105*s+.025*sway,.171,-.526));
  set('ft'+h,at(s*(.207+.063*lift),.104+.032*lift,-1.396+.134*lift));
  J['kn'+h]=ik(J['hip'+h],J['ft'+h],A.l1,A.l2,r.clone().multiplyScalar(s).addScaledVector(up,-.21));
  const grip=GP.smg[h];
  J['ha'+h].copy(grip.p).applyQuaternion(e.gun.quaternion).add(e.gun.position);
  J['el'+h]=ik(J['sh'+h],J['ha'+h],A.a1,A.a2,r.clone().multiplyScalar(s*(.96-.15*sway*s)).addScaledVector(up,-.85));
  e.pO.hands[h]={q:e.gun.quaternion.clone().multiply(grip.q)};
  e.pO.feet[h]={f:r.clone().multiplyScalar(s*.55).addScaledVector(up,-.9),u:f.clone().addScaledVector(up,.2)}
 }
}
