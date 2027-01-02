// Двор «Высоты». Все точки заданы в локальных метрах от центра вестибюля.
// Из дверей смотрим в +Z. ГЭС (+X) слева, лестница школы (−X) справа.
function buildChapterYard(parent,coll){
 const {sin,cos,abs,PI,atan2,hypot}=Math,H=PI/2,tau=2*PI,D=[-1,1];
 let seed=491122;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),mix=(a,b)=>a+(b-a)*rand();
 const dark=0x202929,iron=0x485050,teal=0x215756,cream=0xdcd1a9,brick=0x874334,
   blue=0x305470,white=0xd4d9ce,ochre=0xc98a31,wood=0x956947,tin=0x929892;
 const group=new T.Group();group.name='Двор · Верхняя ГЭС';parent.add(group);
 const mat={
  p:std({vertexColors:true,roughness:.68,envMapIntensity:.4}),
  lit:new T.MeshBasicMaterial({vertexColors:true}),
  m:std({vertexColors:true,roughness:.41,metalness:.36,envMapIntensity:.29}),
  glass:std({vertexColors:true,roughness:.26,metalness:.37,envMapIntensity:.32}),
  ao:new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(96,96,c=>{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   g.addColorStop(0,'#121316b0');g.addColorStop(.57,'#16171a61');g.addColorStop(1,'#17181300');
   c.fillStyle=g;c.fillRect(0,0,96,96)
  })})
 };
 for(const [id,src,mean,rough,metal] of [['slab','concrete',.15,.55,0],['lime','plaster',.51,.84,0],['timber','wood',.21,.66,0],['steel','gmetal',.075,.43,.38],['zinc','corr',.20,.44,.26]]){
  const m=mat[id]=std({vertexColors:true,roughness:rough,metalness:metal,envMapIntensity:.38,map:id==='lime'&&ChapterFinish.pieces.limewash||TX[src],normalMap:TX[src+'_n']});
  m.normalScale.setScalar(id==='zinc'?.52:.26);
  m.customProgramCacheKey=()=>'ch1-yard';
  m.onBeforeCompile=s=>{
   s.uniforms.meanLevel={value:mean};s.fragmentShader='uniform float meanLevel;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
    vec3 fleck=texture2D(map,vMapUv).rgb;
    float drip=texture2D(map,vMapUv*vec2(1.81,.29)+.14).g;
    diffuseColor.rgb *= clamp(.16+(.61*dot(fleck,vec3(.27,.58,.15))+.23*drip)/meanLevel,.28,1.72);
    #endif`)
  }
 }
 // Вывески с отбортовкой, выгоревшей эмалью и крепежом. Одно полотно на весь двор.
 const labels=[
  ['←   ГЭС   /   РЫНОК','#8a4429'],['ШКОЛА   /   ПЕРЕХОД   →','#1c5279'],
  ['ГЭС  ·  ВЕРХНЯЯ ДИСПЕТЧЕРСКАЯ','#14504d'],['Г Э С   •   1 9 6 4','#752d20'],
  ['ЦВЕТЫ','#703625'],['ОВОЩИ    •    ФРУКТЫ','#315246'],['СВЕЖИЙ ХЛЕБ','#85572a'],['Р Ы Н О К','#26544e'],
  ['СТОЙ  •  ВЫСОКОЕ НАПРЯЖЕНИЕ','#88351e'],['ПОДЪЁМ ВОДЫ','#923520'],
  ['ГОСТИНИЦА   «ВЫСОТА»','#29534e'],['ПРОХОДНАЯ  № 2','#244441'],
  ['МЕДПУНКТ','#284e62'],['ПРАЧЕЧНАЯ','#284e62'],['ПРОХОД ЗАКРЫТ','#963a23'],['ОБЪЕЗД    →','#9b5214']
 ];
 mat.label=std({map:canvas(1024,2048,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';
  labels.forEach(([text,color],i)=>{
   const y=i*128;c.fillStyle=color;c.fillRect(0,y,w,128);
   c.lineWidth=3;c.strokeStyle='#e4d3ae';c.strokeRect(9,y+9,w-18,110);
   c.fillStyle='#fff2d6';c.font='bold 83px Arial, sans-serif';c.fillText(text,w/2,y+67,w-86);
   for(let j=0;j<790;j++){c.fillStyle=rand()>.5?'#ece8cd35':'#1b1f1c40';c.fillRect(rand()*w,y+rand()*128,1+7*rand()**5,rand()*3)}
   for(const x of [19,w-19])for(const t of [19,109]){
    c.fillStyle='#201714';c.beginPath();c.arc(x,y+t,5,0,tau);c.fill();c.fillStyle='#bcb9a8';c.fillRect(x-3,y+t-3,6,3)
   }
  })
 }),roughness:.46,emissive:0x18110c});
 const boxG=new T.BoxGeometry(),cyG=new T.CylinderGeometry(.5,.5,1,12),
  planeG=new T.PlaneGeometry(),sphereG=new T.SphereGeometry(.5,9,6),stoneG=new T.DodecahedronGeometry(.5,0);
 const m4=new T.Matrix4(),m3=new T.Matrix3(),q=new T.Quaternion(),ang=new T.Euler(),
  p=new T.Vector3(),scale=new T.Vector3(),color=new T.Color(),bins=new Map();
 function add(g,x,y,z,w,h,d,c,k='p',rx=0,ry=0,rz=0,id=-1){
  let b=bins.get(k);if(!b){b={p:[],n:[],a:[],uv:[],i:[]};bins.set(k,b)}
  const at=b.p.length/3,{position,normal,uv}=g.attributes;
  const grain=k==='timber'?1.2:k==='zinc'?.38:k==='lime'?.46:k==='slab'||k==='steel'?.32:0;
  m4.compose(p.set(x,y,z),q.setFromEuler(ang.set(rx,ry,rz,'YXZ')),scale.set(w,h,d));m3.getNormalMatrix(m4);color.set(c);
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).applyMatrix4(m4);b.p.push(p.x,p.y,p.z);
   p.fromBufferAttribute(normal,i).applyNormalMatrix(m3);b.n.push(p.x,p.y,p.z);b.a.push(color.r,color.g,color.b);
   let u=uv.getX(i),t=uv.getY(i);
   if(id>=0)t=1-(id+.015+.97*(1-t))/16;
   if(grain){const face=i>>3;u*=Math.max(.14,face===0?d:w)*grain;t*=Math.max(.14,face===1?d:h)*grain}
   b.uv.push(u,t)
  }
  if(g.index)for(const i of g.index.array)b.i.push(i+at);else for(let i=0;i<position.count;i++)b.i.push(i+at)
 }
 function finish(root=group){
  for(const [k,b] of bins){
   const g=new T.BufferGeometry();
   for(const [name,arr,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.a,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
   g.setIndex(b.i);g.computeBoundingSphere();
   const mesh=new T.Mesh(g,mat[k]);mesh.castShadow=!['lit','glass','ao','label'].includes(k);
   mesh.receiveShadow=k!=='ao';root.add(mesh)
  }
  bins.clear()
 }
 const box=(...a)=>add(boxG,...a),cyl=(...a)=>add(cyG,...a);
 const line=(a,b,width,c,k='m')=>{
  const [x,y,z]=a,X=b[0]-x,Y=b[1]-y,Z=b[2]-z;
  box(x+X/2,y+Y/2,z+Z/2,width,width,hypot(X,Y,Z),c,k,-atan2(Y,hypot(X,Z)),atan2(X,Z))
 };
 const ao=(x,z,w,d,y=.012)=>add(planeG,x,y,z,w,d,1,0xffffff,'ao',-H);
 function plaque(i,x,y,z,w,h,yaw=PI){
  box(x,y,z,w+.046,h+.04,.065,iron,'m',0,yaw);
  add(planeG,x+.036*sin(yaw),y,z+.036*cos(yaw),w,h,1,0xffffff,'label',0,yaw,0,i)
 }
 // Влажный асфальт. Разный блеск на заплатах, локальные тёмные следы у воды.
 const tarmac=canvas(512,512,c=>{
  const im=c.createImageData(512,512);
  for(let i=0;i<im.data.length;i+=4){
   const x=(i/4)%512,y=i>>11,m=76+mix(-14,14)+mix(-11,11)+9*cos(x*tau/512+sin(3*y*tau/512))+7*sin(2*y*tau/512+sin(x*tau/512));
   im.data.set([m+9,m+4,m-3,255],i)
  }
  c.putImageData(im,0,0);
  for(let i=0;i<23;i++){
   let x=rand()*512,y=rand()*512;c.lineWidth=.4+rand();c.beginPath();c.moveTo(x,y);
   for(let j=0;j<8;j++){x+=mix(-14,11);y+=mix(-3,9);c.lineTo(x,y)}
   c.strokeStyle='#1014146b';c.stroke()
  }
 });
 tarmac.wrapS=tarmac.wrapT=T.RepeatWrapping;
 const sheen=tarmac.clone();sheen.colorSpace=T.NoColorSpace;sheen.needsUpdate=true;
 const groundMat=new T.MeshStandardMaterial({map:tarmac,normalMap:TX.concrete_n,roughnessMap:sheen,roughness:2.41,metalness:0,envMapIntensity:0});
 groundMat.normalScale.setScalar(.25);
 const groundGeo=new T.PlaneGeometry(86,65);
 const uv=groundGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*15,uv.getY(i)*11);
 const ground=new T.Mesh(groundGeo,groundMat);ground.rotation.x=-H;ground.position.set(0,-.007,42.5);ground.receiveShadow=true;group.add(ground);
 for(const x of [-21.65,21.65]){
  box(x,2,9.83,17.3,4,.36,0x84756a,'slab');coll(x,9.83,17.3,.36,5);
  box(x,4.06,9.9,17.45,.16,.53,0x545f59,'steel');
  for(let j=0;j<6;j++)box(x+3.27*(j-2.5),1.99,10.16,.28,4.05,.37,tin,'slab')
 }
 // Навигация с порога. Под табличками остаётся больше двух метров просвета.
 for(const d of D){
  for(const i of [.36,1.85]){
   box(d*i,3.901,14.13,.064,.07,1.074,iron,'m');
   cyl(d*i,3.32,14.55,.028,1.15,.028,iron,'m')
  }
  plaque(d===1?0:1,d*1.107,2.56,14.51,2.08,.439);
  plaque(10,d*1.107,2.56,14.607,2.08,.439,0)
 }
 // Южный въезд на ГЭС, старая штукатурка, двойные стальные двери, заклёпки и заводские рамы.
 box(19,5.6,54.05,23,11.2,10.1,0xb0a994,'lime');
 coll(19,54.05,23,10.1,12);
 box(19,.42,48.92,23.12,.84,.21,0x504f46,'slab');
 for(const y of [4.64,10.59,11.27])box(19,y,48.9,23.5,.19,.67,0x655c4c,'slab');
 box(19,11.46,54.05,23.69,.23,10.98,iron,'zinc');
 for(let j=0;j<6;j++){
  const x=10.05+3.65*j;
  const win=(y,h)=>{
   box(x,y,48.84,2.63,h,.16,dark,'m');
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
    const lit=rand()<.165;
    box(x+a*.812,y+b*h*.32,48.74,.768,h*.32-.06,.05,lit?0xd9b27c:rand()<.55?0x43545b:0x344348,lit?'lit':'glass')
   }
   box(x,y-h*.5,48.77,2.87,.1,.62,iron,'steel')
  };
  win(7.48,4.05);if(j!==3)win(2.39,2.46);
  box(x-1.83,5.5,48.81,.48,11,.42,0xa59b81,'slab')
 }
 box(20,1.66,48.61,3.45,3.32,.54,dark,'m');coll(20,48.7,3.47,.51,3.35);
 for(const d of D){
  const x=20+.77*d;
  box(x,1.53,48.318,1.492,3.01,.094,teal,'steel');
  box(x,2.157,48.23,1.128,.931,.085,dark,'m');
  for(let i=-1;i<=1;i++)box(x+.342*i,2.157,48.182,.307,.808,.047,0x173136,'glass');
  for(let j=0;j<3;j++)box(x,.46+.39*j,48.24,1.15,.304,.07,0x19413c,'steel');
  box(20+d*.167,1.419,48.16,.05,.408,.17,ochre,'m');
  for(let i=0;i<4;i++)cyl(x+d*.71,.38+.707*i,48.233,.097,.182,.097,tin,'m');
  line([20+2.4*d,4.35,48.74],[20+2.4*d,3.41,46.39],.057,iron)
 }
 box(20,3.42,47.49,5.66,.16,2.85,0x3a5250,'steel');
 box(20,3.307,47.7,2.51,.075,.166,0xffdda9,'lit');
 plaque(2,20,3.999,48.44,5.88,.72);
 plaque(11,17.51,1.55,48.69,1.09,.24);
 plaque(3,19.21,10.71,48.392,7.27,.94);
 for(const x of [8,13.36,26.4,30]){
  cyl(x,5.53,48.44,.175,11.06,.175,0x66594f,'steel');
  for(let j=0;j<7;j++)cyl(x,.59+j*1.491,48.44,.202,.072,.202,tin,'m')
 }
 for(const x of [10,14]){
  box(x,.52,46.98,3,.995,1.4,0x737468,'slab');coll(x,46.98,3,1.4,2.3);
  for(let i=-1;i<=1;i++){
   const u=x+.78*i;cyl(u,1.3,46.95,.28,1.2,.28,iron,'m');
   for(let j=0;j<7;j++)cyl(u,1.43+j*.097,46.95,.497,.063,.497,0x523629,'glass');
   line([u,2.05,46.95],[u,2.68,48.38],.056,dark)
  }
  plaque(8,x,.51,46.238,2.25,.313)
 }
 ao(20,47.68,11,2);finish();
 // Закрытые ларьки с навесами по обе стороны прохода. Одна створка открыта.
 for(let j=0;j<3;j++){
  const z=25.65+j*6.86,c=[0x7b4339,0x336154,0x957654][j];
  box(28.11,1.87,z,4.82,3.74,6.73,c,'timber');
  box(28.1,3.91,z,5.41,.26,6.94,iron,'zinc');
  box(25.64,1.82,z,.36,2.64,5.34,0x222b28,'steel');
  for(let i=-2;i<3;i++){
   if(j!==1||i<0)box(25.38,1.799,z+i*1.028,.146,2.34,1.014,rand()<.45?0x54635a:0x47564e,'zinc');
   box(25.284,1.8,z+i*1.028-.514,.107,2.41,.038,iron,'m')
  }
  for(let i=-7;i<=7;i++){
   const tone=i%2?0xafa281:c;
   box(24.34,2.946,z+i*.452,2.81,.085,.451,tone,'lime',0,0,.271);
   box(22.982,2.484,z+i*.452,.048,.281,.45,tone,'lime')
  }
  for(const k of [-3.06,3.06]){
   box(23.21,1.336,z+k,.102,2.672,.103,iron,'m');
   line([23.21,1.9,z+k],[24.34,2.881,z+k],.065,iron)
  }
  box(24.85,.52,z,1.54,1.04,5.95,wood,'timber');
  for(let i=0;i<4;i++)box(24.06,.13+i*.21,z,.087,.196,5.95,0x87644a,'timber');
  box(24.77,1.043,z,1.69,.061,6.05,tin,'steel');
  plaque(4+j,25.55,3.582,z,4.01,.489,-H);
  for(let n=0;n<4;n++){
   if(j!==1&&n!==2)continue;
   const zz=z-1.92+n*1.28;
   for(const d of D)for(let k=0;k<2;k++){
    box(24.65+d*.476,1.133+.133*k,zz,.056,.105,1.085,wood,'timber');
    box(24.65,1.133+.133*k,zz+.531*d,.953,.095,.048,0xa7815f,'timber')
   }
   for(let i=0;i<21;i++)add(sphereG,24.64+mix(-.36,.36),1.213+mix(-.04,.07),zz+mix(-.43,.43),.175,.158,.168,
     n===2?0x879345:rand()<.52?0x9b3b1a:0xcb8128)
  }
  coll(26.81,z,7.37,6.38,4.06);
  ao(23.83,z,5.56,8.42)
 }
 for(const x of [16.01,22.98]){
  box(x,2.46,24,.155,4.92,.155,teal,'steel');coll(x,24,.215,.215,5)
 }
 box(19.49,4.94,24,7.51,.17,.236,iron,'m');plaque(7,19.49,4.567,23.849,4.67,.666);
 for(let j=0;j<3;j++){
  const z=28+j*5.66;
  box(10.39,1.63,z,4.03,3.25,5.52,0x839186,'zinc');coll(10.39,z,4.03,5.52,3.36);
  box(10.42,3.43,z,5,.17,5.76,0x535c58,'steel',0,0,-.1);
  box(12.45,1.385,z,.11,2.53,4.32,0x46514c,'zinc');
  for(const k of D)box(12.54,1.406,z+2.18*k,.13,2.734,.078,teal,'steel');
  ao(12.5,z,4,6)
 }
 // Линия обочины, выцветшая разметка и ливнёвка.
 for(let i=-14;i<=14;i++){
  if(abs(i)>1)box(i*1.94,.041,17.9,1.921,.092,.23,0x98958a,'slab');
  box(i*1.94,.046,24.01,1.923,.105,.22,0x777b73,'slab');
  if(i%2===0)box(i*1.94,.002,20.93,1.95,.004,.109,0xb6ae91,'lime');
  if(i%3!==0)box(i*.562+16.48,.004,22.763,.32,.006,1.89,0xb3a884,'lime')
 }
 for(let i=0;i<5;i++)box(17.52,.003,26+i*4.51,.102,.006,1.979,0xb9b4a2,'lime');
 for(let i=-4;i<=4;i++)box(i*1.017,.07,14.524,1.003,.149,.143,0x8c8f84,'slab');
 const curb=1.194;
 box(curb,.021,14.171,.745,.043,.467,0x101819,'m');
 for(let i=-5;i<6;i++)box(curb+i*.063,.062,14.171,.029,.037,.447,iron,'m');
 for(const d of D)box(curb+.368*d,.075,14.171,.051,.116,.461,iron,'m');
 for(let i=0;i<119;i++){
  const x=mix(-7,7),z=i<68?mix(13.94,14.5):mix(23.7,24.16);
  add(stoneG,x,.024,z,mix(.028,.147),.03,.052,i%3?0x87613a:0x5a502a,'p',0,rand()*PI)
 }
 // Затопленная нижняя часть двора отделена от дороги по всему периметру.
 const barrier=(x,z,n,dx,dz)=>{
  coll(x+dx*n/2,z+dz*n/2,abs(dx*n)+.23,abs(dz*n)+.23,2.95);
  for(let j=0;j<=n;j++){
   const u=x+dx*j,v=z+dz*j;
   box(u,.665,v,.127,1.33,.127,iron,'steel');box(u,1.25,v,.159,.127,.159,ochre,'m');
   if(j===n)break;
   for(const h of [.63,1.1])line([u,h,v],[u+dx,h,v+dz],h===.63?.145:.078,h===.63?tin:iron,'steel');
   for(let i=1;i<8;i+=2)line([u+dx*i/8,.63,v+dz*i/8],[u+dx*(i+1)/8,.63,v+dz*(i+1)/8],.149,brick,'p')
  }
 };
 barrier(-14.98,25.081,11,2,0);barrier(7.02,25.081,15,0,2);barrier(-14.98,25.081,15,0,2);
 plaque(9,-4.01,.826,24.939,2.65,.549);
 for(let i=0;i<67;i++)add(stoneG,mix(-14.6,6.6),.135,mix(25.6,26.3),mix(.39,.86),.31,.49,rand()<.5?0x8d8167:0x96865d,'lime',0,mix(-.45,.45));
 // Задние постройки и парапет, над которым видны горы.
 for(const d of D){
  const x=d*30.37;
  coll(x,32.5,.62,45.2,3.45);
  for(const [from,to] of d<0?[[10,16.1],[26.33,55]]:[[10,55]]){
   box(x,1.05,(from+to)/2,.62,2.1,to-from,0x726f60,'slab');
   box(x,2.13,(from+to)/2,.75,.143,to-from,iron,'m');
   const count=Math.ceil((to-from)/4.5);
   for(let j=0;j<=count;j++)box(x,1.24,from+j*(to-from)/count,.96,2.47,.42,0x6a6d64,'slab')
  }
 }
 // За школой сель завалил выезд. Сквозь проём ворот виден склон за наносом.
 for(let j=0;j<67;j++){
  const x=mix(-47,-31.2),z=mix(12.4,29.5),size=mix(1.3,4.65);
  add(stoneG,x,-.2,z,size*1.88,size*(x< -37?2.13:1.04),size*1.28,
   j%4===0?0x635847:0x645b4a,'slab',0,mix(-.66,.66),mix(-.53,.53))
 }
 for(let j=0;j<128;j++){
  const x=mix(-31.3,-24.65),z=mix(15.5,25.7),s=.057+rand()**3*Math.max(.06,(-x-23)*.18);
  add(stoneG,x,.012,z,s*1.44,s*.61,s,j%3?0x6e6654:0x64523e,'slab',0,mix(-.96,.96))
 }
 for(const z of [16.33,19.28,22.23,25.18]){
  const x=-26.18+mix(-.22,.22);
  box(x,.27,z,.69,.54,2.84,0x8b897f,'slab');box(x,.68,z,.373,.57,2.84,0xada28e,'slab');
  for(let i=0;i<8;i++)box(x+.192,.71,z-1.16+i*.33,.024,.358,.229,i%2?cream:brick,'lime',-.44);
  for(const k of D){
   box(x,.805,z+k*1.21,.401,.081,.085,ochre,'lit');
   box(x,.114,z+k*.95,.713,.235,.45,0x68665e,'slab')
  }
  ao(x,z,1.64,3.87)
 }
 coll(-26.21,20.78,1.09,11.76,1.3);
 for(const k of D)box(-26.28,1.565,21+k*.81,.073,2.02,.084,iron,'m');
 plaque(9,-26.15,2.41,21,2.92,.58,H);plaque(15,-26.15,1.69,21,2.92,.58,H);
 for(const k of D){
  const z=21+k*2.25;
  cyl(-25.84,1.11,z,.117,.364,.117,iron,'m');
  cyl(-25.84,1.356,z,.153,.17,.153,0xffac31,'lit')
 }
 box(-11.25,2,55.37,37.5,4,.67,0x797766,'slab');coll(-11.25,55.37,37.5,.67,4.8);
 for(let j=0;j<2;j++){
  const x=j?-8.9:2.39;
  box(x,4.2,54.862,10.44,8.4,4.07,j?0x87918a:0xbab197,'lime');
  box(x,8.452,54.848,10.95,.21,4.44,0x7e3930,'zinc');
  for(let k=-1;k<=1;k++)for(let i=-2;i<=2;i++){
   const a=x+i*1.95,h=4.2+2.48*k;
   box(a,h,52.782,1.26,1.61,.17,cream,'p');box(a,h,52.658,1.15,1.476,.106,0x294040,'glass');
   box(a,h,52.597,.06,1.43,.044,cream)
  }
  plaque(j?13:12,x,3.076,52.598,3.19,.498)
 }
 // Ажурные фермы, опоры, изоляторы, провисающие провода.
 let prev;
 for(const [x,z] of [[-28,12],[-10,24.55],[7.72,24.55],[14.12,43.77],[14.12,60]]){
  box(x,4.6,z,.23,9.2,.26,0x675341,'timber');coll(x,z,.26,.26,9);
  box(x,8.59,z,2.649,.13,.176,iron,'m');
  for(const j of [-1,0,1]){
   cyl(x+j,8.847,z,.134,.418,.134,dark,'glass');
   if(!prev)continue;
   const at=u=>[x+j+(prev[0]-x)*u,8.938-1.125*sin(PI*u),z+(prev[1]-z)*u];
   for(let k=0;k<10;k++)line(at(k/10),at((k+1)/10),.028,dark)
  }
  prev=[x,z]
 }
 for(const x of [-3,1]){
  const z=59;
  for(const d of D){
   line([x+1.68*d,0,z],[x+.39*d,15,z],.177,iron);
   for(let j=0;j<7;j++)line([x+d*(1.68-j*.18),2.15*j,z],[x-d*(1.5-j*.18),2.15*(j+1),z],.083,iron)
  }
  for(let j=0;j<3;j++)box(x,11+1.7*j,z,5.2-j*.61,.164,.218,iron,'steel')
 }
 finish();
 // Дальние гребни и хвойная полоса. Модели елей общие с первым участком дороги.
 buildChapterRange(group,0,32,0);
 const trees=window.chTrees;
 if(trees){
  const n=139,trunk=new T.InstancedMesh(trees.trunk,trees.mTr,n),pine=new T.InstancedMesh(trees.ge[0],trees.mPine,n);
  for(let i=0;i<n;i++){
   const a=i*tau/n,dist=mix(48,85),h=mix(.84,1.93);
   m4.compose(p.set(dist*sin(a),-.6,32+dist*cos(a)),q.setFromEuler(ang.set(0,rand()*tau,0)),scale.set(h*.87,h,h*.87));
   pine.setMatrixAt(i,m4);trunk.setMatrixAt(i,m4);pine.setColorAt(i,color.set(rand()<.35?0x91a47c:0x708976))
  }
  group.add(trunk,pine)
 }
 // Два масштаба течения. Нормали на клонах, исходный материал дороги не сдвигается.
 const ripples=TX.concrete_n?.clone();if(ripples){ripples.needsUpdate=true;ripples.repeat.set(.64,2.76)}
 const water=std({normalMap:ripples||null,color:0x5a6256,metalness:.11,roughness:.267,envMapIntensity:.19,transparent:true,opacity:.76,depthWrite:false});
 water.normalScale.setScalar(.135);
 function wet(x,y,z,w,h){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*.22,uv.getY(i)*h*.19);
  const v=new T.Mesh(g,water);v.position.set(x,y,z);v.rotation.x=-H;v.receiveShadow=true;group.add(v)
 }
 wet(-3.98,.394,39.99,21.92,29.83);wet(-.59,.049,14.032,10.692,.756);
 const car=new T.Group();car.name='Под переходом';group.add(car);
 box(0,.727,0,4.27,.723,1.78,0x8c876d,'steel');
 box(-.22,1.26,0,2.42,.584,1.648,0x303d41,'glass');
 box(-.22,1.572,0,2.29,.113,1.718,0xaea688,'steel');
 for(const d of D){
  box(d*2.153,.513,0,.145,.198,1.83,dark);
  for(const k of D){
   cyl(k*1.353,.391,.86*d,.72,.177,.72,dark,'p',H);
   box(k*2.136,.814,d*.57,.086,.201,.461,k>0?cream:brick,'glass');
   box(k*1.15-.22,1.297,.825*d,.085,.61,.053,tin,'m');
   box(k*1.15-.22,1.27,0,.051,.61,1.592,iron,'glass',0,0,.1*k)
  }
  box(-.3,1.27,d*.837,.086,.66,.06,dark,'m')
 }
 finish(car);
 const ball=new T.Group();group.add(ball);
 ball.name='Красный мяч у ливневой решётки';
 const vinyl=canvas(384,192,c=>{
  c.fillStyle='#d12519';c.fillRect(0,0,384,192);c.fillStyle='#efd79e';
  for(const y of [65,119])c.fillRect(0,y,384,6);
  for(let i=0;i<1200;i++){c.fillStyle=rand()<.3?'#75321c67':'#e2a88836';c.fillRect(rand()*384,rand()*192,mix(.4,2.1),1)}
 });
 const shell=new T.Mesh(new T.SphereGeometry(.152,28,18),std({map:vinyl,roughness:.29,envMapIntensity:.54}));
 shell.castShadow=shell.receiveShadow=true;ball.add(shell);
 const wake=new T.Mesh(new T.RingGeometry(.179,.184,36),new T.MeshBasicMaterial({color:0xe8ece5,transparent:true,opacity:.48,side:T.DoubleSide,depthWrite:false}));
 wake.rotation.x=-H;ball.add(wake);
 const shade=new T.Group();ao(0,0,.64,.46,.012);finish(shade);ball.add(shade);
 let flow=0,age=-1;
 STORY.on('scene',id=>{if(id==='S05'||id==='S05.desk'){age=-1;ball.visible=false}});
 STORY.on('cue',k=>{if(k==='redBall')age=0});
 function restore(s,cues=[]){
  age=s.f.road||s.scene==='ROAD.out'||s.done?.['ROAD.main']||cues.includes('redBall')?12:-1;
  update(s,0)
 }
 function update(s,dt){
  flow+=dt;
  if(ripples)ripples.offset.set(flow*.011,flow*.029);
  car.position.set(-8.67+.19*sin(flow*.15),-.135+.029*sin(flow*1.73),39.16+.38*cos(flow*.17));
  car.rotation.set(.077+.029*cos(flow*1.35),.41+.53*sin(flow*.118),.038*sin(flow*.54));
  if(s.scene==='S05'||s.scene==='S05.desk'||s.scene==='REC'||s.scene==='REC.play')age=-1;
  if(age<0&&s.f.road)age=12;
  ball.visible=age>=0;
  if(!ball.visible)return;
  age+=dt;const t=Math.min(1,age/8.2),travel=1-(1-t)**1.29;
  const x=curb-.21-8.52*(1-travel),z=14.21+.061*sin(3*age)*(1-t);
  ball.position.set(x,0,z);
  shell.position.y=.167+.007*sin(5.65*age)+.035*Math.max(0,1-abs(1-t)*14);
  shell.rotation.set(-.5+.35*sin(7*travel),7*travel,-12*travel+.033*sin(age*2.2));
  wake.position.y=.057;wake.scale.set(1.26+.29*sin(4*age),1+.08*cos(4*age),1);
  wake.material.opacity=(1-t)*.49
 }
 // Двор виден через окна до выхода. Машина сразу должна стоять в воде.
 update({scene:'S05',f:{}},0);
 return {update,restore}
}
