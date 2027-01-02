// P90. Модель в осях штатного слоя рук. +Y вверх, -Z вперёд.
// Отдельные узлы для съёмной кассеты, зарядной рукоятки и открытого прицела.
function buildP90Art(p){
 const {Mesh,Group,BoxGeometry,CylinderGeometry,LatheGeometry,Vector2,Shape,Path,ExtrudeGeometry}=T;
 const half=Math.PI/2, tau=4*half, sides=[-1,1];
 const voids=0x070809,black=0x131517,slate=0x25292b,poly=0x313336,graphite=0x393b3d,steel=0x505356,edge=0x797975;
 const tint=new T.Color(),v2=path=>path.map(([x,y])=>new Vector2(x,y));
 let seed=36901;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grain=canvas(256,256,(c,w,h)=>{
  const img=c.createImageData(w,h),pixels=img.data;
  for(let j=0;j<pixels.length;j+=4){
   const r=202+(rand()+rand()+rand()-1.5)*29;
   pixels[j]=r+1;pixels[j+1]=r;pixels[j+2]=r-2;pixels[j+3]=255
  }
  c.putImageData(img,0,0);
  for(let i=0;i<120;i++){
   c.fillStyle=i%2?'rgba(50,42,37,.21)':'rgba(246,236,212,.4)';
   c.fillRect(rand()*w,rand()*h,.3+rand()*.6,1+rand()**3*14)
  }
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;grain.colorSpace=T.NoColorSpace;
 const finish=(roughness,metalness,bumpScale)=>std({map:grain,bumpMap:grain,vertexColors:true,roughness,metalness,bumpScale,envMapIntensity:.58});
 const shell=finish(.69,.085,.000194),alloy=finish(.433,.56,.000059);
 // Внутри литого полимера блик уходит в тёплый тон даже на фоне яркого неба.
 // Наследование сохраняет обработку света при копировании материалов для рук и меню.
 class Smoked extends T.MeshStandardMaterial{
  onBeforeCompile(shader){
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float tintedLuma=dot(outgoingLight,vec3(.34,.58,.08));
    vec3 cognac=vec3(1.36,.72,.31)*tintedLuma;
    outgoingLight=mix(outgoingLight,cognac,.79)*.78;
    #include <opaque_fragment>`)
  }
 }
 const clear=new Smoked({envMap:shell.envMap,map:grain,vertexColors:true,roughness:.28,metalness:.11,
  envMapIntensity:.45,transparent:true,opacity:.47,depthWrite:false});
 const brass=new Smoked({envMap:shell.envMap,vertexColors:true,roughness:.415,metalness:.285,envMapIntensity:.42});
 const simple=std({vertexColors:true,roughness:.63,metalness:.265});
 p.world=new Group();
 function make(full){
  const bins=new Map();
  function add(raw,x,y,z,color,mat,bevel=false){
   const g=raw.index?raw.toNonIndexed():raw;
   g.translate(x,y,z);
   if(!full){g.deleteAttribute('uv');mat=simple}
   const {position:a,normal:n,uv}=g.attributes,C=new Float32Array(a.count*3);
   tint.set(color);
   for(let i=0;i<a.count;i++){
    const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i);
    const q=Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)));
    const shine=full&&bevel&&color!==voids?(1-q)*(mat===alloy?.164:.046)*(.12+.88*Math.sin(X*.181+Y*.107-Z*.05)**2):0;
    let lum=.90+.10*n.getY(i);
    if(full&&mat===shell&&Y<10&&Z>-100){
     lum*=1-.23*Math.exp(-Math.abs(Y-4)*.24)-.12*Math.exp(-Math.abs(Z-211)*.23)
    }
    C[i*3]=tint.r*lum+shine;C[i*3+1]=tint.g*lum+.95*shine;C[i*3+2]=tint.b*lum+.85*shine;
    if(uv)uv.setXY(i,(Z+X*.66)/63,(Y-X*.61+Z*.08)/63)
   }
   g.setAttribute('color',new T.BufferAttribute(C,3));
   if(!bins.has(mat))bins.set(mat,[]);
   bins.get(mat).push(g)
  }
  function geo(arr){const g=T.mergeGeometries(arr);g.scale(.001,.001,.001);return g}
  function flush(group){
   if(!full&&group!==p.world)return;
   for(const [mat,arr]of bins){
    const m=new Mesh(geo(arr),mat);m.castShadow=m.receiveShadow=mat!==clear;
    if(mat===clear)m.renderOrder=1;
    group.add(m)
   }
   bins.clear()
  }
  function box(x,y,z,w,h,l,c,m=alloy){add(new BoxGeometry(w,h,l),x,y,z,c,m)}
  function cyl(axis,x,y,z,r,h,c,m=alloy,N=16){
   const g=new CylinderGeometry(r,r,h,full?N:8);
   if(axis==='x')g.rotateZ(-half);else if(axis==='z')g.rotateX(half);
   add(g,x,y,z,c,m)
  }
  function lathe(profile,y,c,m=alloy,N=24){
   add(new LatheGeometry(v2(profile),full?N:10).rotateX(half),0,y,0,c,m)
  }
  function ex(points,depth,b,holes=[]){
   const s=new Shape(v2(points));
   for(const hole of holes){
    const rim=v2(hole);
    if(T.ShapeUtils.isClockWise(rim))rim.reverse();
    s.holes.push(new Path(rim))
   }
   return new ExtrudeGeometry(s,{depth,bevelEnabled:full&&b>0,bevelSize:b,bevelThickness:b,bevelSegments:b>1.8?3:1})
  }
  function side(points,width,c,b=.35,x=0,m=alloy,holes=[]){
   add(ex(points,width,b,holes).rotateY(-half),x+width/2,0,0,c,m,b>0)
  }
  function run(points,start,end,c,b=.38,m=alloy){
   add(ex(points,end-start,b),0,0,start,c,m,b>0)
  }
  function smooth(pts,steps=4){
   const out=[];
   for(let i=0;i<pts.length;i++){
    const p=pts[i],a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];
    for(let j=0;j<(full?steps:2);j++){
     const t=j/(full?steps:2),u=(1-t)**2*.5,v=t*t*.5;
     out.push([a[0]*u+p[0]*(1-u-v)+b[0]*v,a[1]*u+p[1]*(1-u-v)+b[1]*v])
    }
   }
   return out
  }
  function pin(x,y,z,r){
   const s=Math.sign(x);
   cyl('x',x,y,z,r+.6,.54,voids,alloy,20);
   cyl('x',x+s*.5,y,z,r,.72,steel,alloy,20);
   cyl('x',x+s*.92,y,z,r*.49,.28,voids,alloy,6)
  }
  // Корпус от затыльника до передней скобы. Контур и оба отверстия сквозные.
  const outline=smooth([[-181,-17],[-173,-13],[-99,-13],[-89,2],[215,2],[236,4],[295,5],[305,4],[306,-5],[306,-96],[293,-99],[159,-101],[98,-105],[60,-117],[24,-121],[3,-116],[-23,-99],[-81,-97],[-124,-112],[-147,-111],[-158,-92],[-149,-72],[-146,-58],[-150,-47],[-174,-39],[-182,-35]]);
  const front=smooth([[-104,-39],[-93,-27],[-33,-25],[-12,-29],[-6,-46],[-3,-74],[-12,-84],[-76,-85],[-93,-82],[-97,-66]]);
  const rear=smooth([[34,-42],[42,-29],[68,-22],[119,-22],[141,-33],[137,-48],[103,-62],[78,-72],[65,-94],[49,-99],[43,-90]]);
  side(outline,28,poly,3.3,0,shell,[front,rear]);
  side(smooth([[-39,-26],[-28,-28],[-27,-35],[-25,-51],[-32,-61],[-37,-61],[-36,-55],[-33,-49],[-35,-37]]),12,black,.94,0,shell);
  const panel=smooth([[80,1],[218,1],[226,5],[298,5],[303,-8],[303,-95],[293,-97],[140,-99],[81,-107],[69,-103],[77,-81],[118,-64],[148,-53],[151,-37],[143,-24],[121,-17],[76,-15]]);
  side(panel,37,slate,2.6,0,shell);
  side([[304,6],[309,6],[315,2],[316,-89],[311,-97],[304,-96]],43,black,1.45,0,shell);
  run([[-20,0],[-20,6],[-15,8.5],[15,8.5],[20,6],[20,0],[14,-8],[-14,-8]],-99,301,slate,1,shell);
  side([[-51,-85],[-47,-79],[-32,-76],[-24,-77],[-14,-85]],34,slate,.71,0,shell);
  box(0,36,-130,28,9,52,slate);
  box(0,2,-18,56,6,54,black);
  if(full){
   // Передний упор, мягкие канавки на опоре, рифление затыльника.
   for(const s of sides){
    side(smooth([[-172,-20],[-126,-21],[-116,-27],[-120,-33],[-146,-34],[-152,-43],[-168,-37]]),2,slate,.52,s*17.4,shell);
    for(let i=0;i<6;i++){
     const y=-48-i*7,z=-126+Math.sin(i*.68)*3;
     side([[z-10,y],[z+10,y+1],[z+11,y-1],[z-11,y-2]],1.26,slate,.22,s*17.29,shell)
    }
    for(let i=0;i<6;i++){
     const y=-50-i*7,z=13+i*.92;
     side([[z-9,y],[z+9,y+1],[z+10,y-1],[z-9,y-2]],1.26,slate,.24,s*17.29,shell)
    }
    side([[306,0],[312,-2],[313,-85],[307,-91]],.7,graphite,.2,s*23,shell);
    for(const [z,y,r] of [[-123,-29,3.4],[-14,-18,4.2],[37,-16,3.3],[28,-101,4.8]])pin(s*17.42,y,z,r);
    for(const [z,y,r] of [[168,-39,4.5],[278,-77,4.5],[183,-82,3.7]])pin(s*21.25,y,z,r);
    cyl('x',s*18,-84,-33,8,2,black,shell);
    cyl('x',s*19.1,-84,-33,5.7,1,graphite,alloy);
    side([[-37,-83],[-35,-80],[-30,-76],[-28,-80],[-31,-84]],2,steel,.35,s*20.43);
    side(smooth([[229,-7],[284,-7],[296,-11],[296,-27],[287,-30],[231,-30],[224,-25],[224,-15]]),1,black,.52,s*21.1,shell);
    side(smooth([[233,-10],[284,-10],[293,-13],[293,-23],[284,-27],[230,-27],[226,-22],[226,-14]]),1,poly,.41,s*22.05,shell);
    side([[207,-17],[208,-10],[212,-8],[213,-19],[209,-32],[206,-31]],.92,black,.18,s*21.19,shell);
    side(smooth([[235,-67],[263,-66],[266,-71],[261,-76],[236,-77],[232,-72]]),1.1,voids,.42,s*21.08,shell)
    box(s*18.4,7.4,261,3.4,3.6,78,poly,shell);
    for(let i=0;i<3;i++)box(s*21.2,-71,137+7.2*i,1.1,3,3.6,graphite,shell)
   }
   for(let i=0;i<14;i++)box(0,9.25,230+5.2*i,31,1.24,2.1,poly,shell);
   for(const s of sides){
    side([[219,0],[219,15],[222,17],[231,8],[231,-2]],3,slate,.26,24.2*s,shell);
    box(21*s,1,222,5,7,7,slate,shell)
   }
   for(let i=0;i<20;i++)box(0,-4.6*i,316.84,39,2,1.75,slate,shell);
   box(0,-99,194,24,3,70,black,shell);box(0,-100.6,194,19,1,60,voids,shell)
  }
  // Открытая шахта под мостиком направляющей.
  side([[-194,-12],[-192,8],[-179,14],[-102,14],[-90,6],[-87,-11],[-97,-18],[-179,-18]],36,slate,1.1);
  side([[-179,9],[-168,27],[-150,35],[-109,36],[-98,29],[-91,11]],34,graphite,1);
  for(const s of sides){
   side([[-147,34],[-120,40],[30,40],[40,35],[34,24],[19,-4],[-25,-4],[-50,22],[-114,24]],5,slate,.7,s*26,alloy,
    [[[-112,29],[-50,29],[-33,30],[-46,35],[-109,35]]]);
   if(full){
    side([[-109,24],[-45,24],[-19,-2],[-38,-1],[-64,18],[-107,18]],4,black,.55,s*26);
    side([[-65,31],[-59,36],[25,36],[32,26],[23,12],[-28,12]],4,graphite,.58,s*30);
    for(const z of [-38,16])pin(s*32.6,26,z,4.1);
    for(let i=0;i<5;i++)box(s*32.6,23,-21+5.6*i,1.3,15,2,slate);
    side([[-167,0],[-164,6],[-68,6],[-66,0],[-70,-4],[-162,-4]],6,voids,.44,s*20);
    pin(s*18.29,20,-138,4.8);
    for(let i=0;i<3;i++)box(s*18.24,21,-124+5*i,1.1,10,2,black)
   }
  }
  run([[-29,39.8],[-29,42],[-22,44],[22,44],[29,42],[29,39.8]],-153,39,black,.38);
  run([[-12,41],[-12,45],[12,45],[12,41]],-153,56,graphite,.35);
  if(full){
   for(let i=0;i<21;i++){
    const z=-151+10*i;
    run([[-9,44],[-12,46],[-10,48],[10,48],[12,46],[9,44]],z,z+5.5,steel,.25)
   }
   lathe([[5.5,-248],[11.5,-248],[12.4,-247],[12.4,-241],[10,-240],[10,-218],[12,-217],[12,-212],[11,-211],[11,-203],[8,-202],[8,-191],[5.5,-191],[5.5,-248]],0,graphite);
   for(let i=0;i<6;i++){
    const angle=i*tau/6;
    add(new BoxGeometry(4,2.3,24).translate(0,10,-229).rotateZ(angle),0,0,0,slate,alloy);
    add(new BoxGeometry(5.4,.8,17).translate(0,9.9,-229).rotateZ(angle+tau/12),0,0,0,voids,alloy)
   }
   lathe([[8,-205],[13,-203],[13,-201],[12,-200],[12,-194],[14,-193],[14,-189],[8,-189]],0,steel);
   cyl('z',0,0,-226,5.5,23,voids);
   lathe([[5.6,-248.12],[9.8,-248.12],[10.2,-248.29],[11.5,-248.29],[11.5,-247.9]],0,black)
  }else cyl('z',0,0,-218,12,60,graphite);
  flush(p.root);
  // Отделяем полимер корпуса от деталей магазина. Флаги остаются после клонирования рук.
  if(full)for(const part of p.root.children){
   if(part.material!==shell)continue;
   const housing=part.material=shell.clone();
   housing.userData.rifleStock=true;
   housing.userData.weaponMetal=true;
   housing.color.setHex(0xfff5ec);
  }
  for(const s of sides){
   box(s*30,2,-135,18,6.5,10,steel);
   side([[-149,3],[-145,8],[-123,8],[-121,-5],[-145,-5]],11,black,.89,s*41,shell);
   if(full)for(let i=0;i<5;i++)box(s*47.36,1.9,-143+i*4.41,1.4,10,2,graphite,shell)
  }
  flush(p.bolt);
  // Целик и мушка на общей линии штатного механического прицела.
  box(0,50,-132,23,12,27,slate);box(0,50,21,24,12,32,slate);
  if(full){
   for(const s of sides){
    for(const z of [16,-132])box(12*s,48,z,3.4,6.5,27,black);
    side([[-146,49],[-140,80],[-134,87],[-127,84],[-123,69],[-116,50]],3,slate,.54,12*s);
    side([[-143,53],[-136,77],[-132,82],[-128,79],[-125,64],[-121,53]],1,graphite,.4,13.8*s);
    side([[-9,50],[7,73],[14,77],[24,76],[33,63],[38,50]],4,slate,.49,12*s);
    side([[-4,51],[7,64],[11,66],[30,64],[34,51]],1.6,graphite,.28,14*s);
    side([[-88,44],[-64,54],[-45,57],[-22,54],[-14,44]],3.2,slate,.36,10*s);
    for(let j=0;j<4;j++)box(s*14.75,59.5,6+j*2,1.1,7,1,steel);
    pin(15.02*s,62,22,4.16)
   }
   box(0,68,-132,2.1,26,3,black);box(0,81.2,-130.1,1.7,1.6,.85,0xffcf82);
   box(0,56,-132,11,5,11,black);
   cyl('y',0,59.5,-132,4.6,4,graphite);
   for(let i=0;i<10;i++)box(0,56.25,9+i*2.75,18,1.6,1.1,steel);
   box(0,49,-53,19,7,44,slate);
   lathe([[5.2,16],[9,16],[9.9,17],[10,23],[9,25],[5.2,25],[5.2,16]],82,slate,alloy,32);
   lathe([[5.2,25.08],[9,25.08],[9,25.21],[5.6,25.21],[5.2,25.08]],82,black,alloy,32);
   side([[3,53],[11,72],[19,78],[24,75],[31,55]],11,slate,.5);
   box(0,63,27,3,7,1.25,steel);
   for(const s of sides)box(s*6.8,69,27,.9,4,1.4,edge)
  }else{
   box(0,69,21,10,31,9,slate);box(0,68,-132,4,26,4,slate)
  }
  flush(p.sight);
  if(!full){
   box(0,22,65,43,27,302,0x715535);box(0,22,198,44,29,30,black);
   flush(p.world);return
  }
  // Полупрозрачная кассета и выступы на поверхности литья.
  const wall=[[-19,10],[-22,13],[-22,33],[-19,36],[19,36],[22,33],[22,13],[19,10]];
  run(wall,-83,214,0x6c4323,.62,clear);
  run([[-18,11],[-20,16],[-20,28],[-18,35],[18,35],[20,28],[20,16],[18,11]],-84,-75,black,.43,shell);
  for(const s of sides){
   box(s*21.99,15,61,1.7,2.2,278,0x83572f,clear);
   box(s*21.99,31,61,1.7,1.4,278,0x926336,clear);
   box(s*18.55,36.6,60,1.86,1.05,272,0x805637,clear);
   box(s*21.58,34.72,57,1,.68,266,0x2d1e14,clear);
   box(s*16.61,36.66,59,.62,.41,270,0x402413,clear);
   for(let j=0;j<4;j++)cyl('y',s*13.5,36.74,-31+55*j,1.79,.36,0x633b24,clear,10);
   for(let j=0;j<20;j++)box(s*22.6,27,-55+j*11.87,1.2,j%5?3:7,.78,0xb49764,clear);
   for(let j=0;j<6;j++)box(s*16.4,36.7,145+5.2*j,8.4,1.1,1.3,0x9b6e3f,clear)
  }
  for(let i=0;i<4;i++)run(wall,-59+64*i,-57.7+64*i,0x835f38,0,clear);
  run(wall,205,216,slate,.55,shell);
  cyl('y',0,18,198,17.1,15,black,shell,24);
  cyl('y',0,29.3,198,17.4,9.8,graphite,shell,24);
  cyl('y',0,34,198,13.6,1.3,black,shell,24);
  for(const s of sides){
   side([[181,10],[182,28],[192,35],[212,35],[215,30],[215,10]],1.9,slate,.53,s*22,shell);
   for(let j=0;j<5;j++)box(s*23.43,21,190+4*j,1.15,16,1.7,graphite,shell)
  }
  flush(p.mag);
  // Одна отрисовка всех патронов. У каждого клона свой счётчик экземпляров.
  const radial=(path,c)=>add(new LatheGeometry(v2(path),8).rotateZ(-half),0,0,0,c,brass);
  radial([[0,-18.6],[3.59,-18.6],[3.59,-17.3],[3.1,-17.3],[3.14,-16.6],[3.63,-16.34],[3.47,6.6],[2.74,8.4],[2.66,10.9],[0,10.9]],0xc28d44);
  radial([[2.52,10.8],[2.47,13],[1.83,16.5],[.49,19],[0,19]],0xaa5932);
  cyl('x',-18.65,0,0,1.95,.28,0x927549,brass,8);
  const ammo=new T.InstancedMesh(geo(bins.get(brass)),brass,50);
  ammo.name='p90_charge';
  const origin=new T.Matrix4();
  for(let i=0;i<50;i++)ammo.setMatrixAt(i,origin.makeTranslation(0,i%2?.0184:.0272,.175-.00478*i));
  ammo.castShadow=false;ammo.receiveShadow=true;ammo.computeBoundingSphere();ammo.computeBoundingBox();
  p.mag.add(ammo);bins.clear();
  box(0,23,0,36.7,18,5.2,0x82531c,shell);
  box(0,32.4,0,37.3,1.5,4.7,0xcf8927,shell);
  const follower=new Group();follower.name='p90_follower';p.mag.add(follower);flush(follower);
  // У пустой кассеты под полимером видна пружина. Растяжение идёт по
  // продольной оси, отдельные экземпляры для оружия в руках и на земле.
  class Spring extends T.Curve{
   getPoint(t,v=new T.Vector3()){
    const a=t*tau*13;
    return v.set(.015*Math.cos(a),.0075*Math.sin(a),.12*t)
   }
  }
  const coil=new Mesh(new T.TubeGeometry(new Spring(),156,.00063,4),simple);
  const wire=coil.geometry.attributes.position;
  const colors=new Float32Array(wire.count*3);colors.fill(.097);
  coil.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  coil.position.set(0,.023,-.076);coil.name='p90_spring';p.mag.add(coil);
  p.setRounds=(value,clone)=>{
   const n=Math.max(0,Math.min(50,value|0));
   const rounds=clone?clone.getObjectByName('p90_charge'):ammo;
   const plate=clone?clone.getObjectByName('p90_follower'):follower;
   const spring=clone?clone.getObjectByName('p90_spring'):coil;
   if(rounds){rounds.count=n;rounds.visible=n>0}
   const z=.1732-.00478*n;
   if(plate)plate.position.z=z;
   if(spring)spring.scale.z=(z+.0734)/.12
  };
  p.setRounds(50)
 }
 make(true);make(false)
 // Одна трафаретная маркировка на обеих половинах корпуса.
 const stamp=canvas(512,160,(ctx,w,h)=>{
  ctx.fillStyle='#dedbcb';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 91px Arial';ctx.fillText('P90',93,72,175);
  ctx.fillRect(194,18,3,96);
  ctx.font='bold 53px Arial';ctx.fillText('lmpressme',350,42,285);
  ctx.font='34px monospace';ctx.fillText('LMP  06  050',350,100);
  ctx.globalCompositeOperation='destination-out';
  ctx.fillStyle='rgba(0,0,0,.48)';
  for(let i=0;i<1312;i++)ctx.fillRect(rand()*w,rand()*h,1+rand()*4,rand()*3)
 });
 const foil=new T.MeshStandardMaterial({map:stamp,alphaTest:.37,roughness:.76,metalness:.13,color:0x969385});
 for(const s of sides){
  const plate=new Mesh(new T.PlaneGeometry(.064,.019),foil);
  plate.position.set(s*.02118,-.045,.221);
  plate.rotation.y=half*s;p.root.add(plate)
 }
}
