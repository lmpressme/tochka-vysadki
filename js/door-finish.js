// Все размеры и текстурные координаты заданы в системе шарнира.
// При открытии и при срыве двери с петель крепёж остаётся на полотне.
async function finishDoors(){
 if(!DOORS.length)return;
 const cl=x=>Math.max(0,Math.min(1,x));
 let seed=47381;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Две карты из build/door-atlas.cjs. Начало UV в первой строке атласа.
 const [map,normalMap]=await Promise.all(window.DOOR_ATLAS.map(async(data,index)=>{
  const bitmap=await createImageBitmap(new Blob([b64(data)],{type:'image/jpeg'}),
   {colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const t=new T.Texture(bitmap);
  t.flipY=false;t.colorSpace=index===0?T.SRGBColorSpace:T.NoColorSpace;
  t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 }));
 const wood=std({map,normalMap,roughness:.82,envMapIntensity:.38});
 wood.normalScale.set(.75,.75);
 wood.customProgramCacheKey=()=> 'door-oak';
 wood.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 oakP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n oakP=position;');
  s.fragmentShader='varying vec3 oakP;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 pl=oakP.xy;
   float rail=min(abs(pl.y-.35),abs(pl.y-1.72));
   float diag=abs((pl.x-.54)*.813878-sign(oakP.z)*(pl.y-1.03)*.581035);
   float gap=min(rail-.065,diag-.060);
   float amb=mix(.51,1.,smoothstep(-.012,.029,gap));
   float hand=length((pl-vec2(.96,1.05))*vec2(1.,.42));
   float bottom=1.-smoothstep(.01,.32,pl.y+.28*diffuseColor.g);
   if(abs(oakP.z)<.019)diffuseColor.rgb*=amb*mix(.49,1.,smoothstep(.022,.081,hand));
   else diffuseColor.rgb*=mix(.64,.95,smoothstep(.019,.042,abs(oakP.z)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.45,.51),bottom);
   diffuseColor.rgb*=.7+.30*smoothstep(0.,.09,min(pl.x,1.08-pl.x));
  `)
 };
 // В модели 12 отдельных профилей с фаской (build/models.py).
 // Старые проектные UV наносили вертикальные швы и на диагональные подкосы.
 const panel=G3.door.geometry.clone(),p=panel.attributes.position,uv=panel.attributes.uv;
 for(let i=0;i<p.count;i++){
  const part=Math.floor(i*12/p.count),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const s=Math.sign(z),side=Math.abs(z);
  let u,v;
  if(part<6){
   u=(x-.091-part*.178)/.174+.5;v=(y-.01)/2.08
  }else if(part<10){
   u=(y-(part<8?.35:1.72))/.13+.5;v=(x-.04)/2.08+.09*(part-6)
  }else{
   u=((x-.54)*.813878-s*(y-1.03)*.581035)/.12+.5;
   v=((y-1.03)*.813878+s*(x-.54)*.581035)/2.08+.49
  }
  const slot=(part+(s<0?3:0))%6;
  uv.setXY(i,(slot+.019+.962*cl(u)+.08*(side-.02))/6,.005+cl(v)*.99)
 }
 uv.needsUpdate=true;
 // Воронёные накладки, оси петель, шайбы и шляпки болтов.
 const pieces=[];
 function metal(g,x,y,z,c){
  const geo=g.index?g.toNonIndexed():g;
  geo.translate(x,y,z);geo.deleteAttribute('uv');
  const p=geo.attributes.position,n=geo.attributes.normal,t=new Float32Array(p.count*3),rgb=new T.Color(c);
  for(let i=0;i<p.count;i++){
   const f=1-Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)));
   const k=.84+rand()*.29;
   t[3*i]=rgb.r*k+f*.48;t[3*i+1]=rgb.g*k+f*.45;t[3*i+2]=rgb.b*k+f*.41
  }
  geo.setAttribute('color',new T.BufferAttribute(t,3));pieces.push(geo)
 }
 const box=(x,y,z,w,h,d,c)=>metal(new T.BoxGeometry(w,h,d),x,y,z,c);
 const disc=(x,y,z,r,h,c,segments=12)=>metal(new T.CylinderGeometry(r*.9,r,h,segments).rotateX(Math.PI/2),x,y,z,c);
 const iron=0x494843,edge=0x928a7a,black=0x272924;
 for(const s of [-1,1]){
  for(const y of [.35,1.72]){
   if(s<0)box(.527,y,-.045,.97,.041,.006,iron);
   for(let i=0;i<6;i++){
    const x=.092+.178*i;
    disc(x,y,s*.049,.015,.003,black);disc(x,y,s*.053,.010,.006,edge,6);
    disc(x,y,s*.056,.0035,.001,iron,6)
   }
  }
  box(.96,1.05,s*.021,.064,.292,.008,iron);
  for(const y of [.92,1.18]){
   disc(.96,y,s*.026,.007,.004,edge);
   box(.96,y,s*.028,.009,.0014,.001,black)
  }
  for(const y of [.96,1.14])disc(.96,y,s*.029,.022,.009,black);
  disc(.96,.831,s*.022,.023,.009,iron);
  disc(.96,.831,s*.028,.016,.005,edge);
  box(.96,.831,s*.031,.003,.019,.0015,black)
 }
 for(const y of [.35,1.72]){
  box(.058,y,.047,.114,.068,.005,iron);
  for(let j=-1;j<=1;j++)metal(new T.CylinderGeometry(.011,.011,.043,10),.008,y+j*.045,.045,j?iron:edge)
 }
 const fittings=new T.Mesh(T.mergeGeometries(pieces),std({vertexColors:true,roughness:.51,metalness:.64,envMapIntensity:.54}));
 fittings.name='Door hardware';fittings.castShadow=fittings.receiveShadow=true;
 const pull=std({color:0x575550,metalness:.66,roughness:.44,envMapIntensity:.57});
 for(const door of DOORS){
  const [leaf,handle]=door.g.children;
  leaf.geometry=panel;leaf.material=wood;handle.material=pull;
  leaf.frustumCulled=handle.frustumCulled=true;
  door.g.add(fittings.clone())
 }
}
