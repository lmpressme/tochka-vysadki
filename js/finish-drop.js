/* До подтверждения урона оружие остаётся частью парной позы. Можно
   прервать приём или сменить хозяина комнаты без лишнего предмета. */
const FINDROP=(()=>{
 const letGo=17,half=Math.PI/2,gravity=10.6;
 function create(a){
  const id=a.target.primary,mesh=pickupModel(id),gun=mesh.children[0];
  const shadow=mesh.getObjectByName('Contact');shadow.visible=shadow.castShadow=false;
  scene.add(mesh);
  return {mesh,shadow,id,scale:1/gun.scale.x,h:mesh.userData.h,
    released:false,landed:false,committed:false}
 }
 function hold(a,d,chest,f,B){
  const pistol=d.id==='pistol',q=d.mesh.quaternion;
  const pull=sm((f-9)/8);
  // Модель подбора повёрнута на бок и увеличена для видимости на полу.
  // В кистях возвращаем ей размеры и точку хвата боевой модели.
  d.yaw=a.yaw+Math.PI+.76+.27*pull;
  d.pitch=-.37-.18*pull;d.roll=-half-.10-.26*pull;
  const gripQ=new T.Quaternion().setFromEuler(new T.Euler(d.pitch,d.yaw,d.roll+half,'YXZ'));
  const p=chest.clone().addScaledVector(a.forward,pistol?-.36:-.28)
   .addScaledVector(a.right,-.046+(a.reverse?-.105:.195)*pull);
  p.y-=.123+.064*pull;
  q.setFromEuler(new T.Euler(d.pitch,d.yaw,d.roll,'YXZ'));
  d.mesh.scale.setScalar(d.scale);
  d.mesh.position.copy(p).addScaledVector(d.mesh.children[0].position.clone().applyQuaternion(q),-d.scale);
  const k=1-sm((f-letGo)/4.5);
  if(!B||k<=0)return;
  for(const h of ['R','L']){
   const g=pistol?GP.pistol[h]:h==='L'?LEFT_GRIPS[d.id]:GP.smg.R;
   const sh=B.j['sh'+h],el=B.j['el'+h],hand=g.p.clone().applyQuaternion(gripQ).add(p);
   const pole=a.right.clone().multiplyScalar(h==='R'?-.5:.5);pole.y=-.9;
   el.lerp(ik(sh,hand,SLEN.a1,SLEN.a2,pole),k);
   B.j['ha'+h].lerp(hand,k);B.hands[h].q.slerp(gripQ.clone().multiply(g.q),k);
   B.clench[h]=lerp(B.clench[h],h==='R'?.72:.56,k)
  }
 }
 function flight(a,d){
  d.released=true;a.target.gunOn=false;
  // Одна и та же точка отрыва даже при пропуске кадров в сетевом снимке.
  const p=V3(...FINCLIP.frames[letGo].target.j.chest).applyQuaternion(a.motion.turn)
   .add(a.origin).addScaledVector(a.forward,-.93);
  hold(a,d,p,letGo);
  d.start=d.mesh.position.clone();
  const pistol=d.id==='pistol',r=pistol?.14:d.id==='awp'||d.id==='kar98'?.56:.4;
  // Сначала пробуем бросок мимо плеча. В узком проходе сокращаем
  // дугу или меняем сторону, не спуская оружие сквозь край крыши.
  const angle=(a.id%9-4)*.033;
  let best=-Infinity;
  for(const [side,z] of [[1.12,1.06],[1.14,1.39],[.88,1.22],[-1.09,1.18],[.84,1.73],[-.66,1.86],[.16,2.4],[0,1.38]]){
   const x=a.reverse?-side:side;
   const end=a.origin.clone().addScaledVector(a.right,x).addScaledVector(a.forward,z);
   const vec=end.clone().sub(d.start);vec.y=0;
   const base=a.origin.y;
   const start=d.start.clone();start.y=base+.08;
   if(bodySweep(start,.14,1.42,vec.x,0,vec.z))continue;
   const y=floorY(end.x,end.z,base+.16);
   if(Math.abs(y-base)>.16)continue;
   end.y=y+d.h;
   const yaw=a.yaw+(x>=0?1:-1)*(.49+angle);
   let score=Math.abs(x);
   for(const s of [-1,0,1]){
    const tip=end.clone().add(V3(Math.sin(yaw)*s*r,.01,Math.cos(yaw)*s*r));
    if(hits(tip,.095,.16)||Math.abs(floorY(tip.x,tip.z,base+.16)-y)>.14)score-=5
   }
   if(score>best){d.end=end;d.angle=yaw;best=score}
   if(best>=0)break
  }
  if(!d.end){d.end=a.origin.clone().addScaledVector(a.forward,1.35);d.end.y+=d.h;d.angle=a.yaw}
  d.vy=pistol?1.84:1.61;
  d.time=(d.vy+Math.sqrt(d.vy*d.vy+2*gravity*Math.max(.01,d.start.y-d.end.y)))/gravity
 }
 function pose(a,B,f){
  if(a.finished||!a.targetGun||a.targetDown)return;
  const d=a.drop||(a.drop=create(a));
  if(f<letGo+4.5)hold(a,d,B.j.chest,f,B);
  if(f<letGo)return;
  if(!d.released)flight(a,d);
  const t=(f-letGo)/30,u=Math.min(1,t/d.time),mesh=d.mesh;
  const b=clamp((t-d.time)/.172,0,1),hop=4*b*(1-b);
  mesh.position.lerpVectors(d.start,d.end,.93*u+.07*(2*b-b*b));
  mesh.position.y=t<d.time?d.start.y+d.vy*t-.5*gravity*t*t:d.end.y+hop*.042;
  const yawEnd=d.angle+Math.round((d.yaw-d.angle)/(2*Math.PI))*2*Math.PI;
  const spin=lerp(d.roll,-2*Math.PI,u)+.18*hop;
  mesh.rotation.set(d.pitch*(1-u)+.45*Math.sin(Math.PI*u)+.044*hop,
    lerp(d.yaw,yawEnd,u)-.11*hop,spin,'YXZ');
  mesh.scale.setScalar(lerp(d.scale,1,sm((u-.35)/.63)));
  d.shadow.visible=b>.88;
  if(!d.landed&&t>=d.time){
   d.landed=true;
   if(t-d.time<.11&&G.state==='play')FINSND.emit(a,{id:'clank',frame:letGo+d.time*30,
     pos:mesh.position,name:d.id==='pistol'?'finPistolDrop':'finDrop',v:.41,max:24})
  }
 }
 function commit(a){
  const d=a.drop;
  if(!d?.landed||d.committed)return false;
  d.committed=true;
  if(MD.loot){
   d.mesh.removeFromParent();
   if(NET.auth()){
    const l=loot('smg',d.end,a.target.rounds,null,d.id);
    l.v.set(0,0,0);l.r=d.angle;l.t0=.4;l.m.rotation.y=l.r;addField(l)
   }
  }else{
   // В режиме флага оставляем физический предмет без подсказки подбора.
   const {x,y,z}=d.end;
   const prop=addProp(d.mesh,new CANNON.Box(new CANNON.Vec3(.074,d.h,.21)),x,y,z,2.5,
     {snd:'finDrop',life:40});
   prop.b.quaternion.copy(d.mesh.quaternion);prop.b.sleep()
  }
  return true
 }
 function end(a){
  if(a.drop&&!a.drop.committed)a.drop.mesh.removeFromParent()
 }
 return {pose,commit,end}
})();
