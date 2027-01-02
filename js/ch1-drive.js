// «Тишина». Место за рулём и движение машины подтверждает хозяин комнаты.
// Оба игрока могут сесть первыми. В одиночку второе кресло занимает напарник.
function chapterDrive({bus,cab,driver,view,height,blocked,nearBlocks,limits,obstacle,partner,cancelClimb}){
 const {abs,cos,sin,hypot,PI,atan2,min,max}=Math;
 const c={p:V3(),v:V3(),yaw:0,drv:true,air:0};
 const own=()=>NET.on&&!NET.host?1:0;
 let seats=[-1,-1],remote=null,target=null,seq=0,stamp=-1,until=0,text='',next=0;
 let look=0,pitch=0,freeAt=0,chase=false,t=0,brake=0,trip=0,live=false;
 let sentInput=null,armLength=7.1,followYaw=0;
 const me=()=>seats.indexOf(own()),moving=()=>abs(c.vf)>1.2,occupied=()=>seats[0]>=0||seats[1]>=0;
 const api={
  get riding(){return me()>=0},get driver(){return me()===0},get seat(){return me()},
  get speed(){return abs(c.vf)},get reverse(){return c.vf<-.05},get x(){return c.p.x},get z(){return c.p.z},
  get message(){return G.t<until?text:''},get available(){return live},
  get inside(){return me()>=0&&!chase},get occupied(){return occupied()},
  reset,step,receive,offer,draw,overlap
 };
 const rotated=(x,z,yaw=c.yaw,p=c.p)=>[p.x+cos(yaw)*x+sin(yaw)*z,p.z-sin(yaw)*x+cos(yaw)*z];
 const note=msg=>{text=msg;until=G.t+1.6};
 function reset(){
  resetCarInput(c);sentInput=null;
  const {x,n,yaw}=Layout.park;
  c.p.set(x,height(x,-n),-n);c.v.set(0,0,0);
  Object.assign(c,{yaw,w_:0,st:0,vf:0,tp:0,tr:0,acc:0,jolt:0});
  live=chase=false;look=pitch=t=trip=brake=seq=next=until=0;remote=target=null;stamp=-1;seats=[-1,-1];
  place()
 }
 function place(){
  bus.suv.position.copy(c.p);bus.suv.rotation.set(-c.tp,c.yaw+PI,-c.tr,'YXZ');
  bus.wheels(c.st,trip,brake)
 }
 function overlap(x,z,r=.26){
  const dx=x-c.p.x,dz=z-c.p.z,s=sin(c.yaw),k=cos(c.yaw);
  return abs(dx*k-dz*s)<.997+r&&abs(dx*s+dz*k)<2.42+r
 }
 function dismount(side,other){
  for(const a of [side,-side])for(const dz of [-.36,.45,1.3,-1.45,2.25,-2.33]){
   const [x,z]=rotated(1.57*a,dz),y=height(x,z);
   if(other&&hypot(x-other[0],z-other[1])<.87)continue;
   if(!within(x,z)||abs(y-c.p.y)>.82||blocked(1.8,x,y,z))continue;
   return [x,z]
  }
  for(const end of [2.99,-2.99]){
   const [x,z]=rotated(0,end),y=height(x,z);
   if((!other||hypot(x-other[0],z-other[1])>.87)&&within(x,z)&&abs(y-c.p.y)<.82&&!blocked(1.8,x,y,z))return[x,z]
  }
 }
 function settle(out){
  cancelClimb();P.v.set(0,0,0);resetAim();
  Object.assign(P,{mode:'walk',ground:true,h:1.8,eye:1.63,cr:false,prone:false,proneK:0,crK:0,
   slide:0,run:0,runOn:false,tac:0,tacOn:false,tacK:0,roll:0,sprint:false,air:0,step:0,stanceHold:null,dive:null});
  look=pitch=0;freeAt=0;sentInput=null;armLength=7.1;followYaw=c.yaw;
  if(out){P.p.set(out[0],height(...out),out[1]);P.yaw=c.yaw;P.pitch=-.09}
  play('foley',{v:.7})
 }
 function use(who,at){
  if(!live||!NET.auth()||!at||!within(at[0],at[2]))return;
  const seat=seats.indexOf(who);
  if(moving()){if(who===own())note('Сначала остановитесь');return}
  let out=null;
  if(seat<0){
   if(!overlap(at[0],at[2],1.74)||abs(at[1]-c.p.y)>1.25)return;
   const slot=seats[0]<0?0:1;
   if(seats[slot]>=0)return;
   seats[slot]=who;
   if(!NET.on)seats[1]=2;
   if(who===own()){settle();chase=false}
   if(slot===0){remote=null;play('engstart',{v:.44,rv:0})}
  }else{
   out=dismount(seat?1:-1);
   if(!out){note('Двери заблокированы');return}
   seats[seat]=-1;
   if(seat===0){remote=null;resetCarInput(c);c.v.set(0,0,0);c.vf=c.w_=c.acc=brake=0}
   if(!NET.on){
    const mate=dismount(1,out);
    seats[1]=-1;
    partner.arrive(mate||out,c.yaw)
   }
   if(who===own())settle(out)
  }
  publish(who===1?out:null)
 }
 function request(){
  if(moving()){note('Сначала остановитесь');return}
  if(NET.auth())use(0,P.p.toArray());
  else NET.ev('chRide',['use'])
 }
 function offer(){
  const p=P.p;
  if(!live||me()>=0||!P.ground||P.dive||abs(p.y-c.p.y)>1.2||!overlap(p.x,p.z,1.43))return null;
  return {p:c.p,txt:seats[0]<0?'Сесть за руль':'Сесть рядом',sub:'Патриот',f:request}
 }
 function publish(out=null){
  if(!NET.on||!NET.host)return;
  NET.ev('chRide',['car',++seq,...seats,c.p.x,c.p.y,c.p.z,c.yaw,c.vf,c.st,c.tp,c.tr,trip,brake,...(out||[])]);
  next=G.t+(occupied()?.05:.66)
 }
 function receive(p,d){
  if(!Array.isArray(d)||!NET.on||!d.slice(1).every(Number.isFinite))return;
  if(NET.host){
   if(d[0]==='use'&&p.chapter)use(1,p.chapter.slice(1,4));
   if(d[0]==='input'&&seats[0]===1&&d.length===4)remote={th:clamp(d[1],-1,1),x:clamp(d[2],-1,1),hb:+!!d[3],at:G.t};
   return
  }
  if(p.id!==NET.hid||d[0]!=='car'||![14,16].includes(d.length)||d[1]<=stamp)return;
  const old=me();stamp=d[1];seats=[d[2],d[3]];
  target=d;
  if(old!==me()||!occupied()||hypot(c.p.x-d[4],c.p.z-d[6])>6)blend(1);
  if(old!==me()){
   chase=false;
   if(me()>=0)settle();
   else if(live)settle(d.length===16?d.slice(14):dismount(old?1:-1))
  }
 }
 function blend(a){
  const d=target;if(!d)return;
  c.p.lerp(V3(d[4],d[5],d[6]),a);
  c.yaw+=atan2(sin(d[7]-c.yaw),cos(d[7]-c.yaw))*a;
  c.vf=d[8];c.st=lerp(c.st,d[9],a);c.tp=lerp(c.tp,d[10],a);c.tr=lerp(c.tr,d[11],a);trip=lerp(trip,d[12],a);brake=d[13]
 }
 function within(x,z){
  const b=Layout.streetBounds;
  return x>b[0]+.9&&x<b[1]-.9&&-z>b[2]+.9&&-z<b[3]-.9
 }
 // Пять перекрывающихся окружностей вдоль кузова. Уровень дороги замеряем
 // под четырьмя колёсами, не по высоте крыш, столов и других опор для ног.
 function sweep(){
  const y=c.p.y;
  for(const k of [-1.53,-.78,0,.78,1.53]){
   const [x,z]=rotated(0,k);
   if(!within(x,z)||abs(height(x,z)-y)>.97)return false;
   for(const b of nearBlocks(x,z)){
    if(b===bus.carBlock||b.disabled||b.b+b.h<=y+.26||b.b>y+2.01)continue;
    const q=clamp(x,b.x-b.w,b.x+b.w),r=clamp(z,-b.n-b.d,-b.n+b.d);
    if((x-q)**2+(z-r)**2<.98**2&&obstacle(b,q,r))return false
   }
  }
  return true
 }
 function simulate(dt,input){
  const x=c.p.x,z=c.p.z,angle=c.yaw;
  carTraction(c,dt,input,false,2.76);
  c.yaw+=c.w_*dt;c.p.x+=c.v.x*dt;c.p.z+=c.v.z*dt;
  if(!sweep()){
   const bump=abs(c.vf);c.p.x=x;c.p.z=z;c.yaw=angle;
   c.v.set(0,0,0);c.w_=c.vf=c.acc=0;
   if(bump>2.8){play('thud',{v:min(.82,.06*bump)});c.jolt=min(.063,bump*.004)}
  }else trip+=c.vf*dt;
  const wheel=(x,z)=>height(...rotated(x,z));
  const a=wheel(-.82,-1.38),b=wheel(.82,-1.38),d=wheel(-.82,1.38),e=wheel(.82,1.38);
  const y=(a+b+d+e)*.25;
  c.p.y=damp(c.p.y,y,22,dt);
  c.tp=damp(c.tp,clamp(atan2(a+b-d-e,5.52)+.003*c.acc,-.41,.41),12,dt);
  c.tr=damp(c.tr,clamp(atan2(b+e-a-d,3.28)+.006*c.vf*c.w_,-.27,.27),9,dt);
  c.jolt=damp(c.jolt,0,13,dt)
 }
 function step(dt,ready,mx,my,s){
  live=limits()===Layout.streetBounds;
  if(!live){
   if(occupied())reset();
   return false
  }
  const free=ready&&!s.votes&&!s.lock&&!STORY.item&&G.state==='play';
  if(free&&me()>=0){
   if(E.KeyV){chase=!chase;followYaw=c.yaw;armLength=7.1}
   if(E.KeyF){request();E.KeyF=0}
   if(mx||my){freeAt=G.t;look=clamp(look-mx,chase?-PI:-2.05,chase?PI:2.05);pitch=clamp(pitch-my,-.95,.81)}
   if(G.t-freeAt>1.4){look=damp(look,0,4,dt);pitch=damp(pitch,0,4,dt)}
  }
  const input=free?carControls():{th:0,x:0,hb:1};
  if(NET.auth()){
   const control=seats[0]===0?input:remote&&G.t-remote.at<.48?remote:{th:0,x:0,hb:1};
   if(ready&&seats[0]>=0){
    const n=max(1,Math.ceil(dt/.012));
    brake=control.hb||c.vf*control.th<-.3?1:0;
    for(let j=0;j<n;j++)simulate(dt/n,control)
   }
   if(G.t>=next&&ready)publish()
  }else{
   // Отпускание клавиши отправляем в тот же кадр, не дожидаясь повтора.
   if(me()===0&&(!sentInput||G.t>=next||input.th!==sentInput.th||input.x!==sentInput.x||input.hb!==sentInput.hb)){
    sentInput=input;
    NET.ev('chRide',['input',input.th,input.x,input.hb]);next=G.t+.04
   }
   if(ready)blend(1-Math.exp(-19*dt))
  }
  place();
  if(!occupied())return false;
  t+=dt;
  cab.position.copy(c.p);cab.position.y+=c.jolt;
  cab.rotation.set(c.tp,c.yaw,c.tr,'YXZ');driver.update(t,c.st/.6,max(0,me()),abs(c.vf),true);
  cab.updateMatrixWorld(true);
  if(me()<0)return false;
  // При езде снаружи камера следует за кузовом, взгляд мышью независим.
  if(chase)followYaw+=atan2(sin(c.yaw-followYaw),cos(c.yaw-followYaw))*(1-Math.exp(-12*dt));
  const yaw=(chase?followYaw:c.yaw)+look;
  P.p.copy(c.p);P.v.set(0,0,0);P.yaw=yaw;P.pitch=pitch;
  if(!chase){
   view.position.copy(driver.eyes[me()]).applyMatrix4(cab.matrixWorld);
   view.rotation.set(pitch-.106,look,0,'YXZ');view.quaternion.premultiply(cab.quaternion);view.fov=66
  }else{
   const pivot=V3(c.p.x,c.p.y+1.53,c.p.z),v=V3(sin(yaw)*cos(.29-pitch),sin(.29-pitch),cos(yaw)*cos(.29-pitch)).normalize();
   let len=7.1;
   for(let u=1;u<len;u+=.19){
    const x=pivot.x+v.x*u,y=pivot.y+v.y*u,z=pivot.z+v.z*u;
    if(y<height(x,z)+.22||nearBlocks(x,z).some(b=>b!==bus.carBlock&&b.b<y+.06&&b.b+b.h>y&&obstacle(b,x,z))){len=u-.18;break}
   }
   armLength=len<armLength?len:damp(armLength,len,5,dt);
   view.position.copy(pivot).addScaledVector(v,armLength);view.lookAt(pivot);view.fov=61+abs(c.vf)*.3
  }
  return true
 }
 function draw(cast,dt,pose){
  const pedestrian=me()>=0&&!seats.includes(1-own())&&NET.on?pose:null;
  cast(api.inside?me():-1,true,t,dt,pedestrian,view,false,true,seats[1]>=0,seats[0]>=0,seats,own())
 }
 reset();return api
}
