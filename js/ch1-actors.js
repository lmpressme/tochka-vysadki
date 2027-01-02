// Салон и улица используют скелет из игры. Для собственной камеры оставлены
// рукава, руки и ноги. Общее оружие и общая геометрия бойцов не изменяются.
function chapterCast(scene,cab,props,receiver){
 // Та же трубка, что на стене. Геометрия и материалы общие.
 receiver.visible=false;receiver.scale.setScalar(.82);
 const cut=new T.BufferGeometry(),bone=SGEO.attributes.skinIndex,ib=SGEO.index.array,selected=[];
 for(let k=0;k<ib.length;k+=3){
  if([0,1,2].every(i=>/^(ua|fa|ha|th|sh|ft)/.test(SOL.bones[bone.getX(ib[k+i])])))selected.push(ib[k],ib[k+1],ib[k+2])
 }
 for(const k in SGEO.attributes)cut.setAttribute(k,SGEO.attributes[k]);cut.setIndex(selected);
 function actor(person,own){
  const s=mkSoldierMesh(false),m=s.mesh;m.userData.stage=true;
  const kit=person?'mc':'swat',op=person?'maxim':'aslan',lens=person?'smoke':'mirror';
  kitOn(m,kit,0,lens);
  if(own){m.geometry=cut;m.userData.patch.visible=false;cab.add(m)}
  else{setOperatorLens(m,person?'amber':'ice');dressFace(s,op,false,lens);fitCover(s,kit,true);fitHair(s,op,true,false);fitLobbyVest(s,kit);scene.add(m)}
  s.dressed=m.geometry;return s
 }
 const self=actor(0,true),duo=[actor(0,false),actor(1,false)],{sin,cos}=Math;
 // Перчатки с отдельными фалангами нужны водителю и левой руке
 // пассажира. У каждой роли своя посадка рукавов в салоне.
 function withoutCuffs(src,leftOnly=false){
  const dst=new T.BufferGeometry(),ids=src.index.array,out=[];
  const v=V3(),el=SOL.J,skip=new Uint8Array(bone.count);
  const p=src.attributes.position.clone(),axis={};
  for(const h of ['L','R'])axis[h]=el['ha'+h].clone().sub(el['el'+h]).normalize();
  for(let i=0;i<bone.count;i++){
   const k=SOL.bones[bone.getX(i)],h=k.slice(-1);
   if(leftOnly&&h!=='L')continue;
   if(k.startsWith('ha'))skip[i]=1;
   if(k.startsWith('fa')){
    v.fromBufferAttribute(src.attributes.position,i).sub(el['el'+h]);
    const along=v.dot(axis[h]);
    if(along>.075)skip[i]=1;
    else if(along>0){
     // Кромка старого рукава уходит под новый, не торчит углом на повороте.
     v.lerp(axis[h].clone().multiplyScalar(along),.73*sm(along/.071)).add(el['el'+h]);
     p.setXYZ(i,v.x,v.y,v.z)
    }
   }
  }
  for(let i=0;i<ids.length;i+=3)if(!skip[ids[i]]&&!skip[ids[i+1]]&&!skip[ids[i+2]])out.push(ids[i],ids[i+1],ids[i+2]);
  for(const k in src.attributes)dst.setAttribute(k,src.attributes[k]);
  dst.setAttribute('position',p);
  dst.setIndex(out);return dst
 }
 // Ткань и шевроны зависят от бойца, вырезы под кисти — от кресла.
 // У водителя свои перчатки на обеих руках, у пассажира только на левой.
 const seatBodies=new Map();
 for(const s of [self,...duo]){
  if(!seatBodies.has(s.dressed))seatBodies.set(s.dressed,[withoutCuffs(s.dressed),withoutCuffs(s.dressed,true)]);
  s.seatBodies=seatBodies.get(s.dressed);
  if(s===self)continue;
  const src=s.streetPatch=s.mesh.userData.patch.geometry;
  const ids=src.index.array,si=src.attributes.skinIndex;
  s.cabPatch=[0,1].map(seat=>{
   const keep=[],patch=new T.BufferGeometry();
   const remove=i=>/^(fa|ha)/.test(SOL.bones[si.getX(i)])&&(!seat||SOL.bones[si.getX(i)].endsWith('L'));
   for(let i=0;i<ids.length;i+=3)if(!remove(ids[i])||!remove(ids[i+1])||!remove(ids[i+2]))keep.push(ids[i],ids[i+1],ids[i+2]);
   for(const k in src.attributes)patch.setAttribute(k,src.attributes[k]);
   patch.setIndex(keep);return patch
  })
 }
 // В координатах кисти X идёт вдоль пальцев, Y — от ладони наружу,
 // Z — по касательной к ободу. Центр хвата измерен на сетке перчатки.
 const driverCurl=[-51,-25,-23,-46,-66,-30,-48,-68,-32,-47,-65,-36,-35,-72,-25];
 const pointCurl=[-13,-24,-20,4,9,-2,-48,-73,-38,-58,-81,-42,-60,-78,-40];
 const roof=V3(38,-39,-314);
 // Время поездки уже нормализовано с учётом длины записи. Начало
 // реплики «Вон, видишь…» берём из той же шкалы, что и drive().
 const pointStart=TISHINA1.scenes[0].scripts.main.slice(0,13).reduce((a,b)=>a+STORYCORE.base(b),0)+1.58;
 const windowK=(t,a,b,c,d)=>sm((t-a)/(b-a))*sm((d-t)/(d-c));
 function gripWheel(h,J,t){
  const side=h==='L'?-1:1,wheel=props.wheel,hub=wheel.parent;
  const a=(side>0?.493:Math.PI-.493)+wheel.rotation.z;
  const rim=V3(cos(a),sin(a),0).applyQuaternion(hub.quaternion);
  const f=V3(0,0,-1).applyQuaternion(hub.quaternion);
  const q=qFD(f.toArray(),rim.toArray());
  const wrist=hub.position.clone().addScaledVector(rim,.186)
   .sub(V3(.081,-.029,0).applyQuaternion(q));
  let curl=driverCurl;
  if(side>0&&t>0&&t<4.32){
   const reach=windowK(t,.12,.98,3.16,4.07);
   const release=windowK(t,0,.23,4.01,4.32);
   const finger=windowK(t,.28,.77,3.32,3.92);
   // На подъёме кисть огибает обод сверху. На обратном пути
   // сначала ложится на него, затем сжимаются пальцы.
   const arc=4*reach*(1-reach);
   const target=V3(-.628,1.478+.004*sin(t*4),-.252-.009*sin(t*2.4));
   const dir=cab.worldToLocal(roof.clone()).sub(target).normalize();
   target.x+=.073*(dir.x+.69);
   wrist.lerp(target,reach);
   wrist.y+=.078*arc+.017*release;
   wrist.z+=.019*arc+.018*release;
   // Ось указательного пальца развёрнута к большому пальцу на 12°.
   dir.y+=.118+.017*sin(t*3.25);
   q.slerp(qFD(dir.toArray(),[-.08,.92,.24]),windowK(t,.16,.94,3.21,4.02));
   q.premultiply(rot.setFromAxisAngle(fingerAxis,.48*arc));
   curl=driverCurl.map((v,i)=>{
    const loosen=i<3?.8:i<6?1:.48;
    return lerp(lerp(v,FC.open[i],loosen*release),pointCurl[i],finger)
   })
  }
  J['ha'+h]=wrist;const shoulder=J['sh'+h];
  // ik ограничивает далёкую цель, поэтому при повороте до упора даём
  // плечу податься за кистью. Контакт с рулём остаётся жёстким.
  const span=shoulder.distanceTo(wrist),reach=SLEN.a1+SLEN.a2-.009;
  if(span>reach)shoulder.lerp(wrist,1-reach/span);
  const elbow=J['el'+h]=ik(shoulder,wrist,SLEN.a1,SLEN.a2,V3(side*.39,-1,.37));
  poseGlove(driverHands[h],h,{q,p:wrist,e:elbow,c:curl})
 }
 // Координаты относительно кружки. Указательный палец проходит в
 // ручку, большой придерживает её сверху, средний подпирает снизу.
 const handleCurl=[0,-10,-9,-10,-91,-39,-78,-74,-38,-70,-81,-38,-64,-75,-38,-3,18];
 const cupQ=qFD([-.15,.23,-1],[-1,-.16,0]),lapQ=qFD([-.15,-.26,-1],[-.82,.81,-.12]);
 function steadyCup(J,t,wrist){
  const rise=windowK(t,72.86,73.51,76.71,77.48);
  const extend=windowK(t,73.37,73.72,76.48,76.85);
  const guide=windowK(t,72.96,73.44,76.78,77.4);
  const upArch=4*rise*(1-rise);
  // Подводим руку по касательной, затем просовываем палец в петлю.
  // Открывание и закрывание пальцев перекрываются с ходом запястья.
  const rel=V3(.079,-.061-.033*(1-extend),.101+.083*(1-extend));
  const aim=rel.applyQuaternion(props.mugQ).add(props.mugCenter);
  wrist.lerp(aim,rise);
  wrist.x+=.028*upArch;wrist.z-=.07*upArch;
  const q=lapQ.clone().slerp(cupQ.clone().premultiply(props.mugQ),guide);
  q.premultiply(rot.setFromAxisAngle(fingerAxis,.38*(1-extend)*guide));
  const curl=handleCurl.map((angle,i)=>{
   const offset=i<3?.09:i<6?0:i<9?-.06:-.13;
   const close=windowK(t,73.55+offset,73.82+offset,76.33-offset,76.63-offset);
   const ready=i===3?-10:i<3?FC.open[i]:i<6?FC.flat[i]:FC.relax[i];
   return lerp(lerp(FC.relax[i]||0,ready||0,guide),angle,close)
  });
  const elbow=J.elL=ik(J.shL,wrist,SLEN.a1,SLEN.a2,V3(-.48+.34*rise,-1,.18-.56*rise));
  J.haL=wrist;
  poseGlove(passengerHand,'L',{q,p:wrist,e:elbow,c:curl})
 }
 function seated(s,se,t,turn,tilt,manual){
  s.mesh.geometry=s.seatBodies[se];
  const x=se?.415:-.415,w=Layout.smooth;
  const a=(v,b,z)=>V3(x+v,b,z),u=sin(t*2.58)*.004;
  // В кресле меняется наклон спины, а не расстояния между суставами.
  const J={pelvis:a(0,.817,.112),chest:a(0,1.283+u,.069),head:a(0,1.505+u,-.014)};
  const cue=manual?0:t,point=cue-pointStart;
  const lean=se?windowK(cue,72.85,73.57,76.68,77.51):windowK(point,0,.87,3.29,4.18);
  const shift=V3(se?-.037:-.052,-.009,se?-.066:-.042).multiplyScalar(lean);
  J.chest.add(shift);J.head.add(shift);
  for(const h of ['L','R']){
   const j=h==='L'?-1:1;
   const sh=J['sh'+h]=a(j*.217,1.249+u,.057).add(shift);
   if(se?j<0:j>0){sh.y+=.024*lean;sh.z-=.026*lean}
   J['hip'+h]=a(j*.114,.806,.135);J['kn'+h]=a(j*.151,.82,-.292);J['ft'+h]=a(j*.142,.4,-.49);
   if(!se){gripWheel(h,J,point);continue}
   const hand=a(j*.176,.943,-.239);
   if(j===-1){steadyCup(J,cue,hand);continue}
   if(!manual)hand.lerp(props.waferGrip.clone().add(V3(.048,-.025,.043)),w((t-2.75)/.5)*w((12.64-t)/.55));
   J['ha'+h]=hand;
   J['el'+h]=ik(J['sh'+h],hand,SLEN.a1,SLEN.a2,V3(j*.41,-1,.24))
  }
  setBones(s.B,J,{look:V3(-sin(turn),sin(tilt),-cos(turn))})
 }
 // J.chest — верх груди, на 37 мм выше плечевых суставов в исходной
 // сетке. Подсумки, лямки и рюкзак привязаны именно к этой кости.
 const torso=SOL.J.chest.distanceTo(SOL.J.pelvis);
 const neck=SOL.J.head.distanceTo(SOL.J.chest);
 const shoulderY=SOL.J.shR.y-SOL.J.chest.y;
 const freeFeet={L:{f:V3(),u:V3()},R:{f:V3(),u:V3()}};
 let walk=0,amt=0,pace=0;
 function strolling(t){
  const p=walk*2*pi,breath=sin(t*2.12)*.0035;
  const sway=.011*sin(t*.86)*(1-amt)-.026*sin(p)*amt;
  const hipY=.965-amt*(.054+.017*cos(2*p));
  const lean=.021+.059*amt,hipZ=.012-.024*amt;
  const shoulderTurn=cos(p-.28)*.05*amt,tilt=sin(p)*.012*amt;
  const chest=V3(.61*sway,hipY+Math.sqrt(torso*torso-lean*lean)+breath,hipZ-lean);
  const headZ=.078+.014*amt;
  const J={pelvis:V3(sway,hipY,hipZ),chest,
   head:chest.clone().add(V3(-sway*.24,Math.sqrt(neck*neck-headZ*headZ),-headZ))};
  const stride=pace*gaitT(pace),span=Math.min(.686,.60*stride);
  const duty=clamp(span/Math.max(.2,stride),.31,.60);
  for(const h of ['L','R']){
   const j=h==='L'?-1:1,phase=(walk+(j>0?.5:0))%1;
   const sh=J['sh'+h]=chest.clone().add(V3(j*.217,shoulderY-j*tilt,-.003-j*shoulderTurn));
   const hip=J['hip'+h]=V3(sway+j*.108,hipY-.021+j*tilt,hipZ+j*.023*cos(p)*amt);
   // Локоть согнут назад, движение кисти идёт по дуге, длина руки
   // постоянна. Плечо выходит вперёд вместе с противоположной ногой.
   const swing=.117+j*.432*cos(p-.18)*amt,reach=.524-.034*amt;
   const hand=J['ha'+h]=sh.clone().add(V3(j*(.091+.009*amt),-cos(swing)*reach,-sin(swing)*reach));
   J['el'+h]=ik(sh,hand,SLEN.a1,SLEN.a2,V3(j*.48,.05,1));
   // На опоре стопа остаётся на месте, затем носок перекатывается
   // и уходит в следующий шаг. При остановке обе подошвы горизонтальны.
   let z,lift,angle;
   if(phase<duty){
    const u=phase/duty;
    z=span*(u-.5);angle=.17*(1-sm(u/.19))-.68*sm((u-.52)/.48);
    lift=0
   }else{
    const u=(phase-duty)/(1-duty);
    // До касания противоположной пятки носок остаётся на земле.
    z=span*(.5-sm(u));lift=.072*sin(pi*clamp((phase-Math.max(.5,duty))/(1-Math.max(.5,duty)),0,1));
    angle=lerp(-.68,.17,sm(u*1.1))
   }
   angle*=amt;
   // Размер подошвы относительно щиколотки, измеренный на сетке ботинка.
   const sole=.091*cos(angle)+(angle>0?.053:.224)*Math.abs(sin(angle));
   const foot=J['ft'+h]=V3(sway*.15+j*lerp(.151,.11,amt),sole+amt*lift,lerp(j*.078,z,amt));
   J['kn'+h]=ik(hip,foot,SLEN.l1,SLEN.l2,V3(j*.21,.01,-1));
   const forward=V3(j*(.19-.12*amt),0,-1).normalize();
   freeFeet[h].f.copy(forward).multiplyScalar(cos(angle)).addScaledVector(up,sin(angle));
   freeFeet[h].u.copy(up).multiplyScalar(cos(angle)).addScaledVector(forward,-sin(angle))
  }
  return J
 }
 // Сигнал приходит от постановки сцены. Время отсчитывает сценарий,
 // поэтому при пропуске реплики жест не попадает в следующую сцену.
 function reaction(J,cue){
  if(!cue||!Number.isFinite(cue.t)||amt>=.32)return;
  const {pose,t}=cue,end=cue.duration||(pose==='tryKnock'?2.3:pose==='takeHandset'?2.1:1.55);
  const focus=1-sm(amt/.32),k=focus*sm(t/.26)*sm((end-t)/.32);
  if(k<.001)return;
  const w=focus*sm(t/.44)*sm((end-t)/.44),a={yaw:0,nod:0,tilt:0};
  // Локоть следует за запястьем по дуге. Сохраняем длину обоих
  // сегментов руки, даже когда кисть почти касается наушника.
  function reach(x,y,z,f,d){
   const arc=sin(pi*w),wrist=J.haR;
   wrist.lerp(V3(x,y,z),w).add(V3(.054*arc,0,-.188*arc));
   const pole=V3(.48+.32*w,.05-1.05*w,1-1.55*w);
   J.elR=ik(J.shR,wrist,SLEN.a1,SLEN.a2,pole);
   a.hand=qFD(f,d);a.w=w
  }
  switch(pose){
   case 'takeHandset':
    {
     const lift=sm((t-.39)/.39);
     reach(.183,1.54,-.118,[-.17,1,.20],[1,.1,0]);
     const wrist=J.haR;
     wrist.lerp(V3(.187,1.344,-.445),sm(t/.36)*(1-lift));
     J.elR=ik(J.shR,wrist,SLEN.a1,SLEN.a2,V3(.48+.32*w,.05-1.05*w,1-1.55*w));
     receiver.visible=t>.29;
     receiver.position.copy(wrist).add(V3(-.035,.038,-.04));
     receiver.rotation.set(.52*lift,-1.58*lift,.105*lift,'ZXY');
     a.tilt=-.115*w;a.nod=-.056*w;
     if(cue.look>=0)a.yaw=-.28*sin(pi*sm(cue.look/1.55))
    }break;
   case 'gateKeyIn':
   case 'gateHold':
   case 'gateClamp':
    reach(.195,pose==='gateClamp'?1.12:1.34,-.414,[0,.06,-1],[.7,1,0]);
    a.nod=-.143*w;break;
   case 'gateHook':{
    // Приседание к низкой прорези, левая ладонь упирается в раму.
    const dy=.39*w;
    for(const j of ['pelvis','head','chest','shL','shR','hipL','hipR']){
     J[j].y-=dy;J[j].z+=(j.startsWith('hip')||j==='pelvis'?.132:-.084)*w
    }
    for(const h of ['L','R'])J['kn'+h]=ik(J['hip'+h],J['ft'+h],SLEN.l1,SLEN.l2,V3(h==='R'?.34:-.34,0,-1));
    J.haL.lerp(V3(-.21,.91,-.46),w);J.elL=ik(J.shL,J.haL,SLEN.a1,SLEN.a2,V3(-.5,-1,0));
    reach(.19,.607,-.424,[0,-.6,-1],[1,0,0]);a.nod=-.22*w
   }break;
   case 'markBox':
    reach(.07,1.11,-.49,[0,-1,-.2],[1,0,0]);a.nod=-.25*w;break;
   case 'pocketRecord':
    reach(.252,.982,-.2,[0,-1,0],[1,0,0]);a.nod=-.25*w;break;
   case 'hatRelay':
    reach(.171,1.557,-.089,[0,1,.12],[1,0,0]);a.tilt=-.11*w;break;
   case 'pointGallery':
    reach(.105,1.398,-.532,[-.26,.11,-1],[.51,1,.04]);
    a.yaw=.21*k;a.nod=.075*k;break;
   case 'markMap':
    reach(.105-.105*sm((t-.43)/.39),1.126+.033*cos(t*6),-.392,[0,-.65,-1],[.57,1,-.54]);
    a.nod=-.34*k;break;
   case 'tryKnock':
    a.tilt=.16*k;a.yaw=-.32*k;a.nod=(-.095+.039*cos(t*6))*k;break;
   case 'freeze':
    a.yaw=.28*k;a.nod=-.14*k;break;
   case 'lookShoulders':
    a.yaw=k*(-.73+1.31*sm((t-.53)/.42));a.nod=-.063*k;break;
   case 'noticeLamp':
    a.yaw=.32*k;a.nod=.31*k;break;
   case 'radioToSpeaker':
    reach(.152,1.398,-.413,[-.18,.84,-.48],[1,.22,0]);
    a.nod=-.14*k;break;
   case 'lowerRadio':{
    const drop=sm((t-.42)/.52);
    reach(.138+.098*drop,1.375-.345*drop,-.264,[-.23,.85,-.5],[1,.23,0]);
    a.nod=-.16*k;break
   }
   case 'crumbs':
    reach(.219,.989,-.331-.039*sm((t-.49)/.19),[0,-.41,-1],[.08,-1,.43]);
    a.nod=-.36*k;a.tilt=.07*k;break;
   case 'call':
    reach(.128,1.493,-.219,[-.45,1,-.1],[1,.32,0]);
    a.nod=.11*k;break;
   default:return
  }
  return a
 }
 // Локальный скелет для штатных поз. Он не попадает в EN и не участвует
 // в физике боевых карт. Корень уже перемещает интерполяция сетевой позиции.
 const e={j:Object.fromEntries(JN.map(k=>[k,V3()])),p:V3(),gun:new T.Group(),primary:'m4',
  st:'hunt',i:0,yaw:0,mv:V3(0,0,-1),slideDir:V3(0,0,-1),ph:0,stT:0,crouch:0};
 const pi=Math.PI,up=V3(0,1,0),front=V3(0,0,-1),last=V3();
 let prev=false,air=0,slideYaw=0,diveYaw=0;
 const shade=canvas(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'rgba(9,12,14,.72)');g.addColorStop(.5,'rgba(9,12,14,.33)');g.addColorStop(1,'rgba(9,12,14,0)');
  c.fillStyle=g;c.fillRect(0,0,96,96)
 });
 const contact=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),
  new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:shade,polygonOffset:true,polygonOffsetFactor:-1}));
 contact.visible=false;scene.add(contact);
 function street(s,t,dt,data,armed){
  const [x,y,z,yaw,pitch,move,cr=0,prone=0,slide=0,ph=0,elapsed=0,run=0,ground=1,stride,glance=0,cue]=data;
  s.mesh.position.set(x,y,z);s.mesh.rotation.y=yaw;
  const dx=x-last.x,dz=z-last.z,len=Math.hypot(dx,dz),newPlace=!prev||len>2;
  last.copy(s.mesh.position);prev=true;
  if(newPlace){walk=amt=air=pace=e.ph=e.slideK=e.stT=0;e.dive=e.pO=null;e.crouch=cr;e.mv.copy(front)}
  amt=damp(amt,move,8,dt);
  if(!newPlace&&move>.02)pace=damp(pace,clamp(len/Math.max(.001,dt),.4,4),9,dt);
  walk=(walk+dt*amt/gaitT(pace))%1;
  e.stT+=dt;e.aimP=pitch;e.aimK=armed?1-run:0;
  e.look=V3(0,sin(pitch),-cos(pitch));
  e.gunOn=armed;
  if(armed){
   if(!e.gun.children.length)e.gun.add(mkWorldGun(e.primary));
   if(e.gun.parent!==s.mesh)s.mesh.add(e.gun);
   e.gun.visible=true
  }
  const dir=len>.0001&&!newPlace?Math.atan2(-dx,-dz):yaw;
  if(len>.0001)e.mv.set(-sin(dir-yaw),0,-cos(dir-yaw));
  e.crouch=damp(e.crouch,cr,14,dt);
  e.proneK=clamp(prone,0,1);
  const diving=Math.round(ph),name=['','start','fly','land'][diving];
  if(name){
   if(!e.dive){diveYaw=dir;e.dive={dir:V3()}}
   e.dive.phase=name;e.dive.t=elapsed;e.dive.dir.set(-sin(diveYaw-yaw),0,-cos(diveYaw-yaw))
  }else e.dive=null;
  if(slide>0){
   if(!e.slideK)slideYaw=dir;
   e.slideDir.set(-sin(slideYaw-yaw),0,-cos(slideYaw-yaw));
   e.slidePhase=1-slide;
   e.slideK=sm(e.slidePhase/.165)*(1-sm((e.slidePhase-.86)/.18))
  }else e.slideK=Math.max(0,(e.slideK||0)-dt/.15);
  air=damp(air,ground||name?0:1,ground?15:12,dt);
  const gain=Math.min(1,Math.max(e.crouch*2,prone*3,e.slideK,run*1.6,air*1.7));
  const blend=armed||name||slide>0?1:sm(gain);
  if(blend<.001){
   const J=strolling(t),a=ground&&reaction(J,cue);
   if(receiver.visible&&receiver.parent!==s.mesh)s.mesh.add(receiver);
   const turn=clamp(glance+(a?.yaw||0),-1.22,1.22);
   setBones(s.B,J,{look:V3(.048*sin(.83*t)-sin(turn),sin(pitch),-cos(turn)),feet:freeFeet});
   // bYF фиксирует ось шеи, поэтому наклон взгляда добавляется после поворота.
   s.B.head.rotateX(clamp(pitch,-.53,.38)*.78-.042);
   if(a){
    s.B.head.rotateX(a.nod);s.B.head.rotateZ(a.tilt);
    if(a.hand)s.B.haR.quaternion.slerp(a.hand,a.w)
   }
   return
  }
  e.spd=amt*lerp(lerp(3.2,1.9,e.crouch),6.5,run)*(1-.32*prone);
  if(Number.isFinite(stride))e.ph=stride/(2*pi);
  else e.ph+=dt*amt/gaitT(e.spd);
  if(e.dive)BODY_MOTION.dive(e,dt);
  else if(e.slideK>0)poseSlide(e,dt);
  else if(e.proneK>0)poseProne(e,dt);
  else pose(e,dt);
  const J=e.j,o=e.pO,normal=blend<1?strolling(t):null;
  const flying=name==='fly',landing=name==='land';
  const reach=flying?sm(elapsed/.22):landing?1:0;
  const brace=landing?1-sm(elapsed/DIVE.land):0;
  const low=name?reach:sm(prone);
  for(const h of ['L','R']){
   const side=h==='L'?-1:1,hip=J['hip'+h],foot=J['ft'+h];
   if(e.slideK>0&&!name){
    // В poseSlide под пяткой измеряется высота обычной карты. Здесь
    // обе опоры привязаны к полу той части сценария, где находится игрок.
    const px=x+cos(yaw)*foot.x+sin(yaw)*foot.z,pz=z-sin(yaw)*foot.x+cos(yaw)*foot.z;
    foot.y=lerp(foot.y,clamp(CH1.height(px,pz)-y,-.105,.13)+(side<0?.08:.091),e.slideK);
    J['kn'+h]=ik(hip,foot,SLEN.l1,SLEN.l2,J['kn'+h].clone().sub(hip))
   }else if(!name&&air>.002){
    foot.lerp(V3(side*.139,hip.y-(side<0?.56:.70),side<0?-.10:.24),air);
    J['kn'+h]=ik(hip,foot,SLEN.l1,SLEN.l2,V3(side*.22,.04,-1))
   }
   if(!armed){
    // Без карабина руки работают навстречу ногам. В броске ладони
    // встречают землю, при ползании поочерёдно переносят вес.
    const sh=J['sh'+h],step=side*cos(2*pi*e.ph)*amt,frontK=sm((step+1)*.5);
    const hand=V3(side*(.26-.082*run*frontK),-.49+run*(.04+.38*frontK),-.16-step*(.24+.15*run)).add(sh);
    hand.lerp(V3(side*.36,J.chest.y-.29,-.19),air*.7);
    hand.lerp(V3(side*.324,side<0?.119:.29,side<0?.201:-.23),e.slideK);
    const crawling=side*sin(2*pi*e.ph)*amt*(1-brace);
    hand.lerp(V3(side*(.277+.046*brace),.084+.065*Math.max(0,crawling),-.355-.143*crawling-.09*brace),low);
    if(flying)hand.y+=.1*sin(reach*pi);
    const elbow=ik(sh,hand,SLEN.a1,SLEN.a2,V3(side*(.32+low),-.37-.52*low,.97));
    J['el'+h]=elbow;J['ha'+h]=hand;
    const f=hand.clone().sub(elbow).normalize().lerp(front,.79*low);
    const back=V3(side,.17,0).lerp(up,low);
    o.hands[h]={q:qFD(f.toArray(),back.toArray())}
   }
  }
  if(normal){
   // Плавно разворачиваем ступни и запястья на границе двух походок.
   setBones(s.B,normal,{feet:freeFeet});
   for(const k of JN)J[k].lerp(normal[k],1-blend);
   for(const h of ['L','R']){
    o.hands[h].q.slerp(s.B['ha'+h].quaternion,1-blend);
    const ankle=s.B['ft'+h].quaternion,foot=o.feet[h];
    foot.f.lerp(front.clone().applyQuaternion(ankle),1-blend);
    foot.u.lerp(up.clone().applyQuaternion(ankle),1-blend)
   }
  }
  setBones(s.B,J,o);
  if(o.headUp)bYF(s.B.head,J.head,o.headUp,o.look)
 }
 // Перчатки и рукава из игры. Своё дерево костей, чтобы положение кистей
 // не попало в анимацию перехвата оружия при переходе в бой и обратно.
 function gloves(parent,driving,passenger=false){
 const arms=(passenger?ARM.L.grp:G3.arms).clone(),skels=new Map(),hands={},uniform=[];
 parent.add(arms);arms.visible=true;
 if(passenger){
  const watch=arms.getObjectByName('watchL');
  if(watch)watch.visible=false;
  const fore=arms.getObjectByName('foreL');
  for(const o of fore.children)if(!o.isBone)o.visible=false
 }
 arms.traverse(m=>{
  if(!m.isMesh)return;
  m.castShadow=m.receiveShadow=false;
  if(!m.isSkinnedMesh)return;
  if(/^(sleeve|glove)/.test(m.name)){
   // Не перекрашиваем глобальный материал оружия при обмене креслами.
   const sw=m.material.clone(),mc=m.material.clone();
   if(m.name.startsWith('sleeve')){
    sw.map=TX.swatc||TX.camo;sw.color.setRGB(.79,.80,.69);
    mc.map=TX.camo;mc.color.setRGB(.47,.64,.50)
   }else{
    sw.color.setRGB(.62,.62,.66);mc.color.setRGB(.92,1,.75)
   }
   uniform.push({m,sw,mc})
  }
  if(driving&&/^(sleeve|skin)/.test(m.name)){
   // Голое предплечье прежде заканчивалось в 91 мм от запястья,
   // манжета начиналась в 97 мм. Обе кромки теперь заходят внутрь
   // друг друга. Левый рукав водителя оставляет место под ремешок.
   m.geometry=m.geometry.clone();
   const p=m.geometry.attributes.position;
   const skin=m.name.startsWith('skin'),lift=m.name==='sleeveL'&&!passenger?.021:.032;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i);
    if(skin){if(x<-.062)p.setX(i,x-.027*sm((-x-.062)/.022))}
    else p.setX(i,(x<-.126?-.126+(x+.126)*.57:x)+lift*sm((x+.218)/.105))
   }
   m.geometry.computeBoundingSphere()
  }
  const old=m.skeleton;
  if(!skels.has(old))skels.set(old,new T.Skeleton(old.bones.map(b=>arms.getObjectByName(b.name)),old.boneInverses));
  m.bind(skels.get(old),m.bindMatrix)
 });
 for(const h of passenger?'L':'LR'){
  arms.getObjectByName('arm'+h).visible=true;
  const b=n=>arms.getObjectByName(n+h);
  hands[h]={hand:b('hand'),fore:b('fore'),f:ARM[h].f.map(j=>arms.getObjectByName(j.b.name))}
 }
 let worn=-1;
 hands.wear=person=>{
  if(person===worn)return;
  for(const q of uniform)q.m.material=person?q.mc:q.sw;
  worn=person
 };
 hands.node=arms;return hands
 }
 const local=new T.Group(),hands=gloves(local,false);
 // Для наружной камеры обе фигуры переезжают из скрытого салона
 // в ту же точку мира. Скелеты и кисти используются повторно.
 const riders=new T.Group();cab.add(riders);riders.visible=false;
 const driverHands=gloves(riders,true),passengerHands=gloves(riders,true,true),passengerHand=passengerHands.L;
 local.scale.setScalar(.30);local.visible=false;scene.add(local);
 const fingerAxis=V3(1,0,0),rot=new T.Quaternion(),boot=mkSoldierMesh(true);
 function poseGlove(b,h,wrist){
  const A=ARM[h];
  b.hand.position.copy(wrist.p);b.hand.quaternion.copy(wrist.q).multiply(A.qh);
  const finger=wrist.p.clone().sub(wrist.e),back=up.clone().applyQuaternion(wrist.q);
  b.fore.position.copy(wrist.p);b.fore.quaternion.copy(qFD(finger.toArray(),back.toArray())).multiply(A.qf);
  b.f.forEach((joint,i)=>{
   joint.quaternion.copy(A.f[i].q);
   if(!i&&(wrist.c[15]||wrist.c[16]))joint.quaternion.multiply(rot.setFromEuler(new T.Euler(0,wrist.c[15]*D2,wrist.c[16]*D2)));
   joint.quaternion.multiply(rot.setFromAxisAngle(fingerAxis,wrist.c[i]*D2))
  })
 }
 boot.mesh.userData.stage=true;boot.mesh.visible=boot.mesh.castShadow=boot.mesh.receiveShadow=false;
 local.add(boot.mesh);
 let sk=0,bootSeat=-1;
 function firstPerson(se,view,dt,t){
  const low=sm(P.proneK||0),run=sm(P.run||0),d=P.dive;
  sk=damp(sk,P.slide>0?1:0,P.slide>0?16:11,dt);
  if(sk<.03&&!(P.slide>0))LGS.was=0;
  const climb=CH1.climb;
  local.visible=sk>.03||run>.012||low>.012||!!d||!!climb;
  if(!local.visible)return;
  hands.wear(se);
  local.position.copy(view.position);local.quaternion.copy(view.quaternion);
  boot.mesh.visible=sk>.03;
  if(boot.mesh.visible){
   if(bootSeat!==se){kitOn(boot.mesh,se?'mc':'swat');bootSeat=se}
   // Та же дуга пятки. В исходной функции координаты относительно
   // камеры уже повёрнуты в мир, здесь убираем второй поворот.
   slideLeg(sk,Math.min(.033,dt));
   for(const name in LEG.B){
    boot.B[name].position.copy(LEG.B[name].position);
    boot.B[name].quaternion.copy(LEG.B[name].quaternion)
   }
   boot.mesh.quaternion.copy(view.quaternion).invert()
  }
  const fly=d?.phase==='fly',land=d?.phase==='land';
  const reach=d?(fly?sm(d.t/.21):land?1:0):0;
  const brace=land?sin(pi*sm(d.t/.195)):0;
  const dive=d?(land?1-sm((d.t-.105)/.31):fly?1:sm(d.t/DIVE.start)):0;
  const crawl=clamp(Math.hypot(P.v.x,P.v.z)/1.27,0,1);
  for(const h of ['L','R']){
   const side=h==='L'?-1:1;
   const pulse=(1+side*sin((P.gp||0)-.36))*.5,swing=sm(pulse);
   const running=HP([side*(.298-.086*swing),-.413+.222*swing,-.158-.176*swing],
    [-side*.42,.12+.42*swing,-1],[side,.46,.18],'fist',[side*.366,-.526,.093]);
   let wrist=mixP(VP['low'+h],running,run);
   if(sk>.03)wrist=mixP(wrist,h==='L'?VP.slideL:HP([.29,-.27,-.28],[-.36,.15,-1],[.69,.64,0],'relax',ER),sm(sk));
   if(low>0){
    const n=.5+side*.5*sin(P.crawlPhase||0),lift=Math.max(0,side*cos(P.crawlPhase||0))*crawl;
    const grip=HP([side*(.225+.041*lift),-.236+.061*lift+.004*sin(t*2.8),-.376-.22*(n-.5)*crawl],
     [-side*.129,-.09-.24*lift,-1],[side*.16,1,-.13],'flat',[side*.309,-.37,.012]);
    wrist=mixP(wrist,grip,low)
   }
   if(d){
    const lag=side>0?.052:0;
    const palm=HP([side*(.233+.054*brace),-.233+reach*.072-.061*brace-lag,-.276-.211*reach+.098*brace+lag],
     [-side*.1,-.36+.28*brace,-1],[side*.17,.96,-.15],'open',[side*(.36+.08*brace),-.38,.025]);
    wrist=mixP(wrist,palm,dive)
   }
   if(climb){
    // Сначала зацеп левой ладонью, следом правая, затем упор и отпускание.
    const k=climb.t-(side>0?.055:0),push=sm((k-.19)/.49);
    const palm=HP([side*(.214+.075*push),-.142-.208*push,-.431+.224*push],
     [-side*.13,-.18+.13*push,-1],[side*.14,.97,-.22],'flat',[side*(.33+.05*push),-.422,.021]);
    wrist=mixP(wrist,palm,sm(k/.2)*(1-sm((k-.52)/.34)))
   }
   poseGlove(hands[h],h,wrist)
  }
 }
 // se задаёт ракурс: 0 — водитель, 1 — пассажир, -1 — вид снаружи.
 // seats хранит участников по креслам: 0 — Аслан, 1 — Максим, 2 — Максим-бот.
 // У пешехода и внешней камеры машины одинаковый se, различает их own.
 let bodyKit=0;
 return (se,inCab,t,dt,pose,view,armed=false,manual=false,passenger=false,driver=true,seats=null,own=se)=>{
  receiver.visible=e.gun.visible=false;
  const assigned=inCab&&manual&&seats;
  const me=assigned?own:se;
  const onFoot=!inCab||!!assigned&&!seats.includes(own);
  const mateOnFoot=!inCab||!!assigned&&!seats.includes(1-own)&&!seats.includes(2);
  const walking=mateOnFoot&&pose;
  if(!walking)prev=false;
  if(!onFoot||armed||!view||P.mode!=='walk'||STORY.item){local.visible=false;sk=0}
  else firstPerson(me,view,dt,t);
  contact.visible=!!walking&&!!(pose[12]??1);
  if(contact.visible){
   contact.position.set(pose[0],pose[1]+.016,pose[2]);contact.rotation.y=pose[3];
   contact.scale.set(1.06,1,.88+1.47*(pose[7]||0))
  }
  riders.visible=inCab;self.mesh.visible=false;
  duo[0].mesh.visible=duo[1].mesh.visible=false;
  if(inCab){
   const outside=se===-1,place=outside?scene:cab;
   if(riders.parent!==place){
    place.add(riders);
    if(!outside){riders.position.set(0,0,0);riders.quaternion.identity();riders.scale.setScalar(1)}
   }
   if(outside){
    riders.position.copy(cab.position);riders.quaternion.copy(cab.quaternion);riders.scale.copy(cab.scale)
   }
   const hand=manual?0:Layout.smooth((t-3.3)/.65)*Layout.smooth((11.5-t)/.68);
   for(let i=0;i<2;i++){
    const gloves=i?passengerHands:driverHands;
    const id=assigned?seats[i]:!manual||(i?passenger:driver)?i:-1;
    gloves.node.visible=id>=0;
    if(id<0)continue;
    const person=id===2?1:id;
    gloves.wear(person);
    if(se===i){
     if(bodyKit!==person){bodyKit=person;kitOn(self.mesh,person?'mc':'swat')}
     self.mesh.visible=true;seated(self,i,t,0,0,manual);continue
    }
    const s=duo[person];
    if(s.mesh.parent!==riders){riders.add(s.mesh);s.mesh.position.set(0,0,0);s.mesh.rotation.y=0}
    s.mesh.visible=true;s.mesh.userData.patch.geometry=s.cabPatch[i];
    const yaw=manual?(i?.055*sin(t*.93):props.wheel.rotation.z*.28):
     pose?clamp(pose[3],-1.3,1.3):.08*sin(t*1.4)+hand*(se?-.42:.44);
    seated(s,i,t,yaw,manual?-.052:pose?pose[4]:-.075-.31*hand,manual)
   }
  }
  if(walking){
   const other=duo[1-me];
   if(other.mesh.parent!==scene)scene.add(other.mesh);
   other.mesh.visible=true;other.mesh.userData.patch.geometry=other.streetPatch;
   other.mesh.geometry=other.dressed;street(other,t,dt,pose,armed)
  }
 }
}
