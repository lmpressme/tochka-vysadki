// Проверяем весь путь центра гранаты, включая первые 45 см от руки.
// На скорости броска за один шаг Cannon она пролетает до 40 см.
const fragMotion=(()=>{
 const radius=.035;
 const lo=V3(),hi=V3(),o=V3(),d=V3(),delta=V3(),normal=V3();
 function sweep(start,end){
  delta.subVectors(end,start);
  let t=1,push=0,hit=false;
  function test(a,b,cos=1,sin=0){
   lo.copy(a).addScalar(-radius);hi.copy(b).addScalar(radius);
   const h=rayBox(o,d,lo,hi,t);
   let axis,side,depth=0;
   if(h){
    [t,axis,side]=h
   }else{
    // Створка может повернуться прямо на гранату. Выходим через ближнюю грань.
    depth=Infinity;
    for(let i=0;i<3;i++){
     const k='xyz'[i],u=o[k]-lo[k],v=hi[k]-o[k];
     if(u<0||v<0)return;
     if(u<depth){depth=u;side=-1;axis=i}
     if(v<depth){depth=v;side=1;axis=i}
    }
    if(depth<=1e-6&&d['xyz'[axis]]*side>=0)return;
    t=0
   }
   normal.set(0,0,0).setComponent(axis,side);
   normal.set(normal.x*cos+normal.z*sin,normal.y,-normal.x*sin+normal.z*cos);
   push=depth;hit=true
  }
  o.copy(start);d.copy(delta);
  const x0=Math.min(start.x,end.x)-radius,x1=Math.max(start.x,end.x)+radius;
  const z0=Math.min(start.z,end.z)-radius,z1=Math.max(start.z,end.z)+radius;
  // Сетчатое ограждение пропускает пули (nb), но задерживает гранаты.
  for(const c of near(x0,x1,z0,z1))if(!c.off&&!c.door)test(c.a,c.b);
  for(const door of DOORS){
   const h=door.h;
   if(door.broken||h.x<x0-1.2||h.x>x1+1.2||h.z<z0-1.2||h.z>z1+1.2)continue;
   const c=Math.cos(door.ang),s=Math.sin(door.ang);
   o.subVectors(start,h);o.set(o.x*c-o.z*s,o.y,o.x*s+o.z*c);
   d.set(delta.x*c-delta.z*s,delta.y,delta.x*s+delta.z*c);
   test(DA,DB,c,s)
  }
  return hit?{t,push,n:normal.clone()}:null
 }
 function release(aim){
  const start=eyeP(),end=cam.position.clone().addScaledVector(aim,.45);
  const h=sweep(start,end);
  // Запас на округление сетевых координат до сантиметра.
  return h?start.lerp(end,h.t).addScaledVector(h.n,h.push+.012):end
 }
 // Один кадр может включать три шага физики. Локальные и сетевые
 // гранаты проверяются после каждого, до следующей проверки Cannon.
 CW.addEventListener('postStep',()=>{
  for(const p of PROPS){
   if(!p.gren||p.b.sleepState===2)continue;
   const b=p.b,start=b.previousPosition,end=b.position;
   const h=sweep(start,end);
   if(!h)continue;
   const n=h.n,v=b.velocity,impact=-v.dot(n);
   const at=V3().copy(start).lerp(end,h.t).addScaledVector(n,h.push+.001);
   if(impact>0){
    const drag=.83,rebound=impact>.65?.41:0;
    v.scale(drag,v);
    v.x+=n.x*impact*(drag+rebound);
    v.y+=n.y*impact*(drag+rebound);
    v.z+=n.z*impact*(drag+rebound);
    b.angularVelocity.scale(.8,b.angularVelocity);
    // После отскока оставшееся время шага тоже проверяем до следующего препятствия.
    const next=at.clone().addScaledVector(v,(1-h.t)*CW.dt),second=sweep(at,next);
    if(!second)at.copy(next);
    else at.lerp(next,second.t).addScaledVector(second.n,second.push+.001);
    if(impact>1.6&&G.t-(p.ct??-1)>.1){
     p.ct=G.t;play('bounce',{v:clamp(impact*.07,.04,.4),pos:at,max:22})
    }
   }
   end.copy(at);b.aabbNeedsUpdate=true
  }
 });
 return {radius,release}
})();
