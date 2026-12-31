// «Мой мультик» — две синхронные дорожки скелета и одна дорожка объектива.
// Локальные оси клипа: X вправо, Y вверх, -Z от игрока к противнику.
// Кадры 0–70 с шагом 1/30 с. На промежуточных тиках вращаем кисти по дуге.
const FINM=(()=>{
 const {frames,fps,len}=FINCLIP,Y=V3(0,1,0);
 const span=(f,lo,hi)=>sm((f-lo)/(hi-lo));
 function between(x,y,u){return V3(lerp(x[0],y[0],u),lerp(x[1],y[1],u),lerp(x[2],y[2],u))}
 function track(a){
  const f=Math.min(a.t*fps,len),i=Math.floor(f),u=f-i;
  return {f,u,m:frames[i],n:frames[Math.min(len,i+1)]}
 }
 function roots(a){
  const {m,n,u}=track(a);
  const A=-lerp(m.actor.j.pelvis[2],n.actor.j.pelvis[2],u);
  const B=-lerp(m.target.j.pelvis[2],n.target.j.pelvis[2],u);
  // Начало шага зависит от дистанции. После захвата переносим пару целиком,
  // без сжатия конечностей и траекторий при падении.
  if(a.targetDown){
   const stop=clamp(a.origin.distanceTo(a.targetStart),1.1,2.32);
   return [stop-.115,stop]
  }
  const shift=.93;
  return [A-shift*Math.min(1,A/1.39),B-shift]
 }
 // В отличие от трассировки выстрела, для камеры даже сетка непроходима.
 function clearance(o,d,max){
  let t=ray(o,d,max)?.t??max;
  for(const wall of sightFence){
   for(const [lo,hi] of [[wall.bottom,wall.top],[wall.netA,wall.netB],[wall.railA,wall.railB]]){
    const h=rayBox(o,d,lo,hi,t);
    if(h)t=h[0]
   }
  }
  return t
 }
 function room(a,sign){
  const d=a.right.clone().multiplyScalar(sign);
  let free=2.6;
  for(const k of [.55,1.32,2.18]){
   const o=a.origin.clone().addScaledVector(a.forward,k);o.y+=1.12;
   free=Math.min(free,clearance(o,d,free))
  }
  return free
 }
 function reverseView(a){
  const right=room(a,1);
  return right<2.05&&room(a,-1)>right+.4
 }
 function start(a){
  const turn=new T.Quaternion().setFromAxisAngle(Y,a.yaw);
  const b=a.target,initial={};
  if(b.j?.head.lengthSq()>0)for(const k of JN)initial[k]=b.j[k].clone().sub(a.targetStart);
  const reverse=a.reverse;
  return {turn,initial,reverse,baseY:a.origin.y}
 }
 function read(s,key,m,n,u){
  const d=m[key],e=n[key],j={},feet={},hands={},grip={};
  const calc=(x,y)=>between(x,y,u).applyQuaternion(s.turn);
  for(const k of JN)j[k]=calc(d.j[k],e.j[k]);
  for(const h of ['L','R']){
   const ix=+(h==='R');
   hands[h]={q:new T.Quaternion().fromArray(d.hands[h].q)
    .slerp(new T.Quaternion().fromArray(e.hands[h].q),u).normalize().premultiply(s.turn)};
   feet[h]={f:calc(d.feet[h].f,e.feet[h].f).normalize(),u:calc(d.feet[h].u,e.feet[h].u).normalize()};
   grip[h]=lerp(d.grip[ix],e.grip[ix],u)
  }
  return {j,hands,feet,clench:grip,look:calc(d.look,e.look).normalize(),
   headUp:d.headUp?calc(d.headUp,e.headUp).normalize():null,forward:calc(d.forward,e.forward).normalize()}
 }
 function pose(a){
  const s=a.motion||(a.motion=start(a)),{f,m,n,u}=track(a);
  const A=read(s,'actor',m,n,u),B=read(s,'target',m,n,u);
  // Перемещение камеры и рук вычисляется в той же системе, что и ноги.
  // К концу обхвата центр игрока снова совпадает с точкой обзора.
  const cross=A.j.pelvis.dot(a.right),blend=span(f,a.entry*fps,a.entry*fps+10);
  const delta=a.actor.p.clone().addScaledVector(a.forward,-A.j.pelvis.dot(a.forward))
    .addScaledVector(a.right,-cross*span(f,13,23));
  const initialOffset=a.target.p.clone().addScaledVector(a.forward,-B.j.pelvis.dot(a.forward));
  const second=initialOffset.clone().lerp(delta,blend);
  for(const k of JN){
   A.j[k].add(delta);
   B.j[k].add(second)
  }
  if(a.targetDown&&f<34){
   // Уже сбитый бот остаётся у земли. Переходим сразу к последней части
   // сцены, опуская игрока на колено за время подхода.
   const k=span(f,26,34),from=read(s,'actor',frames[0],frames[0],0);
   for(const n of JN)A.j[n].lerp(from.j[n].add(a.actor.p),1-k);
  }
  if(!a.finished||a.victim){
   if(!a.finished)a.target.p.addScaledVector(a.right,B.j.pelvis.clone().sub(a.target.p).dot(a.right));
   // Каска и подсумки должны лежать на поверхности, а не в грунте.
   const impact=span(f,25,30);
   for(const k of JN){
    const p=B.j[k],heavy=k==='chest'||k==='pelvis'||k==='head';
    if(impact>0){
     p.y+=impact*(heavy?.048:k.startsWith('hip')||k.startsWith('sh')?.030:.006);
     const min=k==='head'?.157:k==='chest'?.161:k==='pelvis'?.13:.055;
     p.y=Math.max(p.y,s.baseY+min)
    }
    if(s.initial[k]&&blend<1)p.lerp(s.initial[k].clone().add(a.target.p),1-blend)
   }
  }
  // Размер шлема больше головы в исходном скелете. Перед контактом слегка
  // разводим локти и сохраняем расстояние от костяшек до обода каски.
  if(!a.targetDown&&f>11&&f<21){
   const k=span(f,11,15)*(1-span(f,18,21)),j=A.j;
   for(const h of ['R','L']){
    const hand=j['ha'+h],knuckle=hand.clone().addScaledVector(V3(1,0,0).applyQuaternion(A.hands[h].q),.072);
    const d=knuckle.sub(B.j.head),l=d.length();
    if(l>=.188)continue;
    hand.addScaledVector(d.normalize(),(.188-l)*k);
    const shoulder=j['sh'+h],elbow=j['el'+h];
    elbow.lerp(ik(shoulder,hand,SLEN.a1,SLEN.a2,elbow.clone().sub(shoulder)),k)
   }
  }
  // На широком игровом шлеме контакт приходится на переднюю плоскость забрала.
  // Не изменяем замах и обратный ход.
  const contact=span(f,42,44.5)*(1-span(f,46,49));
  if(contact>0){
   const j=A.j,glove=V3(1,0,0).applyQuaternion(A.hands.L.q);
   const aim=B.j.head.clone().addScaledVector(a.right,-.122).addScaledVector(Y,.091)
    .addScaledVector(a.forward,-.042).addScaledVector(glove,-.068);
   j.haL.lerp(aim,.83*contact);
   j.elL=ik(j.shL,j.haL,SLEN.a1,SLEN.a2,j.elL.clone().sub(j.shL))
  }
  FINDROP.pose(a,B,f);
  s.self=A.j;s.other=B.j;s.delta=delta;s.second=second;
  FINACT.pose(a,A,a.finished&&!a.victim?null:B)
 }
 function camera(a,dt){
  const s=a.motion;if(!s)return;
  // Тот, на ком проводят приём, видит ту же съёмку, но в конце камера остаётся
  // снаружи, а не переходит в глаза нападающего.
  const {f,m,n,u}=track(a.victim?{t:Math.min(a.t,1.8)}:a),p=s.self,b=s.other;
  const elapsed=f-a.entry*fps,enter=span(elapsed,0,a.targetDown?8:5),exit=span(a.t*fps,68,a.duration*fps);
  const view=cam.position.clone(),initial=cam.quaternion.clone(),normalFov=cam.fov;
  const world=key=>between(m.cam[key],n.cam[key],u).applyQuaternion(s.turn);
  const eye=world('eye').add(s.delta),at=world('at').add(s.second);
  const jump=span(f,13,22)*(1-span(f,27,34)),pin=span(f,26,36)*(1-span(f,54,60));
  // Разница размеров между исходной майкой и бойцом в полном снаряжении.
  at.lerp(p.chest.clone().lerp(b.chest,.46),.40*span(f,4,12)*(1-span(f,28,35)));
  at.y+=jump*.18;
  at.lerp(p.chest.clone().lerp(b.head,.5),.37*pin);
  eye.addScaledVector(eye.clone().sub(at),.115*jump+.08*pin);
  // Убираем однотактовый отскок фокусного расстояния у плеча на кадре 61.
  if(f>59&&f<63){
   const k=(f-59)/4;
   const pass=between(frames[59].cam.eye,frames[63].cam.eye,k).applyQuaternion(s.turn).add(s.delta);
   pass.y+=.32*Math.sin(k*Math.PI);
   eye.lerp(pass,Math.sin(k*Math.PI))
  }
  if(s.reverse){
   // Заранее выбираем свободную сторону для всего облёта, чтобы не было
   // внезапного перескока на другую сторону забора во время прыжка.
   const center=a.actor.p;
   for(const v of [eye,at])v.addScaledVector(a.right,-2*v.clone().sub(center).dot(a.right))
  }
  eye.lerp(view,1-enter);
  if(f>61){
   const k=span(f,61,65)*(1-span(f,65,68.5));
   eye.y+=.27*k;eye.addScaledVector(a.forward,.18*k+.065*span(f,65,68));
   at.addScaledVector(a.forward,.23*k+.091*span(f,65,68))
  }
  // Луч от площадки к объективу не даёт камере уйти за стену или дверь.
  const focus=p.chest.clone().lerp(b.chest,.5*(1-span(f,53,64)));
  const dir=eye.clone().sub(focus),dist=dir.length();
  if(dist>.01&&elapsed>1&&f<65){
   dir.divideScalar(dist);
   const available=Math.max(.10,clearance(focus,dir,dist+.19)-.19);
   s.clear=Math.min(available,(s.clear??available)+dt*9);
   if(s.clear<dist){
    eye.copy(focus).addScaledVector(dir,s.clear);
    at.lerp(focus,sm((dist-s.clear)/.7))
   }
  }else s.clear=null;
  const blend=enter*(1-exit);
  let fov=lerp(m.cam.fov,n.cam.fov,u)+jump*3+pin*2;
  if(s.clear&&s.clear<dist)fov=Math.min(89,2*Math.atan(Math.tan(fov*D2*.5)*dist/s.clear)/D2);
  if(cam.aspect<1.45)fov+=Math.min(20,(1.45-cam.aspect)*25);
  const lens=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,at,Y));
  cam.position.copy(eye).lerp(view,exit);
  cam.quaternion.copy(initial).slerp(lens,blend);
  cam.fov=lerp(normalFov,fov,blend);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  const h=cam.position.distanceTo(p.head);
  if(a.victim){FINACT.hideSelf(a,elapsed<2||cam.position.distanceTo(b.head)<.26);return}
  // Только локальный игрок переходит с мировой модели на руки.
  // У наблюдателя сетка бойца остаётся целиком.
  const hide=f>64.25||h<.23||elapsed<(a.targetDown?3.25:1.5);
  FINACT.hideSelf(a,hide?true:f<6&&h<.42?'head':false)
 }
 function end(a){
  FINACT.end(a);a.motion=null;
  if(!a.local||P.mode!=='walk')return;
  cam.position.copy(eyeP());cam.rotation.set(P.pitch,P.yaw,0,'YXZ');
  cam.fov=vfovOf(SET.fov);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  if(a.finished)W_.sw=1
 }
 return {roots,pose,camera,end,reverseView}
})();
