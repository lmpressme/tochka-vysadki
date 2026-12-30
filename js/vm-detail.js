// Один набор деталей для вида от первого лица и для оружия на земле.
// Локально размеры в миллиметрах. Исходные меши GLB и их UV остаются нетронутыми.
const primaryModels = Object.create(null);
let primaryLook='karst';

function buildPrimaryModels(){
 const smg=VMD.smg, iron=VMD.opt.iron;
 smg.remove(smg.smg,smg.smg_mag);
 iron.remove(...iron.children);
 const gltf=M.t_smg.clone();
 gltf.aoMap=TX.t_smg_r;gltf.aoMapIntensity=.58;
 gltf.color.setRGB(.54,.50,.46);gltf.metalness=.76;gltf.roughness=1.22;
 gltf.normalScale.set(1.22,1.22);
 const graphite=M.t_pistol.clone();
 graphite.color.setRGB(.65,.65,.64);graphite.metalness=.82;graphite.roughness=1.22;
 graphite.aoMap=TX.t_pistol_r;graphite.aoMapIntensity=.56;
 VMD.pistol.traverse(o=>{if(o.isMesh&&o.material===M.t_pistol)o.material=graphite});
 // Небольшие потёртости на выступах и матовые пятна воронения.
 let seed=19;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const patina=canvas(512,512,(c,W,H)=>{
  c.fillStyle='#dddddd';c.fillRect(0,0,W,H);
  for(let i=0;i<700;i++){
   const x=random()*W,y=random()*H,r=3+random()*54;
   const p=c.createRadialGradient(x,y,0,x,y,r);
   p.addColorStop(0,random()<.4?'rgba(68,65,53,.13)':'rgba(255,255,255,.3)');
   p.addColorStop(1,'rgba(200,200,200,0)');c.fillStyle=p;c.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let i=0;i<1400;i++){
   const x=random()*W,y=random()*H,k=random()**4;
   c.strokeStyle=random()<.7?'rgba(250,250,250,.58)':'rgba(50,50,50,.28)';
   c.lineWidth=.3+k*.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+1+k*21,y+random()*5-2);c.stroke()
  }
  const p=c.getImageData(0,0,W,H),d=p.data;
  for(let i=0;i<d.length;i+=4){
   const n=(random()+random()-1)*27;
   d[i]+=n;d[i+1]+=n;d[i+2]+=n
  }
  c.putImageData(p,0,0)
 });
 patina.wrapS=patina.wrapT=T.RepeatWrapping;
 const steel=std({map:patina,bumpMap:patina,bumpScale:.000062,vertexColors:true,roughness:.52,metalness:.61});
 const grip=std({map:patina,bumpMap:patina,bumpScale:.000115,vertexColors:true,roughness:.75,metalness:.10});
 const dark=0x252933,matte=0x30343a,black=0x111418,alloy=0x464950,silver=0x919292;
 const sand=0xa38a67,earth=0x675039;
 const batch=new Map(), tmp=new T.Color();
 // Сварка мелких деталей в один меш на каждый тип покрытия.
 function part(geo,x,y,z,col,m=steel){
  geo.translate(x,y,z);
  const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;
  const uv=new Float32Array(p.count*2),tint=new Float32Array(p.count*3);
  tmp.set(col);
  for(let i=0;i<p.count;i++){
   const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));
   const bevel=1-Math.min(1,Math.max(a,b,d)),edge=Math.min(.25,bevel**1.5*.9);
   const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
   uv[i*2]=(Z*.92+X*.43)/84;uv[i*2+1]=(Y+X*.66-Z*.11)/84;
   const wear=edge*(.32+.68*Math.sin(X*.31+Z*.135)**2)*(m===steel?.58:.093);
   tint[i*3]=tmp.r+wear;tint[i*3+1]=tmp.g+wear;tint[i*3+2]=tmp.b+wear
  }
  g.setAttribute('color',new T.BufferAttribute(tint,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  if(!batch.has(m))batch.set(m,[]);
  batch.get(m).push(g)
 }
 function finish(group){
  for(const [m,list] of batch){
   const g=T.mergeGeometries(list);g.scale(.001,.001,.001);
   const o=new T.Mesh(g,m);group.add(o)
  }
  batch.clear()
 }
 const shape=(pts,d,b=.6)=>new T.ExtrudeGeometry(new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y))),{depth:d,bevelEnabled:b>0,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments:3});
 // Профиль сбоку, профиль вдоль ствола, цилиндры по трём осям.
 const side=(pts,w,c,x=0,b=.6,m=steel)=>part(shape(pts,w,b).rotateY(Math.PI/2),x-w/2,0,0,c,m);
 const run=(pts,a,b,c,e=.65,m=steel)=>part(shape(pts,b-a,e),0,0,-b,c,m);
 const box=(x,y,z,w,h,d,c,m=steel)=>part(new T.BoxGeometry(w,h,d),x,y,z,c,m);
 function rod(ax,x,y,z,r,h,c,m=steel,N=20,r2=r){
  const g=new T.CylinderGeometry(r2,r,h,N);
  if(ax==='x')g.rotateZ(-Math.PI/2);
  if(ax==='z')g.rotateX(Math.PI/2);
  part(g,x,y,z,c,m)
 }
 function bolt(x,y,z,r=3){
  const s=Math.sign(x);
  rod('x',x,y,z,r+.8,1.3,black);rod('x',x+s*.72,y,z,r,.84,silver);
  rod('x',x+s*1.18,y,z,r*.49,.25,black,steel,6)
 }
 function screw(x,y,z,r){
  rod('z',x,y,z,r+.55,.6,black);rod('z',x,y,z+.5,r,.8,alloy);
  rod('z',x,y,z+.97,r*.68,.26,0x6f7072);
  part(new T.BoxGeometry(r*1.45,.44,.18).rotateZ(-.49),x,y,z+1.16,black)
 }
 function ticks(x,y,z,n,dx){
  for(let i=-n;i<=n;i++)box(x+dx*i,y,z,.16,i===0?2.6:i%2?1:1.7,.16,i===0?0xd6c9ad:silver)
 }
 function frame(r,s,h,y,z,c){
  const g=new T.LatheGeometry([[r-s,-h],[r-.45,-h],[r,-h+.45],[r,h-.45],[r-.45,h],[r-s,h],[r-s,-h]].map(a=>new T.Vector2(...a)),48);
  part(g.rotateX(Math.PI/2),0,y,z,c)
 }
 function base(o,tint=gltf,keep=null){
  const q=o.clone();q.material=tint;
  if(keep){
   const g=q.geometry=o.geometry.clone(),idx=g.index.array,p=g.attributes.position,ids=[];
   for(let i=0;i<idx.length;i+=3){
    let x=0,y=0,z=0;
    for(let j=0;j<3;j++){const a=idx[i+j];x+=p.getX(a);y+=p.getY(a);z+=p.getZ(a)}
    if(keep(x*1000/3,y*1000/3,z*1000/3))ids.push(idx[i],idx[i+1],idx[i+2])
   }
   g.setIndex(ids)
  }
  return q
 }
 function create(id,receiver,mag,y,z,muzzle){
  const root=new T.Group(),sight=new T.Group(),carrier=new T.Group(),bolt=new T.Group();
  root.name=id;carrier.name=id+'_mag';sight.name=id+'_iron';bolt.name=id+'_action';
  root.add(receiver,bolt);if(mag)carrier.add(mag);
  smg.add(root,carrier);iron.add(sight);
  const model=primaryModels[id]={root,mag:carrier,sight,bolt,y,z,muzzle};
  return model
 }
 // Надпись на плоской площадке или на развертке барабана.
 function mark(group,str,w,h,x,y,z,angle=0){
  const a=canvas(256,80,(c,W,H)=>{
   c.fillStyle='rgba(228,226,216,.80)';c.textAlign='center';c.textBaseline='middle';
   c.font='bold 60px Arial';c.fillText(str,W/2,H/2+3,240);
   c.globalCompositeOperation='destination-out';
   for(let i=0;i<210;i++)c.fillRect(random()*W,random()*H,random()*5,random()*2)
  });
  const o=new T.Mesh(new T.PlaneGeometry(w/1000,h/1000),new T.MeshBasicMaterial({map:a,transparent:true,depthWrite:false,opacity:.47,alphaTest:.05}));
  o.rotation.y=angle;o.position.set(x/1000,y/1000,z/1000);group.add(o)
 }
 // Целик с открытым окном. Рельеф на цилиндре движется вместе с бликами.
 function drum(r,h,y,z,c){
  const n=168,l=32;
  const g=new T.CylinderGeometry(r-.24,r,h,n,l,true),p=g.attributes.position;
  for(let j=0;j<=l;j++)for(let i=0;i<=n;i++){
   const k=j*(n+1)+i;
   const v=Math.sin(i*Math.PI/4+j*Math.PI/4)*Math.sin(i*Math.PI/4-j*Math.PI/4);
   const u=Math.min(1,j/2,(l-j)/2),s=1+.022*v*u;
   p.setXYZ(k,p.getX(k)*s,p.getY(k),p.getZ(k)*s)
  }
  g.computeVertexNormals();part(g,0,y,z,c)
 }
 function blade(y,z,tip){
  box(0,y-9,z,2.2,17,3,black);
  box(0,y-1,z,1.2,1.8,3.5,tip)
 }
 function ears(pts,w,x,c){
  for(const s of [-1,1])side(pts,w,c,x*s,.32)
 }
 function receiverBack(y,z,w=15){
  run([[-w,y-7],[-w,y-1],[-w+2,y+1],[w-2,y+1],[w,y-1],[w,y-7]],-z-7,-z+4,dark,.55);
  for(const s of [-1,1]){
   const x=(w+3)*s;
   side([[-z-9,y-6],[-z-4,y+.5],[-z+4,y+.5],[-z+3,y-7]],7,matte,x,.5);
   for(let i=0;i<5;i++)box(x+s*3.76,y-3,z-2+i*1.65,.9,5,.62,alloy)
  }
 }
 const karst=create('karst',base(G3.smg),base(G3.smg_mag),.082,-.205,[0,.0075,-.412]);
 {
  // Сохраняем крепление и переднюю мушку исходной модели.
  const o=base(G3.smg_iron,gltf,(x,y,z)=>z<0||y<71.45);
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(z<0&&Math.abs(x)>.007&&y>.065){
    p.setX(i,x*(.68+.13*Math.min(1,(y-.065)*31)));
    p.setY(i,.065+(y-.065)*.55)
   }
   if(z>0){
    p.setX(i,x*.88);p.setY(i,.048+(y-.048)*.83);
    p.setZ(i,z-.003)
   }
  }
  karst.sight.add(o);
  rod('y',0,68,53,6.55,6.2,dark);rod('y',0,70.9,53,6.85,.78,alloy);
  rod('y',0,75,53,6,7.8,matte);
  drum(6.7,7.15,74.9,53,alloy);rod('y',0,78.55,53,6.56,.45,alloy);
  for(const s of [-1,1]){
   const a=[];
   for(let j=0;j<=20;j++){const t=.435+(Math.PI-.87)*j/20;a.push([s*6.17*Math.sin(t),6.17*Math.cos(t)])}
   part(shape(a,3.28,.31).rotateX(-Math.PI/2),0,78.65,53,matte)
  }
  box(0,75.25,59.7,3.25,3.85,.50,matte);
  mark(karst.sight,'1',11,3.95,0,75.34,60);
  for(const s of [-1,1]){
   run([[s*11,48],[s*11,60],[s*12,64],[s*14,64],[s*14,48]],-63,-47,matte,.48);
   box(s*11.9,53.5,63.53,.32,7.4,.14,alloy)
  }
  run([[-9,47],[-9,51],[-7.5,53],[7.5,53],[9,51],[9,47]],-103,-55,dark,.5);
  ticks(0,51,103.59,4,1.14);
  finish(karst.sight);
  receiverBack(47,101);
  // Упор для ладони и торцевое кольцо.
  // Ограничитель за мизинцем. Нижняя планка свободна для опоры ладони.
  side([[112,-6],[137,-6],[129,-16],[124,-28],[113,-27]],20,matte,0,1.25,grip);
  for(let i=0;i<4;i++)box(0,-24+i*2.6,-125.5-i*.68,20,1,1.7,dark,grip);
  rod('z',0,8.5,-369,15.5,48,dark);rod('z',0,8.5,-396,15,5,alloy);
  for(let i=0;i<3;i++)rod('z',0,8.5,-352-i*2.6,15.89,1.1,black);
  finish(karst.root);
  rod('x',-26,28.5,-97,3.5,11,matte);
  side([[90,24],[92,33],[105,34],[108,25]],8,matte,-32,1.5,grip);finish(karst.bolt);
  // Скрываем статичную рукоятку взведения внутри ствольной коробки.
  const geom=karst.root.children[0].geometry=G3.smg.geometry.clone(),a=geom.attributes.position;
  for(let i=0;i<a.count;i++)if(a.getX(i)<-.019&&a.getZ(i)<-.086&&a.getZ(i)>-.112&&a.getY(i)>.022)a.setX(i,-.017)
 }
 // Криволинейный магазин с рёбрами жёсткости и крышкой.
 function magazine(carrier,rifle,low=false){
  const w=rifle?25:20,d=rifle?29:18,height=rifle?149:163,bend=rifle?26:42;
  // Профиль начинается вертикально у шахты. Поперечные рёбра плавно
  // поворачиваются вместе с корпусом, не вытягивая его передний угол.
  const angle=rifle?.15:.19;
  const center=t=>[46+bend*t*t*(1.36-.36*t),-67-height*t];
  const path=(l,r,A=0,B=1)=>{
   const p=[],n=low?5:Math.ceil((B-A)*12);
   for(const edge of [l,r])for(let i=0;i<=n;i++){
    const t=A+(B-A)*(edge===l?i:n-i)/n,[z,y]=center(t),a=t*angle;
    p.push([z+edge*Math.cos(a),y+edge*Math.sin(a)])
   }
   return p
  };
  const c=rifle?0x675b49:0x34363a;
  side(path(-d,d),low?w+1:w,c,0,low?0:1.45,low?steel:grip);
  // У пятки собственный прямой срез с радиусом на всех четырёх углах.
  // Крышка и ободок остаются в группе, которую снимает рука при перезарядке.
  const [z0,y0]=center(1),cos=Math.cos(angle),sin=Math.sin(angle);
  function plate(a,b,r,y,width,col,bevel){
   const p=[],steps=low?1:4;
   for(let j=0;j<4;j++)for(let k=0;k<=steps;k++){
    const phi=(j+k/steps)*Math.PI/2;
    const u=(j===0||j===3?1:-1)*(a-r)+r*Math.cos(phi);
    const v=y+(j<2?1:-1)*(b-r)+r*Math.sin(phi);
    p.push([z0+u*cos-v*sin,y0+u*sin+v*cos])
   }
   side(p,width,col,0,bevel,low?steel:grip)
  }
  plate(d+3.4,3.75,2.2,-1.15,w+6.8,rifle?0x242421:dark,low?0:1.05);
  if(low)return;
  plate(d+2.75,.95,.7,3.75,w+5.4,black,.45);
  for(const s of [-1,1]){
   for(const i of (rifle?[-20,-9,2,13,23]:[-10,4,12]))
    side(path(i-1,i+1,.15,.94),1.7,rifle?earth:alloy,s*(w/2+1.75),.5,grip);
   for(let j=0;j<(rifle?5:3);j++){
    const t=.21+j*(rifle?.16:.32),[z,y]=center(t);
    if(rifle)side(path(-d,d,t,t+.025),2.4,c,s*(w/2+2),.5,grip);
    else rod('x',s*(w/2+1.7),y,-z+2,1.6,1.45,black)
   }
  }
  rod('z',0,-66,-46,4.2,rifle?47:26,0xb18145);
  rod('z',0,-66,-(rifle?76:62),1.4,rifle?14:7,0xaf835a,steel,16,4.1);
  finish(carrier)
 }
 // у каждого ствола свой цвет и толщина: чёрный KARST, тонкий оливковый MP5, песочный M4A1
 const olive=gltf.clone();olive.color.setRGB(.62,.80,.36);olive.metalness=.22;olive.roughness=1.3;
 const keepMP5=(x,y,z)=>z>-128&&y<.4||z>122;
 const mp5=create('mp5',base(G3.smg,olive,keepMP5),null,.076,-.216,[0,.012,-.377]);
 {
  // Воронёная штампованная коробка, широкое цевьё и кольцевая мушка.
  run([[-17,-1],[-18,19],[-13,30],[13,30],[18,19],[17,-1]],-122,140,matte,1);
  rod('z',0,25,-5,14.5,259,alloy);
  rod('z',0,28,-206,8.9,163,matte);
  rod('z',0,12,-325,11,101,alloy);rod('z',0,12,-343,18.2,62,matte);
  for(let i=0;i<6;i++)rod('z',0,12,-319-2.8*i,18.6,1.05,black);
  rod('z',0,12,-375,16.8,3,dark);rod('z',0,12,-376.8,7,.6,black);
  for(const s of [-1,1]){
   const x=17.8*s;
   side([[-101,5],[-101,16],[110,16],[110,5]],1.6,alloy,x,.7);
   side([[-93,7],[-95,10],[-93,13],[100,13],[102,10],[100,7]],.85,dark,x+s,.35);
   for(let i=0;i<4;i++)bolt(s*18.85,13,-108+69*i,2.3);
   rod('z',11*s,28,-6,1.2,215,matte)
  }
  run([[-14,34],[-14,43],[-11,46],[11,46],[14,43],[14,34]],-94,55,black,.6);
  for(let i=0;i<14;i++)box(0,46,-51+i*10.5,22,4,5.5,matte);
  const hg=[[-20,-6],[-20,17],[-15,24],[15,24],[20,17],[20,-6],[12,-14],[-12,-14]];
  run(hg,127,274,0x4a5534,1.5,grip);
  run(hg.map(([x,y])=>[1.09*x,1.09*y]),126,132,black,.8,grip);
  for(let i=0;i<4;i++)for(const s of [-1,1]){
   side([[144+i*30,8],[145+i*30,14],[168+i*30,15],[168+i*30,9]],1.5,dark,s*21,.8,grip)
  }
  rod('z',0,12,-278,16,10,alloy);
  mark(mp5.root,'MP5',26,6,-18,-15,-51,-Math.PI/2);
  for(const s of [-1,1]){
   // Тонкие направляющие выдвижного приклада.
   side([[-264,14],[-264,20],[-103,20],[-103,14]],4.2,matte,s*15.4,.8);
   rod('x',s*17.5,16,248,3.4,1.1,alloy);
   rod('x',s*18.2,16,248,1.5,.5,black)
  }
  for(let i=0;i<4;i++)rod('z',0,14,119+i*1.8,19,.9,alloy);finish(mp5.root);
  rod('x',-17,31,-145,3.7,28,alloy);
  rod('x',-30,31,-145,6,16,black,grip);
  for(let i=0;i<6;i++)rod('x',-24-i*2.45,31,-145,6.5,.7,matte,grip);
  finish(mp5.bolt);
  frame(15,2.45,4.8,76,-276,dark);blade(76,-276,silver);
  run([[-9,23],[-7,56],[-4,63],[4,63],[7,56],[9,23]],269,283,matte,1);
  bolt(-10,37,-275);bolt(10,37,-275);
  run([[-15,45],[-15,52],[-9,55],[9,55],[15,52],[15,45]],-82,-41,matte,.8);
  rod('y',0,57,61,12.3,5,black);rod('y',0,62,61,11.5,7,matte);
  drum(11.9,6,62,61,alloy);
  frame(12.4,4.5,5.9,76,61,dark);frame(8.5,1.3,6.15,76,61,alloy);
  for(const s of [-1,1])rod('x',s*13,51,60,4.6,6,black);
  screw(-9.3,50.3,82.8,2.45);screw(9.3,50.3,82.8,2.45);
  ticks(0,51.8,82.88,3,1.35);
  box(0,49.3,82.91,1.0,1.4,.27,silver);
  for(const s of [-1,1])box(11.5*s,51,40,1.7,6,3,alloy);
  finish(mp5.sight);magazine(mp5.mag,false);
  mp5.root.scale.x=.80;mp5.mag.scale.x=.88
 }
 const fde=gltf.clone();fde.color.setRGB(2.25,1.52,.80);fde.metalness=.30;
 // Буквы отлиты отдельными треугольниками над плоскостью корпуса.
 // Их центры по X лежат на четырёх уровнях с шагом 0,08 мм.
 function keepM4(x,y,z){
  if(z<=-305)return false;
  const upper=Math.abs(x)>18;
  if(upper?(y<5.8||y>14.7||z< -20||z>53):(x<0||y< -19.2||y> -15.4||z< -73||z> -52))return true;
  const d=Math.abs(Math.abs(x)-(upper?19.25:17.45));
  return Math.abs(d-.12)>.001&&Math.abs(d-.04)>.001
 }
 const m4=create('m4',base(G3.smg,fde,keepM4),null,.088,-.213,[0,.009,-.523]);
 {
  // Удлинённое цевьё, планки, газовый блок и защитные крылья диоптра.
  rod('z',0,9,-410,9.3,174,dark);rod('z',0,9,-375,10.8,105,matte);
  rod('z',0,9,-482,12.5,12,alloy);rod('z',0,9,-500,13.8,43,matte);
  rod('z',0,9,-522,7.6,.8,black);
  for(let i=0;i<5;i++)for(const s of [-1,1])box(s*13.7,9,-492-i*5,1,10,2.7,black);
  run([[-21,-4],[-21,32],[-14,40],[14,40],[21,32],[21,-4],[14,-9],[-14,-9]],138,334,earth,1,grip);
  for(let i=0;i<17;i++){
   const z=146+i*11;
   run([[-22,-5],[-22,31],[-15,39],[15,39],[22,31],[22,-5],[14,-11],[-14,-11]],z,z+5,sand,.75,grip);
   if(i>=14)box(0,45,-z,21,5,5,matte);
   for(const s of [-1,1])box(21*s,12,-z,4.5,19,5,earth,grip)
  }
  rod('z',0,11,-337,23,8,dark);
  rod('z',0,9,-351,15,20,matte);rod('z',0,9,-414,11,8,alloy);
  for(const s of [-1,1])bolt(s*15,10,-351);
  // Табличка закрывает запечённое в исходной текстуре обозначение базовой модели.
  side([[-54,7],[-54,15],[-52,16],[9,16],[11,14],[11,7]],.9,matte,-19.61,.29);
  mark(m4.root,'M4A1',37,7,-20.45,11.4,22,-Math.PI/2);
  for(const z of [-6,49])rod('x',-20.58,11.5,z,1.04,.52,silver,steel,12);
  for(const s of [-1,1]){
   side([[-248,24],[-256,12],[-257,-46],[-218,-25],[-185,-3],[-176,21]],3,sand,s*15.75,.95,grip);
   side([[-236,22],[-241,16],[-241,-24],[-197,3],[-192,18]],1,earth,s*17.8,.7,grip);
   for(let i=0;i<5;i++)side([[-235+i*7,2+i*4],[-235+i*7,15],[-232+i*7,16],[-232+i*7,4+i*4]],1.3,sand,s*18.6,.45,grip);
   bolt(s*18.5,13,248,3)
  }
  finish(m4.root);
  receiverBack(48,110,18);finish(m4.bolt);
  side([[328,20],[336,20],[357,69],[352,72]],10,matte,0,.85);
  side([[353,68],[361,68],[362,19],[353,19]],12,matte,0,.65);
  run([[-9,66],[-9,71],[9,71],[9,66]],349,366,dark,1);
  ears([[350,70],[350,85],[352,95],[361,95],[365,69]],2.3,9,matte);
  blade(88,-357,silver);
  run([[-13,48],[-13,57],[-8,62],[8,62],[13,57],[13,48]],-80,-35,earth,.8,grip);
  rod('x',0,63,59,5.5,39,dark);rod('x',16,63,59,7,8,alloy);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;rod('x',16,63+Math.cos(a)*7,59+Math.sin(a)*7,.65,8,matte,steel,6)}
  run([[-4,60],[-4,81],[4,81],[4,60]],-63,-55,matte,.5);
  frame(9.5,2.9,3.9,88,59,matte);
  ears([[-68,56],[-67,81],[-65,90],[-57,93],[-51,77],[-49,54]],2.1,13,sand);
  for(const s of [-1,1]){
   screw(8.8*s,53.3,80.8,2.25);screw(13*s,63,68.28,1.9);
   box(s*13,76,67.8,.58,8,.23,alloy)
  }
  ticks(0,54,80.85,3,1.22);screw(0,72,63.6,2.26);
  finish(m4.sight);magazine(m4.mag,true)
 }
 // В руках других бойцов видны силуэт и цвет отделки, мелкие детали
 // и счётчики патронов остаются у модели для подбора и вида от первого лица.
 for(const m of [karst,mp5,m4]){
  const g=m.world=new T.Group(),rifle=m===m4;
  if(m===karst){
   g.add(base(G3.smg_lo),base(G3.smgmag_lo),base(G3.smgiron_lo));
   rod('z',0,9,-355,10,115,matte,steel,8)
  }else{
   g.add(base(G3.smg_lo,rifle?fde:olive,rifle?keepM4:keepMP5));
   const h=rifle?88:76,z=rifle?-357:-276;
   magazine(g,rifle,true);
   if(rifle){
    rod('z',0,9,-412,11,200,matte,steel,8);
    rod('z',0,9,-501,14,44,dark,steel,8);
    run([[-22,-7],[-22,30],[-12,41],[12,41],[22,30],[22,-7]],138,336,sand,0);
    for(let i=0;i<16;i++)box(0,10,-150-i*11,46,28,5,earth);
    side([[-247,24],[-257,-45],[-185,-3],[-177,20]],33,sand,0,0);
    box(0,65,60,30,25,18,earth)
   }else{
    box(0,12,-7,36,27,264,matte);
    rod('z',0,25,-5,15,260,alloy,steel,10);
    rod('z',0,28,-206,9,165,matte,steel,8);
    rod('z',0,12,-325,11,100,alloy,steel,8);
    rod('z',0,12,-345,18,64,matte,steel,10);
    box(0,5,-201,42,38,148,dark);
    box(0,42,20,24,10,151,black);
    box(0,54,60,26,18,35,matte);
    for(const s of [-1,1])box(s*16,16,179,5,7,161,alloy)
   }
   box(0,h/2,z,16,h-20,13,matte);
   for(const depth of [z,60])part(new T.TorusGeometry(11,3,4,12),0,h,depth,matte)
  }
  finish(g);
  g.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=o.receiveShadow=true}})
 }
 // Винтовки. Ложа, ствольная коробка и затвор не используют детали пистолета-пулемёта.
 {
  const walnutMap=canvas(2048,512,ctx=>{
   // Тёмный пропитанный маслом орех: слои, поры, затёртости и мелкие вмятины.
   const w=1024,h=256;ctx.scale(2,2);
   const g=ctx.createLinearGradient(0,0,0,h);
   for(const [a,c] of [[0,'#4a2a1a'],[.2,'#341b10'],[.42,'#56321e'],[.6,'#3a1f13'],[.8,'#4d2c1b'],[1,'#4a2a1a']])g.addColorStop(a,c);
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(let i=0;i<1500;i++){
    const y=random()*h,phase=random()*.72,deep=random();
    ctx.strokeStyle=deep>.62?'rgba(14,5,2,.30)':deep>.3?'rgba(28,11,5,.20)':'rgba(150,92,54,.13)';
    ctx.lineWidth=random()**3*2.1+.18;
    ctx.beginPath();
    for(let x=0;x<=w;x+=6){
     const dy=y-137,u=x/w*Math.PI*2;
     ctx.lineTo(x,y+Math.sin(u*2+y*.019+phase)*6+Math.sin(u*7+phase)*1.3+2.4*dy/(1+((x-437)/75)**2+(dy/17)**2))
    }
    ctx.stroke()
   }
   for(let j=0;j<9000;j++){
    ctx.fillStyle=random()>.8?'rgba(196,138,88,.16)':'rgba(10,3,1,.42)';
    ctx.fillRect(random()*w,random()*h,1+random()*7,.35)
   }
   for(let j=0;j<46;j++){
    const x=random()*w,y=random()*h,q=6+random()*40,o=ctx.createRadialGradient(x,y,0,x,y,q);
    o.addColorStop(0,random()>.5?'rgba(150,96,60,.16)':'rgba(8,3,2,.30)');o.addColorStop(1,'rgba(40,20,10,0)');
    ctx.fillStyle=o;ctx.fillRect(x-q,y-q,q*2,q*2)
   }
   for(let j=0;j<120;j++){
    const x=random()*w,y=random()*h;ctx.strokeStyle=random()>.4?'rgba(9,3,1,.5)':'rgba(176,122,80,.32)';
    ctx.lineWidth=.3+random()*.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*14-3,y+random()*8-4);ctx.stroke()
   }
  });
  walnutMap.wrapS=walnutMap.wrapT=T.RepeatWrapping;
  const walnut=std({map:walnutMap,bumpMap:walnutMap,bumpScale:.00022,vertexColors:true,roughness:.55,metalness:0,envMapIntensity:.55});
  const polyMap=canvas(512,512,(c,W,H)=>{
   c.fillStyle='#c4c4c4';c.fillRect(0,0,W,H);
   for(let i=0;i<260;i++){
    const x=random()*W,y=random()*H,q=12+random()*70,o=c.createRadialGradient(x,y,0,x,y,q);
    o.addColorStop(0,random()<.6?'rgba(60,56,46,.16)':'rgba(235,228,208,.13)');o.addColorStop(1,'rgba(150,150,150,0)');
    c.fillStyle=o;c.fillRect(x-q,y-q,q*2,q*2)
   }
   for(let i=0;i<26000;i++){const v=random();c.fillStyle=v<.5?'rgba(30,30,28,.30)':'rgba(250,250,244,.22)';c.fillRect(random()*W,random()*H,1.5,1.5)}
   for(let i=0;i<90;i++){const x=random()*W,y=random()*H;c.strokeStyle='rgba(236,230,212,.22)';c.lineWidth=.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*34-8,y+random()*12-6);c.stroke()}
  });
  polyMap.wrapS=polyMap.wrapT=T.RepeatWrapping;
  const poly=std({map:polyMap,bumpMap:polyMap,bumpScale:.00017,vertexColors:true,roughness:.81,metalness:0,envMapIntensity:.45});
  walnut.userData.rifleStock=poly.userData.rifleStock=true;
  const olive=0x54583c,moss=0x343a2b,parker=0x383d3a,blue=0x32373c,polished=0xa69e91;
  // Линия профилей задаёт форму ложи, включая шейку и округлый гребень.
  function timber(stations,count,tint=0xffffff){
   const p=[],idx=[],geo=new T.BufferGeometry();
   for(let i=0;i<stations.length;i++){
    const [z,lo,hi,r]=stations[i];
    for(let j=0;j<count;j++){
     const phi=j*2*Math.PI/count,x=Math.cos(phi),y=Math.sin(phi),curve=a=>Math.sign(a)*Math.abs(a)**.77;
     p.push(r*curve(x),(hi+lo+(hi-lo)*curve(y))*.5,-z);
     const a=i*count+j,b=i*count+(j+1)%count;
     if(i>0)idx.push(a-count,a,b,b,b-count,a-count)
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();
   part(geo,0,0,0,tint,walnut);
   const attrs=batch.get(walnut).at(-1).attributes;
   for(let i=0;i<attrs.position.count;i++){
    const x=attrs.position.getX(i),y=attrs.position.getY(i),z=attrs.position.getZ(i);
    attrs.uv.setXY(i,(z+x*.18)/720+.14,(y+.22*x+z*.026)/167+.64)
   }
  }
  const awp=create('awp',new T.Group(),null,.079,-.232,[0,.018,-.550]);
  const kar98=create('kar98',new T.Group(),null,.066,-.238,[0,.018,-.640]);
  for(const m of [awp,kar98]){
   const aw=m===awp;
   const id=aw?'AWP':'Kar98k';
   m.bolt.position.y=.018;
   if(typeof buildLongScope==='function')m.pickupSight=buildLongScope();
   for(const low of [false,true]){
    const g=low?(m.world=new T.Group()):m.root,bevel=low?0:.8,N=low?10:32;
    const tube=(a,b,r,c,r2=r)=>rod('z',0,18,-(a+b)/2,r,b-a,c,steel,N,r2);
    const pin=(s,x,y,z,r=3.5)=>{if(!low)bolt(s*x,y,z,r)};
    if(aw){
     // Полимерное шасси с настоящим сквозным отверстием под большой палец.
     side([[-390,10],[-354,17],[-197,13],[-147,7],[-82,3],[124,5],[160,-7],[128,-27],[63,-48],
       [-6,-47],[-30,-51],[-120,-21],[-278,-23],[-311,-45],[-332,-91],[-386,-99]],31,olive,0,low?0:3,poly);
     side([[-362,-80],[-326,-73],[-250,-67],[-164,-71],[-94,-103],[-69,-114],[-52,-134],
       [-93,-134],[-162,-99],[-290,-93],[-354,-101]],22,moss,0,low?0:2.6,poly);
     side([[-57,-19],[-8,-38],[-14,-83],[-34,-134],[-76,-134],[-78,-117],[-56,-77],[-66,-55]],
       26,olive,0,low?0:4.6,poly);
     side([[-387,12],[-392,-99],[-337,-91],[-316,-51],[-302,-12],[-311,14]],30,moss,0,low?0:2,poly);
     side([[-206,13],[-222,30],[-358,31],[-375,19],[-375,4],[-205,5]],32,black,0,low?0:3,poly);
     for(let i=0;i<3;i++)box(0,-43,390+6*i,33,108,5,i===1?alloy:black);
     side([[-406,13],[-417,8],[-420,-52],[-413,-102],[-405,-100]],33,dark,0,bevel,poly);
     run([[-20,-6],[-20,5],[-14,10],[14,10],[20,5],[20,-6],[12,-13],[-12,-13]],108,350,olive,low?0:2,poly);
     // Укороченная передняя часть. Тонкие продольные грани и тормоз с настоящими окнами.
     tube(103,140,17.5,black);tube(140,355,13.8,blue,14.6);
     tube(355,482,11.6,blue,13.8);tube(481,490,13.2,parker);
     for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.5;
      const ridge=new T.CylinderGeometry(1.18,1.39,116,low?5:8).rotateX(Math.PI/2);
      ridge.rotateY(-Math.cos(a)*.017).rotateX(Math.sin(a)*.017);
      part(ridge,Math.cos(a)*12,18+Math.sin(a)*12,-411,0x101318)
     }
     tube(490,494,15.5,black);
     for(let i=0;i<4;i++)tube(494+i*15.5,501+i*15.5,15.5,parker);
     box(0,-15,-333,37,7,30,blue);
     for(const s of [-1,1]){
      box(0,18+s*11.4,-521,17,6,56,parker);
      // Складные сошки и опора шарнира.
      rod('x',s*18,-15,-333,8.9,17,blue,steel,low?8:20);
      rod('z',s*21,-15,-395,5.6,124,matte,steel,low?7:18);
      rod('z',s*21,-15,-447,7,30,black,grip,low?7:16);
      if(!low){
       for(let j=0;j<4;j++)rod('z',s*21,-15,-438-j*6,7.4,1.5,parker,steel,16);
       for(let j=0;j<9;j++)rod('z',s*21,-15,-347-j*3.8,6.1,1.4,alloy,steel,16);
       pin(s,26.6,-15,-333,4.9);
       for(let j=0;j<7;j++){
        const z=150+j*25;
        side([[z,-2],[z+3,3],[z+17,3],[z+14,-2]],1.6,black,s*21.7,.33);
        box(s*22.6,-2.1,-z-7,.35,.46,13,moss)
       }
       for(const [z,y,x] of [[-322,-3,22],[-122,-3,22],[87,-9,18.5],[285,-3,18.5],[351,-28,17],[356,-71,17],[49,-98,17.5]])
        pin(s,x,y,z,2.8);
       rod('x',s*17.4,-14,148,10,4.6,matte,steel,24);
       pin(s,19.8,-14,148,5.4);
       for(let i=0;i<8;i++)box(s*18,20,243+i*12,2,8,4,matte);
       for(let i=0;i<7;i++)box(s*17.3,-61-i*2.7,46+i,.8,.65,20,moss,poly);
       side([[-76,-18],[-118,-18],[-152,-12],[-102,-12]],1.1,moss,s*18.3,.5,poly);
       side([[-124,-16],[-124,-6],[-46,-6],[-42,-14],[-52,-16]],1.3,moss,18*s,.7,poly);
       side([[-330,-80],[-332,-61],[-345,-63],[-353,-80]],2,olive,16.6*s,.6,poly)
      }
     }
     if(!low){
      frame(14.2,7.6,1.1,18,-549,alloy);
      rod('z',0,18,-549.6,6.6,.55,black);
      for(let i=0;i<9;i++)box(0,-90+11*i,417.9,27,2,3,matte);
      for(let i=0;i<10;i++)box(0,-91+i*2.8,39-i*.27,31,1.25,30,black,poly);
      // Скошенная накладка шахты магазина, шов корпуса и утопленные крепления.
      for(const s of [-1,1]){
       const x=18.6*s;
       side([[20,-5],[93,-5],[106,-12],[106,-26],[69,-39],[21,-39],[15,-32],[15,-10]],
        1.3,0x434733,x,.65,poly);
       side([[23,-8],[88,-8],[95,-13],[91,-21],[23,-21]],.76,moss,19.55*s,.35,poly);
       for(let j=0;j<5;j++){
        const a=18+j*6;
        side([[a,-26],[a+2,-23],[a+3,-23],[a+1,-26]],.6,moss,19.5*s,.1,poly)
       }
       pin(s,19.9,-32,-26,2.5);pin(s,19.9,-31,-65,2.5);
       box(x,-2,-9,1.2,.75,188,moss,poly);
       box(x,-3.1,-9,1.1,.28,186,0x797859,poly)
      }
      mark(g,'AWP',33,6,-20,-11,69,-Math.PI/2);
      mark(g,freightMark+'   •   7.62',59,5.4,-20.6,-14.4,-56,-Math.PI/2)
     }
    }else{
     timber([[-410,-121,4,18],[-379,-119,4,21],[-320,-107,1,22],[-234,-88,-2,20],[-199,-84,-3,20],
       [-175,-83,-27,18],[-136,-85,-34,17],[-102,-85,-29,16],[-71,-87,-12,17],[-45,-81,0,19],
       [-12,-36,3,19],[15,-32,5,21],[101,-28,4,22],[140,-17,4,21],[199,-14,4,21],[306,-13,4,19],
       [432,-10,6,17],[518,-6,9,15],[555,-2,11,14]],low?10:24);
     timber([[122,3,7,16],[132,2,25,20],[184,1,26,20],[358,1,23,18],[432,4,20,17],[445,5,15,14]],low?8:20,0xc9b29c);
     side([[-410,3],[-417,-2],[-417,-116],[-410,-122],[-401,-121],[-405,3]],37,blue,0,bevel);
     tube(94,222,15,blue);tube(222,459,11.9,matte,13);tube(459,640,9.1,blue,11.9);
     // Хвостовик и основание секторного прицела.
     side([[-78,-15],[-77,8],[21,8],[31,-9]],23,blue,0,bevel);
     side([[161,26],[165,34],[194,42],[245,43],[252,33],[252,24]],15,matte,0,bevel);
     box(0,43,-204,16,3,88,parker);
     box(0,42,-233,23,8,13,blue);
     rod('x',0,38,-174,4,21,alloy,steel,12);
     for(const z of [306,429,541]){
      const r=z>500?16:20;
      run([[-r,-1],[-r,17],[-r+8,30],[r-8,30],[r,17],[r,-1],[r-5,-12],[5-r,-12]],z-6,z+6,blue,bevel);
      rod('x',0,6,-z,3.6,r*2+3,alloy,steel,12)
     }
     rod('z',0,-4,-549,2.5,153,alloy,steel,12);
     // Упор и антабки с двумя перемычками.
     box(0,-8,-456,9,8,16,blue);
     for(const [y,z] of [[-13,-306],[-104,322]]){
      box(0,y,z,23,6,11,blue);
      rod('x',0,y-2,z,2.4,30,alloy,steel,low?6:12);
      for(const s of [-1,1])rod('y',s*13,y-8,z,1.9,14,alloy,steel,low?6:10);
      rod('x',0,y-15,z,1.9,27,alloy,steel,low?6:12)
     }
     if(!low){
      for(let j=0;j<9;j++)box(0,-112+j*11,418.4,27,1.4,1.2,black);
      for(const x of [-6,6])rod('z',x,27.5,-120,1.7,60,black,steel,8)
     }
     box(0,1,-527,18,19,58,blue);tube(543,561,14,matte);
     tube(594,612,12,blue);tube(634,639,10,matte);
     if(!low){
      for(let j=0;j<12;j++)box(0,44.56,-170-j*4.3,j%2?6:11,.23,.52,j%2?alloy:silver);
      for(const s of [-1,1]){
       pin(s,20.7,-51,330,11);pin(s,21.5,-4,-101,3);pin(s,20.5,7,-306,2.2);
       pin(s,10,38,-174,2);pin(s,11,42,-233,2.5);
       side([[154,0],[163,4],[267,4],[277,1],[267,-3],[163,-3]],.9,0x502b20,s*19.9,.9,grip);
       side([[-386,-69],[-375,-56],[-371,-56],[-381,-69]],2,black,s*20,.85);
       rod('x',s*21.3,-51,330,5.7,1.75,black)
      }
      frame(9.5,4.8,1,18,-639,alloy);rod('z',0,18,-640,5,.55,black);
      mark(g,'Mod. 98',33,5,-19.2,16,-1,-Math.PI/2)
     }
    }
    // Затвор виден из окна коробки и отходит вместе с рукоятью.
    tube(-73,-39,16,aw?matte:blue);tube(51,104,16.2,aw?black:blue);
    box(-12.4,18,-4,6,22,113,blue);box(0,5,-1,28,8,137,black);
    if(aw){
     box(0,35,-6,17,8,165,matte);
     run([[-7.5,38],[-10,42],[-8,46],[8,46],[10,42],[7.5,38]],-75,92,black,bevel);
     if(low)box(0,46,-8,17,4,166,matte);
     else for(let i=0;i<16;i++)box(0,46,70-i*10.25,17,4,5.4,parker)
    }else{
     // Две низкие стальные опоры вместо длинной планки.
     for(const z of [-58,58]){
      run([[-11,27],[-10.4,34],[-6,45],[6,45],[10.4,34],[11,27]],-z-(z>0?7:12),-z+(z>0?9:12),blue,bevel);
      if(!low)for(const x of [-1,1])bolt(x*9.9,33,z,2)
     }
     box(0,44,0,16,6,112,blue)
    }
    // Спусковая скоба и крючок.
    side([[-16,-34],[-11,-67],[-1,-72],[32,-72],[41,-64],[41,-30],[36,-30],[36,-62],[29,-68],[1,-68],[-7,-64],[-11,-34]],
     13,blue,0,bevel);
    side([[6,-34],[8,-54],[14,-61],[16,-61],[13,-54],[14,-34]],7,alloy,0,bevel);
    if(!low){
     for(const z of [66,53,-63,-94]){
      rod('x',-15.7,17,z,4.8,4,blue,steel,12);pin(-1,17.4,17,z,2.7)
     }
     rod('z',-17.5,22,-7,2.65,96,aw?black:alloy);
     box(-16.5,16,-2,4.5,7,60,matte);
     for(let j=0;j<8;j++)box(-18.6,16,18+j*.98,.8,5,.4,alloy);
     finish(g)
    }
    // Локальная ось вращения на высоте центра затвора.
    const y=low?18:0,x=aw?64:57,h=aw?-36:-30,z=aw?84:83;
    rod('z',0,y,17,10.6,177,polished,steel,N);
    rod('z',0,y,91,12.6,33,blue,steel,N);
    rod('z',0,y,109,10,6,alloy,steel,N);
    if(!aw){
     // Флажок находится на заднем торце затвора и повторяет его ход.
     side([[-104,y+6],[-102,y+24],[-94,y+24],[-91,y+7]],5,blue,0,bevel);
     rod('x',0,y+25,99,4.2,15,alloy,steel,low?6:14);
     if(!low)for(const sign of [-1,1])pin(sign,7.5,25,99,2)
    }
    rod('x',15,y,z,5.2,31,aw?matte:polished,steel,low?8:20);
    const slant=Math.atan2(h,x-26);
    part(new T.CylinderGeometry(4,5.2,Math.hypot(x-26,h)+4,low?7:16).rotateZ(slant-Math.PI/2),
     (26+x)/2,y+h/2,z,aw?matte:polished);
    part(new T.SphereGeometry(aw?10.4:9.6,low?9:28,low?6:16),x,y+h,z,aw?dark:blue);
    if(!low){
     rod('z',0,0,113,6.6,5,black);screw(0,0,115.4,4.4);
     rod('z',0,0,99,13.1,1.4,alloy);
     for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      rod('z',Math.cos(a)*10.6,Math.sin(a)*10.6,5,.5,115,alloy,steel,6)
     }
     if(aw)for(let j=-2;j<=2;j++)rod('y',x,h+j*3,z,Math.sqrt(Math.max(4,112-j*j*9)),1,matte,steel,20);
     else box(9,5,107,16,6,3.4,alloy);
     finish(m.bolt)
    }
    // Отъёмный магазин AWP и крышка внутреннего магазина Kar98k.
    if(aw){
     side([[19,-31],[22,-126],[100,-120],[101,-30]],24,parker,0,bevel);
     side([[18,-121],[18,-128],[103,-123],[103,-116]],27,black,0,bevel);
     if(!low)for(const s of [-1,1])for(const j of [32,45,75,87])box(12.6*s,-82,-j,1.8,61,4,alloy)
    }else side([[27,-24],[37,-37],[90,-34],[107,-24]],24,blue,0,bevel);
    if(!low){
     finish(m.mag);
     const sz=aw?79:66,fz=aw?-468:-603;
     side([[-60,46],[-57,sz-8],[-50,sz-8],[-41,46]],15,blue);
     if(aw)frame(11,3,4,sz,54,matte);
     else run([[-14,52],[-14,66],[-3,66],[0,62],[3,66],[14,66],[14,52]],-59,-50,blue);
     box(0,(sz+10)/2,fz,10,sz-37,13,blue);
     blade(sz,fz,silver);frame(13,1.8,4,sz,fz,matte);finish(m.sight)
    }else{
     // На дистанции корпус прицела объединён с остальным металлом.
     rod('z',0,83,-18,13,200,matte,steel,12);
     rod('z',0,83,-113,22,50,blue,steel,12);
     rod('z',0,83,64,18,50,black,steel,12);
     rod('y',0,97,-5,12,22,blue,steel,10);
     for(const z of [-58,47])box(0,61,z,18,35,16,matte);
     finish(g);
     g.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=o.receiveShadow=true}})
    }
   }
  }
 }
 // Меши подбора используют те же материалы и UV, но не наследуют анимацию рук и камерный свет.
 for(const model of Object.values(primaryModels)){
  const pickup=model.pickup=new T.Group();
  pickup.add(model.root.clone(),model.mag.clone(),(model.pickupSight||model.sight).clone());
  pickup.traverse(o=>{if(o.isMesh){o.frustumCulled=true;o.castShadow=o.receiveShadow=true}})
 }
 applyPrimaryLook(primaryLook)
}
function makePickupGun(id){
 return (primaryModels[id]||primaryModels.karst).pickup.clone()
}
function applyPrimaryLook(id){
 primaryLook=Object.hasOwn(primaryModels,id)?id:'karst';
 const model=primaryModels[primaryLook];if(!model)return;
 GP.smg.L=LEFT_GRIPS[primaryLook]||LEFT_GRIPS.m4;
 for(const q of Object.values(primaryModels)){
  q.root.visible=q.mag.visible=q.sight.visible=q===model;
  q.mag.position.set(0,0,0);q.mag.quaternion.identity();q.bolt.position.z=0;q.bolt.rotation.z=0
 }
 VMD.smg.smg=model.root;VMD.smg.smg_mag=model.mag;
 OPTS.iron.y=model.y;OPTS.iron.z=model.z;
 MUZ.smg=model.muzzle;
 if(P.opt&&OPTS[P.opt])setOptic(P.opt)
}

