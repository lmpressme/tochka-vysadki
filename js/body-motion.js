/* Только позы со стороны. Положение, направление, время событий и флаги
   берём из симуляции. Опорные точки живут в мировых координатах. */
const BODY_MOTION=(()=>{
 const U=V3(0,1,0),sides=[['L',-1],['R',1]],states=new WeakMap();
 const along=(p,r,f,x,y,z)=>p.clone().addScaledVector(r,x).addScaledVector(U,y).addScaledVector(f,z);
 const heading=yaw=>V3(-Math.sin(yaw),0,-Math.cos(yaw));
 const surface=(p,q)=>p.y+clamp(floorY(q.x,q.z,p.y+.14)-p.y,-.115,.135);
 const span=(x,a,b)=>sm((x-a)/(b-a));
 // Захватываем позу в начале движения. Повторное использование бота
 // не наследует опоры предыдущего бойца в том же слоте.
 function state(e,kind){
  let s=states.get(e);
  const nextDive=kind==='dive'&&e.dive.phase==='start'&&e.dive!==s?.launch;
  if(!s||s.kind!==kind||s.owner!==e.p||e.stT<s.age||nextDive||e.p.distanceToSquared(s.last)>2){
   s={kind,owner:e.p,last:e.p.clone(),travel:0,drive:0,yaw:e.yaw,dir:heading(e.yaw),anchors:{}};
   if(kind==='dive')s.launch=e.dive;
   states.set(e,s);
   if(e.pO?.hands?.L&&e.j.chest.distanceToSquared(e.p)<5){
    s.from={j:{},o:e.pO,gun:e.gun.position.clone().sub(e.p),q:e.gun.quaternion.clone()};
    for(const key of JN)s.from.j[key]=e.j[key].clone().sub(e.p)
   }
  }
  s.age=e.stT;
  return s
 }
 // Плечи и бёдра ведут движение. Кисти и стопы сохраняют направление,
 // локти и колени сгибаются на дуге с постоянной длиной конечностей.
 function blend(e,prev,k){
  if(!prev||k>=1)return;
  const j=e.j,o=e.pO,t=1-k;
  for(const n of JN)j[n].lerp(prev.j[n].clone().add(e.p),t);
  if(prev.o.look)o.look.lerp(prev.o.look,t).normalize();
  if(o.headUp)o.headUp.lerp(prev.o.headUp||U,t).normalize();
  for(const [h] of sides){
   const hand=o.hands[h],foot=o.feet[h],old=prev.o.feet?.[h];
   if(old){foot.f.lerp(old.f,t).normalize();foot.u.lerp(old.u,t).normalize()}
   hand.q.slerp(prev.o.hands[h].q,t);
   j['el'+h]=ik(j['sh'+h],j['ha'+h],SLEN.a1,SLEN.a2,j['el'+h].clone().sub(j['sh'+h]));
   j['kn'+h]=ik(j['hip'+h],j['ft'+h],SLEN.l1,SLEN.l2,j['kn'+h].clone().sub(j['hip'+h]))
  }
  if(e.gunOn){
   e.gun.position.lerp(prev.gun.clone().add(e.p),t);
   e.gun.quaternion.slerp(prev.q,t)
  }
 }
 // Один цикл левой и правой руки на 72 см фактического перемещения.
 // Перенос — первые 40% цикла, затем опора остаётся на месте. При
 // остановке поднятые локоть и колено оседают, дыхание продолжается.
 function wounded(e,dt){
  const s=state(e,'down'),p=e.p,j=e.j;
  const dv=p.clone().sub(s.last).setY(0),dist=dv.length();s.last.copy(p);
  const walking=dist>.0001;
  if(walking){
   dv.normalize();
   // При старте назад противоположные единичные векторы после
   // нормализации линейной смеси застревали бы в прежнем направлении.
   if(!s.travel||s.dir.dot(dv)<-.65)s.dir.copy(dv);
   else s.dir.lerp(dv,1-Math.exp(-17*dt)).normalize();
   s.travel+=dist;
  }
  const aim=heading(e.yaw);
  const yaw=e.net||!walking?e.yaw:Math.atan2(-s.dir.x,-s.dir.z);
  const dy=yaw-s.yaw;
  if(e.net||walking)s.yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*(1-Math.exp(-9*dt));
  s.drive=damp(s.drive,clamp(dist/(Math.max(dt,.001)*.25),0,1),walking?18:12,dt);
  const f=heading(s.yaw),r=V3(-f.z,0,f.x),at=(x,y,z)=>along(p,r,f,x,y,z);
  const cycle=s.travel/.72%1,w=cycle*2*Math.PI,gain=s.drive,spread=sm(s.travel/.12);
  const roll=Math.sin(w+.29)*gain,twist=Math.cos(w+.36)*gain,breath=.009*Math.sin(G.t*3.6+e.i);
  const sway=roll*.039,bob=-.019*Math.sin(2*w-.5)*gain;
  const support=(key,u,x,z,height)=>{
   const fly=sm(u/.40),lift=Math.sin(Math.PI*fly)*gain;
   const q=at(x,0,z).addScaledVector(s.dir,.72*(fly-u-.30)*spread);
   // Не скрещиваем опоры, если раненый ползёт боком.
   const side=Math.sign(x);
   q.addScaledVector(r,side*Math.max(0,.085-side*q.clone().sub(p).dot(r)));
   const a=s.anchors[key]??={point:q.clone(),offset:V3(),swing:false};
   if(u<.40){
    // Даже после разворота перенос начинается точно из последней точки
    // опоры. Возвращаемся на траекторию только к концу взмаха.
    if(!a.swing)a.offset.subVectors(a.point,q);
    q.addScaledVector(a.offset,1-fly);a.swing=true
   }else{
    if(a.swing)a.point.copy(q);
    const l=Math.hypot(q.x-a.point.x,q.z-a.point.z);
    if(l>.09)a.point.lerp(q,1-.09/l);
    q.x=a.point.x;q.z=a.point.z;a.swing=false
   }
   q.y=surface(p,q)+height;
   return {q,lift}
  };
  const o=e.pO={hands:{},feet:{},look:e.net?aim:f.clone(),
   headUp:U.clone().addScaledVector(f,.37+.08*roll+breath).addScaledVector(r,-.1*roll)};
  // Вес приходится на противоположные кисть и колено. Высота тазобедренного
  // сустава следует за коленом, чтобы не растягивать бедро на уклоне.
  for(const [h,side] of sides){
   const u=(cycle+(side>0?.5:0))%1;
   const {q:knee,lift}=support('k'+h,(u+.5)%1,side*.177,-.245,.095);
   knee.addScaledVector(r,side*.089*lift);knee.y+=.038*lift;
   const hip=at(side*.107-.022*roll,0,-.274+.024*side*twist);
   const reach=(hip.x-knee.x)**2+(hip.z-knee.z)**2;
   hip.y=knee.y+Math.sqrt(Math.max(.06,SLEN.l1**2-reach));
   j['hip'+h].copy(hip);j['kn'+h].copy(knee);
   const ankle=along(knee,r,f,side*.058,.114+.074*lift,-.40);
   ankle.y=surface(p,ankle)+.218+.089*lift;
   ankle.sub(knee).setLength(SLEN.l2).add(knee);
   j['ft'+h].copy(ankle);
   const toe=f.clone().addScaledVector(r,-side*.21).normalize();
   o.feet[h]={f:U.clone().negate().addScaledVector(toe,-.30),u:toe.addScaledVector(U,-.30)}
  }
  j.pelvis.copy(j.hipL).lerp(j.hipR,.5).addScaledVector(U,.01);
  const neckY=.429+bob+breath+.045*roll;
  j.chest.copy(at(sway,neckY,.19));
  j.head.copy(at(sway*.84,neckY+.10+.012*twist,.397));
  for(const [h,side] of sides){
   const u=(cycle+(side>0?.5:0))%1;
   const {q:wrist,lift}=support(h,u,side*.264,.291,.068);
   wrist.addScaledVector(r,side*.048*lift);wrist.y+=.127*lift;
   const shoulder=at(sway+side*.211,neckY+.038*side*roll,.164+side*.047*twist);
   j['sh'+h].copy(shoulder);j['ha'+h].copy(wrist);
   const pole=r.clone().multiplyScalar(side*.66).addScaledVector(f,-1).addScaledVector(U,.06);
   j['el'+h]=ik(shoulder,j['ha'+h],SLEN.a1,SLEN.a2,pole);
   o.hands[h]={q:qFD(f.clone().addScaledVector(r,side*.13).addScaledVector(U,-.06-.51*lift).toArray(),U.toArray())}
  }
  blend(e,s.from,sm(e.stT/.55))
 }
 // Бросок. Высота корня уже содержит баллистическую дугу с другого клиента.
 // Подворачиваем ноги после толчка, сперва ловим вес левой рукой, затем
 // опускаем таз и возвращаем хват к штатной позе лёжа.
 function dive(e,dt){
  const d=e.dive,s=state(e,'dive'),j=e.j,p=e.p;
  s.last.copy(p);
  const start=d.phase==='start',land=d.phase==='land',t=d.t;
  const fly=start?0:land?1:clamp(t/(2*DIVE.lift/19.5-.02),0,1);
  const time=land?t:0,rest=span(time,.115,DIVE.land);
  const settle=span(time,0,.14),impact=Math.sin(Math.PI*span(time,0,.165));
  const lift=Math.sin(Math.PI*fly),reach=span(fly,.04,.82);
  // К концу скольжения ноги возвращаются за линию прицеливания.
  // При развороте камеры на 180° линейная смесь направлений схлопнулась бы.
  const face=heading(e.yaw),angle=Math.atan2(-d.dir.x,-d.dir.z),delta=e.yaw-angle;
  const f=heading(angle+Math.atan2(Math.sin(delta),Math.cos(delta))*(.13+.87*rest));
  const r=V3(-f.z,0,f.x),at=(x,y,z)=>along(p,r,f,x,y,z);
  const o=e.pO={hands:{},feet:{},look:face,headUp:U.clone().addScaledVector(f,.26+.36*impact)};
  const py=lerp(.714,.338,fly)-.156*settle-.045*impact;
  const pz=lerp(-.098,-.506,reach);
  j.pelvis.copy(at(.022*lift,py,pz));
  const cy=lerp(1.057,.288,fly)-.065*impact+.028*Math.sin(Math.PI*span(time,.072,.255));
  const cz=pz+Math.sqrt(Math.max(.06,.473**2-(cy-py)**2));
  j.chest.copy(at(-.03*impact,cy,cz));
  j.head.copy(at(.02,cy+.173-.051*reach,cz+.152+.024*lift));
  const pistol=e.primary==='pistol';
  const gun=at(.119+.043*reach,cy+.043*reach-.057*(1-reach),cz+(pistol?.356:.209));
  gunAt(e,gun,f.clone().addScaledVector(r,.11).addScaledVector(U,-.19+.32*reach),
   U.clone().addScaledVector(r,.54+.51*reach));
  for(const [h,side] of sides){
   const left=side<0,lag=left?0:1;
   const hip=along(j.pelvis,r,f,.106*side,-.014,0);
   j['hip'+h].copy(hip);
   const trail=span(fly,0,.85);
   const ankle=at(side*(.116+reach*.074),lerp(left?.109:.27,.208,trail)+(.13+.18*lag)*lift-.083*settle,
      lerp(left?-.236:-.653,-1.34,trail));
   j['ft'+h].copy(ankle);
   const pole=r.clone().multiplyScalar(side*(.3+.58*reach)).addScaledVector(f,1-reach).addScaledVector(U,-.65);
   j['kn'+h]=ik(hip,j['ft'+h],SLEN.l1,SLEN.l2,pole);
   o.feet[h]={f:f.clone().multiplyScalar(1-reach).addScaledVector(U,-.51-.5*reach).addScaledVector(r,side*.45*reach),
    u:U.clone().multiplyScalar(1-reach).addScaledVector(f,.48+.52*reach)};
   const sh=at(.215*side-.03*impact,cy-.029*side-.03*impact,cz-.045*side);
   j['sh'+h].copy(sh);
   const grip=(pistol?GP.pistol:GP.smg)[h];
   const hand=left?at(-.315-.066*impact,.847-.765*fly+.109*lift,.511+.12*lift-.157*fly-.214*settle):
    grip.p.clone().applyQuaternion(e.gun.quaternion).add(e.gun.position);
   j['ha'+h].copy(hand);
   const bend=r.clone().multiplyScalar(side*(.67+.8*reach)).addScaledVector(U,-1+.58*reach).addScaledVector(f,-.49);
   j['el'+h]=ik(sh,j['ha'+h],SLEN.a1,SLEN.a2,bend);
   o.hands[h]={q:left?qFD(f.clone().addScaledVector(r,-.12).addScaledVector(U,-.71+.6*reach).toArray(),U.toArray()):
    e.gun.quaternion.clone().multiply(grip.q)}
  }
  if(start)blend(e,s.from,sm(t/DIVE.start));
  if(rest>0){
   const prev={j:{},o,gun:e.gun.position.clone().sub(p),q:e.gun.quaternion.clone()};
   for(const name of JN)prev.j[name]=j[name].clone().sub(p);
   const stage=Object.create(e);stage.proneK=1;
   poseProne(stage,dt);e.pO=stage.pO;
   // Совпадаем с осью головы из setBones на выходе в обычную позу лёжа.
   e.pO.headUp=j.head.clone().sub(j.chest).normalize()
    .lerp(j.chest.clone().sub(j.pelvis).normalize(),.5).lerp(U,.5);
   blend(e,prev,rest)
  }
 }
 return {wounded,dive}
})();
