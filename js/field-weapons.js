/* Оружие в королевской битве. Кейсы открывает хозяин комнаты,
   он же решает, кто первым взял конкретный ствол. Остальной лут
   (деньги, пластины и патроны) по-прежнему персональный. */
let nextFieldId=0;
function resetField(){
 nextFieldId=0;
 for(const q of NET.list()){q.exchange=null;q.boxIndex=0}
}
const gunIdOk=id=>id==='pistol'||primaryIds.includes(id);
const fieldGun=uid=>LOOT.find(l=>l.t==='smg'&&l.uid===uid);
function packField(l){
 return {uid:l.uid,id:l.id,n:l.n,p:rv3(l.p),v:rv3(l.v),r:l.r,t:l.t0,
  opt:l.opt,wait:Math.max(0,(l.ready||0)-G.t),bot:l.openedByBot}
}
function addField(l){
 l.uid=++nextFieldId;
 if(NET.on)netEv('placed',packField(l));
 return l
}
function receiveField(d){
 if(!gunIdOk(d.id)||fieldGun(d.uid))return;
 const l=loot('smg',V3(...d.p),d.n,null,d.id);
 Object.assign(l,{uid:d.uid,r:d.r,t0:d.t,opt:d.opt,ready:G.t+d.wait,openedByBot:d.bot});
 l.v.set(...d.v);nextFieldId=Math.max(nextFieldId,l.uid)
}
function removeField(l){
 const i=LOOT.indexOf(l);
 if(i>=0){scene.remove(l.m);LOOT.splice(i,1)}
}
function fieldSnapshot(){
 return MD.loot?LOOT.filter(l=>l.t==='smg'&&l.uid).map(packField):[]
}
function dropSwapped(slot,l){
 const item=loot('smg',l.p.clone().add(V3(0,.11,0)),slot.n,null,slot.id);
 item.opt=slot.opt;item.ready=slot.ready;item.v.set(0,.66,0);item.r=l.r+.13;
 addField(item)
}
function returnSlot(slot,l){
 if(NET.auth())dropSwapped(slot,l);
 else NET.to(NET.hid,['e','exchange',{uid:l.uid,id:slot.id,n:slot.n,opt:slot.opt,wait:Math.max(0,(slot.ready||0)-G.t)}])
}
function openBotCase(e,b){
 if(!NET.auth()||MD!==MODES.br||e.net||e.st!=='hunt'||e.primary!=='pistol'||b.o||!BOX.includes(b))return false;
 const eye=V3(e.p.x,e.p.y+lerp(1.57,1.01,e.crouch||0),e.p.z);
 if(eye.distanceTo(b.p)>3||!los(eye,b.p))return false;
 // Счётчик первого кейса и выбор оружия у каждого игрока свои.
 const i=BOX.indexOf(b),draw=rng(G.seed+113*i+e.id);
 const gun=primaryIds[Math.floor(draw()*primaryIds.length)];
 b.openedByBot=e.id;
 openBox(b,true,gun);
 netEv('box',{i,gun,bot:e.id});
 return true
}
function equipBotLoot(e,l){
 if(!NET.auth()||MD!==MODES.br||e.net||e.st!=='hunt'||e.primary!=='pistol'||!LOOT.includes(l)
    ||l.t!=='smg'||!primaryIds.includes(l.id)||l.n<=0||l.t0<(l.openedByBot ? .55 : 2.3))return false;
 const eye=V3(e.p.x,e.p.y+lerp(1.57,1.01,e.crouch||0),e.p.z);
 if(eye.distanceTo(l.p)>2.9||!los(eye,l.p.clone().add(V3(0,.035,0))))return false;
 removeField(l);
 e.sidearm=e.rounds;e.rounds=l.n;e.reloadLeft=0;e.aimK=0;
 e.cd=Math.max(.32,(l.ready||0)-G.t);e.pause=.28;e.burst=0;
 setEnemyGun(e,l.id);
 play('pick_gun',{pos:e.p,v:.65,max:20});
 netEv('claimed',{uid:l.uid,bot:e.id,gun:l.id});
 return true
}
// Запросы от игроков приходят только хозяину. Для сетевой задержки
// небольшой допуск к дистанции, сама команда F всегда требует видимости.
function fieldEvent(q,k,d){
 if(!MD.loot)return;
 if(NET.host){
  if(k==='wantBox'){
   const b=BOX[d.i];
   if(!b||b.o||!q.e||q.e.st!=='hunt'||q.e.p.distanceTo(b.p)>4||!primaryIds.includes(d.first))return;
   const n=q.boxIndex||0;
   const gun=n<primaryIds.length||b.items.includes('smg')?primaryIds[(primaryIds.indexOf(d.first)+n)%primaryIds.length]:null;
   q.boxIndex=n+1;openBox(b,true,gun);netEv('box',{i:d.i,gun,owner:q.id})
  }else if(k==='wantGun'){
   const l=fieldGun(d.uid);
   if(!l||!q.e||q.e.st!=='hunt'||q.e.p.distanceTo(l.p)>4||l.t0<.3)return;
   q.exchange={uid:l.uid,p:l.p.clone(),r:l.r};
   removeField(l);netEv('claimed',{uid:l.uid,owner:q.id})
  }else if(k==='exchange'){
   const at=q.exchange;
   if(!at||at.uid!==d.uid||!gunIdOk(d.id))return;
   q.exchange=null;
   dropSwapped({id:d.id,n:clamp(d.n|0,0,firearm(d.id).mag+1),
    opt:Object.hasOwn(OPTS,d.opt)?d.opt:null,ready:G.t+clamp(+d.wait||0,0,4)},at)
  }
  return
 }
 if(q.id!==NET.hid)return;
 if(k==='placed')receiveField(d);
 if(k==='box'){
  const b=BOX[d.i];if(!b||b.o)return;
  b.openedByBot=d.bot;openBox(b,true,d.gun);
  if(d.owner===NET.id){G.boxCount++;xp(240,'LOOTED')}
 }
 if(k==='claimed'){
  const l=fieldGun(d.uid);
  if(d.bot){
   const e=actor(d.bot);
   if(e&&!e.net&&primaryIds.includes(d.gun)){
    setEnemyGun(e,d.gun);play('pick_gun',{pos:e.p,v:.65,max:20})
   }
  }
  if(!l)return;
  if(d.owner===NET.id){
   if(P.mode==='walk'&&!W_.next&&W_.gren<=0&&W_.knife<=0){takePrimary(l,true);return}
   // Между нажатием и подтверждением игрок мог погибнуть.
   returnSlot(l,l)
  }
  removeField(l)
 }
}
