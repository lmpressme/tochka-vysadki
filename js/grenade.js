// Проверяем весь путь центра гранаты, включая первые 45 см от руки.
// На скорости броска за один шаг Cannon она пролетает до 40 см.
const fragMotion=(()=>{
 const scale=1.2,radius=.035*scale;
 // Одна общая сетка корпуса и металлическая окантовка для всех трёх видов.
 // На крупном плане отделяем швы от матовой эмали, не раздувая силуэт.
 let sample;
 function model(){
  if(sample)return sample.clone();
  const m=sample=new T.Group(),rand=rng(87415);
  const paint=canvas(256,256,(c,w,h)=>{
   const image=c.createImageData(w,h),p=image.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=45-90*j/h,n=rand()+rand()-1;
    const mark=y>17+n*.42&&y<20+n*.42&&rand()>.1;
    const dist=Math.abs(y+2);
    const seam=dist<.52?-32:dist<.89?24:0;
    const wear=n*23+seam+(rand()<.008?61:0)+5*Math.cos(.13*i+.14*j);
    const k=4*(w*j+i);
    p[k]=(mark?167:66)+wear;p[k+1]=(mark?135:70)+wear;p[k+2]=(mark?62:43)+wear;p[k+3]=255
   }
   c.putImageData(image,0,0);
   for(let i=0;i<190;i++){
    const x=w*rand(),y=h*rand();
    c.strokeStyle=rand()>.5?'#c2bba974':'#10120a66';c.lineWidth=.4+rand()*.8;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*9,y+rand()*7-3);c.stroke()
   }
  });
  paint.wrapS=T.RepeatWrapping;
  const enamel=std({map:paint,roughness:.76,metalness:.22,bumpMap:paint,bumpScale:.00015});
  function piece(g,mat){
   const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;m.add(mesh)
  }
  G3.frag.updateWorldMatrix(true,true);
  G3.frag.traverse(o=>{
   if(!o.isMesh)return;
   const surface=o.geometry.clone().applyMatrix4(o.matrixWorld),vertices=surface.attributes.position;
   for(let i=0;i<vertices.count;i++){
    const y=vertices.getY(i);
    vertices.setY(i,y-Math.max(0,y-.012)*.26)
   }
   surface.computeVertexNormals();
   const geo=surface.index?surface.toNonIndexed():surface;
   const a=geo.attributes.position,uv=new T.BufferAttribute(new Float32Array(2*a.count),2);
   for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i),y=a.getY(i);
    uv.setXY(i,.5+Math.atan2(x,z)/(2*Math.PI),.5+y/.09)
   }
   // Не растягиваем потёртости на треугольниках вдоль заднего шва.
   for(let i=0;i<a.count;i+=3){
    const x=uv.getX(i),y=uv.getX(i+1),z=uv.getX(i+2);
    if(Math.max(x,y,z)-Math.min(x,y,z)>.5)
     for(let j=i;j<i+3;j++)if(uv.getX(j)<.5)uv.setX(j,uv.getX(j)+1)
   }
   geo.setAttribute('uv',uv);piece(geo,enamel)
  });
  const band=(radius,height,y)=>new T.CylinderGeometry(radius,radius,height,36).translate(0,y,0);
  const rim=(radius,width,y)=>new T.TorusGeometry(radius,width,6,40).rotateX(Math.PI/2).translate(0,y,0);
  const metal=std({color:0x383a38,roughness:.51,metalness:.62});
  const profile=[[-11,41.8],[11,41.8],[29,30],[31,-11],[28.8,-11],[26.7,28.6],[10,39],[-11,39]];
  const lever=new T.ExtrudeGeometry(new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y))),
   {depth:10,bevelThickness:.62,bevelSize:.54,bevelSegments:2}).translate(0,0,-5).scale(.001,.001,.001);
  const trim=T.mergeGeometries([band(.014,.0075,.0345),rim(.014,.0009,.033),
   rim(.0289,.00073,-.002)].map(g=>g.toNonIndexed()).concat(lever));
  piece(trim,metal);
  piece(T.mergeGeometries([rim(.014,.00042,.0367),new T.TorusGeometry(.009,.00093,7,34)
   .rotateX(.59).translate(-.016,.033,.006)]),M.bright);
  m.scale.setScalar(scale);
  return m.clone()
 }
 // Одна модель, инерция и начальное вращение у бросившего и остальных.
 // В сетевой копии подрыв происходит по событию от владельца.
 function spawn(p,v,remote){
  const copy=remote!==undefined;
  const q=addProp(model(),new CANNON.Sphere(radius),p.x,p.y,p.z,.64,{snd:'bounce',gren:copy?9:2.6});
  if(copy)q.rem=remote;else q.own=1;
  q.b.velocity.copy(v);q.b.angularVelocity.set(7.1,2.4,4.2);
  q.b.linearDamping=.08;q.b.angularDamping=.37;
  return q
 }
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
 // На ровном дворе и за его границей обрабатываем грунт в том же шаге,
 // до проникновения в плоскость и сильного выталкивания сферы решателем.
 function contact(start,end){
  const h=sweep(start,end),b=end.y-gY(end.x,end.z)-radius;
  if(b>=0)return h;
  const a=start.y-gY(start.x,start.z)-radius;
  const t=a>0?a/(a-b):0;
  if(h&&h.t<=t)return h;
  const n=flat0(end.x,end.z)?V3(0,1,0):gN(end.x,end.z);
  return {t,push:Math.max(0,-a),n}
 }
 // Один кадр может включать три шага физики. Локальные и сетевые
 // гранаты проверяются после каждого, до следующей проверки Cannon.
 CW.addEventListener('postStep',()=>{
  for(const p of PROPS){
   if(!p.gren||p.b.sleepState===2)continue;
   const b=p.b,start=b.previousPosition,end=b.position;
   const h=contact(start,end);
   if(!h)continue;
   const n=h.n,v=b.velocity,impact=-v.dot(n);
   const at=V3().copy(start).lerp(end,h.t).addScaledVector(n,h.push+.001);
   if(impact>0){
    const floor=n.y>.64,rolling=floor&&impact<1.5;
    const drag=rolling?Math.exp(-5.7*CW.dt):floor?.59:.7;
    const rebound=impact>1.5?(floor?.15:.19):0;
    v.scale(drag,v);
    v.x+=n.x*impact*(drag+rebound);
    v.y+=n.y*impact*(drag+rebound);
    v.z+=n.z*impact*(drag+rebound);
    b.angularVelocity.scale(rolling?Math.exp(-6*CW.dt):.56,b.angularVelocity);
    if(rolling&&v.lengthSquared()<.22*.22){
     v.setZero();b.angularVelocity.setZero()
    }
    // После отскока оставшееся время шага тоже проверяем до следующего препятствия.
    const next=at.clone().addScaledVector(v,(1-h.t)*CW.dt),second=contact(at,next);
    if(!second)at.copy(next);
    else at.lerp(next,second.t).addScaledVector(second.n,second.push+.001);
    if(impact>1.6&&G.t-(p.ct??-1)>.1){
     p.ct=G.t;play('bounce',{v:clamp(impact*.07,.04,.4),pos:at,max:22})
    }
   }
   end.copy(at);b.aabbNeedsUpdate=true
  }
 });
 return {radius,scale,release,model,spawn}
})();
