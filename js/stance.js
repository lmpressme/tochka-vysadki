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
 if(e.primary==='pistol')gun.addScaledVector(look,.106).addScaledVector(r,-.035);
 const prev=e.gun.quaternion.clone();
 gunAt(e,e.gun.position.clone().lerp(gun,k),look,up);
 e.gun.quaternion.slerp(prev,1-k);
 for(const [h,s] of [['L',-1],['R',1]]){
  const lift=Math.max(0,s*sway);
  // При хвате за одну рукоятку плечи почти на одной линии даже при ползании.
  set('sh'+h,at(.215*s,.286+breath,-.123+(e.primary==='pistol'?-.025:.065)*s+.039*sway*s));
  set('hip'+h,at(.105*s+.025*sway,.171,-.526));
  set('ft'+h,at(s*(.207+.063*lift),.104+.032*lift,-1.396+.134*lift));
  J['kn'+h]=ik(J['hip'+h],J['ft'+h],A.l1,A.l2,r.clone().multiplyScalar(s).addScaledVector(up,-.21));
  const grip=(e.primary==='pistol'?GP.pistol:GP.smg)[h];
  J['ha'+h].copy(grip.p).applyQuaternion(e.gun.quaternion).add(e.gun.position);
  J['el'+h]=ik(J['sh'+h],J['ha'+h],A.a1,A.a2,r.clone().multiplyScalar(s*(.96-.15*sway*s)).addScaledVector(up,-.85));
  e.pO.hands[h]={q:e.gun.quaternion.clone().multiply(grip.q)};
  e.pO.feet[h]={f:r.clone().multiplyScalar(s*.55).addScaledVector(up,-.9),u:f.clone().addScaledVector(up,.2)}
 }
}

// Выбираем фазу из той же пары снимков, что и координаты бойца. Если последний
// пакет потерялся, подкат закончится сам. Старая версия передаёт только флаг.
function remoteSlide(e,a,b,t,k,dt){
 const s=k<1?a:b,blocked=e.st!=='hunt'||e.prone||e.car;
 const active=!blocked&&!!(s.f&16),code=s.f>>>16&255;
 if(!active)e.slideStart=null;
 else if(e.slideStart==null)e.slideStart=s.t;
 let phase=0;
 if(active){
  phase=code?(code-1)/254+(t-s.t)/880:(t-e.slideStart)/880;
  const next=b.f>>>16&255;
  if(code&&next&&a!==b&&k<1&&next>=code)phase=lerp(code-1,next-1,k)/254;
  phase=clamp(phase,0,1)
 }
 const on=active&&phase<1;
 if(on){
  const dir=s.sp>.3?V3(Math.sin(s.md),0,Math.cos(s.md)):null;
  if(!e.sliding){
   e.step=0;
   e.slideDir=dir||V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw));
   if(phase<.4&&cam.position.distanceToSquared(e.p)<900)play('slide',{v:.72,pos:e.p.clone(),max:30,rv:.12})
  }else if(dir)e.slideDir.lerp(dir,1-Math.exp(-12*dt)).normalize();
  e.slidePhase=phase;
  // Не дублируем шаги. Короткий шлейф сзади по земле у ближайших игроков.
  if(e.d<34&&phase>.12&&phase<.9&&e.spd>3&&Math.random()<dt*24&&
      Math.abs(e.p.y-floorY(e.p.x,e.p.z,e.p.y+.18))<.2){
   const p=e.p.clone().addScaledVector(e.slideDir,-.13);p.y+=.055;
   PN.add(p,V3(rand(-.42,.42),rand(.26,.85),rand(-.42,.42)).addScaledVector(e.slideDir,e.spd*.15),
    {life:rand(.34,.57),s0:.09,s1:rand(.32,.63),c:DC.dirt,a:.19,drag:3.4})
  }
 }
 e.sliding=on;
 // Приседание при входе, возврат к текущей позе при торможении или прыжке.
 e.slideK=blocked?0:on?sm(phase/.165)*(1-sm((phase-.86)/.18)):Math.max(0,e.slideK-dt/.15)
}

