// «Тишина». Решения и время действий остаются у story-mate.js.
// Вне машины тело ходит по тем же полам и обходит те же преграды, что и игрок.
function chapterPartner({height,blocked,hotel,paths,companion,route}){
 const M=TISHINA_MATE,H=TISHINA_HOTEL,{hypot,atan2,sin,cos,abs}=Math;
 const outdoor=id=>TISHINA_ROAD.inHotel(id);
 const family=id=>H.inHotel(id)||outdoor(id)?'hotel':id.split('.')[0];
 const limits=id=>outdoor(id)||H.inHotel(id)?route.extents:id==='S03'?Layout.streetBounds:paths.bounds(id);
 const inside=(b,x,z)=>b&&x>=b[0]&&x<=b[1]&&-z>=b[2]&&-z<=b[3];
 const valid=(b,x,z)=>inside(b,x,z)&&!blocked(1.74,x,height(x,z),z);
 const official=(s,zone)=>outdoor(s.scene)?TISHINA_ROAD.pointsFor(s,{run:H.passage(s),zone}):H.inHotel(s.scene)?H.pointsFor(s,{run:H.passage(s),zone},H.points):STORY.place[family(s.scene)]?.spawn;
 let phone=0;
 let place='',lastScene='',m=null,nav=null,last=null,request=null,intent=null,cue=null,pose=null,waiting=null,soloRoute=true,known=0;
 function reset(){
  known=0;
  phone=0;place=lastScene='';m=nav=last=request=intent=cue=pose=waiting=null;soloRoute=true
 }
 M.body={at:()=>pose&&pose.slice(0,3),down:()=>false};
 M.on('place',p=>{request=p.zone});
 M.on('intent',i=>{intent=i});
 function gesture(r){cue={pose:r.pose,t:0}}
 M.on('react',gesture);M.on('call',()=>gesture({pose:'call'}));
 STORY.on('restore',(id,cues)=>{
  const s=STORY.core.S;
  reset();request=s.mate?.zone;
  if(id==='S06'&&s.run?.k==='main')phone=1;
  if(H.inHotel(id)||outdoor(id))hotel.restore(s,cues);
  if(id==='S03'&&(s.f.bags||s.f.spoon||s.f.knocked||s.run?.k==='spoon'))soloRoute=false
 });
 // Один раз на площадку, заново после открытия кладовой. Сетка только для выбора пути.
 // Высоту шага проверяем также между узлами, чтобы он не срезал угол на лестнице.
 function grid(bounds){
  const step=.36,[x0,x1,n0,n1]=bounds,w=1+Math.floor((x1-x0)/step),h=1+Math.floor((n1-n0)/step);
  const size=w*h,Y=new Float32Array(size),pred=new Int32Array(size),q=new Int32Array(size);
  const X=k=>x0+k%w*step,Z=k=>-n0-Math.floor(k/w)*step;
  for(let k=0;k<size;k++){
   const x=X(k),z=Z(k);Y[k]=valid(bounds,x,z)?height(x,z):NaN
  }
  function route(x,z,gx,gz){
   let start=-1,best=Infinity;const base=height(x,z);
   for(let k=0;k<size;k++)if(Number.isFinite(Y[k])){
    const d=(x-X(k))**2+(z-Z(k))**2;
    if(d<best&&abs(Y[k]-base)<.28){start=k;best=d}
   }
   if(start<0||best>.66)return [];
   pred.fill(-1);pred[start]=q[0]=start;
   let end=start,tail=1;best=Infinity;
   const ok=(a,b)=>abs(Y[a]-Y[b])<.255;
   for(let i=0;i<tail;i++){
    const a=q[i],ax=X(a),az=Z(a),d=(ax-gx)**2+(az-gz)**2;
    if(d<best){end=a;best=d;if(best<.061)break}
    for(const b of [a+1,a-1,a+w,a-w,a+w+1,a+w-1,a-w+1,a-w-1]){
     if(pred[b]!==-1||!ok(a,b)||abs(ax-X(b))>.37)continue;
     const diag=abs(a-b)>1&&abs(a-b)!==w;
     if(diag&&(!ok(a,a+(b%w-a%w))||!ok(a,a+(b>a?w:-w))))continue;
     pred[b]=a;q[tail++]=b
    }
   }
   const out=[];
   for(let j=end;j!==start;j=pred[j])out.push([X(j),Z(j)]);
   return out.reverse()
  }
  return route
 }
 function stand(s,bounds){
  let x,z,yaw;
  if(last?.area===place&&valid(bounds,last.x,last.z)){
   ({x,z,yaw}=last)
  }else{
   let pair=official(s,request||s.mate?.zone);
   if(!pair&&bounds===Layout.streetBounds){
    const p=P.p;
    for(const a of [0,1,-1,2,-2,3]){
     const x=p.x+1.5*Math.sin(a),z=p.z+1.5*Math.cos(a);
     if(valid(bounds,x,z)){pair=[[x,z,P.yaw],[x,z,P.yaw]];break}
    }
   }
   if(!pair)return null;
   const gap=p=>hypot(p[0]-P.p.x,p[1]-P.p.z);
   [x,z,yaw]=gap(pair[1])>=gap(pair[0])?pair[1]:pair[0];
   if(place==='S03'&&!soloRoute)[x,z,yaw]=s.f.spoon||s.f.knocked||s.run?.k==='spoon'?[132.46,-368.62,-.91]:[122.88,-358.26,-1.61];
   if(s.scene==='S06'&&H.zoneFor(s,{run:H.passage(s),zone:request||s.mate?.zone})==='pantry')[x,z,yaw]=[1209.76,-1009.18,-.91]
  }
  request=last=null;
  return {x,z,yaw,pitch:-.06,v:0,turn:0,path:[],next:0,key:'',gx:x,gz:z}
 }
 function walk(s,dt,bounds){
  const p=P.p,dx=p.x-m.x,dz=p.z-m.z,dist=hypot(dx,dz),id=s.scene;
  // Решения Клода обновляются четыре раза в секунду. Первый кадр после перехода
  // не должен исполнять команду с прежней площадки.
  const i=intent||M.think(s,{role:M.role(),dist,beat:STORY.core.beat(),lock:s.lock});
  const action=i.do,cover=action==='hide'||action==='fight',hold=action==='stay'||action==='wait'||s.end;
  const prop=STORY.place[id]?.props?.[i.prop],hand=id==='S05.pantry'&&!hold;
  let goal=null,look=null,key=action,stop=.22;
  if(cover){
   look=[1200,-1000,1.45];
   if(i.zone==='upstairs')goal=[1188.85,-1005.72]
  }else if(hand){
   goal=[1209.76,-1009.18];look=[1210.45,-1009.56,1.37];key='phone';stop=.105
  }else if(id==='ROAD'&&i.zone==='gate'&&prop){
   // Два разных места у замка и сервисной щели. Не идём сквозь саму решётку.
   key=i.prop;look=[prop[0]+.19,prop[1],3.2+prop[2]];
   goal=[prop[0]+.19,prop[1]-.60];stop=.11
  }else if(id==='ROAD'&&s.run?.k==='gate'&&s.f.gateM&&m.z>-961){
   look=[1177.6,-957.4,4.28]
  }else if((action==='use'||action==='hold')&&prop){goal=look=prop;stop=1.25}
  else if(action==='hint'&&prop)look=prop;
  else if(id==='S06'&&s.run?.k==='main'&&!hold){
   // Если трубку поднял сам игрок до прихода Максима, дать напарнику подойти.
   if(hypot(m.x-1209.76,m.z+1009.18)>.54)goal=[1209.76,-1009.18];
   look=phone<1.05?[1210.45,-1009.56,1.37]:[p.x,p.z,p.y+P.eye];
   key='phone'
  }
  else if(!hold&&(action==='follow'||action==='rejoin'||action==='help'||dist>3.5&&action==='idle'||m.key==='escort'&&dist>2.05&&action==='idle')){
   goal=[p.x,p.z];key='escort';stop=1.85;
  }
  // Последние сантиметры у панели доводим по её точке, а не по центру клетки.
  const atGate=id==='ROAD'&&i.zone==='gate'&&prop&&goal&&hypot(goal[0]-m.x,goal[1]-m.z)<.43;
  if(atGate&&valid(bounds,goal[0],goal[1])){
   m.x=damp(m.x,goal[0],8,dt);m.z=damp(m.z,goal[1],8,dt);
   stop=.5
  }
  if(!look&&(i.look==='player'||dist<3.55&&action==='talk'))look=[p.x,p.z,p.y+P.eye];
  if(!look&&!goal&&id==='S06')look=[1198.52,-1003.52,1.12];
  if(!look&&!goal&&id==='S07.desk')look=[1200.91,-1003.38,1.16];
  if(key!==m.key||!goal){m.key=key;m.path=[];m.next=0}
  m.next-=dt;
  if(!goal||hypot(goal[0]-m.x,goal[1]-m.z)<stop)m.path=[];
  else if(m.next<=0&&(!m.path.length||hypot(m.gx-goal[0],m.gz-goal[1])>.68)){
   // Карта посёлка длинная. Строим сетку только в районе текущего маршрута.
   if(bounds===Layout.streetBounds){
    const [x0,x1,n0,n1]=bounds,a=m.x,b=-m.z;
    const x=a+clamp(goal[0]-a,-19,19),n=b+clamp(-goal[1]-b,-19,19);
    const r=nav?.region;
    if(!r||!inside(r,x,-n)||!inside(r,a,-b)||nav.doors!==CH1.doorMask){
     const region=[Math.max(x0,Math.min(x,a)-8),Math.min(x1,Math.max(x,a)+8),
       Math.max(n0,Math.min(n,b)-8),Math.min(n1,Math.max(n,b)+8)];
     nav=grid(region);nav.region=region;nav.doors=CH1.doorMask
    }
   }else if(!nav)nav=grid(bounds);
   [m.gx,m.gz]=goal;m.path=nav(m.x,m.z,m.gx,m.gz);m.next=.45
  }
  let step=false;
  while(m.path.length&&hypot(m.x-m.path[0][0],m.z-m.path[0][1])<.083)m.path.shift();
  if(m.path.length){
   const [x,z]=m.path[0],vx=x-m.x,vz=z-m.z,d=hypot(vx,vz);
   const speed=P.quiet||cover?1.62:dist>7?3.68:2.32;
   m.v=damp(m.v,speed,10,dt);
   const f=Math.min(d,m.v*dt)/d,X=m.x+vx*f,Z=m.z+vz*f;
   if((dist>.81||dx*vx+dz*vz<=0)&&valid(bounds,X,Z)&&abs(height(m.x,m.z)-height(X,Z))<=.26){
    m.x=X;m.z=Z;step=true;
    const ahead=m.path[Math.min(2,m.path.length-1)];
    look=[ahead[0],ahead[1],height(X,Z)+1.56]
   }else if(dist>.81){m.path=[];m.next=.3}
  }
  if(!step)m.v=damp(m.v,0,14,dt);
  if(look){
   const vx=look[0]-m.x,vz=look[1]-m.z,da=atan2(-vx,-vz)-m.yaw;
   const diff=atan2(sin(da),cos(da)),rate=dt*(step?5.6:2.72);
   if(hypot(vx,vz)>.07)m.yaw+=clamp(diff,-rate,rate);
   m.turn=damp(m.turn,clamp(diff,-.48,.48),8,dt);
   m.pitch=damp(m.pitch,clamp(atan2(look[2]-height(m.x,m.z)-1.55,Math.max(.4,hypot(vx,vz))),-.48,.26),8,dt)
  }else m.turn=damp(m.turn,.137*sin(1.25*G.t),5,dt);
  return [m.x,height(m.x,m.z),m.z,m.yaw,m.pitch,step?Math.min(1,m.v/2.3):0,+cover,+(action==='down'),0,0,0,step&&m.v>3.32?1:0,1,undefined,m.turn]
 }

 // При выходе гостя запоминаем его последнее положение. Для возврата в
 // текущем сеансе передаём один снимок после первого пакета движения.
 function receive(peer,d){
  if(NET.host||peer.id!==NET.hid||!Array.isArray(d)||d.length!==6||d[0]!==NET.id||!d.slice(2).every(Number.isFinite))return;
  const [_,area,x,z,yaw,pitch]=d,id=STORY.core?.S.scene;
  if(!id||family(id)!==area||P.mode!=='walk'||!valid(limits(id),x,z))return;
  P.p.set(x,height(x,z),z);P.v.set(0,0,0);P.yaw=yaw;P.pitch=clamp(pitch,-1.44,1.38)
 }
 function frame(s,dt,inCab,peer,human){
  const id=s.scene,area=family(id),bounds=limits(id);
  if(place!==area&&bounds===Layout.streetBounds&&limits(lastScene)===bounds){
   place=area;nav=null;
   if(last)last.area=area;
   if(m){m.path=[];m.next=0}
  }
  if(place!==area){place=area;nav=m=last=waiting=pose=null;if(id!=='S06')phone=0;if(!inCab&&cue?.pose==='holdMug')cue=null}
  if(lastScene!==id){
   if(id==='S05.pantry'||outdoor(id)!==outdoor(lastScene)){nav=null;if(m){m.path=[];m.next=0}}
   if(lastScene==='S05.pantry'&&id==='S06'&&!peer&&!s.mate?.order&&cue?.pose!=='takeHandset')gesture({pose:'takeHandset'});
   lastScene=id;intent=null
  }
  if(inCab||!bounds){pose=null;return human}
  // В прохождении вдвоём компьютер никого не заменяет: пока друга нет, игра стоит.
  if(peer||NET.on||STORY.duo){
   if(human&&peer){
    if(known!==peer.id){if(known&&last)waiting=[peer.id,area,last.x,last.z,last.yaw,0];known=peer.id}
    if(NET.host&&waiting&&waiting[0]===peer.id){NET.ev('ch1resume',waiting);waiting=null}
    last={area,x:human[0],z:human[2],yaw:human[3]}
   }
   pose=m=cue=null;soloRoute=false;
   return human
  }
  if(s.mate?.order||id==='S03'&&(P.p.x<103||P.p.x>153||P.p.z> -350||P.p.z< -373))soloRoute=false;
  if(id==='S03'&&soloRoute){
   pose=companion(s,dt);
   last={area,x:pose[0],z:pose[2],yaw:pose[3]}
  }else{
   if(!m)m=stand(s,bounds);
   pose=m?walk(s,dt,bounds):null
  }
  if(cue&&pose){
   cue.t+=dt;
   if(cue.t>2.35)cue=null;
   pose[15]=cue
  }
  const speaking=id==='S06'&&s.run?.k==='main';
  if(pose&&speaking&&hypot(pose[0]-1209.76,pose[2]+1009.18)<.66)phone=Math.min(1.3,phone+dt);
  else phone=Math.max(0,phone-2*dt);
  if(pose&&id==='ROAD'){
   const kind=m?.key;
   const target=STORY.place.ROAD.props[kind];
   const reaching=kind?.startsWith('gate')&&target&&hypot(m.x-target[0],m.z-target[1])<.85&&!s.f.gate;
   m.touch=clamp((m.touch||0)+(reaching?dt:-dt),0,.54);
   if(reaching)m.reachType=kind;
   if(m.touch>0)pose[15]={pose:m.reachType,t:m.touch}
  }
  if(pose&&phone>0)pose[15]={pose:'takeHandset',t:phone,look:cue?.pose==='lookShoulders'?cue.t:-1};
  return pose
 }
 function arrive([x,z],yaw){
  soloRoute=false;nav=m=pose=null;
  place=family(STORY.core.S.scene);last={area:place,x,z,yaw};
 }
 return {frame,reset,receive,arrive}
}