function buildOperatorDetails(){
 M.arm_skin.color.setRGB(.86,.543,.46);
 M.arm_skin.normalScale.set(.62,.62);M.arm_skin.roughness=.61;
 M.arm_sleeve.normalScale.set(.54,.54);
 M.arm_sleeve.side=T.DoubleSide;
 M.arm_sleeve.color.setRGB(.47,.64,.50);
 M.arm_glove.emissiveMap=TX.t_arm_glove;M.arm_glove.emissive.setHex(0xe1d2bd);
 M.arm_glove.normalScale.set(.74,.74);M.arm_glove.roughness=.82;
 // Маска выстеганных накладок в координатах исходного меша.
 const textile=canvas(1024,1024,c=>{
  c.scale(2,2);c.fillStyle='#d6d6d6';c.fillRect(0,0,512,512);
  c.lineJoin=c.lineCap='round';
  let seed=711;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Строчка идёт по контуру каждой накладки. Серый канал также управляет рельефом.
  function panel(x,y,w,h,r,tone){
   const ring=t=>{c.beginPath();c.roundRect(x+t,y+t,w-2*t,h-2*t,Math.max(1,r-t))};
   ring(0);c.lineWidth=6;c.strokeStyle='#424242';c.stroke();
   const g=c.createLinearGradient(x,y,x+w*.6,y+h);
   g.addColorStop(0,'#bdbdbd');g.addColorStop(.22,tone);g.addColorStop(.76,tone);g.addColorStop(1,'#777777');
   c.fillStyle=g;c.fill();
   ring(4);c.lineWidth=2.3;c.strokeStyle='#454545';c.stroke();
   c.lineWidth=1.3;c.setLineDash([3.2,3.5]);c.strokeStyle='#ececec';c.stroke();c.setLineDash([]);
  }
  function rib(x,y,w,h){
   c.fillStyle='#555';c.beginPath();c.roundRect(x,y,w,h,h*.42);c.fill();
   c.fillStyle='#bcbcbc';c.beginPath();c.roundRect(x+.65,y+1,w-1.2,h*.46,h*.22);c.fill()
  }
  panel(16,-12,81,542,20,'#6d6d6d');
  for(let i=0;i<52;i++)rib(28,i*10,56,6);
  panel(115,132,65,248,22,'#8a8a8a');panel(191,145,76,219,24,'#adadad');
  for(let y=159;y<354;y+=9){
   const k=Math.max(0,19-Math.min(y-159,354-y));rib(201+k*.42,y,56-k*.84,5)
  }
  for(let i=0;i<4;i++){
   const y=120+i*66,x=281+(i===0||i===3?0:7);
   panel(x,y,76,54,20,'#999999');
   for(let j=0;j<3;j++)rib(x+15,y+15+j*10,46,6);
   panel(379,y+4,38,45,14,'#a5a5a5');
   panel(432,y+6,29,42,12,'#bcbcbc')
  }
  for(let i=0;i<8000;i++){
   c.fillStyle=rand()<.5?'#16161634':'#f5f5f529';
   c.fillRect(rand()*512,rand()*512,.7+rand()*1.6,rand()*1.2+.4)
  }
 });
 textile.channel=1;textile.colorSpace=T.NoColorSpace;
 M.arm_glove.aoMap=textile;M.arm_glove.aoMapIntensity=.76;
 M.arm_glove.roughnessMap=textile;M.arm_glove.roughness=.98;
 M.arm_glove.vertexColors=true;
 for(const s of ['R','L']){
  const fore=G3.arms.getObjectByName('sleeve'+s).geometry.attributes.position;
  for(let i=0;i<fore.count;i++){
   const k=sm((.209+fore.getX(i))/.092);
   fore.setY(i,fore.getY(i)+.011*k);fore.setX(i,fore.getX(i)-.014*k)
  }
  const m=G3.arms.getObjectByName('glove'+s);if(!m)continue;
  const g=m.geometry,p=g.attributes.position,n=g.attributes.normal;
  const C=new Float32Array(p.count*3),U=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),d=sm((n.getY(i)-.05)/.7);
   const cuff=sm((-x-.004)/.012),pad=sm((x-.012)/.018)*sm((.081-x)/.013)*d;
   U[i*2]=(x+.047)/.180;U[i*2+1]=.5+z/.168;
   const inset=sm((x-.015)/.005)*sm((.055-x)/.005)*sm((.032-Math.abs(z))/.006)*d;
   const seam=sm((.005-Math.abs(.013-x))/.004)*d;
   const knuckle=sm((x-.063)/.006)*sm((.093-x)/.009)*d*(.57+.43*Math.cos((z+.007)*298));
   const lift=.0020*inset+.0023*knuckle-.0008*seam;
   p.setXYZ(i,x+lift*n.getX(i),p.getY(i)+lift*n.getY(i),z+lift*n.getZ(i));
   const f=1-.36*cuff-.18*pad-.42*seam+.07*inset-.26*knuckle;
   C[i*3]=f*.855;C[i*3+1]=f*.753;C[i*3+2]=f*.72
  }
  g.setAttribute('color',new T.BufferAttribute(C,3));
  g.setAttribute('uv1',new T.BufferAttribute(U,2))
 }
 buildWristBand()
}
function buildWristBand(){
 const watch=G3.arms.getObjectByName('watchL');if(!watch)return;
 const body=watch.children.find(o=>o.material===M.arm_watch);
 if(!body)return;
 const g=body.geometry,p=g.attributes.position,a=g.index.array,idx=[];
 for(let i=0;i<a.length;i+=3){
  const y=(p.getY(a[i])+p.getY(a[i+1])+p.getY(a[i+2]))/3;
  if(y>.0355)idx.push(a[i],a[i+1],a[i+2])
 }
 g.setIndex(idx);
 // Мягкий ремешок повторяет сечение запястья и следует за костью предплечья.
 const q=ARM.L,band=new T.Group();
 q.fore.add(band);band.quaternion.copy(q.qf).invert();
 const strap=canvas(768,128,(c,w,h)=>{
  const gr=c.createLinearGradient(0,0,0,h);
  for(const [t,v] of [[0,'#1c1e20'],[.05,'#47464a'],[.12,'#36353b'],[.88,'#3b393e'],[.96,'#46454a'],[1,'#242426']])gr.addColorStop(t,v);
  c.fillStyle=gr;c.fillRect(0,0,w,h);
  for(let j=0;j<26;j++){
   const x=j*w/26;
   for(let k=0;k<2;k++){
    c.lineWidth=1.2;c.strokeStyle='#6f706a';c.strokeRect(x+6,11+k*94,12,1);
    c.fillStyle='#1c1d1f';c.fillRect(x+5,19+k*69,17,4)
   }
   c.fillStyle='#525050';c.beginPath();c.roundRect(x-4,52,12,26,6);c.fill();
   c.fillStyle='#101113';c.beginPath();c.roundRect(x-5,50,12,26,6);c.fill()
  }
  c.fillStyle='#3f4142';c.fillRect(w*.29,0,w*.048,h);c.fillRect(w*.75,0,w*.046,h);
  c.fillStyle='#222328';c.fillRect(w*.34,0,w*.036,h);c.fillRect(w*.79,0,w*.036,h)
 });
 const geo=new T.CylinderGeometry(1,1,.026,64,1,true);
 geo.rotateZ(-Math.PI/2);geo.scale(1,.0306,.0367);geo.translate(-.058,.0132,.0041);
 band.add(new T.Mesh(geo,std({map:strap,color:0x8d8b84,roughness:.95,metalness:0,envMapIntensity:.35,side:T.DoubleSide})));
 const link=new T.Mesh(new T.BoxGeometry(.026,.003,.034),std({color:0x2b2d2f,roughness:.72,metalness:.35}));
 link.position.set(-.058,.038,.004);band.add(link)
}

