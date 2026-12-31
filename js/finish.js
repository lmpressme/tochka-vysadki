/* Парный приём. Хозяин определяет площадку и исход, остальные воспроизводят
   ту же траекторию по времени симуляции. Обычный удар остаётся в player.js. */
const FIN=(()=>{
 const duration=2.64,impact=7/3,windowV=.28;
 const pairs=new Set(),held=new Map();
 let local=null,victim=null,armed=null,pending=null,seq=0;
 const active=()=>!!(local||victim);
 const stowed=()=>!!local&&!local.finished||!!victim;
 const locked=e=>held.has(e);
 const busy=()=>!!(local||pending||victim&&!victim.finished);
 const bot=e=>e&&e!==P&&e.on&&e.bot&&!e.net&&!e.car&&(e.st==='hunt'||e.st==='down');
 // Приём проходит и на живом игроке. Свою гибель, как и от пули, засчитывает
 // сам игрок: остальные ждут от него события 'pd' на последнем кадре удара.
 const human=e=>e===P?P.mode==='walk'&&P.ground&&!P.car&&!HK.st:
  !!e?.on&&!!e.net&&!e.car&&(e.st==='hunt'||e.st==='down');
 const prey=e=>bot(e)||human(e);
 const idOf=e=>e===P?NET.id:e.id;
 const ready=e=>e===P?P.mode==='walk'&&P.ground&&!P.car&&!P.slide&&!P.prone&&!HK.st:
  e?.on&&e.net&&e.st==='hunt'&&!e.car&&!e.prone&&!e.sliding;
 const turn=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;

 // Проверяем опору по всей длине вплоть до места падения головы, обе стороны
 // крыши, а также настоящие повёрнутые створки и стоящие поперёк машины.
 function free(p,f,r){
  const base=p.clone();base.y+=.025;
  if(hits(base,PR_,1.76)||bodySweep(base,PR_,1.76,3.2*f.x,0,3.2*f.z))return false;
  for(let i=0;i<=16;i++){
   const x=p.x+f.x*i*.2,z=p.z+f.z*i*.2;
   for(const s of [-.23,0,.23]){
    const y=floorY(x+r.x*s,z+r.z*s,p.y+.18);
    if(Math.abs(y-p.y)>.16)return false
   }
   for(const D of DOORS){
    if(D.broken||Math.abs(x-D.h.x)>1.5||Math.abs(z-D.h.z)>1.5||
       D.h.y>=p.y+1.8||D.h.y+2.1<=p.y)continue;
    const c=Math.cos(D.ang),s=Math.sin(D.ang),u=x-D.h.x,v=z-D.h.z;
    const t=clamp(u*c-v*s,0,1.08);
    if(Math.hypot(u-c*t,v+s*t)<PR_+.032)return false
   }
   for(const car of CARS){
    const a=x-car.p.x,b=z-car.p.z;
    if(Math.abs(a)>2.8||Math.abs(b)>2.8||Math.abs(p.y-car.p.y)>1.6)continue;
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
    if(Math.abs(c*a-s*b)<.88+PR_&&Math.abs(s*a+c*b)<2.1+PR_)return false
   }
  }
  return true
 }
 function plan(who,e){
  if(G.done||!ready(who)||!prey(e)||!foe(who,e)||e.prot>0||locked(e)||locked(who))return null;
  const start=who.p.clone(),targetStart=e.p.clone(),f=targetStart.clone().sub(start);
  const dist=f.setY(0).length();
  if(dist<.12||dist>(who===P?2.6:2.95)||Math.abs(start.y-targetStart.y)>.28)return null;
  f.divideScalar(dist);
  if(-Math.sin(who.yaw)*f.x-Math.cos(who.yaw)*f.z<.43)return null;
  const eye=start.clone().add(V3(0,1.38,0)),chest=targetStart.clone().add(V3(0,1.02,0));
  if(!los(eye,chest)||fenceDelay(eye,chest)>0)return null;
  const r=V3(-f.z,0,f.x);
  // Если за противником стена, подаём назад обоих, не телепортируя
  // никого через преграду. Исходный отрезок между ними тоже должен войти.
  for(let i=0;i<=14&&i*.15+dist<=3.2;i++){
   const origin=start.clone().addScaledVector(f,-i*.15);
   if(free(origin,f,r))return {origin,start,targetStart,yaw:Math.atan2(-f.x,-f.z),startDist:dist}
  }
  return null
 }
 function holdPlayer(){
  mdx=mdy=0;P.v.set(0,0,0);P.lunge=null;
  P.runOn=P.tacOn=P.sprint=false;P.run=P.tac=P.tacK=P.sp=P.ads=0;
  W_.knife=W_.rel=W_.pulse=W_.bash=0;W_.mh=1
 }
 // Оружие игрока вылетает из рук так же, как у бота.
 function disarm(){
  keepMagazine();
  const slot=W_.slots[W_.activeSlot];
  P.gunOn=!!slot&&W_.cur!=='knife';
  P.primary=slot?.id;P.rounds=slot?.n
 }
 function begin(actor,target,d){
  const {yaw}=d;
  const a={...d,actor,target,duration,local:actor===P,victim:target===P,human:!target.bot||!!target.net,finished:false,t:d.t||0,
   forward:V3(-Math.sin(yaw),0,-Math.cos(yaw)),right:V3(Math.cos(yaw),0,-Math.sin(yaw)),
   targetDown:d.targetDown??(target.st==='down'||(target===P||!!target.net)&&!!target.prone),last:G.t,network:NET.on};
  if(a.victim)disarm();
  a.targetGun=target.gunOn;
  a.reverse=d.reverse??FINM.reverseView(a);
  a.entry=a.targetDown?26/30:0;
  a.t=Math.max(a.t,a.entry);
  pairs.add(a);held.set(target,a);held.set(actor,a);
  if(a.local){
   local=a;armed=pending=null;holdPlayer();cancelStanceInput();
   P.rvq=null;P.cr=false;P.h=1.8;P.eye=1.66;P.step=0;
   $('hud').style.visibility='hidden'
  }else{actor.spd=0;actor.mv=null;actor.g.visible=true}
  if(a.victim){
   victim=a;armed=pending=null;W_.next=null;
   holdPlayer();resetStance();stopPlate();
   P.rvq=null;P.cr=false;P.slide=0;P.h=1.8;P.step=0;
   $('hud').style.visibility='hidden';
   return a
  }
  target.g.visible=true;target.mv=target.kb=target.forage=null;
  target.burst=target.spd=target.ac=target.kick=0;target.path=null;
  return a
 }
 function end(a,notify=false){
  if(!pairs.delete(a))return;
  held.delete(a.actor);
  if(held.get(a.target)===a)held.delete(a.target);
  FINSND.end(a);FINDROP.end(a);FINM.end(a);
  for(const e of [a.actor,a.target]){
   if(e===P||!e.on||e.st==='dead'||e.id!==(e===a.actor?a.by:a.i))continue;
   e.gunOn=e===a.target?a.targetGun:!e.car;e.gun.visible=e.gunOn;e.buf=null;
   e.fr=e.ac=e.losT=0;e.goalT=0
  }
  if(a.local){
   local=null;mdx=mdy=0;P.lunge=null;
   $('hud').style.visibility='';
   if(P.mode==='walk'){
    P.p.y=floorY(P.p.x,P.p.z,P.p.y+.23);P.v.set(0,0,0);
    rig.visible=true
   }
  }
  if(a.victim){
   victim=null;mdx=mdy=0;
   $('hud').style.visibility='';
   if(P.mode==='walk'){P.p.y=floorY(P.p.x,P.p.z,P.p.y+.23);P.v.set(0,0,0);P.gunOn=true;rig.visible=true}
  }
  if(notify&&NET.on&&NET.host)netEv('finStop',{seed:G.seed,id:a.id})
 }
 function interrupt(e){
  const a=held.get(e);
  if(a)end(a,true)
 }
 function cancelArm(){
  armed=null;W_.knife=0;W_.mh=1;P.lunge=null
 }
 function reset(){
  for(const a of pairs)end(a);
  if(armed)cancelArm();
  pending=null
 }
 function pack(a){
  return {id:a.id,req:a.req,i:a.i,by:a.by,start:a.start.toArray(),origin:a.origin.toArray(),
   targetStart:a.targetStart.toArray(),yaw:a.yaw,actorYaw:a.actorYaw,targetYaw:a.targetYaw,
   targetDown:a.targetDown,reverse:a.reverse,t:+a.t.toFixed(3),seed:G.seed}
 }
 function accept(who,e,req){
  const path=plan(who,e);
  if(!path)return false;
  const a=begin(who,e,{...path,req,by:idOf(who),i:idOf(e),id:++seq,
   actorYaw:who.yaw,targetYaw:e.yaw});
  if(NET.on)netEv('finStart',pack(a));
  return true
 }
 // Первый взмах виден сразу. Пока возможно второе нажатие, не вызываем
 // melee(): иначе первый удар уже нанесёт урон на 153-й миллисекунде.
 function input(dt){
  if(busy())return true;
  if(!armed&&!E.KeyV)return false;
  if(armed&&(G.done||P.mode!=='walk')){
   // Игрок мог погибнуть во время первого замаха. Не наносим отложенный
   // одиночный удар из режима наблюдения или уже после возрождения.
   cancelArm();
   return true
  }
  if(G.state!=='play'||G.done||!ready(P)||P.plate||W_.gren||W_.next){
   armed=null;return false
  }
  if(!armed){
   if(W_.knife>0)return false;
   const e=meleeTgt(2.55)?.e;
   if(!prey(e)||e.prot>0||locked(e))return false;
   armed={e,id:e.id,age:0};
   strike(true);return true
  }
  armed.age+=dt;
  if(armed.age>windowV){armed=null;return false}
  if(!E.KeyV){
   W_.knife=Math.max(MEL-.148,W_.knife-dt*.58);
   return true
  }
  const {e,id}=armed;armed=null;
  if(e.id!==id||!prey(e)||meleeTgt(2.6)?.e!==e)return false;
  if(NET.auth()){
   if(!accept(P,e,0))return false
  }else{
   pending={req:++seq,until:G.t+1,e,id};
   holdPlayer();
   NET.to(NET.hid,['e','finTry',{seed:G.seed,req:pending.req,i:e.id}])
  }
  return true
 }
 // Отказ хоста возвращает первый замах на фазу до контакта. Урон и
 // дистанцию проверит стандартный melee(), без повторного strike().
 function denied(req){
  if(!pending||pending.req!==req)return;
  const {e,id}=pending;pending=null;
  if(!G.done&&ready(P)&&prey(e)&&e.id===id&&meleeTgt(2.55)?.e===e){
   W_.knife=MEL-.148;W_.mh=0
  }
 }
 function move(a){
  const [advance,fall]=FINM.roots(a),k=sm((a.t-a.entry)/(a.targetDown?.28:.34));
  const {actor,target,forward,origin}=a;
  actor.p.copy(origin).addScaledVector(forward,advance).lerp(a.start,1-k);
  actor.yaw=turn(a.actorYaw,a.yaw,k);
  if(!a.finished){
   target.p.copy(origin).addScaledVector(forward,fall).lerp(a.targetStart,1-k);
   target.yaw=turn(a.targetYaw,a.yaw+Math.PI,k)
  }
  FINM.pose(a);FINSND.step(a)
 }
 function release(a){
  a.finished=true;held.delete(a.target);
  if(a.local){W_.sw=0;W_.fireT=Math.max(.3,W_.fireT)}
  // Приём оставляет предмет там, где он приземлился. Без предмета
  // оставляем обычный dropGun() для остальных причин смерти.
  a.target.gunOn=a.targetGun&&!FINDROP.commit(a);a.target.ac=0
 }
 function tick(dt){
  if(pending&&(G.t>=pending.until||!NET.on||P.mode!=='walk'))pending=null;
  if(armed&&P.mode!=='walk')cancelArm();
  for(const a of pairs){
   const {actor:u,target:v}=a;
   if(a.network!==NET.on||!ready(u)||(!a.local&&u.id!==a.by)||
      (!a.finished&&(!prey(v)||idOf(v)!==a.i||G.done))||
      (!a.finished&&!NET.auth()&&G.t-a.last>1.25)){
    end(a,true);continue
   }
   if(a.local||a.victim&&!a.finished)holdPlayer();
   a.t=Math.min(a.t+dt,a.finished?duration:impact);
   if(!a.finished&&impact-a.t<1e-7)a.t=impact;
   if(a.local&&a.finished)W_.sw=sm((a.t-impact)/(duration-impact));
   move(a);
   if(!a.finished&&a.t>=impact){
    if(a.victim){release(a);playerDown(u,'knife')}
    else if(!a.human){if(NET.auth()){release(a);kill(v,'knife',v.j.chest.clone(),V3(),u)}}
    else if((a.wait=(a.wait||0)+dt)>1.5&&NET.auth()){end(a,true);continue}
   }
   if(a.t>=duration)end(a)
  }
 }
 function camera(dt){
  const a=local||victim;if(!a)return;
  rig.visible=!!local&&a.finished;LEG.mesh.visible=false;
  FINM.camera(a,dt)
 }
 // Событие запускается сразу, а повтор в снимках ботов восстанавливает
 // фазу при позднем появлении модели или подключении нового наблюдателя.
 function packet(m){
  if(pairs.size)m.push(Array.from(pairs).filter(a=>!a.finished).map(pack));
  return m
 }
 function receive(d){
  if(!d||NET.host||d.seed!==G.seed||G.done)return;
  const who=actor(d.by),target=actor(d.i);
  if(!who||!target||who===target)return;
  if(target===P&&(!prey(P)||P.prot>0)){
   NET.to(NET.hid,['e','finCancel',{seed:G.seed,id:d.id}]);return
  }
  if(!prey(target))return;
  const prev=held.get(target);
  if(prev){
   if(prev.id===d.id){prev.last=G.t;prev.t=Math.max(prev.t,Math.min(d.t,impact))}
   return
  }
  if(locked(who)||(who!==P&&!who.net))return;
  if(who===P&&(!pending||pending.req!==d.req||!ready(P))){
   NET.to(NET.hid,['e','finCancel',{seed:G.seed,id:d.id}]);return
  }
  const start=V3(...d.start),targetStart=V3(...d.targetStart);
  begin(who,target,{...d,origin:V3(...d.origin),start,targetStart,startDist:d2(start,targetStart)})
 }
 function event(q,k,d){
  if(!d||d.seed!==G.seed)return;
  if(NET.host){
   if(k==='finTry'&&!accept(q.e,actor(d.i),d.req))
    NET.to(q.id,['e','finNo',{seed:G.seed,req:d.req}]);
   if(k==='finCancel'&&held.get(q.e)?.id===d.id)interrupt(q.e);
   return
  }
  if(q.id!==NET.hid)return;
  if(k==='finNo')denied(d.req);
  if(k==='finStart')receive(d);
  if(k==='finStop')for(const a of pairs)if(a.id===d.id)end(a)
 }
 function killed(e,d){
  const a=held.get(e);
  if(a&&a.target===e&&d.by===a.by&&d.k==='knife'){
   a.t=impact;move(a);release(a)
  }
 }
 return {active,stowed,busy,locked,input,tick,camera,interrupt,reset,event,packet,receive,killed}
})();
