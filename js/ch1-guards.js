// Гостиница. Оба охранника существуют только в сюжетной сцене, без EN и ботов BR.
// Хозяин комнаты проверяет видимость обоих игроков, попадания и момент отхода.
function hotelGuards(scene,hotel,blocks,view){
 const root=new T.Group();root.name='Охрана «Высоты»';scene.add(root);root.visible=false;
 const {sin,cos,atan2,abs,min,max}=Math;
 const origin=(i)=>V3(1200+(i?1.1:-1.1),0,-1000+(i?-2.1:-2.4));
 const guards=[0,1].map(i=>{
  const s=mkSoldierMesh(false),m=s.mesh,gun=new T.Group(),primary=i?'mp5':'m4';
  m.userData.stage=true;
  // Маски одинаковые, разрез глаз, одежда и оружие разные.
  kitOn(m,'swat',0,'none');setOperatorLens(m,'smoke');
  dressFace(s,'maxim','olive','none',i?'squint':'guard');fitCover(s,'swat',true);
  fitHair(s,'maxim',true,'olive');fitLobbyVest(s,'swat');
  m.material.color.multiplyScalar(i?.74:.92);
  gun.add(mkWorldGun(primary));
  const group=new T.Group();group.add(m,gun);root.add(group);
  const j={};for(const k of JN)j[k]=V3();
  // Выход по ковру, между опорами навеса, затем вокруг фургона. Бойцы
  // пропадают только за непрозрачным кузовом, а не в открытых дверях.
  const escape=new T.CatmullRomCurve3([origin(i),...[[.78,4],[.78,10],[.82,12.65],
   [1.25,13.85],[2.57,14.44],[3.56,15.29],[3.62,17.71],[3.21,18.74],[1.28,19.46]]
   .map(([x,z])=>V3(1200+(i?x:-x),0,z-1000))]);
  return {i,j,B:s.B,eyes:m.getObjectByName('Eyes'),group,gun,primary,p:origin(i),escape,length:escape.getLength(),ph:0,yaw:Math.PI,kick:0,flinch:0,
   st:'hunt',spd:0,crouch:0,aimK:0,aimP:0,look:V3(),cool:.9+i*.36,shots:0}
 });
 const fx=new Fx(80,root);
 const wall=new T.Box3(),line=new T.Ray(),pt=V3();
 // Одни и те же стены прерывают взгляд и полёт пули, в том числе поперёк лестницы.
 function stop(o,d,dist){
  line.set(o,d);
  for(const b of blocks){
   if(b.disabled||abs(b.x-1200)>24||abs(b.n-1000)>24)continue;
   wall.min.set(b.x-b.w,b.b,-b.n-b.d);wall.max.set(b.x+b.w,b.b+b.h,-b.n+b.d);
   if(line.intersectBox(wall,pt))dist=min(dist,o.distanceTo(pt))
  }
  if(d.y<-.001)dist=min(dist,-o.y/d.y);
  return dist
 }
 function visible(a,b){
  const d=b.clone().sub(a),l=d.length();
  return l<.01||stop(a,d.divideScalar(l),l)>=l-.012
 }
 const display=document.createElement('div');display.hidden=true;
 display.style.cssText='position:absolute;inset:0;pointer-events:none';
 display.innerHTML='<div style="position:absolute;inset:0;background:radial-gradient(ellipse,transparent 43%,#a31c10bb);opacity:0"></div>'+
 '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:4px;height:4px;border-radius:50%;background:white;box-shadow:0 0 4px #111"></div>'+
 '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font:26px system-ui;color:#fff3d9;text-shadow:0 1px 4px #000;opacity:0">×</div>'+
 '<div style="position:absolute;right:4vw;bottom:11vh;font:500 18px system-ui;color:#fff;text-shadow:0 1px 4px #000;background:linear-gradient(90deg,transparent,#080d13b8);padding:6px 12px 6px 25px"></div>';
 $('story').append(display);
 const [red,dot,cross,ammo]=display.children;
 const fight='S05.fight',silent='S05.pass';
 let phase='',since=0,spotted=0,hits=0,lastSync=0,retreat=null,hitFlash=0,hurtFlash=0;
 let saved=null;
 function equip(){
  saved={gun:{...GUNS.smg},w:{...W_},player:{},light:R.toneMappingExposure,
   sun:vsun.intensity,visible:rig.visible,leg:LEG.mesh.visible,look:primaryLook};
  for(const k of ['opt','opts','lent','standardOpt','sniperOpt','hasSmg','ads','inn','amb','lit','tLit','tAmb'])saved.player[k]=P[k];
  W_.ammo={...W_.ammo};W_.slots=W_.slots.map(s=>s&&{...s});
  refillLoadout('m4');setOptic('iron');
  Object.assign(W_,{sw:0,fireT:9,m4Shot:0,res:60,fd:0});
  G.lx=P.yaw;G.ly=P.pitch;P.tAmb=.42;P.tLit=.08;
  display.hidden=false
 }
 function stow(){
  if(!saved)return;
  const q=saved;saved=null;
  Object.assign(W_,q.w);Object.assign(P,q.player);resetAim();
  for(const k of Object.keys(GUNS.smg))if(!(k in q.gun))delete GUNS.smg[k];
  Object.assign(GUNS.smg,q.gun);applyPrimaryLook(q.look);setOptic(P.opt);
  R.toneMappingExposure=q.light;vsun.intensity=q.sun;rig.visible=q.visible;LEG.mesh.visible=q.leg;
  G.lt=0;vflash.intensity=0;FXV.d.length=0;FXV.update(0);display.hidden=true;
  for(const k of ['p','pv','r','rv'])spr[k].set(0,0,0)
 }
 function reset(){
  stow();phase='';root.visible=false;retreat=null;since=spotted=hits=lastSync=hitFlash=hurtFlash=0;
  fx.d.length=0;fx.update(0);
  for(const e of guards){
   e.p.copy(origin(e.i));e.yaw=Math.PI;e.shots=e.aimK=e.crouch=e.spd=e.flinch=e.kick=e.aimP=e.ph=0;
   e.cool=.9+e.i*.36;e.mv=null;e.group.visible=true
  }
 }
 function sound(name,p,gain){
  const d=p.clone().sub(view.position),l=max(.01,d.length()),pan=clamp(d.dot(right())/l,-.88,.88);
  play(name,{v:gain/(1+l*.055),r:rand(.97,1.035),rv:.14,pan})
 }
 // Короткая вспышка, искры в точке удара и серый шлейф у препятствия.
 function shotFx(a,b,hit){
  if(a){
   fx.add({p:a,ty:0,life:.068,s0:.23,s1:.36});
   fx.add({p:a,ty:3,life:.085,s0:.62,s1:1.04,a:.68,c:[.9,.48,.16]});
   sound('rifle',a,.62)
  }
  fx.add({p:b,v:V3(0,.27,0),ty:2,s0:.10,s1:.41,life:.40,a:.53,c:hit?[.25,.26,.27]:[.72,.65,.54]});
  if(!hit)for(let n=0;n<4;n++)fx.add({p:b.clone(),ty:3,life:.12,s0:.065,s1:.027,c:[1,.65,.27],v:V3(rand(-2,2),rand(.1,2),rand(-2,2)),g:9});
 }
 // Подавляющий огонь. В этой сцене охрана прикрывает отход, не преследует и не добивает.
 function enemyShot(d){
  const a=V3(...d.a),b=V3(...d.b);guards[d.i].kick=1;shotFx(a,b,true);
  if(d.target!==(NET.on?NET.id:0)||!visible(a,view.position))return;
  const armor=min(P.ar,14);P.ar-=armor;P.hp=max(1,P.hp-(14-armor));P.hurtT=0;
  hurtFlash=1;P.trauma=min(.42,P.trauma+.15);jolt([0,-.42,.3],[.08,0,rand(-.17,.17)]);
  play('hurt',{v:.34,r:.93})
 }
 function remoteShot(d){
  const own=d.by===(NET.on?NET.id:0);
  shotFx(own?null:V3(...d.a),V3(...d.b),d.i>=0);
  if(d.i>=0){guards[d.i].flinch=1;
   if(own){hitFlash=1;play('thud',{v:.34,r:1.25})}
  }else sound('im_wood',V3(...d.b),.27)
 }
 function fire(by,o,d){
  let dist=stop(o,d,27),i=-1;
  for(const e of guards){
   const h=hitEnemy(e,o,d,dist);
   if(h&&h.t>=0&&h.t<dist){dist=h.t;i=e.i}
  }
  if(i>=0)hits++;
  const muzzle=o.clone().addScaledVector(d,.69);muzzle.y-=.11;
  const msg={kind:'shot',i,by,a:muzzle.toArray(),b:o.clone().addScaledVector(d,dist).toArray()};
  remoteShot(msg);NET.ev('ch1guard',msg)
 }
 function receive(p,d){
  if(!d||!CH1.active||STORY.core?.S.scene!==fight)return;
  if(NET.auth()){
   if(d.kind!=='fire'||retreat!==null||!p.chapter||p.chapter[0]!==fight)return;
   const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
   if(!vec(d.o)||!vec(d.d)||G.t<(p.hotelFire||0))return;
   const o=V3(...d.o),at=V3(p.chapter[1],p.chapter[2]+1.1,p.chapter[3]),dir=V3(...d.d);
   if(o.distanceTo(at)>1.6||!visible(at,o)||abs(dir.length()-1)>.02)return;
   p.hotelFire=G.t+.039;fire(p.id,o,dir.normalize());return
  }
  if(p.id!==NET.hid)return;
  if(d.kind==='shot')remoteShot(d);
  if(d.kind==='enemy')enemyShot(d);
  if(d.kind==='time'){since=d.t;retreat=d.exit;hits=d.hits}
 }
 // Отдельный спуск для холла. Штатные движение затвора, рук, прицел и смена
 // магазина работают через updView. Оружие не стреляет в коллизии боевой карты.
 function hands(dt,free,lower){
  const w=W_,g=PRIMARY.m4;
  w.fireT+=dt;w.cd-=dt;w.fl=max(0,w.fl-dt);w.sw=clamp(w.sw+dt*(lower?-3:3.9),0,1);
  if(w.fireT>.24)w.m4Shot=0;
  if(free&&w.ammo.smg<g.mag&&w.res>0&&!w.rel&&(!w.ammo.smg||E.KeyR)){
   w.rel=.0001;w.empty=w.ammo.smg===0;w.ev=0;play('foley',{v:.64})
  }
  if(w.rel){
   w.rel+=dt/(w.empty?g.relE:g.rel);
   const clip=w.empty?RT.smg.e:RT.smg.n;
   if(!w.ev&&w.rel>=min(clip.take,clip.gone)){play('magout',{v:.8});w.ev++}
   if(w.ev===1&&w.rel>=clip.put){
    const rounds=min(w.res,g.mag-w.ammo.smg);w.ammo.smg+=rounds;w.res-=rounds;
    play('magin',{v:.8});gunJolt([0,.48,.02],[.72,0,.5]);w.ev++
   }
   if(w.ev===2&&w.empty&&w.rel>.81){play('boltgo',{v:.72});w.ev++}
   if(w.rel>=1)w.rel=0
  }
  const ready=free&&w.sw>.89&&!w.rel&&!P.dive;
  P.ads=clamp(P.ads+dt*(aimActive(ready&&!(P.slide>0))?1:-1)/g.adsT,0,1);
  const fired=ready&&w.cd<=0&&w.ammo.smg>0&&(K.M0||E.M0);
  if(fired){
   w.ammo.smg--;w.m4Shot++;w.cd=max(w.cd+60/g.rpm,30/g.rpm);w.fireT=0;w.fl=.049;w.fd=0;
   smgSfx();
   const kick=lerp(1,.45,P.ads);gunJolt([rand(-.12,.12),.21*kick,g.kick*62*kick],[.76*kick,.08,rand(-.26,.26)]);
   if(w.m4Shot>3){P.pitch=clamp(P.pitch+.004,-1.43,1.43);P.yaw+=rand(-.0023,.0023)}
   P.sprint=false
  }
  // Не оцениваем уличную тень по координатам двора или порта.
  G.lt=1;
  const exposure=R.toneMappingExposure,smoke=FXW.d.length;
  updView(min(.034,dt));R.toneMappingExposure=exposure;
  // Штатная вспышка добавляет дым к боевой карте. Проигрываем его в холле.
  if(FXW.d.length>smoke)for(const p of FXW.d.splice(smoke))fx.add(p);
  view.position.copy(cam.position);view.quaternion.copy(cam.quaternion);view.fov=cam.fov;
  FXV.update(min(dt,.018));
  if(fired){
   const origin=view.position.clone(),j=w.m4Shot>3?.008*(1-.89*P.ads):0;
   const d=V3(rand(-j,j),rand(-j,j),-1).normalize().applyQuaternion(view.quaternion);
   if(NET.auth())fire(NET.on?NET.id:0,origin,d);
   else NET.ev('ch1guard',{kind:'fire',o:origin.toArray(),d:d.toArray()})
  }
  hitFlash=max(0,hitFlash-dt*4);hurtFlash=max(0,hurtFlash-dt*2.8);
  red.style.opacity=hurtFlash;cross.style.opacity=hitFlash;
  dot.style.opacity=free?(1-P.ads)*(1-hitFlash):0;
  const txt=free?'M4A1   '+w.ammo.smg+' / '+w.res+'   ·   '+(P.ar?'Броня '+P.ar:'Здоровье '+P.hp):'';
  if(ammo.textContent!==txt){ammo.textContent=txt;ammo.hidden=!txt}
 }
 function render(){
  if(!saved||W_.sw<.005)return;
  const background=vs.children.find(q=>q.material===pBlur.material);
  const state=[R.autoClear,rig.visible,background?.visible];
  if(background)background.visible=false;
  rig.visible=true;R.autoClear=false;
  try{R.clearDepth();R.shadowMap.needsUpdate=true;R.render(vs,vcam)}
  finally{R.autoClear=state[0];rig.visible=state[1];if(background)background.visible=state[2]}
 }
 function targets(peer){
  const points=[{id:NET.on?NET.id:0,pos:view.position.clone()}],p=peer?.chapter;
  if(p&&['S05','S05.desk','S05.hide',fight].includes(p[0])){
   const eye=lerp(lerp(1.65,1.02,clamp(max(p[8]||0,p[10]||0),0,1)),.42,clamp(p[9]||0,0,1));
   points.push({id:peer.id,pos:V3(p[1],p[2]+eye,p[3])})
  }
  return points
 }
 function watch(e,players,s,dt){
  const alert=s.f.alarm,engaged=phase===fight&&retreat===null;
  const out=phase===silent||retreat!==null;
  // В мирной сцене один наблюдает за входом, другой по очереди проверяет боковые двери.
  const side=e.i?1:-1;
  const scan=Math.PI+side*(e.i?.65:.25)+sin(G.t*.89+e.i)*.34;
  const eye=e.p.clone().add(V3(0,1.61-.37*e.crouch,0));
  const angle=alert?1.12:.98;
  let target=null,range=Infinity;
  if(!out)for(const player of players){
   const dir=player.pos.clone().sub(eye),r=dir.length();
   if(r>=range||r>22)continue;
   if(!engaged&&r>1.3&&(-sin(scan)*dir.x-cos(scan)*dir.z)<r*cos(angle))continue;
   if(!visible(eye,player.pos))continue;
   target=player;range=r
  }
  let yaw=scan,pitch=-.12;
  if(out){
   const u=max(0,(phase===silent?since:since-retreat)-e.i*.15);
   const speed=phase===silent?e.length/3.56:6.35;
   const f=min(1,speed*(u<.28?u*u/.56:u-.14)/e.length);
   e.escape.getPointAt(f,e.p);e.mv=e.escape.getTangentAt(f,e.mv);
   yaw=atan2(-e.mv.x,-e.mv.z);e.spd=speed*min(1,u/.28);
   e.ph+=dt/gaitT(e.spd);e.group.visible=f<1
  }
  if(!out&&target&&(engaged||s.f.hotelSeen)){
   const d=target.pos.clone().sub(eye);
   yaw=atan2(-d.x,-d.z);pitch=atan2(d.y,Math.hypot(d.x,d.z))
  }
  const turn=atan2(sin(yaw-e.yaw),cos(yaw-e.yaw));
  e.yaw+=turn*(1-Math.exp(-dt*9));e.aimP=damp(e.aimP,pitch,9,dt);
  e.aimK=damp(e.aimK,engaged&&target?1:out?.03:.25,9,dt);
  e.crouch=damp(e.crouch,engaged&&e.i?.73:0,10,dt);
  e.look.set(-sin(e.yaw),sin(e.aimP),-cos(e.yaw));
  e.kick=max(0,e.kick-dt*6);e.flinch=max(0,e.flinch-dt*4);
  // Два независимых ритма. Быстрое смыкание и чуть более медленное открытие.
  const blink=(G.t+(e.i?1.47:.03))%(e.i?4.73:3.87);
  e.eyes.morphTargetInfluences[0]=blink<.18?sm(Math.min(1,blink/.065,(.18-blink)/.096)):0;
  pose(e,dt);setBones(e.B,e.j,e.pO);
  if(NET.auth()&&target&&engaged&&e.aimK>.78&&abs(turn)<.22&&(e.cool-=dt)<=0){
   const start=V3(0,.01,e.i?-.31:-.48).applyQuaternion(e.gun.quaternion).add(e.gun.position);
   if(!visible(eye,start)||!visible(start,target.pos))return true;
   const hit=++e.shots%3===0;
   const end=target.pos.clone().add(V3(0,-.15,0));
   if(!hit)end.x+=side*.74;
   const msg={kind:'enemy',i:e.i,a:start.toArray(),b:end.toArray(),target:hit?target.id:null};
   enemyShot(msg);NET.ev('ch1guard',msg);
   e.cool=hit?.97+.12*e.i:.112
  }
  return !!target
 }
 function update(s,dt,peer){
  if(!['S05','S05.desk','S05.hide',silent,fight].includes(s.scene)){
   if(phase)reset();
   return
  }
  if(phase!==s.scene){
   phase=s.scene;since=s.t||0;root.visible=true;
   if(phase===fight){equip();lastSync=0;hits=0;retreat=null}
  }
  since+=dt;
  // Вошедший на последних секундах не видит охрану повторно у стойки.
  if(phase===fight&&s.run?.k==='clear'&&retreat===null)retreat=since-5;
  const list=targets(peer);
  let canSee=false;
  for(const e of guards)if(watch(e,list,s,dt))canSee=true;
  if(NET.auth()&&(phase==='S05.hide'||phase==='S05.desk')){
   spotted=canSee?spotted+dt:0;
   if(!s.f.hotelSeen&&spotted>=(s.f.alarm?.12:.22))TISHINA_HOTEL.seen();
   // Восстановление во время короткой вступительной паузы S05.hide.
   else if(phase==='S05.hide'&&s.f.hotelSeen&&!s.run)TISHINA_HOTEL.seen()
  }
  if(phase===fight){
   const ending=s.run?.k==='clear';
   hands(dt,!ending&&retreat===null&&!CH1.climb,ending||retreat!==null||!!CH1.climb);
   if(NET.auth()&&!ending){
    if(retreat===null&&(since>=7||since>=1.35&&hits>=2)){retreat=since;lastSync=0}
    if((lastSync-=dt)<=0){
     lastSync=.18;NET.ev('ch1guard',{kind:'time',t:since,exit:retreat,hits})
    }
    if(retreat!==null&&guards.every(e=>!e.group.visible))TISHINA_HOTEL.clear()
   }
  }
  fx.update(dt,view.position)
 }
 return {update,receive,reset,render}
}