function plateLiner(){
 const width=768,height=896;
 let seed=96891;
 const r=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296);
 const stitch=(c,bump)=>{
  const lines=[[[0,.18],[.19,.13],[.81,.13],[1,.18]],[[.19,.13],[.13,.19],[.13,.80],[.19,.87],[.81,.87],[.87,.80],[.87,.19],[.81,.13]],
    [[.19,.13],[.27,-.01]],[[.81,.13],[.73,-.01]],[[.13,.19],[-.02,.27]],[[.87,.19],[1.02,.27]],
    [[.19,.87],[.27,1]],[[.81,.87],[.73,1]],[[.13,.80],[-.02,.73]],[[.87,.80],[1.02,.73]]];
  for(const path of lines){
   c.beginPath();path.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x*width,y*height));
   c.lineJoin='round';
   for(const [a,l] of [[.16,21],[.30,13],[.62,6]]){
    c.strokeStyle='rgba(0,0,0,'+a+')';c.lineWidth=l;c.stroke()
   }
   if(!bump){
    c.save();c.translate(2,4);c.setLineDash([6,4]);c.strokeStyle='rgba(143,134,127,.42)';c.lineWidth=1.6;
    c.stroke();c.restore()
   }
  }
 };
 const map=canvas(width,height,(c,w,h)=>{
  c.fillStyle='#424047';c.fillRect(0,0,w,h);
  for(let i=0;i<600;i++){
   const x=r()*w,y=r()*h,R=5+r()*86,g=c.createRadialGradient(x,y,0,x,y,R);
   g.addColorStop(0,r()>.55?'rgba(225,196,147,.06)':'rgba(11,13,19,.14)');
   g.addColorStop(1,'rgba(38,37,36,0)');c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R)
  }
  stitch(c,false);
  c.fillStyle='#c3bab1';c.textAlign='center';c.font='bold 52px Arial';c.fillText('TOP',w*.50,h*.245);
  c.font='bold 53px Arial';c.fillText(freightMark,w*.50,h*.492,w*.68);
  c.fillStyle='#b6aa95';c.fillRect(w*.32,h*.529,w*.36,h*.174);
  c.strokeStyle='#7f7566';c.lineWidth=2;c.strokeRect(w*.33,h*.539,w*.34,h*.154);
  c.font='bold 13px Menlo, monospace';c.fillStyle='#5c5148';c.fillText('INSERT • PROTECTIVE',w*.50,h*.565);
  c.font='12px Menlo, monospace';c.fillText('FRONT / STRIKE FACE',w*.50,h*.596);c.fillText('LOT  804-23    SIZE M',w*.50,h*.624);
  let x=w*.38;for(let i=0;i<54;i++){const f=1+r()*2.5;c.fillRect(x,h*.639,f,24);x+=f+1.2}
  const a=c.getImageData(0,0,w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,d=(r()-.5)*13+(((x+y*2)&3)<2?-4:4);
   for(let j=0;j<3;j++)a.data[i+j]+=d
  }
  c.putImageData(a,0,0)
 });
 const bumpMap=canvas(width,height,(c,w,h)=>{
  c.fillStyle='#b8b8b8';c.fillRect(0,0,w,h);stitch(c,true)
 });
 bumpMap.flipY=map.flipY=false;bumpMap.colorSpace=T.NoColorSpace;
 return std({map,bumpMap,bumpScale:.0018,roughness:.88})
}

