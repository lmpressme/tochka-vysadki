// Школа, рынок и малый мост занимают один двор над рекой. На прохождение выбирается один из трёх вариантов.
window.buildStoryPaths=function buildStoryPaths(parent,A,solid){
 const T=THREE,[X,N]=A.hub,pi=Math.PI,H=pi/2,d=[-1,1],place=STORY.place;
 const part=s=>(s||'').split('.')[0],world=new T.Group(),zones={},shared=new T.Group();
 world.name='Три подхода к «Высоте»';world.position.set(X,0,-N);world.visible=false;world.add(shared);parent.add(world);
 let seed=44292,zone=shared,key='';
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const metal=0x475050,iron=0x353b3c,black=0x151a1b,tin=0x88918d,bone=0xddd7c1,
   brick=0x894839,stone=0x888880,wood=0x876548,green=0x405b4c,blue=0x2b5771;
 const mat={p:std({vertexColors:true,roughness:.64,envMapIntensity:.45}),
   m:std({vertexColors:true,roughness:.36,metalness:.41,envMapIntensity:.6}),
   glass:std({vertexColors:true,roughness:.22,metalness:.35,envMapIntensity:.65,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide}),
   lit:new T.MeshBasicMaterial({vertexColors:true}),stop:std({color:0x781216,emissive:0xff2010}),
   lamp:std({color:0xd7c390,emissive:0xffd79a})};
 for(const [k,name,mean,roughness] of [['wall','plaster',.51,.81],['wood','wood',.21,.6],['rock','concrete',.15,.55],['roof','corr',.2,.51]]){
   const m=mat[k]=std({map:k==='wall'&&ChapterFinish.pieces.limewash||TX[name],normalMap:TX[name+'_n'],vertexColors:true,roughness,envMapIntensity:.48});
   m.normalScale.setScalar(.4);
   m.customProgramCacheKey=()=>'branch-patina';
   m.onBeforeCompile=s=>{
     s.uniforms.level={value:mean};s.fragmentShader='uniform float level;\n'+s.fragmentShader.replace('#include <map_fragment>',
     '#ifdef USE_MAP\nvec3 tex=texture2D(map,vMapUv).rgb; diffuseColor.rgb*=clamp(.27+.73*dot(tex,vec3(.32,.54,.14))/level,.32,1.8);\n#endif')
   };
 }
 // Местные вывески и таблички. Фотография со стенда берётся из STORY.models.gallery.
 const paper=ChapterFinish.pieces;
 for(const id of ['memo','ledger','classroom'])mat[id]=std({map:paper[id],vertexColors:true,roughness:id==='classroom'?.29:.85,envMapIntensity:.33});
 const signs=[['К ЮБИЛЕЮ ГЭС',blue],['СПОРТИВНЫЙ ЗАЛ',green],['Ключ у дежурного гостиницы',blue],['ГОСТИНИЦА  →',blue],
 ['В Ы С О Т А',brick],['СЛУЖЕБНЫЙ ВХОД',green],['СТАРЫЙ РЫНОК',brick],['ОВОЩИ',green],
 ['ХЛЕБ',brick],['ОХРАНА',iron],['ШКОЛЬНЫЙ',iron],['37  14',blue],['МАЛЫЙ МОСТ',blue],['ПРАЧЕЧНАЯ',green],
 ['ЭВАКУАЦИЯ   →',brick],['ГОСТИНИЦА',iron]];
 mat.text=std({map:canvas(1024,2048,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';
  signs.forEach(([s,bg],i)=>{
   const y=i*128;c.fillStyle='#'+bg.toString(16);c.fillRect(0,y,1024,128);c.strokeStyle='#f8eed8';c.lineWidth=3;c.strokeRect(8,y+8,1008,112);
   c.fillStyle='#fff5e1';c.font='bold 84px Arial, sans-serif';c.fillText(s,512,y+66,944);
   for(let j=0;j<350;j++){c.fillStyle=rand()<.5?'#15181540':'#f2d8b640';c.fillRect(rand()*1024,y+128*rand(),1+rand()**4*11,1+rand()*2)}
  });
 }),roughness:.66});
 // Только по одной геометрии на материал и на подвижный узел.
 const unit=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),sphere=new T.SphereGeometry(.5,10,7),
 cone=new T.ConeGeometry(.5,1,9),plane=new T.PlaneGeometry(),ring=new T.TorusGeometry(.375,.125,6,16),bins=new Map(),
 m4=new T.Matrix4(),m3=new T.Matrix3(),q=new T.Quaternion(),ang=new T.Euler(),v=new T.Vector3(),s=new T.Vector3(),rgb=new T.Color();
 const child=(p,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
 function geo(g,x,y,z,w,h,l,c,k='p',rx=0,ry=0,rz=0,id=-1){
  let b=bins.get(k);if(!b){b={p:[],n:[],a:[],uv:[],i:[]};bins.set(k,b)}
  const at=b.p.length/3,{position,normal,uv}=g.attributes,grain=k==='wood'||k==='wall'||k==='rock'||k==='roof';
  m4.compose(v.set(x,y,z),q.setFromEuler(ang.set(rx,ry,rz,'YXZ')),s.set(w,h,l));m3.getNormalMatrix(m4);rgb.set(c);
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(m4);b.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(normal,i).applyNormalMatrix(m3);b.n.push(v.x,v.y,v.z);b.a.push(rgb.r,rgb.g,rgb.b);
   let u=uv.getX(i),t=uv.getY(i);
   if(id>=0)t=1-(id+.02+.96*(1-t))/16;
   if(grain){const f=i>>3,r=k==='wood'?1.55:k==='wall'?.466:.29;u*=Math.max(.16,f===0?l:w)*r;t*=Math.max(.16,f===1?l:h)*r}
   if(k==='classroom'){
    const a=Math.sin(4*x+3*y);u=.5+(u-.5)*(a>0?1:-1)*(.75+.21*Math.abs(a))+.09*Math.cos(x*y);
    t=.04+.92*t+.036*a
   }
   b.uv.push(u,t);
  }
  if(g.index)for(const i of g.index.array)b.i.push(at+i);else for(let i=0;i<position.count;i++)b.i.push(at+i)
 }
 function finish(target=zone){
  for(const [k,b] of bins){
   const g=new T.BufferGeometry();for(const [a,arr,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.a,3]])g.setAttribute(a,new T.Float32BufferAttribute(arr,n));
   g.setIndex(b.i);g.computeBoundingSphere();
   const o=new T.Mesh(g,mat[k]);o.castShadow=k!=='glass'&&k!=='lit'&&k!=='text';o.receiveShadow=true;target.add(o)
  }
  bins.clear()
 }
 const box=(...p)=>geo(unit,...p),ball=(...p)=>geo(sphere,...p),cyl=(...p)=>geo(round,...p),
   sign=(i,x,y,z,w,h,a=0)=>geo(plane,x,y,z,w,h,1,0xffffff,'text',0,a,0,i),
   coll=(x,z,w,l,h=3,b=0)=>solid(X+x,N-z,b,w,l,h,key),
   prop=(x,z,y=1.35)=>[X+x,-N+z,y];
 const pair=(x,yaw)=>d.map(a=>prop(x+a*.65,5.8,yaw));
 const start={S04:pair(-1.6,0),FREQ:pair(0,0),BUS:pair(5.8,.69)};
 function stage(id,props={}){
  const name=part(id);
  if(name===id){key=id;zone=zones[id]=child(world);zone.name=id;zone.visible=false}
  place[id]={props,get spawn(){
   const [x0,x1,n0,n1]=A.streetBounds;
   if(P.mode==='walk'&&P.p.x>=x0&&P.p.x<=x1&&-P.p.z>=n0&&-P.p.z<=n1)return null;
   return start[name]
  }}
 }
 function pane(x,y,z,w,h,c=0x45575a,a=0){
  const part=(dy,dz,ww,hh,dd,clr)=>box(x+Math.sin(a)*dz,y+dy,z+Math.cos(a)*dz,ww,hh,dd,clr,'m',0,a);
  part(0,0,w+.13,h+.14,.1,metal);part(0,.052,w,h,.024,c);
  const sheet=(k,d,col)=>geo(plane,x+Math.sin(a)*d,y,z+Math.cos(a)*d,w,h,1,col,k,0,a);
  sheet('classroom',.066,c===0x70695b?0xdac3a3:0xb1c7c8);sheet('glass',.088,0x809da4);
  part(0,.117,.046,h,.059,tin);
  for(const s of d){
   part(s*(h/2-.017),.113,w,.04,.066,stone);
   box(x+s*(w/2-.018),y,z+.108,.042,h,.092,stone,'wood')
  }
  part(h*.23,.115,w,.044,.05,tin);part(-h*.5-.08,.075,w+.24,.09,.33,stone)
 }
 function facade(x,z,w,h,c,levels){
  box(x,h/2,z-2,w,h,4,c,'wall');
  box(x,.37,z+.045,w+.04,.74,.12,0x626361,'rock');
  for(let j=0;j<levels;j++)for(let i=x-w/2+1.6;i<x+w/2-1;i+=2.75)pane(i,h-1.72-2.94*j,z+.065,1.47,1.62,rand()<.3?0x70695b:0x3c5054);
  box(x,h+.12,z-2,w+.33,.27,4.46,iron,'roof');
  for(const a of d)cyl(x+(w*.5-.32)*a,h*.5,z+.16,.15,h,.15,metal,'m')
 }
 function entry(x,z,c,id){
  box(x,1.27,z,1.88,2.57,.24,iron,'m');
  for(const a of d){
   box(x+a*.435,1.2,z+.12,.85,2.4,.08,c,'wood');
   box(x+a*.435,1.65,z+.17,.64,1.12,.03,0x303e41,'m');
   box(x+a*.14,1.03,z+.24,.046,.43,.1,tin,'m')
  }
  box(x,2.71,z+.52,2.7,.11,1.46,metal,'roof',.08);
  box(x,2.53,z+.46,1.16,.043,.09,0xffe2b0,'lit');
  sign(id,x,3.15,z+.045,2.28,.42)
 }
 // Общий рельеф и хребет остаются на месте при смене сцены.
 box(0,-.28,-2.5,28,.52,27,0x555950,'rock');
 // Сохраняем размещение остальных объектов после замены задника.
 for(let i=0;i<90;i++)rand();
 const grove=window.chTrees;
 const trunks=new T.InstancedMesh(grove.trunk,grove.mTr,116);
 const firs=new T.InstancedMesh(grove.ge[1],grove.mPine,116);
 const pose=new T.Object3D();let count=0;
 for(let i=0;i<116;i++){
  const a=i*2.4,r=18+rand()*14,x=r*Math.sin(a),z=r*Math.cos(a),h=5+rand()*11;
  const shift=z>9&&Math.abs(x)<5?(x<0?-6:6):0;
  const tx=x+shift,y=A.y(X+tx,N-z);
  if(Math.abs(tx)<19.6&&z<12&&z> -18||N-z>529)continue;
  solid(X+tx,N-z,y-.25,.032*h,.032*h,h*.6);
  pose.position.set(tx,y-.22,z);pose.rotation.y=a;pose.scale.setScalar(h/10);
  pose.updateMatrix();trunks.setMatrixAt(count,pose.matrix);firs.setMatrixAt(count,pose.matrix);
  firs.setColorAt(count++,rgb.setHex(i%3?0x91a47c:0x708976))
 }
 trunks.count=firs.count=count;shared.add(trunks,firs);
 for(const a of d){
  // Между двором и елями есть проходы по обеим сторонам.
  for(const side of d){
   const x=a*9.45,z=side*10.37;
   box(x,.32,z,6,.64,.51,stone,'rock');box(x,1.17,z,6,1.1,.12,0x666856,'roof');
   for(let i=-3;i<=3;i+=3)box(x+i,.92,z,.16,1.84,.17,iron,'m');
   coll(x,z,6,.39,1.84)
  }
  for(let i=0;i<3;i++){
   const x=a*16,z=-7+i*6;
   box(x,2.35,z,6,4.7,5.3,i%2===0?0x756555:0x8a8374,'wall');coll(x,z,6,5.3,4.7);
   box(x,4.79,z,6.44,.19,5.76,iron,'roof');pane(x-1.25,2.2,z+2.7,1.4,1.68);pane(x+1.25,2.2,z+2.7,1.4,1.68)
  }
 }
 coll(0,-15,30,4,10);
 for(let i=-1;i<=1;i++)facade(i*10,-13,9.95,7+rand()*3,0x968d7d,2);
 for(let i=0;i<37;i++)ball(-11+rand()*22,.001,rand()*20-10,.32+rand()*2.1,.005,.15+rand(),0x485253,'m',0,rand());
 finish(shared);

 // 04А. Полуоткрытый спортзал после эвакуации, фото в свете переноски.
 stage('S04',{stand:prop(-2.35,-3.53,1.53),stairs:prop(3.75,-3.14,1.22),exit:prop(8.92,-6.5,1.28)});
 stage('S04.out');
 box(-5.43,-.063,-.65,13.4,.12,6.95,0x83694c,'wood');
 for(let i=0;i<30;i++)box(-5.44,.001,-4+i*.23,13.36,.005,.009,0x4e4132);
 for(const a of d)box(-5.45+a*5.4,.002,-.6,.057,.007,6.7,0xe2dcc0);
 box(-5.44,.006,.5,13.33,.009,.056,0xe5d7b5);box(-5.44,.007,2.31,13.33,.009,.05,0xf3dfb8);
 box(-5.44,3,-4.34,13.38,6,.54,0xd1caba,'wall');box(-5.44,.7,-4.015,13.36,1.4,.11,0x588378,'wall');
 box(-5.44,1.4,-3.936,13.34,.065,.065,green,'wood');
 coll(-5.44,-4.34,13.44,.56,6);coll(-12.06,-.56,.21,7.3,6);coll(6.73,-11.28,11.7,4,7.2);
 for(let i=-10;i<1;i+=2.75)pane(i,4.46,-4,2.18,1.9,0x799191);
 for(let i=-12;i<2;i+=3.3){
  box(i,3,-.43,.13,.22,7.4,metal,'m');box(i,4.7,2.57,.16,2.67,.19,iron,'m');
  box(i,5.78,-.48,.18,.26,7.5,metal,'m');box(i,5.19,-.42,.11,.13,7.41,metal,'m')
 }
 box(-12.06,3,-.56,.21,6,7.3,0xa7a08a,'wall');box(-5.47,5.99,-.61,13.8,.22,7.77,0x525949,'roof');box(-5.47,4.44,2.58,13.39,3,.32,0xc0b8a4,'wall');
 box(-5.47,2.98,2.56,13.4,.23,.4,green,'m');
 sign(1,-2,3.69,2.754,4.15,.57);
 for(const [x,w] of [[-8.2,7.9],[.94,.72]]){
  box(x,1.55,2.57,w,3.1,.38,0xc0b89f,'wall');box(x,.64,2.58,w+.03,1.28,.47,green,'wall');coll(x,2.58,w,.45,3.2)
 }
 box(-5.24,1.38,2.825,1.83,2.72,.12,green,'wood');box(-5.2,1.75,2.91,1.58,1.55,.04,0x394b49,'m');
 for(let i=0;i<2;i++)pane(-7.72-2.76*i,1.77,2.8,2.19,1.68);
 box(.97,1.48,-2.95,.39,3,2.4,0xb7af9e,'wall');coll(.97,-2.95,.42,2.4,3);
 for(let j=0;j<3;j++)for(let i=0;i<2;i++){
  const x=-10.65+j*2.38,z=-2.5+i*3.18;
  box(x,.459,z,1.92,.13,.79,0x737563,'wall');
  for(const a of d){
   box(x,.4,z+a*.407,2.04,.054,.05,tin,'m');
   for(const b of d)box(x+b*.62,.209,z+a*.35,.045,.55,.045,metal,'m',0,0,b*.72);
  }
  ball(x-.69,.559,z,.49,.18,.7,bone,'wall');
  box(x+.57,.58,z,.57,.114,.85,green,'wall');
  for(let n=0;n<5;n++)box(x+.355+n*.109,.642,z,.014,.008,.85,0x5f715e);
  coll(x,z,2.03,.84,.68)
 }
 const sx=-2.35;
 box(sx,1.56,-3.78,3.12,1.84,.115,wood,'wood');box(sx,1.56,-3.707,2.99,1.7,.05,0x856749,'wall');
 for(const a of d)box(sx+1.3*a,.42,-3.79,.089,.84,.095,metal,'m');
 sign(0,sx,2.25,-3.67,2.8,.27);
 for(const a of d)for(let j=0;j<2;j++){
  const x=sx+a*(1.06+.06*j),y=1.18+j*.54;
  const tilt=(rand()-.5)*.11,ww=.332+.016*a;
  box(x,y,-3.67,ww+.004,.49,.009,bone,'p',0,0,tilt);
  geo(plane,x,y,-3.664,ww,.487,1,j?0xfaebd8:0xfaf7ee,(a>0)===!!j?'memo':'ledger',0,0,tilt);
  for(let i=0;i<8;i++)rand(); // сохранить размещение предметов в следующих сценах
  ball(x,y+.194,-3.65,.028,.031,.023,brick)
 }
 box(sx,1.517,-3.67,1.52,1.04,.021,0xf4e5c5);coll(sx,-3.79,3.15,.41,2.5);
 const photo=STORY.models.gallery();photo.scale.setScalar(.958);photo.position.set(sx,1.519,-3.649);photo.rotation.z=-.012;zone.add(photo);
 for(const a of d)for(const b of d)box(sx+.692*a,1.52+.452*b,-3.625,.153,.052,.007,0xd5c89e,'p',0,0,-.58*a*b);
 box(-.96,2.49,-3.42,.12,.095,.69,iron,'m');
 cyl(-1.13,2.28,-3.09,.24,.42,.24,iron,'m',.41,0,-.86);
 ball(-1.29,2.15,-3.148,.218,.192,.205,0xffedc3,'lit');
 const workLamp=new T.PointLight(0xffdea6,2.55,3.65,1.77);
 workLamp.position.set(-1.57,1.98,-2.87);zone.add(workLamp);
 // Застеклённый переход, трубопровод и лестница за спортзалом.
 facade(6.73,-9.28,11.7,7.2,0xbfb8a7,2);
 for(let i=0;i<6;i++){
   box(3.78,.098+i*.157,-3.47-.32*i,2.52,.19+.014*i,.34,0x8c8e85,'rock');
   box(3.78,.065+i*.084,-3.5-.32*i,2.47,.129+.168*i,.28,0x727372,'rock')
 }
 box(3.78,.528,-7.05,3.94,1.02,3.71,0x777876,'rock');
 coll(3.78,-6.58,2.65,6.63,3);
 box(3.78,2.55,-6.43,3.31,2.98,.12,0x526667,'m');
 for(let i=-8;i<9;i++)box(3.78+.18*i,2.44,-6.06,.052,2.73,.049,0x255786,'m');
 for(let i=0;i<4;i++)box(3.78,1.11+.88*i,-6,3.09,.07,.073,0x285986,'m');
 sign(2,3.78,2.3,-5.93,2.65,.36);
 for(const a of d){
  box(3.78+a*1.22,1.34,-4.3,.071,.076,2.29,iron,'m',.449);
  for(let j=0;j<5;j++)box(3.78+a*1.22,.606+j*.158,-3.59-.33*j,.06,.91,.06,metal,'m')
 }
 box(3.52,4.93,-6.49,9.7,1.98,1.41,0x719294,'m');
 for(let i=0;i<10;i++)box(-.87+i,4.91,-5.754,.065,2.06,.104,0xd8d4bc);
 for(let i=0;i<2;i++){
  box(3.54,3.98+2*i,-6.43,9.89,.14,1.81,metal,'m');
  cyl(3.54,3.5+.28*i,-5.39,.24,10,.24,tin,'m',0,0,H)
 }
 sign(13,3.78,4.34,-5.629,2.11,.37);
 for(const a of d){box(8.92+a*1.47,1.4,-6.78,.44,2.8,.48,0x80614a,'rock');coll(8.92+a*1.47,-6.78,.44,.48)}
 box(8.92,2.77,-6.79,3.61,.17,.99,green,'roof');sign(3,8.92,2.46,-6.43,2.56,.41);
 box(8.92,1,-6.82,2.6,2,.14,0x3a514b,'roof');coll(9,-8.48,6.24,3.5);
 for(let i=0;i<5;i++)box(8.9,-.024,.47-i*1.47,2.65,.063,1.44,0x87897e,'rock');
 finish();


 // Рынок. Под навесами мокрые прилавки, за стеклом охранник с рацией.
 stage('FREQ');stage('FREQ.answer',{hotel:prop(4.38,-7.37)});
 stage('FREQ.silent',{watch:prop(-1.51,-2.73,1.36),side:prop(-7.3,-7.37)});
 facade(0,-7.87,24.52,9.62,0xb6aa95,2);coll(0,-9.87,24.54,4,10);
 entry(4.38,-7.7,brick,4);entry(-7.3,-7.7,green,5);
 sign(6,-.5,5.03,-7.63,5.53,.77);
 for(const a of d)for(let i=0;i<3;i++){
  const x=a*(i===0?8.58:6.55),z=i*4.4-2.69,c=[brick,green,0x8f7850][i];
  box(x,.46,z,3.48,.89,1.64,0x745538,'wood');box(x,.95,z,3.76,.16,1.75,0x877557,'wood');coll(x,z,3.79,1.82,1.12);
  for(const side of d){
   for(const back of d){box(x+side*1.76,1.38,z+back*1.18,.071,2.76,.074,tin,'m');coll(x+side*1.76,z+back*1.18,.071,.074)}
   box(x,2.83,z+side*.91,4.19,.064,1.92,c,'wall',side*.255);
   box(x,2.47,z+side*1.827,4.16,.285,.043,c,'wall');
   box(x,2.395,z+side*1.828,4.16,.032,.055,0xd4c79f);
  }
  sign(a<0?7:8,x,2.47,z+1.858,1.55,.27);
  for(let j=-1;j<=1;j++){
   const xb=x+1.144*j,zb=z+.31;
   for(const side of d){
    for(let k=0;k<2;k++)box(xb,1.095+.12*k,zb+.43*side,1,.097,.043,0xb4935d,'wood');
    box(xb+.49*side,1.14,zb,.03,.218,.85,wood,'wood')
   }
   if(j===0)continue;
   for(let n=0;n<16;n++)ball(xb-.36+(n%4)*.234,1.21+rand()*.05,zb-.33+Math.floor(n/4)*.211,.22,.19,.2,
      [0x96712b,0x76542b,0x97422a,0x718140][i+(j===1?1:0)])
  }
 }
 box(-1.33,1.45,-4.11,4.38,2.9,.19,0x273330,'wood');
 for(const a of d)box(-1.33+a*2.155,1.37,-2.76,.095,2.75,.097,metal,'m');
 box(-1.33,.46,-3.48,4.36,.92,1.26,0x496053,'wood');box(-1.33,.92,-3.49,4.45,.075,1.36,wood,'wood');
 box(-1.33,2.83,-3.45,4.89,.16,2.42,green,'roof',.14);box(-1.33,2.47,-2.58,4.48,.43,.12,green);
 box(-1.33,1.61,-2.79,4.3,1.33,.015,0x638489,'glass');
 for(let i=0;i<4;i++)box(-3.5+i*1.45,1.59,-2.776,.056,1.34,.074,tin,'m');
 coll(-1.33,-3.43,4.39,1.44);sign(9,-1.33,2.49,-2.5,1.8,.33);
 for(let i=0;i<8;i++){
  const x=-3.22+i*.54;
  if(Math.abs(x+1.41)<.68)continue;
  cyl(x,1.137,-3.54,.22,.35,.22,0x67482a,'m');cyl(x,1.321,-3.54,.222,.038,.222,0xa78652)
 }
 box(-1.37,2.21,-3.05,1.27,.064,.1,bone,'lamp');finish();
 const guard=child(zone,-1.42,0,-3.37);
 ball(0,1.21,0,.578,.865,.37,0x273439);box(0,1.25,.11,.43,.53,.12,iron,'wall');
 ball(0,1.725,.031,.252,.325,.239,0x906448);ball(0,1.806,.018,.28,.225,.272,iron);ball(0,1.768,.123,.284,.039,.32,iron);
 box(0,1.71,.14,.181,.068,.063,black);ball(0,1.659,.15,.053,.076,.048,0x925b39);
 sign(9,.095,1.441,.177,.212,.054);
 for(const a of d){
  ball(a*.274,1.29,.012,.166,.518,.194,0x2f3a41,'wall',0,0,a*.104);
  ball(a*.197,1.186,.168,.153,.356,.173,0x292e30,'wall',.74,0,a*.57);
  ball(a*.097,1.29,.253,.113,.157,.117,black)
 }
 finish(guard);
 const radio=child(guard,-.05,1.34,.264);
 box(0,0,0,.123,.204,.066,black,'m');box(0,.034,.037,.085,.039,.01,0x5c7657);
 for(let i=0;i<4;i++)box(0,-.023-i*.015,.039,.084,.007,.006,metal);
 cyl(-.036,.202,0,.014,.225,.014,black);
 cyl(.067,-.099,.024,.011,.34,.011,black);
 for(let i=0;i<4;i++)geo(ring,.069,-.107-.043*i,.039,.053,.052,.062,0x187efd,'m',0,-.16+i*.1);
 finish(radio);
 function shade(x,y,z,color){const l=new T.PointLight(color,2.8,4);l.position.set(x,y,z);zone.add(l);return l}
 const marketLamp=shade(-1.33,1.94,-2.97,0xffd698);
 // Малый мост и сползший с площадки жёлтый автобус. Нос на запад, кормой к навесу.
 stage('BUS');stage('BUS.help',{rear:prop(2.81,-2.6,1.79),door:prop(-5.15,-1.28,1.29)});
 stage('BUS.open');for(const name of ['BUS.free','BUS.around'])stage(name,{canopy:prop(8.5,-5.65,1.42)});
 facade(8.97,-8.38,7.8,9.95,0xa8a195,2);coll(8.97,-10.38,7.8,4,10);coll(-.82,-10.21,11.7,.16,2.04);
 box(8.96,2.83,-6.96,6.37,.129,3.37,0x47615f,'roof',.21);
 box(8.96,2.483,-5.318,6.44,.18,.141,tin,'m');sign(15,8.88,3.47,-8.21,3.08,.49);
 for(const x of [5.9,12.01]){box(x,1.2,-5.55,.154,2.49,.163,metal,'m');coll(x,-5.55,.19,.19)}
 for(const a of d)box(8.5+a*.34,1.426,-5.48,.056,2.92,.111,metal,'m',-.118);
 for(let i=0;i<9;i++)cyl(8.5,.27+i*.279,-5.31-i*.033,.044,.694,.044,tin,'m',0,0,H);
 coll(8.5,-5.49,.79,.41);
 box(-.82,1.02,-10.21,11.7,2.04,.145,0x596559,'roof');
 for(let i=-6;i<=5;i+=2)box(i,1.04,-10.08,.133,2.08,.154,metal,'m');
 box(-6.44,1.06,-5.7,7.6,2.12,.158,0x555e50,'roof',0,H);coll(-6.44,-5.7,.2,7.6);
 for(let i=0;i<4;i++)box(-6.49+i*.06,1.01,-1.73+i*.298,.126,2.1,.163,wood,'wood',.24,0,-.28);
 sign(12,-8.74,1.87,-.03,2.61,.44);
 for(const a of d){
  box(-8.74+a*1.13,.87,-.096,.07,1.76,.079,tin,'m');
  box(-8.85+a*1.44,.72,-4.77,.08,.101,8.1,metal,'m',.036,0,.18*a);
  for(let i=0;i<11;i++)box(-8.85+a*1.39,.35,-.97-i*.73,.081,.83,.079,iron,'m',0,0,-a*.14);
 }
 coll(-9.48,-5.39,5.2,9.03);
 box(-9.58,.012,-5.44,4.91,.048,8.99,0x354747,'m');
 for(let i=0;i<25;i++)if(i<9||i>13)box(-8.89,.143,-.86-i*.32,2.77,.105,.29,wood,'wood',i===8?.263:0,rand()*.04,(rand()-.5)*.128);
 for(let i=0;i<65;i++)ball(-11.58+rand()*4.31,.04,-1.65-rand()*7.5,.042,.032,.23+rand()*.72,0x7a928f,'m',0,.33);
 const gold=0xd19937,shadow=0x273130;
 coll(-1.77,-2.6,9.07,2.53,3.2);
 box(-1.77,.567,-2.6,8.89,.354,2.31,iron,'m');
 box(-.833,1.123,-2.6,7.096,.796,2.39,gold,'m');
 box(-5.318,1.123,-3.192,1.875,.796,1.205,gold,'m');
 box(-6.004,1.123,-1.99,.497,.796,1.19,gold,'m');
 box(-5.15,.585,-1.619,1.253,.286,.437,iron,'m');
 box(-5.15,.694,-1.894,1.253,.218,.292,metal,'m');
 box(-1.77,2.774,-2.6,9.06,.26,2.463,gold,'m');box(-1.77,2.92,-2.6,8.92,.13,2.24,0xdab768);
 for(let i=0;i<5;i++)box(-2.06+i*1.13,3.01,-2.6,.64,.079,1.12,metal,'m');
 for(const a of d){
  const z=-2.6+a*1.213;
  const mid=a===1?-.833:-1.77,len=a===1?7.096:8.96;
  if(a===1)box(-6.003,2.079,z,.486,1.167,.071,black,'m');
  box(mid,2.079,z,len,1.167,.071,black,'m');
  for(let i=0;i<8;i++){
   const x=-5.69+i*1.119;
   if(a===1&&i<=1)continue;
   box(x,2.083,z+a*.042,1.04,1.015,.036,0x354a50,'m');
   box(x,2.357,z+a*.067,1.04,.035,.033,metal,'m');
   box(x-.51,2.08,z+a*.058,.034,1.12,.068,tin,'m');
   box(x,2.687,z+a*.036,.113,.072,.04,0xe5a43a)
  }
  for(let i=0;i<3;i++)box(mid,.916+i*.239,z,len,.065,.063,iron,'m');
  box(mid,.516,z,len,.188,.075,gold,'m');
  for(const x of [-3.26,1.12]){
   cyl(x,.477,z-a*.08,1.103,.238,1.103,black,'p',H);
   cyl(x,.477,z+a*.073,.929,.099,.929,0x242827,'p',H);
   cyl(x,.477,z+a*.132,.531,.059,.531,tin,'m',H);
   cyl(x,.477,z+a*.171,.353,.049,.353,iron,'m',H);
   for(let i=0;i<8;i++)ball(x+Math.sin(i*pi/4)*.199,.477+Math.cos(i*pi/4)*.199,z+a*.199,.055,.055,.034,metal,'m')
  }
 }
 box(-6.23,2.064,-2.6,.089,1.104,2.311,0x384b50,'m');
 for(let i=0;i<7;i++){
  const x=-3.58+i*.867;
  for(const a of d){
   box(x,1.551,-2.6+a*.749,.216,.593,.708,0x493d34);
   ball(x,1.869,-2.6+a*.749,.231,.18,.611,0x544036)
  }
 }
 box(2.735,1.126,-2.6,.114,.738,2.382,gold,'m');box(2.758,.663,-2.6,.221,.245,2.52,iron,'m');
 for(const a of d){
  box(2.69,2.06,-2.6+a*1.092,.218,1.207,.237,gold,'m');
  if(a>0)box(2.747,1.463,-2.6,.124,.084,2,black);
  box(2.803,1.142,-2.6+a*.91,.066,.498,.396,black,'m');
  for(let i=0;i<2;i++)cyl(2.862,.994+.241*i,-2.6+a*.91,.195,.073,.195,0x831310,'stop',0,0,H);
  for(let i=0;i<3;i++)box(2.728,1.745+i*.319,-2.6+a*.927,.011,.331,.094+i*.047,0x75949a,'glass');
 }
 sign(10,2.812,1.241,-2.6,1.24,.258,H);sign(11,2.823,.911,-2.6,.647,.183,H);
 // Уцелевшие зубцы стекла по периметру окна. Середина действительно открыта.
 for(const a of d)for(let i=0;i<19;i++){
  const z=-3.488+i*.098,y=a<0?1.5:2.636,h=.024+rand()**3*.157+(Math.abs(i-9)/9)**6*.25;
  geo(cone,2.734,y-a*h*.47,z,.016,h,.153,0x829a9e,'m',a===1?pi:0,0,.04);
  ball(3.04+rand()*.627,.018,-3.48+rand()*1.81,.028+rand()*.071,.029,.045,0x74888c,'m')
 }
 for(const a of d)box(-5.15+.707*a,1.482,-1.31,.123,2.36,.116,gold,'m');
 box(-5.15,.401,-1.147,1.511,.132,.478,metal,'m');box(-5.15,.458,-.921,1.482,.041,.029,0xd3ad5b);
 finish();


 const leaves=[];
 for(const a of d){
  const leaf=child(zone,-5.15+a*.638,0,-1.228);leaves.push({a,leaf});
  box(-a*.318,1.53,0,.626,2.201,.051,0x62848f,'glass');
  for(const edge of [0,1])box(-a*.636*edge,1.53,0,.059,2.271,.082,iron,'m');
  for(const h of [.489,1.327,2.59])box(-a*.318,h,0,.662,.085,.085,iron,'m');
  box(-a*.5,1.245,.065,.052,.448,.046,tin,'m');finish(leaf)
 }
 const dog=child(zone,-5.15,.809,-1.77);
 // Буран в полутени за створками. На тёмной шерсти заметен красный отражатель.
 const fur=0x372c22,tan=0x735133;
 ball(0,.405,0,.288,.387,.723,fur);ball(0,.342,.063,.255,.233,.528,tan);
 ball(0,.589,.221,.267,.417,.26,fur,'p',.439);ball(0,.7,.327,.231,.233,.245,tan);
 ball(0,.666,.423,.159,.141,.234,0x2b2521);ball(0,.678,.523,.093,.065,.056,black);
 cyl(0,.591,.246,.296,.045,.296,0x682d21,'p',.532);ball(0,.536,.388,.062,.051,.03,0xef4321,'lit');
 for(const a of d){
  geo(cone,.081*a,.861,.279,.113,.219,.103,fur,'p',-.147,0,-a*.141);
  ball(.058*a,.729,.421,.033,.027,.026,0x131714);
  ball(.057*a,.731,.432,.011,.01,.012,0xd7c399,'lit')
 }
 finish(dog);
 const paws=[];
 for(const a of d)for(const b of d){
  const paw=child(dog,a*.077,.381,b*.227);paws.push({paw,phase:a*b});
  ball(0,-.092,0,.111,.281,.149,b>0?fur:tan,'p',b===1?.09:-.38);
  ball(0,-.253,.028,.072,.226,.071,tan,'p',.072);ball(0,-.36,.057,.087,.071,.132,tan);
  finish(paw)
 }
 const tail=child(dog,0,.483,-.258);
 ball(0,-.091,-.171,.085,.106,.457,fur,'p',-.482);finish(tail);
 const brake=shade(3.085,1.15,-2.6,0xff321a);
 let prev='',now=0,escape=-1,release=-1,watch=-1,alarm=-1;
 const smooth=a=>{const p=Math.min(1,Math.max(0,a));return p*p*(3-2*p)};
 STORY.on('cue',name=>{
  if(name==='dogLeaves')escape=now;
  if(name==='busDoor'||name==='busRear'||name==='watchman')release=now+(name==='watchman'?1.35:name==='busRear'?.92:.18);
  if(name==='hidesRadio')watch=now;
  if(name==='tentLight')alarm=now;
 });
 // При продолжении из середины разговора ставим предметы сразу в конечное
 // состояние. События не вызываются повторно. В начале игры G.t может быть 0.
 STORY.on('restore',(id,cues=[])=>{
  const s=STORY.core.S,name=part(id);
  prev='';escape=release=watch=alarm=-1;
  update(id,s.f,G.t);
  if(!zones[name])return;
  if(name==='FREQ'){
   if(cues.includes('tentLight')||s.f.alarm)alarm=-5;
   if(cues.includes('hidesRadio')||s.f.nuts)watch=-5
  }
  if(name==='BUS'){
   if(id==='BUS.free'||cues.some(k=>['busDoor','busRear','watchman'].includes(k))||id==='BUS.around'&&s.done['BUS.around.main'])release=-5;
   if(cues.includes('dogLeaves')||s.done['BUS.free.main'])escape=-5
  }
  update(id,s.f,G.t)
 });
 const extents=A.streetBounds;
 function update(scene,f={},t=0){
  now=t;const name=part(scene);
  if(prev!==scene){

   if(part(prev)!==name){
    world.visible=!!zones[name];
    for(const k in zones)zones[k].visible=k===name;
    escape=release=watch=alarm=-1
   }
   prev=scene
  }
  if(name==='FREQ'){
   if(f.alarm&&alarm===-1)alarm=t;
   if(f.nuts&&watch===-1)watch=t-5;
   const dim=alarm===-1?0:smooth((now-alarm)/1.6),hide=watch===-1?0:smooth((now-watch)*.9);
   guard.position.x=-1.42+dim*1.61;guard.rotation.y=.14+Math.sin(t*1.5)*.113+dim*.94;
   radio.position.set(-.02-.105*hide,1.395-.232*hide,.268-.063*hide);
   marketLamp.intensity=2.8*(1-dim);mat.lamp.emissiveIntensity=1.8*(1-dim);
  }
  if(name==='S04')workLamp.intensity=2.68+.038*Math.sin(t*20.18);
  if(name!=='BUS')return;
  if(scene==='BUS.free'&&release===-1)release=t-5;
  if(scene==='BUS.around'&&release===-1)release=t+1.36;
  if(scene==='BUS.open'&&release===-1)release=t+(f.busWay==='rear'?.94:.18);
  const dt=release===-1?0:Math.max(t-release,0),out=smooth((dt-.53)/1.29),run=escape===-1?0:smooth((t-escape)/1.6);
  for(const {a,leaf} of leaves)leaf.rotation.y=a*1.53*smooth(dt/.69);
  const pulse=(.52+.48*Math.cos(t*5.9))**4*(1-smooth(dt/.21));mat.stop.emissiveIntensity=.08+pulse*3.4;brake.intensity=5.45*pulse;
  dog.visible=run<1;
  dog.position.set(-5.15+.4*out-1.98*run,.808*(1-out)+.028+.082*Math.sin(out*pi),-1.835+1.921*out+8*run);
  dog.rotation.y=.39*Math.sin(t*3.1)*(1-out)+out*.48-run*.77;tail.rotation.y=.71*Math.sin(t*7.53);
  const walking=out>0&&out<1||run>0&&run<1;
  for(const {paw,phase} of paws)paw.rotation.x=phase*Math.sin(t*14)*(walking?.67:.016)
 }
 return{update,bounds:scene=>zones[part(scene)]?extents:null}
};
STORY.on('end',e=>{
 if(e.to!=='S05')return;
 const title=document.querySelector('#stTitle span');if(!title)return;
 for(const s of TISHINA_BRANCHES.effects(e,STORY.core.S.f)){
  const line=document.createElement('small');line.textContent=s;title.append(line)
 }
});
