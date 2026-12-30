/* Королевская битва. Бот знает места кейсов, как на тактической карте.
   За свободным стволом он идёт, только когда действительно его видит. */
const botSearch=(()=>{
 const reach=1.45;
 const safe=(p,d)=>!inGas(p)&&(!(ZN.mv||ZN.left<3+d/4)||Math.hypot(p.x-ZN.nx,p.z-ZN.nz)<=ZN.nr);
 const usable=l=>l.t==='smg'&&l.n>0&&primaryIds.includes(l.id);
 function clearLine(from,to){
  const eye=V3(from.x,from.y+1.14,from.z),end=V3(to.x,to.y+.035,to.z);
  const delta=end.sub(eye);
  // Через проволочную сетку можно стрелять, протянуть руку сквозь неё нельзя.
  if(sightFence.some(f=>rayBox(eye,delta,f.netA,f.netB,1)||rayBox(eye,delta,f.bottom,f.top,1)||rayBox(eye,delta,f.railA,f.railB,1)))return false;
  // Обычный луч видимости игнорирует стекло. Для подбора оно преграда.
  const length=delta.length();
  return length>.01&&!ray(eye,delta.multiplyScalar(1/length),length)
 }
 function release(e,s,retry=0){
  if(retry&&s.target)s.skip.set(s.target,G.t+retry);
  s.target=null;s.hold=0;s.opened=null;s.scan=0;
  e.path=null;e.goalT=0
 }
 function reserve(e,s,target){
  s.target=target;s.hold=0;s.opened=null;
  s.end=G.t+5+d2(e.p,target.p)*.61;
  s.last=e.p.clone();s.progress=G.t;
  // Подходим к крышке спереди, чтобы встать там, куда выкатится оружие.
  s.spot=target.p;
  if(target.q){
   const front=target.p.clone().addScaledVector(target.f,.68);
   if(freeAt(front.x,front.z)&&clearLine(front,target.p))s.spot=front
  }
  e.path=null
 }
 function pickTarget(e,s){
  // Один план на бойца, без блокировки предмета для игрока. Убитый или
  // отвлечённый боец сразу освобождает направление для остальных.
  const taken=t=>EN.some(other=>other!==e&&other.on&&!other.net&&other.st==='hunt'&&
    other.primary==='pistol'&&other.forage?.target===t);
  let best=null,score=s.target?d2(e.p,s.target.p):62;
  const consider=(item,gun)=>{
   if(s.skip.get(item)>G.t||item===s.target)return;
   const d=d2(e.p,item.p),cost=gun?d*.64:d+1.8;
   if(cost>=score||!safe(item.p,d)||taken(item))return;
   if(gun&&(d>15||!clearLine(e.p,item.p)))return;
   best=item;score=cost
  };
  for(const l of LOOT)if(usable(l)&&l.t0>=.4)consider(l,true);
  if(!s.target)for(const b of BOX)if(!b.o)consider(b,false);
  if(best)reserve(e,s,best)
 }
 return function botSearch(e,dt,dist,rush){
  if(MD!==MODES.br||e.net||e.primary!=='pistol'||e.st!=='hunt'||G.done||!NET.auth())return null;
  if(e.stT<.4)return null;
  const s=e.forage||(e.forage={target:null,opened:null,skip:new WeakMap(),scan:0,move:V3()});
  if(rush||e.stun>0||e.flinch>.25||e.vis&&dist<18||!e.vis&&e.lost<.8&&e.lp&&d2(e.p,e.lp)<12){
   if(s.target)release(e,s);
   return null
  }
  const stop=point=>({move:s.move.set(0,0,0),speed:0,low:1,yaw:Math.atan2(e.p.x-point.x,e.p.z-point.z)});
  // После открытия ждём реальный предмет из анимации. Даже в этот момент
  // игрок может первым нажать F. Исчезнувший ствол бот не получит.
  if(s.opened!==null&&s.target){
   const gun=LOOT.find(l=>l.openedByBot===e.id&&usable(l)&&d2(s.target.p,l.p)<3);
   if(gun)reserve(e,s,gun);
   else if(G.t-s.opened<.85)return stop(s.target.p);
   else release(e,s)
  }
  if(s.target){
   const t=s.target;
   if(t.q?t.o:!LOOT.includes(t)||!usable(t))release(e,s);
   else if(!safe(t.p,d2(e.p,t.p))||G.t>s.end)release(e,s,7)
  }
  if(G.t>=s.scan){
   s.scan=G.t+rand(.40,.68);
   if(!s.target||s.target.q&&d2(e.p,s.target.p)>2)pickTarget(e,s)
  }
  const t=s.target;
  if(!t)return null;
  const d=d2(e.p,t.p);
  if(d<reach&&Math.abs(e.p.y-t.p.y)<1.2&&clearLine(e.p,t.p)){
   const wait=stop(t.p);
   const angle=wait.yaw-e.yaw;
   if(d<.2||Math.cos(angle)>.65)s.hold+=dt;
   if(t.q){
    if(s.hold>.46){
     if(openBotCase(e,t))s.opened=G.t;
     else release(e,s,.8)
    }
   }else if(s.hold>.26&&t.t0>=(t.openedByBot ? .55 : 2.3)){
    if(equipBotLoot(e,t)){release(e,s);e.forage=null}
    else release(e,s,.8)
   }
   return wait
  }
  s.hold=0;
  if(d2(s.last,e.p)>.6){s.last.copy(e.p);s.progress=G.t}
  if(G.t-s.progress>1.65){release(e,s,7);return null}
  // Используем общий бюджет поиска A*, сглаживание поворотов и открытие дверей.
  // На узких дверях нельзя срезать поворот за полметра до проёма.
  const move=steer(e,s.spot.x,s.spot.z,dt,Math.max(.105,dt*2.55));
  if(!move)return stop(t.p);
  return {move,speed:d<2.4?2.45:4.9,low:0,yaw:Math.atan2(-move.x,-move.z)}
 }
})();