// Вид со стороны. Левый каблук уходит вперёд как в виде от первого лица.
// Таз следует за траекторией, плечи и ствол продолжают следить за целью.
function poseSlide(e,dt){
 const k=e.slideK,t=e.slidePhase,J=e.j,S=SLEN;
 if(k<1){e.slideK=0;pose(e,dt);e.slideK=k}
 else e.pO={feet:{},hands:{}};
 const f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),r=V3(-f.z,0,f.x),up=V3(0,1,0);
 const d=e.slideDir,side=V3(-d.z,0,d.x),angle=Math.atan2(d.dot(r),d.dot(f));
 const hips=f.clone().multiplyScalar(.3).addScaledVector(d,.7).normalize();
 const hr=V3(-hips.z,0,hips.x),exit=sm((t-.61)/.36);
 const bob=.007*Math.sin(26*t)*(1-t),roll=.028+.047*Math.sin(Math.PI*t);
 const pelvis=e.p.clone().addScaledVector(d,.077-.084*exit).addScaledVector(side,roll);
 pelvis.y+=.174+bob+.097*exit;
 const chest=pelvis.clone().addScaledVector(d,-.216+.117*exit).addScaledVector(side,.042).addScaledVector(up,.414+.037*exit);
 const target=(key,v)=>k===1?J[key].copy(v):J[key].lerp(v,k);
 target('pelvis',pelvis);target('chest',chest);
 const pitch=clamp(e.aimP||0,-.46,.84),look=f.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(up,Math.sin(pitch));
 const head=chest.clone().addScaledVector(f,.098).addScaledVector(up,.188+.046*Math.sin(pitch));
 target('head',head);e.pO.look=look;
 const grip=head.clone().addScaledVector(r,.042).addScaledVector(up,-.138).addScaledVector(look,.232-.025*(e.kick||0));
 if(e.primary==='pistol')grip.addScaledVector(look,.16).addScaledVector(r,-.024);
 const prev=k<1?e.gun.quaternion.clone():null;
 gunAt(e,k===1?grip:e.gun.position.clone().lerp(grip,k),look,up.clone().addScaledVector(r,.132-.16*exit));
 if(prev)e.gun.quaternion.slerp(prev,1-k);
 const twist=-.23+clamp(angle,-1.1,1.1)*.22;
 for(const [h,s] of [['L',-1],['R',1]]){
  const left=s<0;
  target('sh'+h,chest.clone().addScaledVector(r,s*.217*Math.cos(twist)).addScaledVector(f,s*.217*Math.sin(twist)+.025).addScaledVector(up,-.03-s*.015));
  const g=(e.primary==='pistol'?GP.pistol:GP.smg)[h];
  J['ha'+h].copy(g.p).applyQuaternion(e.gun.quaternion).add(e.gun.position);
  J['el'+h]=ik(J['sh'+h],J['ha'+h],S.a1,S.a2,r.clone().multiplyScalar(s*.78).addScaledVector(up,-1).addScaledVector(f,-.12));
  e.pO.hands[h]={q:e.gun.quaternion.clone().multiply(g.q)};
  target('hip'+h,pelvis.clone().addScaledVector(hr,s*.109).addScaledVector(up,-.012-s*.019));
  const ft=pelvis.clone().addScaledVector(side,s*(left?.163:.242)).addScaledVector(d,left?.854-.28*exit:.361-.15*exit);
  // Подгоняем пятку к покрытию на небольших уклонах, не тянем ногу через обрыв.
  const ground=floorY(ft.x,ft.z,e.p.y+.14);
  ft.y=e.p.y+clamp(ground-e.p.y,-.108,.145)+(left?.080+.012*exit:.091);
  target('ft'+h,ft);
  const pole=side.clone().multiplyScalar(s*(left?.36:1.28)).addScaledVector(up,1);
  if(k<1)pole.lerp(f,1-k);
  J['kn'+h]=ik(J['hip'+h],J['ft'+h],S.l1,S.l2,pole);
  const toe=left?1.17-.62*exit:.095,fw=d.clone().addScaledVector(side,s*(left?.17:.50)).normalize();
  const foot={f:fw.clone().multiplyScalar(Math.cos(toe)).addScaledVector(up,Math.sin(toe)),u:up.clone().multiplyScalar(Math.cos(toe)).addScaledVector(fw,-Math.sin(toe))};
  if(k<1){const old=e.pO.feet[h];foot.f.lerp(old.f,1-k).normalize();foot.u.lerp(old.u,1-k).normalize()}
  e.pO.feet[h]=foot
 }
}

// Мягкий контакт под бёдрами. Он следует за уклоном, гаснет в воздухе,
// не висит на краях крыш и освобождается вместе с видимостью бойца.
function slideContact(e){
 const active=e.st==='hunt'&&!e.car&&e.slideK>.04&&e.d<36;
 if(!active){if(e.contact)e.contact.visible=false;return}
 const p=e.p,d=e.slideDir,floor=(x,z)=>floorY(x,z,p.y+.17);
 const x=p.x+d.x*.14,z=p.z+d.z*.14,h=floor(x,z);
 const a=floor(x+.24,z),b=floor(x-.24,z),c=floor(x,z+.24),q=floor(x,z-.24);
 if(Math.abs(h-p.y)>.105||Math.max(a,b,c,q)-Math.min(a,b,c,q)>.22){
  if(e.contact)e.contact.visible=false;
  return
 }
 if(!e.contact){
  const geometry=slideContact.geo??=new T.PlaneGeometry(1.11,1.94);
  const mat=new T.MeshBasicMaterial({color:0x090805,map:G.glTex,transparent:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  e.contact=new T.Mesh(geometry,mat);e.g.add(e.contact)
 }
 const m=e.contact,n=V3(b-a,.48,q-c).normalize(),r=V3().crossVectors(d,n).normalize();
 m.position.set(x,h+.009,z);m.visible=true;m.material.opacity=.83*e.slideK;
 m.quaternion.setFromRotationMatrix(_mA.makeBasis(r,V3().crossVectors(n,r),n))
}
