// Первая карта матча в локальной системе «Тишины». Основная сцена, WORLD,
// таблица столкновений боя и положения дверей матча остаются на месте.
window.buildChapterMountain=(()=>{
 const X=370,N=369,Y=-48,offset=3.4;
 let ready,job;
 // В Порту открываем штатный ресурс как данные. Запуск его в основном окне
 // заменил бы WORLD и попытался записать в уже освобождённые GLB и TEX.
 async function readPack(){
  const url=new URL('assets/map1.js',location.href);
  if(window.MAPV)url.searchParams.set('v',MAPV[1]);
  if(location.protocol==='file:'){
   // В автономной сборке file: разрешает соседние <script>, но не fetch.
   const frame=document.createElement('iframe');frame.hidden=true;document.body.append(frame);
   try{
    const win=frame.contentWindow,d=win.document,script=d.createElement('script');
    win.GLB={};win.TEX={};
    await new Promise((ok,no)=>{
     script.onload=ok;script.onerror=()=>no(Error('Горный двор: не найден assets/map1.js'));
     script.src=url.href;d.head.append(script)
    });
    return {data:structuredClone(win.WORLD),glb:win.GLB.world,lights:structuredClone(win.TEX)}
   }finally{frame.remove()}
  }
  const response=await fetch(url);
  if(!response.ok)throw Error('Горный двор: '+response.status);
  const pack={lights:{}};
  for(const line of (await response.text()).split('\n')){
   const i=line.indexOf('=');if(i<0)continue;
   const key=line.slice(0,i).trim(),value=JSON.parse(line.slice(i+1,line.lastIndexOf(';')));
   if(key==='window.WORLD')pack.data=value;
   if(key==='GLB.world')pack.glb=value;
   if(key.startsWith('TEX.'))pack.lights[key.slice(4)]=value
  }
  return pack
 }
 async function lightMap(b){
  const image=await createImageBitmap(new Blob([b64(b)],{type:'image/jpeg'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const t=new T.Texture(image);t.flipY=false;t.channel=1;t.generateMipmaps=false;
  t.minFilter=T.LinearFilter;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 }
 async function acquire(){
  if(!PORT){
   const root=scene.getObjectByName('world')?.parent;
   if(root?.getObjectByName('ground'))return {root,data:WORLD,lights:TX,local:true}
  }
  const {data,glb,lights}=await readPack();
  if(!glb||data?.name!=='WILDS'||!lights.lm_world||!lights.lm_ground)throw Error('Горный двор: неполный ресурс');
  const [world,lm_world,lm_ground]=await Promise.all([new T.GLTFLoader().parseAsync(b64(glb).buffer,''),lightMap(lights.lm_world),lightMap(lights.lm_ground)]);
  return {root:world.scene,data,lights:{lm_world,lm_ground},local:false}
 }
 function prepare(){
  return job??=acquire().then(source=>{ready=source}).catch(e=>{job=null;throw e})
 }
 // Тени и потёртости в исходных шейдерах привязаны к нулю сцены.
 // Держим их в координатах двора, иначе при переносе на -48 м стены
 // целиком становятся тёмными, как полоса сырости у фундамента.
 function localShader(mat,tag){
  const compile=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
   compile.call(mat,shader);
   shader.vertexShader=shader.vertexShader.replace(/(wpS|wP)=\(modelMatrix\*vec4\(transformed,1\.\)\)\.xyz;/g,'$1=transformed;')
  };
  mat.customProgramCacheKey=()=>'ch1-yard-'+tag;
  return mat
 }
 function alignUV(g,name){
  const scale={plaster:3.2,plasP:3.2,plasM:3.2,plasB:3.2,interior:3,corr:1.8,ctA:1.4,ctB:1.4,ctC:1.4,ctD:1.4}[name];
  if(!scale)return;
  const {position:p,normal:n,uv}=g.attributes;
  for(let i=0;i<uv.count;i++)if(Math.abs(n.getX(i))>.8)uv.setXY(i,-Math.sign(n.getX(i))*p.getZ(i)/scale,1-p.getY(i)/scale)
 }
 function shiftLamp(mesh){
  // Только один западный фонарь стоит на новой полосе въезда.
  const geometry=mesh.geometry.clone(),p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getX(i)>-39.1&&p.getX(i)<-37.2&&Math.abs(p.getZ(i)-9)<.21)p.setZ(i,p.getZ(i)-offset);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();mesh.geometry=geometry
 }
 function fences(parent,list){
  const wire=canvas(128,128,g=>{
   g.strokeStyle='rgb(157,155,147)';g.lineWidth=4.9;g.lineJoin='round';
   for(const i of [0,1]){
    g.beginPath();const x=i?128:0,s=i?-1:1;
    for(let y=-128;y<=256;y+=128){
     g.moveTo(x,y);g.lineTo(x+s*61,y+55);g.bezierCurveTo(x+s*71,y+61,x+s*57,y+68,x+s*67,y+74);g.lineTo(x+s*128,y+128)
    }
    g.stroke()
   }
  });
  wire.wrapS=wire.wrapT=T.RepeatWrapping;
  const panels=[],loops=[],tr=new T.Object3D();
  for(const [axis,c,a,b,lo,hi] of list){
   const along=axis==='x',yaw=along?0:Math.PI/2,mid=(a+b)/2;
   const panel=new T.PlaneGeometry(b-a,hi-lo).rotateY(yaw).translate(along?mid:c,(lo+hi)/2,along?c:mid);
   const uv=panel.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(b-a)/.154,uv.getY(i)*(hi-lo)/.123);
   panels.push(panel);
   if(hi>3)for(let u=a+.17;u<b;u+=.34){
    const edge=c+Math.sign(c)*.18;
    tr.position.set(along?u:edge,3.74,along?edge:u);tr.rotation.set(u*7%1*.6,yaw,Math.sin(u*5.3)*.15);
    tr.updateMatrix();loops.push(tr.matrix.clone())
   }
  }
  const fence=new T.Mesh(T.mergeGeometries(panels),std({map:wire,transparent:true,side:T.DoubleSide,roughness:.72,metalness:.13,envMapIntensity:.32,opacity:.88,depthWrite:false,alphaTest:.045}));
  fence.name='Рабица';fence.receiveShadow=true;fence.renderOrder=2;parent.add(fence);
  const helix=Array.from({length:12},(_,i)=>V3((i/11-.5)*.34,Math.cos(i*2*Math.PI/11)*.21,Math.sin(i*2*Math.PI/11)*.21));
  const barbs=new T.InstancedMesh(new T.TubeGeometry(new T.CatmullRomCurve3(helix),12,.006,3),std({color:0x8b9290,roughness:.45,metalness:.75}),loops.length);
  barbs.name='Проволока';loops.forEach((m,i)=>barbs.setMatrixAt(i,m));parent.add(barbs)
 }
 function doorsFor(parent,box,data){
  const doors=[],H=Math.PI*.5;
  for(const [x,z] of data.doors){
   const house=data.houses.find(([a,b,c,d])=>x>=a&&x<c&&(z===b||z===d));
   const sign=house&&z===house[1]?-1:1;
   const mesh=DOORS[0].g.clone();mesh.visible=true;mesh.position.set(x,.02,z);mesh.rotation.set(0,0,0);
   mesh.name='Дверь '+(doors.length+1);parent.add(mesh);
   const closed=box(x+.54,z,0,1.08,.10,2.1),open=box(x,z+sign*.54,0,.10,1.08,2.1);
   doors.push({mesh,center:V3(X+x+.54,Y,z-N),open,closed,baseAngle:0,sign,t:0})
  }
  const all=(1<<doors.length)-1;
  let mask=all;
  function setDoors(next,instant=false){
   mask=next&all;
   doors.forEach((q,i)=>{
    const shut=!!(mask&(1<<i));
    q.closed.disabled=!shut;q.open.disabled=shut;
    if(instant){q.t=shut?0:1;q.mesh.rotation.y=-q.sign*H*q.t}
   })
  }
  function swing(dt){
   for(const q of doors){
    const t=q.closed.disabled?1:0;if(t===q.t)continue;
    q.t=clamp(q.t+dt*3.8*(t?1:-1),0,1);q.mesh.rotation.y=-q.sign*H*sm(q.t)
   }
  }
  setDoors(all,true);
  return {doors,setDoors,swing,get mask(){return mask}}
 }
 function build(parent,solid){
  if(!ready)throw Error('Горный двор: вызови prepare() до сборки');
  const {data,root,lights,local}=ready;
  const group=new T.Group(),models=root.clone(),materials={};
  group.name='Горный двор';group.position.set(X,Y,-N);group.add(models);
  const ground=models.getObjectByName('ground');
  models.traverse(o=>{
   if(!o.isMesh)return;
   if(o===ground){
    const soil=std({map:TX.dirt,normalMap:TX.dirt_n,roughness:1,lightMap:lights.lm_ground});
    o.material=localShader(finishSoil(soil,data,false),'dirt');
    // Верх травы посёлка ниже подложки. Не даём наложенным плоскостям мерцать.
    o.scale.y=.22;o.position.y=-.011;o.updateMatrix()
   }else{
    const name=o.material.name;
    if(!local)alignUV(o.geometry,name);
    if(!materials[name]){
     const m=localShader(wmat(name,'lm_world'),name);
     m.lightMap=name==='lamp'?null:lights.lm_world;
     if(local)m.vertexColors=o.material.vertexColors;
     if(name==='tarp')m.side=T.FrontSide;
     else m.shadowSide=T.DoubleSide;
     materials[name]=m
    }
    o.material=materials[name];
    if(name==='gmetal'||name==='lamp')shiftLamp(o)
   }
   o.matrixAutoUpdate=false;o.castShadow=o!==ground;o.receiveShadow=true
  });
  const box=(x,z,y,w,d,h)=>solid(X+x,N-z,Y+y,w,d,h);
  const obstacle=({a,b,n})=>{
   const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
   const lamp=Math.abs(x+37.4)<.001&&Math.abs(z-9)<.001;
   const q=box(x,lamp?z-offset:z,a[1],b[0]-a[0],b[2]-a[2],b[1]-a[1]);
   if(n)q.roof=true
  };
  for(const c of data.col)obstacle(c);
  if(local){
   for(const name of ['Yard fixtures','Yard markings']){
    const detail=scene.getObjectByName(name);if(detail)models.add(detail.clone())
   }
   box(-2.46,-4.6305,.02,4.98,.491,.704)
  }else buildSetDressing({scene:models,W:materials,WORLD:data,addCol:({a,b})=>obstacle({a:a.toArray(),b:b.toArray()})});
  // Стекло объединено в один буфер. Оконные проёмы и двери получают
  // самостоятельные объёмы в индексе главы, а не ссылки на боевые GLS и DOORS.
  const glass=[];
  for(const {ax,c,u0,u1,y0,y1} of data.win){
   const run=ax==='x',mid=(u0+u1)/2,x=run?mid:c,z=run?c:mid,w=run?u1-u0:.024,d=run?.024:u1-u0;
   box(x,z,y0,w,d,y1-y0);
   glass.push(new T.BoxGeometry(w,y1-y0,d).translate(x,(y0+y1)/2,z))
  }
  const panes=new T.Mesh(T.mergeGeometries(glass),M.glass);panes.name='Окна';group.add(panes);
  fences(group,data.link);
  const api=doorsFor(group,box,data);
  parent.add(group);
  return Object.assign(api,{group,ground,floor:(x,z)=>Math.abs(x-X)<=data.ex&&Math.abs(z+N)<=data.ez?Y:null})
 }
 build.prepare=prepare;
 return build
})();
