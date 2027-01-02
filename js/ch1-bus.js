// «Последний рейс». Размеры в метрах, нос машины направлен по местному +Z.
// Окна, лак, резина и металл имеют разные свойства. Неподвижные детали
// объединяются по покрытию, съёмный чехол остаётся самостоятельным узлом.
function buildStoryBus(parent,A,solid){
 const T=THREE,pi=Math.PI,half=pi/2,twopi=2*pi,sides=[-1,1],road=-47.9;
 const van=new T.Group(),suv=new T.Group(),cover=new T.Group();
 van.name='Хлебная · 14';suv.name='Внедорожник';cover.name='Чехол Зайны';
 van.position.set(126,road,-360);suv.position.set(A.park.x,road,-A.park.n);suv.rotation.y=A.park.yaw+pi;
 parent.add(van,suv);van.add(cover);
 const black=0x191b1a,rubber=0x242625,voidC=0x0a0c0c,iron=0x575e5b,silver=0xa8aca2,ivory=0xd7d7c8,
       amber=0xc7761f,red=0xa73522,trim=0x343a39,green=0x414b40,navy=0x335366,cream=0xd6cab0;
 let seed=124771;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 // Узкая шагрень, засохшие потёки и сколы. Плотность задаётся в пространстве кузова.
 const grime=canvas(512,512,(c,w,h)=>{
  const p=c.createImageData(w,h);
  for(let i=0;i<p.data.length;i+=4){
   const a=246-(rnd()+rnd()+rnd())*4;
   p.data[i]=a+1;p.data[i+1]=a;p.data[i+2]=a-3;p.data[i+3]=255
  }
  c.putImageData(p,0,0);
  for(let i=0;i<410;i++){
   let x=rnd()*512,y=rnd()*512,l=2+117*rnd()**3,k=.25+rnd()*2;
   const grad=c.createLinearGradient(x,y,x,y+l);grad.addColorStop(0,'rgba(65,58,48,.22)');grad.addColorStop(1,'rgba(88,82,76,0)');
   c.fillStyle=grad;c.fillRect(x,y,k,l)
  }
  for(let i=0;i<2300;i++){
   c.fillStyle=rnd()<.3?'rgba(255,255,255,.58)':'rgba(63,55,45,.34)';
   c.fillRect(rnd()*512,rnd()*512,.38+rnd()**5*5,.38+rnd()*1.4)
  }
 });
 grime.wrapS=grime.wrapT=T.RepeatWrapping;grime.anisotropy=4;
 const surface=(r,m,e,extra={})=>std({vertexColors:true,roughness:r,metalness:m,envMapIntensity:e,side:T.DoubleSide,...extra});
 const paint=surface(.39,.20,.39,{map:grime,bumpMap:grime,bumpScale:.00019}),
  dull=surface(.77,.06,.39,{map:grime}),steel=surface(.34,.64,.61),lens=surface(.19,.31,.64),
  pane=surface(.14,.19,.63,{transparent:true,opacity:.36,depthWrite:false,side:T.FrontSide}),
  sidePane=surface(.22,.15,.55,{transparent:true,opacity:.6,depthWrite:false,side:T.FrontSide}),
  lamp=surface(.25,.08,.28,{emissive:0xf38a33,emissiveIntensity:.43});
 const {canvas:bagTex,maple,tvWood,tvBlack}=ChapterFinish.pieces;
 const canvasBag=surface(.93,0,.23,{map:bagTex,bumpMap:bagTex,bumpScale:.00063});
 const timber=maple?surface(.74,.015,.26,{map:maple,bumpMap:maple,bumpScale:.00054}):null;
 let bins=new Map();
 const v=vec(),normal=vec(),matrix=new T.Matrix4(),rotation=new T.Quaternion(),size=vec(),tint=new T.Color();
 let rig=new T.Matrix4();
 const pose=(x,y,z,rx,ry,rz,draw)=>{
  const old=rig;rig=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));
  draw();rig=old
 };
 // Единые индексные буферы на машину. Не нужны сотни объектов в scene.
 const geom=(g,x,y,z,c,m,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{
  if(!bins.has(m))bins.set(m,{p:[],n:[],c:[],uv:[],idx:[]});
  const b=bins.get(m),a=g.attributes.position,n=g.attributes.normal,base=b.p.length/3;
  rotation.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
  matrix.compose(v.set(x,y,z),rotation,size.set(sx,sy,sz)).premultiply(rig);
  const nm=new T.Matrix3().getNormalMatrix(matrix);tint.setHex(c);
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(matrix);
   normal.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
   const shade=.89+.11*normal.y,soil=m===paint?Math.max(0,Math.min(1,(.95-v.y)*1.3)):0;
   b.p.push(v.x,v.y,v.z);b.n.push(normal.x,normal.y,normal.z);
   if(g.userData.keepUV)b.uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));
   else if(m===timber){
    // У BoxGeometry три пары граней. Не меняем ось волокон на скруглении.
    const axis=Math.floor(i*3/a.count);
    b.uv.push((axis===2?v.x:v.z)*1.65+.29,(axis===1?v.x:v.y)*1.91+.21)
   }
   else if(m===canvasBag)b.uv.push((Math.abs(normal.z)>.7?v.x:v.z)*2.2,(Math.abs(normal.y)>.7?v.x:v.y)*2.2);
   else b.uv.push((v.z+v.x*.89)/.94,(v.y+.09*v.x+.032*v.z)/1.16);
   b.c.push(tint.r*shade*(1-soil*.27),tint.g*shade*(1-soil*.35),tint.b*shade*(1-soil*.43))
  }
  if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)b.idx.push(base+ix[i])}
  else for(let i=0;i<a.count;i++)b.idx.push(base+i)
 };
 function flush(group){
  for(const [mat,b]of bins){
   const g=new T.BufferGeometry();
   for(const [name,ar,k]of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(ar,k));
   g.setIndex(b.idx);g.computeBoundingSphere();
   const m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=!mat.transparent;
   if(mat.transparent)m.renderOrder=2;group.add(m)
  }
  bins.clear()
 }
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,9),cylinders=new Map(),rounded=new Map();
 const box=(x,y,z,w,h,d,c,m=dull,rx=0,ry=0,rz=0)=>geom(cube,x,y,z,c,m,w,h,d,rx,ry,rz);
 function soft(x,y,z,w,h,d,r,c,m=dull,rx=0,ry=0,rz=0){
  const tag=[w,h,d,r].join();
  if(!rounded.has(tag)){
   const g=new T.BoxGeometry(w,h,d,3,3,3),a=g.attributes.position;
   r=Math.min(r,w*.499,h*.499,d*.499);
   for(let i=0;i<a.count;i++){
    const p=[a.getX(i),a.getY(i),a.getZ(i)],dims=[w,h,d];
    let len=0;for(let k=0;k<3;k++)if(Math.abs(p[k])>dims[k]*.4)len++;
    const u=p.map((t,k)=>Math.sign(t)*(dims[k]*.5-r+(Math.abs(t)>dims[k]*.4?r/Math.sqrt(len):0)));
    a.setXYZ(i,...u);
    g.attributes.normal.setXYZ(i,...p.map((t,k)=>Math.abs(t)>dims[k]*.4?Math.sign(t)/Math.sqrt(len):0))
   }
   rounded.set(tag,g)
  }
  geom(rounded.get(tag),x,y,z,c,m,1,1,1,rx,ry,rz)
 }
 function rod(a,b,r,c,m=dull,N=8){
  if(!cylinders.has(N))cylinders.set(N,new T.CylinderGeometry(1,1,1,N));
  const v=vec(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length();
  if(l<1e-6)return;
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),v.normalize()),'YXZ');
  geom(cylinders.get(N),(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,c,m,r,l,r,e.x,e.y,e.z)
 }
 const stroke=(pts,r,c,m=dull,N=8)=>{for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],r,c,m,N)};
 function quad(a,b,c,d,col,m=paint,flip=false){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
  g.setIndex(flip?[2,1,0,3,2,0]:[0,1,2,0,2,3]);g.computeVertexNormals();geom(g,0,0,0,col,m)
 }
 function walkShadow(group,x,z,w,d,opacity){
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadeTex,transparent:true,opacity,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.rotation.x=-half;m.position.set(x,.011,z);group.add(m)
 }
 const shadeTex=canvas(128,128,(c,w,h)=>{
  const p=c.createImageData(w,h);
  for(let i=0;i<w*h;i++){
   const s=Math.max(0,1-((i%w/64-1)**6+(Math.floor(i/w)/64-1)**6)**(1/6));
   p.data[4*i+3]=255*Math.min(1,s*2.4)
  }
  c.putImageData(p,0,0)
 });
 const contactMaterial=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,opacity:.67,toneMapped:false});
 const patch=new T.PlaneGeometry();patch.userData.keepUV=true;
 const contact=(x,y,z,w,d)=>geom(patch,x,y,z,0xffffff,contactMaterial,w,d,1,-half);
 // Резина с плечевыми блоками, завальцовка обода и болты.
 function wheel(s,x,z,r,sport){
  const at=(u,y=0,offset=0)=>[s*(x+u),r+y,z+offset];
  const axis=(a,b,rad,c,m=dull,n=28)=>rod(at(a),at(b),rad,c,m,n);
  axis(-.128,.095,r-.012,black);axis(.095,.112,r-.032,rubber);
  axis(.112,.115,r*.775,black);
  const rim=sport?0x434747:0x949a96;
  axis(.115,.123,r*.61,rim,steel);axis(.123,.128,r*.54,iron,steel);
  axis(.128,.144,r*.37,rim,steel);axis(.144,.156,r*.21,trim,steel);
  for(let i=0;i<10;i++){
   const a=i*twopi/10,y=Math.sin(a)*r*.46,d=Math.cos(a)*r*.46;
   rod(at(.129,y,d),at(.135,y,d),r*.067,voidC,dull,8);
   if(!(i%2))rod(at(.145,y*.59,d*.59),at(.158,y*.59,d*.59),.014,silver,steel,6)
  }
  for(let i=0;i<34;i++){
   const a=i*twopi/34;
   box(s*x,r+(r-.015)*Math.cos(a),z+(r-.015)*Math.sin(a),.205,.027,r*.139,0x282926,dull,a,0,0)
  }
  for(let j=0;j<2;j++){
   const pts=[];
   for(let i=0;i<=22;i++){
    const a=-.12+(pi+.24)*i/22,R=r+.066+j*.016;
    pts.push([s*(x+.123),r+R*Math.sin(a),z+R*Math.cos(a)])
   }
   stroke(pts,j?.018:.032,j?(sport?trim:ivory):black,j?paint:dull,7)
  }
  box(s*x,.239,z-r-.084,.222,.283,.017,rubber)
 }
 function mirrors(w,z,y,coat){
  for(const s of sides){
   rod([s*(w-.034),y-.056,z],[s*(w+.21),y+.02,z],.036,black);
   soft(s*(w+.218),y+.074,z,.206,.261,.117,.05,coat,paint,0,.14*s);
   soft(s*(w+.211),y+.074,z-.052,.184,.236,.042,.02,black,dull,0,.14*s);
   box(s*(w+.207),y+.074,z-.074,.154,.2,.006,0x99a8ae,steel,0,.14*s)
  }
 }
 // Общие покрытия для обоих салонов. Раскладка UV задана по выкройке кресла.
 const {seatWeave,seatVinyl}=ChapterFinish.pieces;
 const upholstery=(map,r,b)=>map?surface(r,.01,.27,{map,bumpMap:map,bumpScale:b,
  emissiveMap:map,emissive:0xffffff,emissiveIntensity:.058}):dull;
 const tweed=upholstery(seatWeave,.86,.00049),leather=upholstery(seatVinyl,.53,.00026);
 function cabSeat(x,y,z,rear=false){
  const vanSeat=rear||y>.66,side=x>=0?1:-1,driver=vanSeat&&!rear&&side===1;
  const base=rear?y:vanSeat?.922:1.168;
  const cloth=seatWeave?(vanSeat?0xf3f6f6:0xb0b7a4):(vanSeat?0x768793:0x626b60);
  const skin=seatVinyl?(vanSeat?0xb3b7ba:0x858f88):(vanSeat?0x4d5257:0x393e3b);
  const welt=vanSeat?0x969183:0x706d60;
  const piping=(pts,r=.0027,c=welt)=>{
   const path=new T.CatmullRomCurve3(pts.map(a=>vec(...a)));
   geom(new T.TubeGeometry(path,Math.max(3,Math.ceil(pts.length*.67)),r,4,false),0,0,0,c,dull)
  };
  // Непрерывная поверхность: глубже посередине, с валиками по краям.
  // Каждая строка задаёт высоту, ширину, толщину и изгиб поясницы.
  function pad(w,h,d,kind){
   const high=kind==='back',head=kind==='head';
   const section=[[-.32,.34],[-.285,.407],[0,.456],[.285,.407],[.32,.34],
    [.386,head?.395:.557],[.456,.386],[.496,.154],[.499,-.146],[.46,-.365],[.38,-.467],
    [0,-.5],[-.38,-.467],[-.46,-.365],[-.499,-.146],[-.496,.154],[-.456,.386],[-.386,head?.395:.557]];
   const rows=high?[[-.50,.83,.56,.002],[-.44,.965,.95,.007],[-.27,1,1,.021],[-.16,.97,.933,.016],
    [-.14,.97,.994,.015],[.107,.938,.875,-.002],[.128,.938,.817,-.003],[.15,.94,.898,-.003],
    [.344,.943,.94,0],[.44,.877,.792,.002],[.488,.765,.58,.002],[.50,.69,.375,.002]]:
    [[-.5,.771,.46,0],[-.44,.934,.84,0],[-.29,.99,.972,.002],[.065,1,1,0],[.316,.969,.95,0],[.452,.893,.777,0],[.5,.759,.447,0]];
   const n=section.length,p=[],uv=[],ix=[],center=[],rim=[],q=[];
   for(const [j,[v,width,depth,bend]] of rows.entries()){
    for(const [i,[u,c]] of section.entries()){
     const X=w*u*width,Y=h*v,Z=d*c*depth+bend;
     p.push(X,Y,Z);uv.push(.5+X*1.92+x*.47,.5+Y*1.92+z*.64);
     if(i===4)q.push([X,Y,Z+.001]);
     if(i===8)rim.push([X+.001,Y,Z]);
     if(j){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
      (i<4?center:ix).push(a,b,b+n,a,b+n,a+n)
     }
    }
   }
   const end=n*(rows.length-1);
   for(let k=1;k<n-1;k++)ix.push(0,k+1,k,end,end+k,end+k+1);
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.userData.keepUV=true;
   g.setIndex(ix.concat(center));g.computeVertexNormals();
   g.setIndex(center);geom(g,0,0,0,cloth,tweed);
   // Разворачиваем бортик вдоль дуги подушки, а торцы по XZ.
   // Проекция по XY растягивала фактуру в полосы под коленями.
   const tex=g.attributes.uv;
   for(let j=0;j<rows.length;j++){
    let u=0;
    for(let l=4;l<=n;l++){
     const k=j*n+l%n;
     if(l>4){
      const prev=j*n+l-1;
      u+=Math.hypot(p[3*k]-p[3*prev],p[3*k+2]-p[3*prev+2])
     }
     tex.setXY(k,u*2.83+x+.13,p[3*k+1]*2.83+.17)
    }
   }
   const split=ix.length-6*(n-2);
   g.setIndex(ix.slice(0,split));geom(g,0,0,0,skin,leather);
   for(let j=0;j<tex.count;j++)tex.setXY(j,p[3*j]*2.83+.5,p[3*j+2]*2.83+.35);
   g.setIndex(ix.slice(split));geom(g,0,0,0,skin,leather);
   for(const s of sides){
    piping(q.map(([a,b,c])=>[s*a,b,c]),.0022);
    if(high||head)piping(rim.map(([a,b,c])=>[s*a,b,c]),.0021,0x777974)
   }
   if(high)for(const [v,width,depth,bend] of [rows[3],rows[6]]){
    const seam=section.slice(0,5).map(([u,c])=>[w*u*width,h*v,d*c*depth+bend+.002]);
    piping(seam,.0016,0x393f43)
   }
  }
  pose(x,base,z,0,0,0,()=>{
   if(vanSeat){
    if(!rear)contact(0,.603-base,0,.82,.83);
    // В заднем ряду трубы проходят в зазоре между деревянными кофрами.
    for(const s of sides){
     const a=s*.178;
     box(a,-.091,rear?-.065:-.018,.032,.025,rear?.675:.469,iron,steel);
     if(!rear){
      for(const v of [-.167,.166]){
       box(a,-.202,v,.031,.213,.043,trim);
       box(a,-.313,v,.061,.019,.108,iron,steel)
      }
     }
     rod([s*.247,.012,-.161],[s*.268,.012,-.161],.038,black,dull,10);
     rod([s*.267,.012,-.161],[s*.271,.012,-.161],.014,iron,steel,8)
    }
    if(!rear)box(0,-.244,-.17,.362,.028,.025,iron);
    pose(0,0,.007,-half-.049,0,0,()=>pad(.519,.51,.154,'base'));
    const a=-side*.276;
    box(a,.034,-.069,.024,.132,.023,black,dull,-.12);
    box(a,.106,-.082,.042,.063,.055,trim,dull,-.12);
    box(a,.137,-.087,.031,.011,.039,0xac3526,dull,-.12)
   }
   const h=vanSeat?.665:.389,spine=vanSeat?-.187:-.134;
   pose(0,h*.5+(vanSeat?.039:.001),spine-.039,-.115,0,0,()=>{
    pad(.526,h,.159,'back');
    // Карман немного отстаёт у верхнего края, с двойным подгибом.
    const cy=-h*.169,top=cy+h*.178;
    soft(0,cy,-.076,.369,h*.373,.043,.021,skin,leather,.083);
    box(0,top,-.094,.353,.012,.024,black);
    box(0,top-.005,-.105,.356,.019,.012,skin,leather);
    piping([[-.175,top,-.112],[0,top-.006,-.113],[.175,top,-.112]],.0024);
    for(const s of sides){
     piping([[s*.176,top-.01,-.103],[s*.172,cy,-.097],[s*.162,cy-h*.155,-.091]],.0019);
     const a=s*.074;
     rod([a,h*.47,0],[a,h*.5+.079,0],.0084,silver,steel);
     rod([a,h*.486,0],[a,h*.5+.012,0],.0155,black)
    }
    pose(0,h*.5+.151+(rear?.014*Math.cos(8*x):0),.004,.17,0,0,()=>pad(.279,.193,.143,'head'));
    // Ремень висит с наружного края. У водителя остаётся оборванный штатный ремень.
    if(!driver){
     const u=side*.234,top=h*.344;
     box(u,top,-.048,.066,.081,.052,trim);
     box(u,top,-.078,.049,.019,.01,iron,steel);
     const strap=[[u,top,-.083],[side*.211,top-.086,-.088],[side*.213,-h*.25,-.085],[side*.234,-h*.468,-.049]];
     for(let i=1;i<strap.length;i++){
      const [a,b,c]=strap[i-1],[d,e,f]=strap[i];
      quad([a-.02,b,c],[a+.02,b,c],[d+.02,e,f],[d-.02,e,f],0x24282a,dull)
     }
     box(side*.212,-h*.087,-.092,.052,.044,.014,black);
     box(side*.212,-h*.135,-.095,.028,.024,.008,iron,steel)
    }
   })
  })
 }
 function axle(d,x,y,z){
  geom(new T.TorusGeometry(.192,.018,7,28),x,y,z,rubber,dull,1,1,1,-.64);
  for(let i=0;i<3;i++){const t=twopi*i/3;rod([x,y,z],[x+Math.sin(t)*.19,y+Math.cos(t)*.156,z-Math.cos(t)*.114],.022,black)}
  rod([x,y,z],[x,y-.16,z+d],.056,trim);soft(x,y,z,.188,.126,.106,.04,black)
 }

 CH1_COACH.build(van);
 // Карман двери и шнур бейджа у прохода.
 stroke([[-1.182,1.764,-.902],[-1.209,1.822,-.842],[-1.203,1.716,-.835],[-1.215,1.358,-1.158]],.007,navy);
 stroke([[-1.183,1.767,-.906],[-1.201,1.644,-1.021],[-1.215,1.358,-1.158]],.007,navy);
 box(-1.222,1.344,-1.163,.02,.041,.038,silver,steel);

 // Настил из GLB расположен на 11 см выше исходного положения реквизита.
 rig.makeTranslation(0,.11,0);
 // Вещи в салоне. У мешков не жёсткий контур, стяжка образует складки на горловине.
 const hemp=ChapterFinish.pieces.hemp;
 const burlap=surface(.96,0,.19,{map:hemp,bumpMap:hemp,bumpScale:.0006});
 function sack(x,y,z,r,h,n,cloth,angle=0){
  pose(x,y,z,0,angle,0,()=>{
   contact(0,.009,0,r*2.38,r*2.1);
   const rings=[[0,.72],[.06,.93],[.18,1],[.5,.987],[.69,.87],[.806,.42],[.87,.19],[.905,.235],[.985,.44],[.998,.21]],segs=20;
   const p=[],uv=[],ix=[];
   rings.forEach(([t,R],j)=>{
    let first;
    for(let i=0;i<=segs;i++){
     const a=twopi*i/segs;
     if(i===0)first=rnd();
     const L=r*(R+(.022+t*.038)*Math.sin(6*a+t*1.1)+(!i||i===segs?first:rnd())*.033);
     uv.push(3*i/segs+.065*Math.sin(4*a+5*t)+n*.209,1.31*t+.05*Math.sin(5*a+t));
     p.push(Math.cos(a)*L+.04*t*t,(t+(t>.95?.046*Math.sin(a*4):0))*h,.86*Math.sin(a)*L+.025*Math.cos(a+1)*t);
     if(j&&i){
      const k=j*(segs+1)+i;ix.push(k-segs-2,k-1,k,k-segs-2,k,k-segs-1)
     }
    }
   });
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.userData.keepUV=true;
   g.setIndex(ix);g.computeVertexNormals();
   geom(g,0,0,0,hemp?(n===3?0xe5d9bc:cloth===0xb2a788?0xfffae7:0xc4bda8):cloth,hemp?burlap:dull);
   rod([.03,h*.841,0],[.03,h*.894,0],r*.32,0x634938,dull,12);
   stroke([[.026,h*.87,0],[-r*.84,h*.714,.047],[-r-.007,h*.612,.03]],.005,cream,dull,6);
   // Картонная бирка на шпагате. Номер квартиры пробит краской.
   pose(-r-.018,h*.54,.026,-.16,-.08,-.1,()=>{
    box(0,0,0,.008,.107,.137,0xcfba88);
    rod([-.005,.041,0],[-.009,.041,0],.006,black);
    for(let i=0;i<2;i++)box(-.005,.021-i*.011,-.001,.005,.004,.094,0x87735c);
    for(let i=0;i<(n===8?3:2);i++)box(-.006,-.019,-.052+.012*i,.005,.026,.005,iron);
    for(const v of [-1,0,1])box(-.006,-.019+v*.017,.032,.004,.005,.027,black);
    for(const v of (n===8?[-1,1]:[1]))box(-.006,-.019,.032+v*.013,.004,.036,.004,black)
   })
  })
 }
 // Панель целиком, вместе с рамкой, клавишами и кинескопом. По периметру
 // она прилегает к корпусу, в центре стекло выступает всего на сантиметр.
 function tvFace(map,wooden){
  const w=.545,h=.417,r=wooden?.011:.018;
  const col=surface(.49,.02,.15,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.075});
  const g=new T.PlaneGeometry(w,h,22,16),p=g.attributes.position,uv=g.attributes.uv;
  // Густая сетка только по краям, чтобы сохранить радиус углов и прямые линии фото.
  const step=(k,n,L)=>k===0?-L/2:k===n?L/2:(k-1)/(n-2)*(L-2*r)-L/2+r;
  for(let i=0;i<p.count;i++){
   let z=step(i%23,22,w),y=-step(Math.floor(i/23),16,h);
   if(Math.abs(z)>w/2-r&&Math.abs(y)>h/2-r){
    z-=Math.sign(z)*r*(1-Math.SQRT1_2);y-=Math.sign(y)*r*(1-Math.SQRT1_2)
   }
   const u=2*z/w,v=2*y/h;
   p.setXYZ(i,-.1955-.010*(1-u*u)*(1-v*v),y,z);
   // Наблюдатель смотрит с -X: +Z справа, +Y сверху. UV не зависят от позы.
   uv.setXY(i,(u+1)/2,(v+1)/2)
  }
  g.userData.keepUV=true;g.computeVertexNormals();geom(g,0,.248,0,0xffffff,col)
 }
 function tv(x,y,z,ang,wooden){
  pose(x,y,z,0,ang,0,()=>{
   const map=wooden?tvWood:tvBlack;
   const shell=wooden?(timber?0xb78562:0x68412c):0x393b3c;
   const finish=wooden&&timber?timber:dull;
   // Деревянная тумба и более поздний литой корпус с выступом под трубку.
   soft(.127,.247,0,.2,.336,.395,.058,0x282825);
   soft(.224,.25,-.009,.018,.205,.254,.009,0x212220);
   soft(wooden?-.005:-.042,.248,0,wooden?.309:.235,.432,.558,wooden?.014:.027,shell,finish);
   const back=wooden?.15:.075;
   soft(back,.248,0,.028,.409,.532,.014,0x262724);
   soft(-.161,.248,0,.01,.427,.553,.005,voidC);
   soft(-.179,.248,0,.03,.43,.558,.014,wooden?0xbab19c:0x464849,wooden?steel:dull);
   if(map)tvFace(map,wooden);
   else{
    // Если фотолист недоступен, сохраняем стекло и органы управления.
    soft(-.194,.248,0,.012,.416,.544,.006,wooden?0x483527:0x222522);
    soft(-.201,.253,-.051,.03,.361,.411,.015,black);
    soft(-.211,.253,-.051,.042,.332,.388,.02,0x414f4d,lens);
    for(let n=0;n<15;n++)box(-.201,.29+n*.008,.21,.006,.003,.073,voidC);
    if(wooden)for(const v of [0,1])rod([-.197,.128+v*.087,.21],[-.221,.128+v*.087,.21],.032,iron,steel,16);
    else for(let j=0;j<6;j++)box(-.205,.103+.023*j,.21,.013,.015,.048,iron)
   }
   // Утопленные вентиляционные прорези, крепёж, полозья с резиновыми опорами.
   for(const s of sides){
    for(let j=0;j<9;j++){
     const u=back-.141+.013*j;
     box(u,.396,.279*s,.006,.078,.002,voidC);
     box(u+.003,.396,.279*s,.0015,.078,.0025,wooden?0x916948:0x545651);
     box(u,.464,.177*s,.006,.002,.124,voidC)
    }
    for(const v of sides){
     rod([back-.027,.248+.158*v,.278*s],[back-.027,.248+.158*v,.281*s],.005,iron,steel,8);
     box(back-.027,.248+.158*v,.281*s,.006,.0016,.001,voidC)
    }
    const f=wooden?s*.193:.039+s*.119;
    soft(-.02,.027,f,.271,.025,.055,.008,0x252522);
    for(const at of [-.079,.046])rod([at,.001,f],[at,.017,f],.021,rubber,dull,10)
   }
   for(let j=-7;j<=7;j++)box(.233,.292,-.009+j*.013,.002,.072,.006,voidC)
  })
 }
 tv(.469,.599,.052,.177,true);tv(.369,1.063,-.093,-.16,false);
 sack(.646,.596,-.731,.28,.777,8,0x918168,.21);
 sack(-.2,.596,.322,.222,.636,3,0x8b8066,-.11);
 sack(-.57,.596,.561,.259,.708,8,0xb2a788,.067);
 sack(-.67,.596,-1.156,.247,.646,8,0x8f8269,-.37);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const x=-.476+j*.952,z=-2.148+i*.637;
  soft(x,.76,z,.626,.348,.584,.016,timber?[0xb5ab98,0xd0b593,0xa99683,0xc1b3a1][2*i+j]:0x827359,timber||dull);
  for(const s of sides)box(x,.763,z+s*.223,.637,.35,.022,0x544d40)
 }
 // Платформа для швейной машинки и чёрный эмалевый корпус с маховиком.
 pose(-.55,.602,-.296,0,.031,0,()=>{
  soft(0,.127,0,.621,.257,.706,.014,timber?0xa48366:0x604735,timber||dull);
  for(let i=0;i<3;i++)soft(-.31,.052+i*.072,0,.012,.067,.69,.004,timber?[0xe1c3a2,0xc8a07f,0xd8b796][i]:0x8e6640,timber||dull);
  for(let s of sides){
   box(-.317,.125,s*.298,.013,.25,.027,iron,steel);
   box(-.277,.254,s*.298,.089,.008,.027,iron,steel);
   for(const h of [.045,.205])rod([-.323,h,s*.298],[-.327,h,s*.298],.005,0x968c7c,steel)
  }
  contact(0,.257,0,.51,.693);
  soft(0,.3,0,.386,.053,.59,.017,timber?0x865e48:0x423025,timber||dull);
  soft(0,.332,0,.287,.023,.526,.009,black,paint);
  const coat=ChapterFinish.pieces.filigree;
  // Тёмный лак, обкатанная латунь и никель. Узор лежит на самой отливке.
  const brass=surface(.36,.49,.66,{emissive:0x412309,emissiveIntensity:.48}),
   nickel=surface(.25,.48,.81,{emissive:0x24211e,emissiveIntensity:.31}),
   cast=surface(.30,.27,.51,{map:grime,bumpMap:grime,bumpScale:.000045}),
   decal=surface(.33,.21,.52,{map:coat,emissiveMap:coat,emissive:0xffe5b0,emissiveIntensity:.62});
  const gold=0xe0ac59,enamel=0x1b1a1b,chrome=0xb6b4ab;
  const hoop=(x,y,z,r,t,c,m,rx=0,ry=0)=>geom(new T.TorusGeometry(r,t,6,32),x,y,z,c,m,1,1,1,rx,ry);
  const boss=(x,y,z,r=.003)=>{rod([x,y,z],[x-.003,y,z],r,chrome,nickel,12);box(x-.0034,y,z,.001,.0009,r*1.54,iron,dull,.55)};
  const line=(points,r,c,m)=>geom(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>vec(...a))),Math.max(12,points.length*2),r,5),0,0,0,c,m);
  function band(rows,column=false,decor=true){
   const p=[],uv=[],ix=[],N=24;
   for(let j=0;j<rows.length;j++){
    const [dist,center,w,h]=rows[j];
    for(let i=0;i<=N;i++){
     const a=(i/N-.5)*twopi,co=Math.cos(a),si=Math.sin(a),x=.008-w*co;
     if(column)p.push(x,dist,center-h*si);else p.push(x,center+h*si,dist);
     const u=(dist-rows[0][0])/(rows.at(-1)[0]-rows[0][0]);
     uv.push(u,clamp(.515+.43*a,.012,.985));
     if(i&&j){const k=j*(N+1)+i;ix.push(k-N-2,k-1,k,k-N-2,k,k-N-1)}
    }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.userData.keepUV=true;
   g.setIndex(ix);g.computeVertexNormals();
   geom(g,0,0,0,decor?0xfff7dc:enamel,decor?decal:cast)
  }
  // Дуга плавно переходит в раструб стойки. Головка шире и ниже вала.
  band([[.342,.139,.079,.085],[.348,.139,.083,.087],[.356,.139,.081,.082],[.362,.14,.073,.074],
   [.374,.144,.06,.063],[.4,.15,.052,.052],[.45,.153,.049,.048],[.479,.145,.05,.056],
   [.507,.134,.052,.07],[.522,.126,.055,.083],[.536,.117,.056,.089],[.56,.12,.054,.076],[.58,.134,.048,.05]],true);
  band([[-.207,.55,.048,.068],[-.176,.551,.057,.071],[-.141,.558,.054,.059],
   [-.118,.564,.046,.049],[-.085,.569,.042,.041],[-.034,.572,.041,.038],[.026,.572,.043,.039],
   [.072,.57,.047,.044],[.111,.565,.052,.052],[.15,.562,.057,.057],[.181,.562,.056,.054],
   [.195,.562,.05,.048],[.203,.562,.043,.038],[.206,.562,0,0]]);
  band([[.436,-.18,0,0],[.44,-.18,.032,.035],[.45,-.182,.043,.042],[.477,-.18,.05,.051],
    [.521,-.176,.056,.058],[.584,-.179,.056,.056],[.609,-.182,.049,.049],[.622,-.183,.031,.036],
    [.628,-.183,0,0]],true,false);
  // Двойная инкрустация по периметру станины и латунный картуш у маховика.
  for(const d of [.009,.014]){
   const x=.1435-d,z=.263-d;
   for(const s of sides){
    box(s*x,.3444,0,.0014,.0016,2*z,gold,brass);
    box(0,.3444,s*z,2*x,.0016,.0015,gold,brass)
   }
  }
  for(const s of sides){
   const pl=new T.PlaneGeometry(.226,.051);pl.userData.keepUV=true;
   geom(pl,s*.104,.3446,.014,0xfff8d6,decal,1,1,1,-half,half)
  }
  contact(.008,.3444,.14,.22,.21);
  hoop(.008,.358,.14,.078,.0019,gold,brass,half);
  rod([-.039,.452,.148],[-.045,.452,.148],.024,gold,brass,24);
  rod([-.045,.452,.148],[-.046,.452,.148],.020,enamel,cast,24);
  hoop(-.047,.452,.148,.016,.0013,gold,brass,0,half);
  for(let j=0;j<6;j++)rod([-.047,.452,.148],[-.047,.452+.012*Math.cos(j*pi/3),.148+.012*Math.sin(j*pi/3)],.001,gold,brass,4);
  // Пластина подачи, зубцы, игловодитель, лапка и натяжитель нити.
  soft(-.009,.345,-.167,.14,.0034,.103,.0015,chrome,nickel);
  soft(-.088,.345,-.167,.061,.003,.104,.001,0xa2a4a4,nickel);
  for(const d of [-.188,-.168])box(.004,.347,d,.062,.001,.004,trim);
  for(const j of [-1,1])rod([.041,.347,-.166+j*.038],[.041,.348,-.166+j*.038],.004,iron,steel);
  rod([0,.47,-.184],[0,.386,-.184],.006,chrome,nickel,12);
  rod([0,.393,-.184],[0,.349,-.184],.0012,chrome,nickel,6);
  box(0,.395,-.184,.015,.017,.012,iron,steel);boss(-.008,.396,-.184,.004);
  rod([.02,.452,-.161],[.02,.359,-.161],.006,chrome,nickel,10);
  line([[.02,.37,-.161],[.011,.354,-.173],[-.01,.352,-.178],[-.021,.357,-.178]],.0035,chrome,nickel);
  soft(-.024,.527,-.223,.057,.128,.012,.005,chrome,nickel,0,.31,.01);
  for(let j=0;j<5;j++)box(-.043+j*.006,.522,-.225-j*.002,.0015,.077,.002,iron,steel);
  for(const y of [.49,.593])boss(-.044,y,-.2,.0045);
  for(const [x,r,c] of [[-.046,.021,chrome],[-.053,.018,trim],[-.059,.02,chrome],[-.064,.012,gold],[-.073,.009,iron]])
   rod([x,.523,-.166],[x-.008,.523,-.166],r,c,c===gold?brass:nickel,18);
  boss(-.082,.523,-.166,.006);
  rod([.006,.61,-.184],[.006,.657,-.184],.006,chrome,nickel,12);
  rod([.006,.647,-.184],[.006,.652,-.184],.011,iron,steel,12);
  // Катушка и нить от направляющей через ушко рычага к игле.
  rod([.008,.604,.111],[.008,.681,.111],.0035,chrome,nickel);
  for(const y of [.622,.668])rod([.008,y,.111],[.008,y+.005,.111],.022,0xc39863,dull,20);
  for(let i=0;i<10;i++)rod([.008,.627+i*.0041,.111],[.008,.632+i*.0041,.111],.018+(i%3)*.0005,i%3?0x912429:0xbe4433,dull,20);
  hoop(-.027,.621,-.111,.007,.0018,chrome,nickel,0,half);
  stroke([[-.01,.644,.107],[-.027,.624,-.111],[-.06,.521,-.149],[-.06,.506,-.167],[-.057,.604,-.191],[-.028,.447,-.193],[0,.39,-.184],[0,.355,-.184]],.00097,0xb95437,dull,4);
  // Литой обод, шкив, спицы и ручка на отдельной оси.
  rod([.008,.562,.183],[.008,.562,.284],.024,enamel,cast,24);
  hoop(.008,.562,.239,.093,.010,enamel,cast);
  hoop(.008,.562,.251,.096,.006,chrome,nickel);
  hoop(.008,.562,.244,.1,.0035,0x553424,dull);
  for(let k=0;k<8;k++){
   const a=k*pi/4;
   rod([.008,.562,.242],[.008+.092*Math.cos(a),.562+.092*Math.sin(a),.242],.0064,enamel,cast,7)
  }
  rod([.008,.562,.269],[.008,.562,.28],.029,chrome,nickel,20);
  rod([.008,.562,.28],[.008,.562,.286],.02,black,cast,16);
  rod([.008,.562,.29],[.062,.514,.29],.007,iron,steel);
  rod([.062,.514,.286],[.062,.514,.33],.006,chrome,nickel);
  soft(.062,.514,.343,.026,.026,.062,.012,0x765238,dull);
 });
 rig.identity();
 // Вещи, вывалившиеся из салона. Не блокируют выход пассажиров.
 function travelBag(x,z,theta,c){
  pose(x,.017,z,0,theta,0,()=>{
   soft(0,.144,0,.45,.28,.624,.085,0xfdfbef,canvasBag);
   for(let s of sides){
    soft(0,.153,.274*s,.437,.266,.131,.053,0xe1dec6,canvasBag);
    soft(0,.148,.31*s,.316,.174,.096,.037,trim);
    box(0,.225,.36*s,.242,.012,.005,iron,steel);
    box(s*.222,.124,0,.031,.16,.364,c);
    box(s*.231,.209,0,.019,.012,.357,black)
   }
   box(0,.284,0,.018,.012,.491,black);
   for(let z of [-.16,.16]){
    box(0,.284,z,.374,.011,.038,black);
    for(let s of sides){
     box(s*.224,.137,z,.019,.195,.038,black);
     box(s*.203,.242,z,.016,.091,.038,black,dull,0,0,s*.727)
    }
   }
   for(let s of sides)stroke([[s*.161,.266,-.147],[s*.117,.362,-.093],[s*.109,.35,.086],[s*.161,.266,.147]],.015,black,dull,6);
  });
  walkShadow(van,x,z,.772,.852,.64)
 }
 travelBag(-2.602,.652,-.59,0x5e443b);
 travelBag(-3.732,-1.433,.421,0x5b6454);
 travelBag(-1.662,-.971,-.39,0x3f4951);
 pose(-3.12,.012,-.376,0,-.21,0,()=>{
  for(let i=0;i<4;i++)soft(.02*i,.048+i*.082,0,.425,.088,.33,.043,[0x524c41,0x8b785a,0x5f5343,0x3f504c][i],dull,.018,.093*i);
  box(0,.345,0,.39,.032,.021,0x392e22);
  box(.018,.345,0,.022,.032,.324,0x392e22)
 });
 for(let i=0;i<11;i++){
  const x=-1.53-rnd()*3,z=.559+(rnd()-.42)*2.53;
  box(x,.012+i*.0005,z,.124+rnd()*.091,.003,.094+rnd()*.103,i%2?0x988d7b:0xbab2a4,dull,0,rnd()*pi)
 }
 // Следы ботинок ведут от проёма к проходу за остановкой.
 for(let i=0;i<14;i++){
  const x=-1.98+.052*i+.109*Math.max(i-7,0)+.115*(i%2?1:-1),z=.215-.532*i;
  // После асфальта поверхность на десять сантиметров ниже.
  const ground=A.y(126+x,360-z)+48+(Math.abs(z)<3.18?.104:Math.abs(z)<3.7?.079:.009);
  pose(x,ground-.098,z,0,-.185+rnd()*.139,0,()=>{
   for(let t=0;t<4;t++)for(let s of sides)box(.023*s,0,-.118+t*.041,.057,.004,.018,0x50483e,dull,0,.51*s);
   box(0,0,.084,.078,.004,.057,0x4e463d)
  })
 }
 flush(van);
 walkShadow(van,0,0,3.13,7.51,.83);
 walkShadow(van,-3.056,-.388,.84,.656,.62);
 // Те же исходные пиксели и тот же контур, что при подробном осмотре по F.
 // В частности, лицевая сторона таблички смотрит в сторону южной обочины.
 function clue(name,x,y,z,w,h,ry,rx,rz){
  const model=STORY.models[name](),front=model.children[0];
  const mat=front.material;mat.transparent=false;mat.alphaTest=.32;mat.depthWrite=true;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  m.name='clue_'+name;m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');
  van.add(m);
  return [126+x,z-360,.1+y]
 }
 const props={
  plate:clue('plate',-.355,1.775,2.223,.846,.264,0,-.72,.018),
  badge:clue('badge',-1.23,1.257,-1.163,.289,.165,-half,-.029,-.089),
  bags:[125.113,-359.365,1.077],cover:[125.086,-360.293,.796]
 };
 // Выцветший угол ткани свешивается с края ящика. Исходный шов и буква
 // нарисованы штатным обработчиком предмета, вращаемым в режиме осмотра.
 const garment=STORY.models.cover(),fabric=garment.material[4];
 fabric.side=T.DoubleSide;
 const cloth=new T.PlaneGeometry(.346,.343,20,19),cp=cloth.attributes.position;
 for(let i=0;i<cp.count;i++){
  const a=cp.getX(i),b=cp.getY(i),roll=Math.max(0,b-.134);
  cp.setXYZ(i,a,b-roll+.014*Math.cos(18*a)+a*.051,.013*Math.sin(63*a+b*9)-roll*3.42+.003*Math.cos(b*43))
 }
 cloth.computeVertexNormals();
 const corner=new T.Mesh(cloth,fabric);corner.castShadow=true;corner.receiveShadow=true;
 corner.rotation.y=-half;corner.position.set(-.891,.704,-.296);cover.add(corner);
 box(-.664,.869,-.3,.413,.011,.363,0x52606d);
 flush(cover);cover.position.y=.11;
 solid(126,360,road,2.12,5.38,2.60).roof=true;

 // Машина Аслана. Посадка и рельеф капота соответствуют салону в S01.
 const wheelNodes=[],tyreRadius=.397,axleZ=1.38,trackX=.819;
 const stopLens=surface(.21,.17,.49,{emissive:0xff1608,emissiveIntensity:0});
 {
 suv.userData.bodyStyle='Патриот';
 const khaki=0x49523e,body=surface(.30,.28,.11,{map:grime,bumpMap:grime,bumpScale:.00011});
 // Панораму посёлка получаем один раз на месте остановки. В отражении
 // видны настоящие дома, лес и горы, а направление меняется вместе с взглядом.
 const env=new T.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const capture=new T.CubeCamera(.35,920,env),callback=parent.onBeforeRender;
 capture.position.copy(suv.position);capture.position.y+=1.51;
 parent.onBeforeRender=function(renderer,world,camera,...args){
  callback?.call(this,renderer,world,camera,...args);
  if(!suv.visible||camera.position.distanceToSquared(suv.position)>28*28)return;
  parent.onBeforeRender=callback;
  const shadow=renderer.shadowMap,update=shadow.needsUpdate,auto=shadow.autoUpdate;
  try{
   suv.visible=false;shadow.needsUpdate=false;shadow.autoUpdate=false;
   capture.update(renderer,world)
  }finally{shadow.needsUpdate=update;shadow.autoUpdate=auto;suv.visible=true}
 };
 body.customProgramCacheKey=()=>'patriot-clearcoat';
 body.onBeforeCompile=s=>{
  s.uniforms.yardSky={value:env.texture};
  s.vertexShader='varying float carHeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n carHeight=position.y;');
  s.fragmentShader='uniform samplerCube yardSky; varying float carHeight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 dir=normalize(vViewPosition);
    vec3 carRay=inverseTransformDirection(reflect(-dir,normal),viewMatrix);
    float fres=pow(1.0-clamp(dot(dir,normal),0.,1.),4.);
    vec3 reflectionCoat=textureCube(yardSky,carRay,1.55).rgb;
    float roadFilm=(1.-smoothstep(.52,.91,carHeight))*mix(.34,.72,texture2D(map,vMapUv*3.5).r);
    outgoingLight=mix(outgoingLight,reflectionCoat,(.065+.22*fres)*(1.-roadFilm*.78));
    outgoingLight=mix(outgoingLight,vec3(.057,.043,.032),roadFilm*.28);
    #include <opaque_fragment>`)
 };
 // Капли на стекле. Красный и зелёный кодируют наклон поверхности капли.
 const wet=canvas(512,512,(c,w,h)=>{
  c.fillStyle='rgb(128,128,0)';c.fillRect(0,0,w,h);
  for(let i=0;i<2450;i++){
   const x=rnd()*w,y=rnd()*h,r=.36+1.66*rnd()**4;
   c.save();c.translate(x,y);c.scale(r,r*(1+rnd()**3));
   const d=c.createLinearGradient(0,-1,0,1);
   d.addColorStop(0,'rgb(95,218,116)');d.addColorStop(.43,'rgb(126,131,10)');d.addColorStop(1,'rgb(168,39,250)');
   c.fillStyle=d;c.beginPath();c.arc(0,0,1,0,twopi);c.fill();c.restore()
  }
 });
 wet.colorSpace=T.NoColorSpace;wet.wrapS=wet.wrapT=T.RepeatWrapping;
 function glazing(mirror){
  return new T.ShaderMaterial({
   transparent:!mirror,depthWrite:mirror,side:T.FrontSide,
   uniforms:{yard:{value:env.texture},drops:{value:wet},silvered:{value:mirror?1:0}},
   vertexShader:`varying vec3 pointV,normV;varying vec2 dropUv;
    void main(){
     pointV=(modelMatrix*vec4(position,1.)).xyz;
     normV=mat3(modelMatrix)*normal;
     dropUv=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(pointV,1.);
    }`,
   fragmentShader:`varying vec3 pointV,normV;varying vec2 dropUv;
    uniform samplerCube yard;
    uniform sampler2D drops;
    uniform float silvered;
    void main(){
     vec3 bead=texture2D(drops,dropUv).rgb;
     vec3 n=normalize(normV),eye=normalize(cameraPosition-pointV);
     vec3 right=normalize(cross(vec3(0.,1.,0.),n)),up=cross(n,right);
     n=normalize(n+(right*(bead.x-.502)+up*(bead.y-.502))*.32);
     vec3 ray=reflect(-eye,n);
     float grazing=pow(1.-clamp(dot(n,eye),0.,1.),4.);
     vec3 rgb=textureCube(yard,ray).rgb;
     float dist=distance(cameraPosition,pointV);
     vec3 layer=mix(rgb*vec3(.39,.49,.50)+vec3(.008,.014,.014),rgb*vec3(.79,.86,.89),silvered);
     layer+=bead.b*vec3(.19,.22,.23);
     layer=mix(layer,vec3(.38,.47,.49),1.-exp(-.0000146*dist*dist));
     gl_FragColor=vec4(layer,mix(.47+.38*grazing+.11*bead.b,1.,silvered));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  })
 }
 const glass=glazing(false),silvered=glazing(true);
 function badge(z,y,scale){
  pose(0,y,z,0,0,0,()=>{
   rod([0,0,0],[0,0,.018],.073*scale,black,dull,32);
   geom(new T.TorusGeometry(.057*scale,.007*scale,6,32),0,0,.021,0xd9ded9,steel);
   for(const s of sides){
    const x=s*scale;
    quad([0,-.023*scale,.029],[x*.151,.027*scale,.029],[x*.058,.021*scale,.029],[0,0,.029],0xe5e6da,steel)
   }
  })
 }
 const plate=canvas(512,112,(c,w,h)=>{
  c.fillStyle='#c9c5ad';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#252a26';
  c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
  c.textAlign='center';c.font='bold 88px sans-serif';c.fillText('М 714 КХ',192,87,338);
  c.fillRect(381,7,4,h-14);c.font='bold 60px sans-serif';c.fillText('07',445,68,92);
  c.fillRect(411,82,68,3)
 });
 const plateM=surface(.56,.03,.19,{map:plate});
 function numberPlate(x,y,z,s){
  soft(x,y,z,.55,.143,.035,.017,black);
  geom(patch,x,y,z+.02*s,0xffffff,plateM,.517,.112,1,0,s===1?0:pi);
  for(const t of sides)rod([x+t*.23,y,z],[x+t*.23,y,z+.024*s],.005,iron,steel,6)
 }
 // Непрерывные сечения кузова. Натягиваем общую сетку между профилями,
 // включая дуги крыльев, повороты боковины, ступеньки штамповки и отбортовку.
 const {sin,cos,sqrt,abs,max,min,pow}=Math;
 const mix=(a,b,t)=>a+(b-a)*t,unit=x=>max(0,min(1,x)),ease=t=>(t=unit(t),t*t*(3-2*t));
 const lerp3=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
 const noir=0x101414,graphite=0x262c29,gunmetal=0x646960,chrome=0xb6b9ad;
 function skin(nx,ny,at,color=khaki,mat=body,flip=false,wrap=false){
  const p=[],ix=[],stride=wrap?nx:nx+1;
  for(let j=0;j<=ny;j++)for(let i=0;i<stride;i++){
   p.push(...at(i/nx,j/ny,i,j));
   if((i<nx)&&j){
    const a=i+stride*(j-1),b=(i+1)%stride+stride*(j-1);
    if(flip)ix.push(a,b+stride,b,a,a+stride,b+stride);
    else ix.push(a,b,b+stride,a,b+stride,a+stride)
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  geom(g,0,0,0,color,mat)
 }
 function sweep(pts,r,col=black,m=dull,N=24,sides=6,close=false){
  const path=new T.CatmullRomCurve3(pts.map(q=>vec(...q)),close);
  geom(new T.TubeGeometry(path,N,r,sides,close),0,0,0,col,m)
 }
 function profile(rows,t){
  let i=1;while(i<rows.length-1&&rows[i][0]<t)i++;
  const a=rows[i-1],b=rows[i];
  return mix(a[1],b[1],unit((t-a[0])/(b[0]-a[0])))
 }
 // Передний и задний фартуки образуют единую дугу с боковинами.
 // Каждое сечение задаёт высоту, ширину, вылет, радиус и выпуклость.
 function wrapEnd(s,rows,col=khaki,m=body){
  const halfRing=(q,i)=>{
   const [y,w,z,r,crown]=q,theta=(i-10)*half/8;
   if(i<=10){const a=i/10;return[(w-r)*a,y,s*(z-crown*a*a)]}
   return [w-r+r*sin(theta),y,s*(z-crown-r+r*cos(theta))]
  };
  skin(36,rows.length-1,(u,t,i,j)=>{
   const p=halfRing(rows[j],abs(i-18));if(i<18)p[0]*=-1;return p
  },col,m,s<0)
 }
 // Вложенные закруглённые контуры для оптики и вентиляционных проёмов.
 function mask(points,map,c,m,flip=false,count=44){
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p,0)),true);
  const center=points.reduce((a,p)=>a.add(vec(...p,0)),vec()).multiplyScalar(1/points.length);
  skin(count,3,(u,t)=>{const p=path.getPoint(u).lerp(center,t);return map(p.x,p.y)},c,m,flip,true)
 }
 // Наружное уплотнение и отверстие тянутся по одной и той же кривой.
 function aperture(at,rx,ry,flip=false,c=khaki,m=body,paneMat=glass){
  const ring=(i,r)=>{
   const side=Math.floor(i/10),t=(i%10)/10,edge=side%2===0?rx:ry;
   const along=t<.5?t*2*(1-2*edge*r)+edge*r:1-edge*r+edge*r*sin((t-.5)*pi);
   const up=t<.5?0:(side%2?rx:ry)*r*(1-cos((t-.5)*pi));
   return [[along,up],[1-up,along],[1-along,1-up],[up,1-along]][side]
  };
  const layer=(x,y,d)=>at(x,y,d);
  // Углы соединяются по круговой дуге, а внешний край точно стыкуется со стойкой.
  const edge=(i,k)=>{
   const [a,b]=ring(i,1);
   return [mix(a,.5,k*rx),mix(b,.5,k*ry)]
  };
  skin(40,2,(u,t,i,j)=>{
   const [a,b]=edge(i,0),[x,y]=ring(i,0);
   return layer(mix(x,a,t),mix(y,b,t),j===1?.001:0)
  },c,m,flip,true);
  skin(40,3,(u,t,i,j)=>layer(...edge(i,[0,.08,.32,.49][j]),[0,.004,.004,-.004][j]),black,dull,flip,true);
  skin(40,8,(u,t,i)=>{const [x,y]=edge(i,.49);return layer(mix(x,.5,t),mix(y,.5,t),-.004)},0xffffff,paneMat,flip,true)
 }
 // Рама, подкрылки и приборная панель за лобовым стеклом.
 soft(0,.556,-.016,1.381,.46,4.247,.069,voidC);
 soft(0,.788,-.075,1.49,.39,4.19,.094,noir);
 soft(0,1.135,.867,1.642,.311,.461,.065,trim);
 soft(.412,1.275,.794,.465,.109,.272,.05,black);
 axle(.247,.413,1.208,.529);
 for(const s of sides){cabSeat(.415*s,.595,-.044);cabSeat(.415*s,.613,-1.123)}
 // Штампованные плечи, нижняя кромка и пояс. К корме пояс слегка повышается.
 const belt=z=>1.311+.036*unit((1.12-z)/3.25),waist=z=>.892-.009*((z+.34)/2.3)**2;
 const shoulder=z=>belt(z)-.068*ease((z-1.05)/1.13)-.05*ease((z-1.91)/.29);
 const form=[[.422,.857],[.457,.9],[.505,.908],[.609,.918],[.73,.921],[.779,.918],[.796,.924],[.812,.924],[.831,.919],[.978,.927],[1.139,.927],[1.174,.932],[1.197,.934],[1.219,.929],[1.256,.914],[1.294,.892]];
 const sideX=(z,y)=>profile(form,.422+(y-.422)*.872/(shoulder(z)-.422))+waist(z)-.892;
 function bottom(z){return .427+sqrt(max(0,.48**2-(abs(z)-axleZ)**2))}
 // Боковые и верхние кромки ветрового стекла и боковин совпадают.
 const wTop=(t)=>.892-.082*t-.047*t*t,frontZ=t=>1.123-.536*t-.021*t*t,backZ=t=>-2.115+.18*t+.018*t*t;
 const edgePt=(z,t,d=0)=>[wTop(t)-.009*((z+.34)/2.3)**2+d,mix(belt(z),1.86,t),z];
 const wind=(s,u,t,depth=0)=>{
  const z=s>0?frontZ(t):backZ(t),x=(2*u-1)*(wTop(t)-(s>0?.109:.153));
  return[x,mix(belt(z),1.86,t)+.014*sin(t*pi),z+s*((1-(u*2-1)**2)*(s>0?.072:.027)+depth)]
 };
 for(const s of sides){
  const at=(u,v,d=0)=>wind(s,u,v,d);
  aperture(at,.055,.151,s<0);
  for(const k of sides){
   // Переход от боковины к стеклу без цилиндрических стоек.
   skin(10,9,(u,t)=>{
    const b=at(k>0?1:0,t),z=b[2]-s*(s>0?.1:.163),p=edgePt(z,t),x=abs(b[0]);
    return[k*mix(x,p[0],sin(u*half)),mix(b[1],p[1],u),mix(b[2],z,1-cos(u*half))]
   },khaki,body,k!==s)
  }
 }
 // Лобовое стекло и заднее окно приподняты над капотом и дверью.
 for(let i=0;i<8;i++){
  const t=.133+i*.099;
  sweep([.054,.24,.5,.76,.946].map(u=>wind(-1,u,t,.0002)),.0009,0x755e49,dull,10,4)
 }
 // От передней кромки капота к лобовому стеклу поднимается центральная штамповка.
 const hood=(x,t)=>{
  const q=abs(x),z=mix(1.008,2.294-.062*q*q-.076*ease((q-.81)/.19),t);
  const y=1.347-.052*t-.064*pow(t,5)-.021*q*q-.012*ease((q-.65)/.09)+.013*ease((q-.75)/.08)-.049*ease((q-.91)/.09);
  return [(mix(.91,.858,t)+.018*sin(t*pi))*x,y,z]
 };
 skin(44,18,(u,t)=>hood(2*u-1,t),khaki,body,true);
 skin(44,4,(u,t)=>{
  const p=hood(2*u-1,1);p[2]+=.022*sin(half*t);p[1]-=.072*(1-cos(half*t));return p
 },khaki,body,true);
 for(const s of sides){
  skin(18,3,(u,t)=>{
   const p=hood(s,u);
   return lerp3(p,[s*sideX(p[2],1.078),1.078,p[2]],t)
  },khaki,body,s<0);
  sweep([.04,.22,.5,.77,.932,1].map(t=>{const p=hood(.853*s,t);p[1]+=.002;return p}),.0035);
  const jet=hood(.565*s,.149);
  soft(jet[0],jet[1]+.004,jet[2],.03,.014,.029,.006,black);
  for(let i=0;i<16;i++){
   const p=hood((.094+i*.023)*s,.158);
   box(p[0],p[1]+.002,p[2],.012,.005,.046,trim,dull,.043)
  }
 }
 // Облицовка передка уходит под кромку капота и оборачивается к крыльям.
 wrapEnd(1,[[.633,.906,2.26,.156,.052],[.791,.919,2.275,.164,.048],[1.061,.92,2.272,.161,.054],[1.138,.911,2.286,.148,.049],[1.173,.879,2.282,.13,.05],[1.191,.827,2.269,.138,.047]]);
 wrapEnd(-1,[[.502,.91,2.157,.144,.023],[.681,.918,2.186,.171,.022],[1.143,.922,2.176,.159,.017],[1.292,.914,2.169,.166,.021],[1.322,.902,2.16,.155,.016],[1.349,.887,2.144,.161,.026]]);
 // Буфер с расходящимися краями, матовая юбка и утопленная серебристая защита.
 for(const s of sides){
  const z=s>0?2.384:2.272;
  wrapEnd(s,[[.324,.761,z-.157,.167,.04],[.353,.831,z-.091,.202,.061],[.389,.903,z-.058,.231,.065],[.439,.936,z-.017,.246,.077],[.52,.951,z-.006,.251,.072]],graphite,dull);
  wrapEnd(s,[[.474,.944,z-.024,.232,.067],[.492,.959,z-.004,.239,.067],[.522,.971,z+.002,.241,.066],[.617,.978,z,.245,.051],[.682,.969,z-.004,.236,.049],[.721,.947,z-.022,.232,.047],[.748,.929,z-.054,.21,.042],[.754,.901,z-.125,.185,.046]],s>0?khaki:graphite,s>0?body:dull)
 }
 soft(0,.373,2.249,1.105,.092,.295,.04,gunmetal,steel);
 soft(0,.48,2.382,1.087,.142,.037,.018,noir);
 for(let i=0;i<3;i++)box(0,.441+i*.042,2.402,1.049,.01,.008,trim);
 // Изгиб крыши в двух плоскостях. Переход с крыши на двери плавный,
 // продольные рейлинги следуют профилю, их концы загнуты вниз.
 const roofRows=[
  [1.834,.751,.588,-1.958,.138],[1.856,.781,.608,-1.989,.151],
  [1.876,.793,.611,-1.996,.153],[1.902,.782,.586,-1.981,.17],
  [1.927,.739,.515,-1.94,.18],[1.943,.632,.43,-1.879,.166],
  [1.955,.403,.239,-1.737,.141],[1.96,.065,.124,-1.65,.054]];
 function roofPoint(i,j){
  const [y,w,a,b,r]=roofRows[j];
  const quarter=Math.floor(i/12),k=i%12,s=quarter<2?1:-1;
  const top=quarter===0||quarter===3,dir=top?1:-1,t=quarter%2===0?k/12:1-k/12;
  if(t<.34)return [s*(w-r)*t*3,y,(top?a:b)+dir*.029*(1-(t*3)**2)];
  if(t<.75){const angle=(t-1/3)*1.2*pi;return [s*(w-r+r*sin(angle)),y,(top?a-r:b+r)+dir*r*cos(angle)]}
  return [s*w,y,mix(top?a-r:b+r,(a+b)/2,(t-.75)*4)]
 }
 skin(48,roofRows.length-1,(u,v,i,j)=>roofPoint(i,j),khaki,body,false,true);
 box(0,1.954,-.767,.138,.012,1.824,khaki,body);
 soft(0,1.839,-.678,1.51,.066,2.494,.032,0x6a665c);
 soft(0,1.878,-1.96,1.422,.068,.188,.032,khaki,body);
 soft(0,1.866,-2.043,.451,.029,.026,.011,red,stopLens);
 for(const s of sides){
  const X=v=>s*v;
  const yy=[0,.044,.128,.289,.462,.504,.51,.552,.663,.789,.802,.832,.854,.914,.981,1];
  const slope=[-2.013,-1.938,-1.87];
  for(const z of [-axleZ,axleZ]){
   for(let j=0;j<=26;j++)slope.push(z-.48*cos(pi*j/26));
   slope.push(z+.56)
  }
  slope.push(-.59,-.31,-.01,.25,.523,.842,2.043,2.119,2.157);slope.sort((a,b)=>a-b);
  skin(slope.length-1,yy.length-1,(u,t,i,j)=>{
   const z=slope[i],y=mix(bottom(z),shoulder(z),yy[j]);
   return [X(sideX(z,y)),y,z]
  },khaki,body,s>0);
  // Дверные проёмы нарисованы по фактической кривизне стали.
  const join=(z,y)=>[X(sideX(z,y)+.0018),y,z];
  for(const q of [[[-.122,.522],[-.159,.579],[-.167,.934],[-.178,1.23],[-.173,1.306]],
   [[.839,.521],[.889,.614],[.911,.895],[.951,1.18],[.982,1.311]],
   [[-.806,.526],[-.851,.66],[-1.013,.842],[-1.137,.956],[-1.181,1.28],[-1.173,1.327]]]){
   sweep(q.map(([z,y])=>join(z,y)),.004,voidC,dull,30,5)
  }
  sweep([-.815,-.56,-.1,.52,.853].map(z=>join(z,.521)),.004,voidC,dull,19,5);
  for(const z of [-.027,-1.028]){
   soft(X(.928),1.188,z,.016,.068,.149,.007,noir);
   sweep([[X(.926),1.185,z-.102],[X(.954),1.193,z-.073],[X(.962),1.194,z+.055],[X(.929),1.188,z+.092]],.014,khaki,body,13,8)
  }
  // Вставки между окнами окрашены в графит. Лобовые стойки и задний угол
  // продолжают поверхность крыши, боковые стёкла чуть утоплены относительно неё.
  const zs=t=>[frontZ(t)-.1,-.116-.055*t,-.228-.053*t,-1.108-.018*t,-1.212-.02*t,backZ(t)+.163];
  for(let i=0;i<5;i++){
   const fn=(u,t,d=0)=>{
    const q=zs(t),z=mix(q[i],q[i+1],u);
    const p=edgePt(z,t,d+.009*sin(pi*u)*sin(pi*t));p[0]*=s;return p
   };
   if(i%2)skin(2,9,(u,v)=>fn(u,v),graphite,dull,s<0);
   else aperture(fn,i===0?.081:i===2?.063:.121,.114,s<0,i===4?khaki:graphite,i===4?body:dull)
  }
  sweep([0,.18,.42,.75,1].map(t=>{
   const z=mix(1.02,-1.95,t);return [X(waist(z)+.002),belt(z),z]
  }),.012,black,dull,20);
  // Защитная полоса утоплена в нижнюю выштамповку дверей.
  for(const [a,b] of [[-.842,-.183],[-.15,.888]]){
   skin(10,6,(u,t,i,j)=>{
    const z=mix(a,b,u),y=.603+t*.084;
    const dx=[-.002,.008,.012,.014,.012,.005,-.002][j];
    return [X(sideX(z,y)+dx*(.6+.4*sin(pi*u))),y,z]
   },graphite,dull,s>0);
   sweep([a+.021,mix(a,b,.5),b-.021].map(z=>[X(sideX(z,.671)+.009),.671,z]),.003,gunmetal,steel,10,5)
  }
  soft(X(.929),1.083,1.123,.019,.041,.115,.009,black);
  soft(X(.941),1.083,1.123,.013,.024,.094,.006,0xd89346,lens);
  // Литой корпус зеркала с матовой нижней частью и повторителем поворота.
  rod([X(.868),1.31,.844],[X(1.018),1.369,.802],.03,black);
  pose(X(1.041),1.432,.819,.024,X(.27),0,()=>{
   soft(0,0,-.022,.224,.174,.087,.033,trim);
   const dims=[[-.092,.075,.021],[-.081,.103,.052],[-.048,.124,.084],[.021,.125,.091],[.067,.118,.068],[.088,.102,.047],[.092,.078,.029]];
   skin(32,6,(u,t,i,j)=>{
    const [y,w,R]=dims[j],curve=v=>Math.sign(v)*pow(abs(v),.68);
    return [w*curve(sin(u*twopi)),y,-.012+R*curve(cos(u*twopi))]
   },khaki,body,false,true);
   sweep([[X(.016),-.025,.079],[X(.098),-.023,.065],[X(.122),-.021,.025],[X(.123),-.02,-.022]],.006,0xc8bd99,lens,12,6);
   aperture((u,t,d=0)=>[(.5-u)*.21,(t-.5)*.158,-.072-d-.004*sin(t*pi)*sin(u*pi)],.155,.149,false,black,dull,silvered)
  });
  sweep([[X(.631),1.913,.39],[X(.631),1.975,.266],[X(.631),1.992,.155],[X(.631),2.001,-.781],[X(.631),1.992,-1.67],[X(.631),1.971,-1.81],[X(.631),1.907,-1.909]],.019,trim,dull,34,8);
  for(const z of [-1.811,-.82,.275])soft(X(.631),1.954,z,.071,.065,.161,.032,trim);
  // Ступица и покрышка вращаются вокруг общей локальной оси X.
  // Перед и зад одной стороны используют одни и те же буферы геометрии.
  const wheel=new T.Group(),shellBins=bins;
  const r=tyreRadius;
  bins=new Map();
  {
   const z=0;
   // Упругая округлая боковина шины, бортики диска и выточенные спицы.
   const lathe=(rows,c,m,n=48)=>skin(n,rows.length-1,(u,t,i,j)=>{
    const [x,R]=rows[j];return [X(x),r+R*sin(u*twopi),z+R*cos(u*twopi)]
   },c,m,s>0,true);
   lathe([[.689,.18],[.689,.326],[.7,.367],[.721,.389],[.74,.395],[.902,.395],[.927,.387],[.943,.366],[.949,.315],[.946,.291],[.939,.24],[.924,.216]],0x1f2221,dull);
   lathe([[.942,.25],[.949,.267],[.952,.274],[.95,.281]],rubber,dull);
   lathe([[.912,.246],[.945,.233],[.952,.225],[.952,.218],[.939,.211],[.84,.204]],0x929390,steel);
   for(let i=0;i<42;i++){
    const t=i*twopi/42;box(X(.824),r+.39*cos(t),z+.39*sin(t),.177,.014,.038,0x252624,dull,t)
   }
   const disc=(x,y,R,c,m)=>rod([X(x),r,z],[X(y),r,z],R,c,m,32);
   disc(.703,.857,.202,voidC,dull);disc(.857,.874,.169,iron,steel);
   disc(.87,.955,.091,gunmetal,steel);disc(.95,.967,.047,trim,steel);
   for(let i=0;i<5;i++){
    const a=i*twopi/5;
    const at=(R,t,x)=>[X(x),r+R*cos(a+t),z+R*sin(a+t)];
    rod(at(.068,0,.949),at(.068,0,.965),.011,silver,steel,6);
    for(const k of [-1,1]){
     const pts=[[.066,.283,.919],[.079,.284,.959],[.134,.23,.958],[.22,.145,.945],[.219,.144,.908]];
     skin(6,4,(u,t,index,j)=>{
      const [R,D,x]=pts[j];return at(R,k*D+(.5-u)*.031/R,x+.002*sin(u*pi))
     },0x9a9c98,steel,s<0)
    }
   }
   flush(wheel);
   for(const part of wheel.children)part.geometry.translate(-X(trackX),-r,0)
  }
  bins=shellBins;
  for(const z of [-axleZ,axleZ]){
   const node=z>0?wheel.clone():wheel;
   node.position.set(X(trackX),r,z);node.rotation.order='YXZ';
   node.name='Патриот · колесо '+(z>0?'переднее ':'заднее ')+(s<0?'правое':'левое');
   suv.add(node);wheelNodes.push(node);
   // Крылья, арки и брызговики принадлежат кузову.
   const arch=[[.423,.815],[.422,.93],[.429,.96],[.449,.977],[.47,.974],[.493,.965],[.522,.941],[.543,.925]];
   const rim=(u,t,i,j)=>{
    const [R,x]=arch[j],a=u*pi;
    return [X(x),r+sin(a)*R,z+R*cos(a)]
   };
   skin(32,2,rim,black,dull,s<0);
   skin(32,5,(u,t,i,j)=>rim(u,t,i,j+2),khaki,body,s<0);
   box(X(.818),.255,z-.473,.209,.284,.019,rubber)
  }
  soft(X(.948),.45,0,.145,.06,1.703,.028,trim);
  for(let j=-6;j<=6;j++)box(X(.963),.486,j*.121,.115,.011,.027,gunmetal);
  stroke([[X(.298),1.336,1.211],[X(.298)+.135,1.379,1.17],[X(.298)+.295,1.402,1.135]],.009,black);
  rod([X(.298)+.088,1.372,1.169],[X(.298)+.435,1.42,1.113],.008,rubber)
 }
 // У передней панели раздельные чёрные соты, хромированная рамка и объёмная эмблема.
 const grille=[[-.501,.816],[-.443,.775],[0,.762],[.443,.775],[.501,.816],[.542,1.084],[.51,1.139],[0,1.16],[-.51,1.139],[-.542,1.084]];
 function grilleRim(scale,c,m,depth){
  mask(grille,(x,y)=>[x*scale,.959+(y-.959)*scale,depth-.119*x*x],c,m,false,64)
 }
 const radiator=new T.CatmullRomCurve3(grille.map(([x,y])=>vec(x,y,0)),true);
 skin(64,2,(u,t)=>{
  const {x,y}=radiator.getPoint(u);
  return[x*1.038,.959+(y-.959)*1.038,2.32-.119*x*x-(1-t)*.112]
 },noir,dull,false,true);
 grilleRim(1.038,noir,dull,2.317);
 grilleRim(1,chrome,steel,2.324);
 grilleRim(.944,0x101213,dull,2.33);
 for(let i=-10;i<=10;i++){
  const x=i*.045;
  for(let j=0;j<5;j++){
   const y=.817+j*.064+(i%2?.021:0);
   for(const a of [-.67,.67]){
    box(x,y,2.341-.119*x*x,.005,.074,.006,0x494d49,dull,0,0,a)
   }
  }
 }
 for(const delta of [-.055,.055])sweep([-.483,-.385,0,.385,.483].map(x=>[x,.959+delta+.071*x*x,2.356-.119*x*x]),.009,chrome,steel,30);
 badge(2.357,.96,1);
 numberPlate(0,.648,2.388,1);
 for(const s of sides){
  // Крыло огибает боковой край блок-фары. Под общей линзой видны два отдельных колодца.
  const lampShape=[[.493,.894],[.542,.858],[.784,.853],[.896,.899],[.922,1.045],[.908,1.132],[.834,1.161],[.616,1.135],[.508,1.107]];
  const lensZ=x=>2.293-.146*(x-.48)-.129*ease((x-.735)/.21);
  const rim=new T.CatmullRomCurve3(lampShape.map(([x,y])=>vec(x,y,0)),true);
  skin(52,5,(u,t)=>{
   const {x,y}=rim.getPoint(u),turn=ease((x-.805)/.12);
   return[s*(x-.015*turn*(1-t)),y,lensZ(x)+.048-(1-t)*.128]
  },graphite,dull,s<0,true);
  const frontLens=(size,d,col,mat)=>mask(lampShape,(x,y)=>[s*(.71+(x-.71)*size),1+(y-1)*size,lensZ(x)+d],col,mat,s<0,52);
  frontLens(1.051,.003,black,dull);
  frontLens(1,.006,0x616762,steel);
  frontLens(.942,.009,noir,dull);
  for(const [x,y,r] of [[.6,.998,.073],[.774,1.006,.084]]){
   pose(s*x,y,lensZ(x)+.013,0,s*(x<.7?.15:.59),0,()=>{
    rod([0,0,-.014],[0,0,.015],r,chrome,steel,32);
    rod([0,0,.014],[0,0,.022],r*.87,0x303736,steel,32);
    geom(new T.TorusGeometry(r*.84,.004,7,32),0,0,.022,0xdbd8cb,steel);
    geom(ball,0,0,.023,x<.7?0x6c756c:0x23302b,lens,r*.75,r*.75,.019);
    geom(ball,-.008,.013,.041,0xdadace,lens,r*.158,r*.089,.004)
   })
  }
  const line=[.539,.597,.734,.841,.875].map((x,k)=>[s*x,[.895,.886,.879,.902,.934][k],lensZ(x)+.029]);
  sweep(line,.01,0xc2c6b6,lens,21,7);
  for(let j=0;j<5;j++){
   const x=.881+.005*j;
   box(s*x,.974+.021*j,lensZ(x)+.045,.021,.016,.019,amber,lens,0,s*.785)
  }
  frontLens(.986,.056,0xffffff,glass);
  // Нижняя оптика утоплена в косую нишу.
  pose(s*.735,.583,2.327,0,s*.261,0,()=>{
   soft(0,0,0,.263,.164,.091,.045,black);
   rod([0,0,.038],[0,0,.049],.059,gunmetal,steel,24);
   geom(new T.TorusGeometry(.052,.005,5,22),0,0,.052,chrome,steel);
   geom(ball,0,0,.05,0x6f7872,lens,.045,.045,.013)
  });
  // Поднятая задняя оптика повторяет переход боковины в распашную дверь.
  const taillight=[[.739,.81],[.772,.774],[.875,.762],[.911,.846],[.919,1.067],[.896,1.252],[.833,1.284],[.748,1.25]];
  const rearZ=x=>-2.211+.127*ease((x-.747)/.181);
  const lensRim=new T.CatmullRomCurve3(taillight.map(([x,y])=>vec(x,y,0)),true);
  skin(44,3,(u,t)=>{
   const {x,y}=lensRim.getPoint(u);
   return [s*(x-(1-t)*.017),y,rearZ(x)+.094*(1-t)]
  },black,dull,s>0,true);
  mask(taillight,(x,y)=>[s*x,y,rearZ(x)],black,dull,s>0);
  mask(taillight,(x,y)=>[s*(.826+(x-.826)*.919),1.011+(y-1.011)*.954,rearZ(x)-.015],0x941b13,lens,s>0);
  for(let j=0;j<16;j++){
   const y=.837+j*.023;
   sweep([.759,.781,.815,.849,.88,.897].map(x=>[s*x,y+.04*(x-.811),rearZ(x)-.023]),
    j>=8&&j<=10?.011:.005,j>=8&&j<=10?0xc4bca6:0xc63121,j>=8&&j<=10?lens:stopLens,10,4)
  }
  soft(s*.774,.535,-2.191,.164,.062,.052,.026,black,dull,0,-s*.34);
  soft(s*.774,.535,-2.213,.137,.046,.028,.014,red,lens,0,-s*.34);
  // Внутренние возвраты бамперов.
  soft(s*.841,.584,-2.007,.181,.296,.269,.071,graphite,dull);
  soft(s*.841,.605,2.076,.162,.257,.279,.068,khaki,body);
  sweep([[s*.694,.687,-2.17],[s*.698,.988,-2.167],[s*.691,1.304,-2.159]],.004,black,dull,14,4)
 }
 // Выпуклая ступица и кольцевой кожух запаски.
 const spare=[[.354,-2.151],[.388,-2.215],[.401,-2.247],[.401,-2.38],[.399,-2.403],[.388,-2.434],[.358,-2.46],[.335,-2.467],[.31,-2.462],[.284,-2.47],[.218,-2.497],[.137,-2.511],[.037,-2.515],[.0001,-2.516]];
 function rearWheel(a,b,col,m){
  skin(54,b-a,(u,t,i,j)=>{const [R,z]=spare[a+j];return[-.264+R*cos(u*twopi),1.083+R*sin(u*twopi),z]},col,m,true,true)
 }
 rearWheel(0,3,black,dull);rearWheel(3,4,gunmetal,steel);rearWheel(4,13,khaki,body);
 pose(-.264,1.083,-2.517,0,pi,0,()=>badge(0,0,.825));
 soft(.423,.953,-2.175,.612,.216,.052,.026,graphite,dull);
 numberPlate(.429,.954,-2.206,-1);
 for(const y of [.835,1.191]){
  soft(-.683,y,-2.182,.083,.057,.047,.015,khaki,body);
  rod([-.706,y-.037,-2.208],[-.706,y+.037,-2.208],.013,iron,steel)
 }
 soft(.596,1.211,-2.198,.183,.048,.043,.018,black);
 soft(.596,1.215,-2.219,.133,.016,.014,.006,chrome,steel);
 stroke([[.708,1.308,-2.185],[.658,1.382,-2.153],[.408,1.442,-2.115]],.012,trim);
 rod([.645,1.407,-2.139],[.131,1.451,-2.117],.008,rubber)
 }
 flush(suv);walkShadow(suv,0,0,2.784,5.954,.83);
 const carBlock=solid(A.park.x,A.park.n,road,4.79,1.969,2.18);
 // После установки позы кузова. Пробег знаковый, угол направо положительный.
 function wheels(steer=0,travel=0,brake=0){
  // Нос модели +Z, со стороны водителя направо соответствует -X.
  const curvature=Math.tan(Math.max(-.68,Math.min(.68,steer)))/(2*axleZ);
  const spin=(travel/tyreRadius)%twopi;
  for(const node of wheelNodes){
   const yaw=node.position.z>0?-Math.atan2(2*axleZ*curvature,1+node.position.x*curvature):0;
   node.rotation.set(spin,yaw,0,'YXZ')
  }
  stopLens.emissiveIntensity=.84*Math.min(1,Math.max(0,brake));
  const sn=Math.abs(Math.sin(suv.rotation.y)),cs=Math.abs(Math.cos(suv.rotation.y));
  carBlock.x=suv.position.x;carBlock.n=-suv.position.z;carBlock.b=suv.position.y;
  carBlock.w=.5*(4.79*sn+1.969*cs);carBlock.d=.5*(4.79*cs+1.969*sn)
 }
 return {suv,props,cover,carBlock,wheels}
}