// Короткий клинок с прорезями и петлёй под темляк. Рукоять из исходной модели.
function finishKnife(){
 const knife=VMD.knife.knife,g=knife.geometry=knife.geometry.clone();
 const a=g.index.array,p=g.attributes.position,idx=[];
 for(let i=0;i<a.length;i+=3)if(p.getZ(a[i])+p.getZ(a[i+1])+p.getZ(a[i+2])>-.025)idx.push(a[i],a[i+1],a[i+2]);
 g.setIndex(idx);
 function part(outline,holes,z,d,b,color){
  const s=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
  for(const [x,y,w,h] of holes){
   const hole=new T.Path();hole.moveTo(x+h,y);hole.lineTo(x+w-h,y);
   hole.absarc(x+w-h,y+h,h,-Math.PI/2,Math.PI/2);
   hole.lineTo(x+h,y+2*h);hole.absarc(x+h,y+h,h,Math.PI/2,Math.PI*1.5);s.holes.push(hole)
  }
  const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:5});
  geo.rotateY(Math.PI/2);geo.translate(-d/2,0,z);geo.scale(.001,.001,.001);
  const n=geo.attributes.normal,c=new Float32Array(n.count*3),base=new T.Color(color);
  for(let i=0;i<n.count;i++){
   const v=.27*(1-Math.abs(n.getX(i)));
   c.set([base.r+v,base.g+v,base.b+v],3*i)
  }
  geo.setAttribute('color',new T.BufferAttribute(c,3));
  VMD.knife.add(new T.Mesh(geo,std({vertexColors:true,roughness:.33,metalness:.78})))
 }
 part([[3,-11],[28,-11],[37,-9.8],[46,-7.3],[53,-3.7],[61,2],[45,8],[36,10],[25,11],[3,11]],[[9,-2,9,2.5],[22,-2,9,2.5],[35,-2,9,2.5]],0,3.1,.55,0x303844);
 part([[-24,-7],[-19,-11],[4,-11],[4,10],[-21,10],[-24,6]],[[ -19,-4,14,4]],98,7,1.2,0x30333a)
}

