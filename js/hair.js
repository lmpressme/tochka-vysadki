/* Волосы в координатах исходной головы. Общая геометрия и текстура
   для лобби и сетевых бойцов, на каждом скелете своё крепление. */
const fitHair=(()=>{
 const styles=new Map(),worn=new WeakMap();
 const {sin,cos,PI}=Math;
 const fade=(a,b,x)=>sm((x-a)/(b-a));
 let texture;
 function fibers(){
  if(texture)return texture;
  let seed=56401;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  texture=canvas(768,512,(c,w,h)=>{
   c.fillStyle='#85817e';c.fillRect(0,0,w,h);
   for(let k=0;k<3100;k++){
    const x=random()*w,phase=random()*6.28,a=.1+2.3*random();
    const shine=random()**2;
    c.lineWidth=.5+random()*1.9;c.strokeStyle='rgba('+(shine>.45?'255,251,246':'19,17,16')+','+(.17+random()*.51)+')';
    c.beginPath();
    for(let j=0;j<=32;j++)c.lineTo(x+a*sin(.17*j+phase)+sin(j*.64+phase)*.36,h*j/32);
    c.stroke()
   }
   const pixels=c.getImageData(0,0,w,h),q=pixels.data;
   for(let i=0;i<q.length;i+=4){
    const t=1+.19*(random()-.5);
    q[i]*=t;q[i+1]*=t;q[i+2]*=t
   }
   c.putImageData(pixels,0,0)
  });
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  return texture
 }
 function build(person){
  let seed=person==='aslan'?52462:24865;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const map=fibers(),ash=person==='maxim';
  const v=[],uv=[],idx=[],col=[],tint=ash?[.133,.097,.068]:[.058,.045,.037];
  // Hair paths are authored in millimetres, with positive depth towards the nose.
  function strip(nx,ny,point){
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [x,y,z,b,u,t]=point(i/nx,j/ny);
    const k=v.length/3;
    v.push(x*.001,y*.001,-z*.001);
    uv.push(u,t);col.push(b*tint[0],b*tint[1],b*tint[2]);
    if(i&&j)idx.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)
   }
  }
  // Short crew cut, with a higher swept top and close-cropped temples.
  function crop(u,t,offset=0){
   const a=u*PI*2,front=cos(a),side=sin(a);
   const fringe=fade(.31,ash?.78:.86,front),rear=fade(-.13,-.81,front);
   // A short taper into the painted stubble. The ear peak falls just below the temples.
   const edge=1668+(ash?83:90)*fringe-49*rear+30*Math.exp(-((front+.05)**2)*17)
      -13*Math.exp(-((front-.32)**2)*51)-5*fade(.78,1,front)
      +(ash?2:1.4)*sin(14*a+.2)+cos(23*a-.25)+(ash?4*sin(3*a):0)*fringe;
   const theta=Math.acos((edge-1704)/111)*t;
   const r=sin(theta),high=fade(1.21,.48,theta);
   const quiff=fade(.15,.96,front)*fade(.01,.55,theta)*fade(1.05,.64,theta);
   const wave=(.54*sin(18*a+theta*8)+.7*cos(14*a+theta*4))*fade(0,.48,theta);
   const d=offset+high*(ash?10:4)+quiff*(ash?8:1.7)+wave;
   const y=1704+(111+d)*cos(theta);
   const blend=fade(.73,.99,t);
   const temple=fade(.79,.18,Math.abs(front))*fade(.41,.94,theta);
   const occiput=fade(.08,-.52,front)*fade(.88,.48,t);
   const x=(91.5+d*.73-blend*(2+2.5*fringe)+temple*5.5+occiput*(ash?1.5:2.5))*side*r+front*r*high*(ash?8:-3);
   const z=49-1.76*temple+(112+d*.66-blend*(6+3*fringe)+6*rear*fade(.73,1,t)+3.5*occiput)*front*r;
   return V3(x,y,z)
  }
  const fadeLine=(u,t)=>.78+.19*t+fade(.77,1,t)*(.75+(ash?.28:.48)*fade(.96,-.54,cos(6.28*u)));
  strip(120,24,(u,t)=>[...crop(u,t).toArray(),fadeLine(u,t),u,t]);
  strip(120,2,(u,t)=>[...crop(u,1).lerp(V3(0,1690,48),t*.24).toArray(),fadeLine(u,1)-.19*t,u,t*.1]);
  const capCount=idx.length;
  for(let i=0;i<2740;i++){
   const u=rnd(),t=Math.sqrt(rnd())*.99;
   const high=fade(.93,.52,t),hue=.61+1.34*rnd()**2;
   const root=crop(u,t,-.7),length=.6+rnd()*1.2+(ash?2.25:1.2)*high;
   const reach=.001+.0032*rnd();
   const sweep=high*(.51+rnd()*.7);
   const twist=ash?.014:-.009;
   strip(1,3,(a,j)=>{
    const q=crop(u+(a-.5)*reach*(1-.91*j)-j*sweep*twist,t-.093*j,length*(.82*sin(j*2.3)+.21*j));
    q.x+=j*sweep*(ash?6.4:-3);q.y+=j*.35;q.z-=j*sweep*4.7;
    q.lerp(root,.19*(1-j));
    return [q.x,q.y,q.z,fadeLine(u,t)*hue*(.66+.51*j),u+a*reach,t+j*.12]
   })
  }
  // Along the forehead the short hairs point up. At the nape they taper down.
  for(let i=0;i<1550;i++){
   const u=rnd(),t=.89+.136*rnd(),hue=.65+rnd()*.92;
   const reach=.00056+rnd()*.0024,up=cos(u*2*PI)>.57;
   const length=up?(.035+.078*rnd()):(.026+.071*rnd());
   strip(1,2,(a,j)=>{
    const p=crop(u+(a-.5)*reach*(1-.91*j)+.004*j,up?t-j*length:t+j*length,up?.56+1.18*sin(j*2.15):1.46-.66*j);
    return [p.x,p.y,p.z,fadeLine(u,t)*hue,u+a*reach,t+j*.081]
   })
  }
  // Short, staggered locks along the forehead break up the otherwise even edge.
  for(let i=0;i<(ash?525:230);i++){
   const u=.243*rnd()-.121;
   const length=(ash?.19:.125)+rnd()*.14;
   const width=.0012+rnd()*.0048;
   const top=(ash?5.6:2.2)*(.56+rnd()*.78),root=.98+rnd()*.059;
   const curve=(ash?.036:-.021)*(.71+rnd()*.46)*fade(.126,.073,Math.abs(u));
   const tone=.52+rnd()**2*1.37;
   strip(1,4,(a,j)=>{
    const t=root-length*j;
    const s=u+curve*j+(a-.5)*width*(1-.97*j);
    const p=crop(s,t,top*sin(j*PI));
    p.y+=top*j*1.2;
    return [p.x,p.y,p.z,tone*(.8+.41*j),u+a*width,t]
   })
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',v,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.81,metalness:0,envMapIntensity:.13,bumpMap:map,bumpScale:.00016});
  const m=new T.Mesh(geo,mat);
  m.matrix.copy(SINV[SOL.bones.indexOf('head')]);m.matrixAutoUpdate=false;m.castShadow=m.receiveShadow=true;
  // Beyond eight metres the tiny tips fall below one pixel. Keep the same
  // scalp and texture, without sending the individual locks to the GPU.
  const lite=new T.BufferGeometry();
  for(const [name,a] of Object.entries(geo.attributes))lite.setAttribute(name,a);
  lite.setIndex(geo.index);lite.setDrawRange(0,capCount);
  const far=m.clone();far.geometry=lite;
  const lod=new T.LOD();
  lod.addLevel(m,0);lod.addLevel(far,8,.12);
  lod.name=person+'-hair';return lod
 }
 return function fitHair(actor,person,helmet=true,mask=false){
  const prev=worn.get(actor.B.head);
  if(prev)prev.visible=false;
  if((person!=='aslan'&&person!=='maxim')||mask||helmet)return;
  if(!styles.has(person))styles.set(person,build(person));
  if(prev?.name===person+'-hair'){prev.visible=true;return}
  if(prev)actor.B.head.remove(prev);
  const locks=styles.get(person).clone();
  actor.B.head.add(locks);worn.set(actor.B.head,locks)
 }
})();
