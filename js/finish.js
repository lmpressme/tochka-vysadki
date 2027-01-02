/* Парный приём. Хозяин определяет площадку и исход, остальные воспроизводят
   ту же траекторию по времени симуляции. Обычный удар остаётся в player.js. */
const FIN=(()=>{
 const duration=2.64,impact=7/3,windowV=.45,holdV=.40;
 const pairs=new Set(),held=new Map();
 let local=null,victim=null,armed=null,pending=null,seq=0,sinceV=9,want=0,tryT=0;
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
 // Небольшой уклон и бордюр допустимы: возвращаем среднюю высоту площадки.
 const SLOPE=.30;
 function free(p,f,r,len){
  let lo=1e9,hi=-1e9,sum=0,n=0;
  for(let i=0;i<=len/.2;i++){
   const x=p.x+f.x*i*.2,z=p.z+f.z*i*.2;
   for(const s of [-.23,0,.23]){
    const y=floorY(x+r.x*s,z+r.z*s,p.y+.55);
    lo=Math.min(lo,y);hi=Math.max(hi,y);sum+=y;n++;
    if(hi-lo>SLOPE*1.5||Math.abs(y-p.y)>.62)return null
   }
   for(const D of DOORS){
    if(D.broken||Math.abs(x-D.h.x)>1.5||Math.abs(z-D.h.z)>1.5||
       D.h.y>=p.y+1.8||D.h.y+2.1<=p.y)continue;
    const c=Math.cos(D.ang),s=Math.sin(D.ang),u=x-D.h.x,v=z-D.h.z;
    const t=clamp(u*c-v*s,0,1.08);
    if(Math.hypot(u-c*t,v+s*t)<PR_+.032)return null
   }
   for(const car of CARS){
    const a=x-car.p.x,b=z-car.p.z;
    if(Math.abs(a)>2.8||Math.abs(b)>2.8||Math.abs(p.y-car.p.y)>1.6)continue;
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
    if(Math.abs(c*a-s*b)<.88+PR_&&Math.abs(s*a+c*b)<2.1+PR_)return null
   }
  }
  const base=V3(p.x,hi+.025,p.z);
  if(hits(base,PR_,1.72)||bodySweep(base,PR_,1.72,len*f.x,0,len*f.z))return null;
  return sum/n
 }
 // Дорога бойца от места нажатия до начала приёма: без стен и без прыжка вниз.
 function reach(a,b){
  const q=a.clone();q.y=Math.max(a.y,b.y)+.06;
  return Math.hypot(a.x-b.x,a.z-b.z)<.02||!hits(q,PR_*.8,1.5)&&!bodySweep(q,PR_*.8,1.5,b.x-a.x,0,b.z-a.z)
 }
 const TURNS=[0,.3,-.3,.6,-.6,.95,-.95,1.35,-1.35,1.8,-1.8,2.3,-2.3,2.8,-2.8];
 function plan(who,e){
  if(G.done||!ready(who)||!prey(e)||!foe(who,e)||e.prot>0||locked(e)||locked(who))return null;
  const start=who.p.clone(),targetStart=e.p.clone(),f=targetStart.clone().sub(start);
  const dist=f.setY(0).length(),own=who===P,low=e.st==='down'||!!e.prone;
  if(dist<.05||dist>(own?3.1:3.7)||Math.abs(start.y-targetStart.y)>.6)return null;
  f.divideScalar(dist);
  if(dist>.8&&-Math.sin(who.yaw)*f.x-Math.cos(who.yaw)*f.z<(own?.25:0))return null;
  const eye=start.clone().add(V3(0,1.38,0)),chest=targetStart.clone().add(V3(0,low?.35:1.02,0));
  if(!los(eye,chest)||fenceDelay(eye,chest)>0)return null;
  const len=low?2.7:3.2,gap=clamp(dist,.9,2.3);
  // Сначала прямо перед собой и с отходом назад. Если мешает стена, ящик или
  // машина, разворачиваем пару вокруг противника, пока не найдётся место.
  for(const turnBy of TURNS){
   const c=Math.cos(turnBy),s=Math.sin(turnBy),g=V3(f.x*c-f.z*s,0,f.x*s+f.z*c),r=V3(-g.z,0,g.x);
   for(let i=0;i<=14&&i*.15+gap<=3.2;i++){
    const origin=targetStart.clone().addScaledVector(g,-(gap+i*.15));origin.y=start.y;
    if(Math.hypot(origin.x-start.x,origin.z-start.z)>2.6)continue;
    const y=free(origin,g,r,len);
    if(y===null)continue;
    origin.y=y;
    if(!reach(start,origin))continue;
    return {origin,start,targetStart,yaw:Math.atan2(-g.x,-g.z),startDist:dist}
   }
  }
  return null
 }
 // Кого берём на приём: ближе к направлению взгляда, по горизонтали. На лежачего
 // не нужно опускать прицел, достаточно стоять рядом и смотреть в его сторону.
 function seek(r=2.95){
  const o=eyeP(),fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let best=null,bk=0;
  for(const e of EN){
   if(!prey(e)||!foe(P,e)||e.prot>0||locked(e))continue;
   const dx=e.p.x-P.p.x,dz=e.p.z-P.p.z,d=Math.hypot(dx,dz);
   if(d>r||Math.abs(e.p.y-P.p.y)>.6)continue;
   const low=e.st==='down'||e.proneK>.5,dot=d<.05?1:(dx*fx+dz*fz)/d;
   if(dot<(d<1?.35:low?.55:.66))continue;
   const k=dot+(d<1.2?.15:0);
   if(k>bk&&los(o,low?e.j.pelvis:e.j.chest)){bk=k;best=e}
  }
  return best
 }
 function holdPlayer(){
  mdx=mdy=0;P.v.set(0,0,0);P.lunge=null;
  P.runOn=P.tacOn=P.sprint=false;P.run=P.tac=P.tacK=P.sp=0;resetAim();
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
    P.p.y=bodyFloor(P.p,PR_,P.p.y+.5);P.v.set(0,0,0);
    rig.visible=true
   }
  }
  if(a.victim){
   victim=null;mdx=mdy=0;
   $('hud').style.visibility='';
   if(P.mode==='walk'){P.p.y=bodyFloor(P.p,PR_,P.p.y+.5);P.v.set(0,0,0);P.gunOn=true;rig.visible=true}
  }
  if(notify&&NET.on&&NET.host)netEv('finStop',{seed:G.seed,id:a.id})
 }
 function interrupt(e){
  const a=held.get(e);
  if(a)end(a,true)
 }
 function cancelArm(){
  armed=null;want=0;W_.knife=0;W_.mh=1;P.lunge=null
 }
 function reset(){
  for(const a of pairs)end(a);
  if(armed)cancelArm();
  pending=null;want=0;sinceV=9
 }
 function pack(a){
  return {id:a.id,req:a.req,i:a.i,by:a.by,start:a.start.toArray(),origin:a.origin.toArray(),
   targetStart:a.targetStart.toArray(),yaw:a.yaw,actorYaw:a.actorYaw,targetYaw:a.targetYaw,
   targetDown:a.targetDown,reverse:a.reverse,t:+a.t.toFixed(3),seed:G.seed}
 }
 // Гость нажал V по своей картинке, а у хозяина оба уже чуть сдвинулись. Площадку проверяем
 // по тому, что видел гость, а начинаем с настоящих мест: сближение сгладит разницу.
 function planFor(who,e,c){
  if(!e||!who)return null;
  if(!c?.s||!c.e||!c.s.concat(c.e).every(Number.isFinite))return plan(who,e);
  const a=V3(...c.s),b=V3(...c.e);
  if(a.distanceTo(who.p)>3||b.distanceTo(e.p)>3)return plan(who,e);
  const A=who.p.clone(),B=e.p.clone(),y=who.yaw;
  who.p.copy(a);e.p.copy(b);if(Number.isFinite(c.y))who.yaw=c.y;
  const path=plan(who,e);
  who.p.copy(A);e.p.copy(B);who.yaw=y;
  if(path){path.start=A;path.targetStart=B;path.startDist=d2(A,B)}
  return path||plan(who,e)
 }
 function accept(who,e,req,claim){
  const path=claim?planFor(who,e,claim):plan(who,e);
  if(!path)return false;
  const a=begin(who,e,{...path,req,by:idOf(who),i:idOf(e),id:++seq,
   actorYaw:who.yaw,targetYaw:e.yaw});
  if(NET.on)netEv('finStart',pack(a));
  return true
 }
 /* Двойное V. Первое нажатие сразу начинает обычный удар. Если рядом враг,
    касание ждёт второго нажатия не дольше holdV. При 0.28 с враг успевал умереть
    от первого удара, если между нажатиями проходило чуть больше. Второе нажатие принимаем до windowV в любой момент
    удара, даже если первое не застало цель или уже попало. После него ещё
    четверть секунды ищем момент: цель могла отойти, а игрок сближается. */
 function attempt(e){
  if(!e)return false;
  if(NET.auth())return accept(P,e,0);
  if(!plan(P,e))return false;
  pending={req:++seq,until:G.t+1.8,e,id:e.id};
  holdPlayer();
  NET.to(NET.hid,['e','finTry',{seed:G.seed,req:pending.req,i:e.id,s:rv3(P.p),e:rv3(e.p),y:+P.yaw.toFixed(3)}]);
  return true
 }
 function input(dt){
  if(busy())return true;
  sinceV+=dt;want-=dt;tryT-=dt;
  if(armed&&(G.done||P.mode!=='walk')){
   // Игрок мог погибнуть во время первого замаха. Не наносим отложенный
   // одиночный удар из режима наблюдения или уже после возрождения.
   cancelArm();
   return true
  }
  if(G.state!=='play'||G.done||P.mode!=='walk'||P.plate||W_.gren>0){
   armed=null;want=0;return false
  }
  if(E.KeyV){
   const twice=E.KeyV>1;
   if(sinceV<=windowV){
    sinceV=9;want=.40;tryT=0;
    // второе нажатие не начинает новый обычный удар поверх первого
    if(seek(3.5))E.KeyV=0
   }else{
    sinceV=0;want=0;
    if(!armed&&W_.knife<=0&&!W_.next&&ready(P)){
     const e=seek(3.5);
     if(e){armed={e,id:e.id,age:0};strike(true);E.KeyV=0;if(!twice)return true}
    }
    // оба нажатия уместились в один подвисший кадр: сразу ищем момент для приёма
    if(twice){sinceV=9;want=.40;tryT=0;if(seek(3.5))E.KeyV=0}
   }
  }
  if(want>0){
   if(tryT<=0&&ready(P)){
    tryT=.045;
    const a=armed,old=a&&a.e.id===a.id&&prey(a.e)&&a.e.p.distanceTo(P.p)<3.1?a.e:null;
    const e=old||seek(3.1);
    if(e&&attempt(e)){armed=null;want=0;return true}
   }
   if(armed){W_.knife=Math.max(MEL-.148,W_.knife-dt*.58);return true}
   return false
  }
  if(!armed)return false;
  armed.age+=dt;
  // лежачему одиночный удар смертелен, поэтому его держим до конца окна
  if(armed.age>(armed.e.st==='down'?windowV-.02:holdV)){armed=null;return false}
  W_.knife=Math.max(MEL-.148,W_.knife-dt*.58);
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
   if(k==='finTry'&&!accept(q.e,actor(d.i),d.req,d))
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