// Мелкая фактура работает в пространстве модели, поэтому при отдаче и движении
// текстура не смещается относительно корпуса. Обрабатываем после клонирования.
function finishViewMaterials(){
 const metal=new Set(),stocks=new Set();
 for(const group of [VMD.smg,VMD.pistol,VMD.knife,...Object.values(primaryModels).map(o=>o.pickup)]){
  group.traverse(o=>{
   if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
   if(o.material.userData.rifleStock)stocks.add(o.material);
   else if(o.material.metalness>.29)metal.add(o.material)
  })
 }
  // Нейтральный блик на промасленном орехе и матовом полимере.
  // В тени отражённый свет не должен окрашивать ложу в бирюзовый.
  for(const surface of stocks)surface.onBeforeCompile=shader=>{
   fieldWear(shader,false);
   shader.fragmentShader=shader.fragmentShader
    .replace('vec3(.136,.132,.114)*chip','vec3(.036,.032,.024)*chip')
    .replace('#include <opaque_fragment>',`
    float lumaWood = dot(outgoingLight,vec3(.26,.65,.09));
    vec3 overcast=mix(vec3(1.0),diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.26,.65,.09)),.001),.7);
    float shadeTint=clamp((outgoingLight.b-outgoingLight.r)*22.+.42,.32,.93);
    outgoingLight=mix(outgoingLight,overcast*lumaWood,shadeTint);
    #include <opaque_fragment>`)
  };
 for(const m of metal){
  m.userData.weaponMetal=true;
  m.onBeforeCompile=s=>{
   fieldWear(s,false);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    // Сохраняем яркость отражений, приглушаем синий оттенок от небосвода.
    float luminanceM=dot(outgoingLight,vec3(.25,.62,.13));
    float cool=clamp((outgoingLight.b-outgoingLight.r)*14.,0.,1.);
    outgoingLight=mix(outgoingLight,luminanceM*vec3(.972,.99,1.055),.44+.42*cool);
    #include <opaque_fragment>`);
  };
 }
 // Микрорельеф накладок и нитей постепенно пропадает вдали от камеры.
 for(const mat of [M.arm_glove,M.arm_sleeve]){
  mat.onBeforeCompile=s=>{
   if(mat===M.arm_glove)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    #ifdef USE_AOMAP
     roughnessFactor=clamp(roughnessFactor*.48+.48,.65,.93);
     float padHeight=texture2D(aoMap,vAoMapUv).r;
     vec3 U=dFdx(-vViewPosition),V=dFdy(-vViewPosition);
     vec3 r1=cross(V,normal),r2=cross(normal,U);
     float det=dot(U,r1);
     normal=normalize(normal-(r1*dFdx(padHeight)+r2*dFdy(padHeight))*.00040*sign(det)/max(abs(det),1.e-10));
     diffuseColor.rgb*=.70+.54*padHeight;
    #endif`);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_MAP
    vec2 weaveUV=vMapUv*vec2(218.,247.);
    float fine=1.-smoothstep(.21,.67,max(fwidth(weaveUV).x,fwidth(weaveUV).y));
    float rib=sin(weaveUV.x*6.283+cos(weaveUV.y*3.14))*cos(weaveUV.y*6.283);
    outgoingLight*=1.+fine*.15*rib;
    #ifdef USE_AOMAP
    float value=dot(outgoingLight,vec3(.24,.61,.15));
    outgoingLight=mix(outgoingLight,value*vec3(1.05,1.01,.96),.52);
    #endif
    #endif
    #include <opaque_fragment>`);
  };
 }
}
