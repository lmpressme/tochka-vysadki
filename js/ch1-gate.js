// «Тишина» · Пост над переходом. Местная ось +Z ведёт вверх от двора.
// Уровень решётчатого настила — 3,20 м, верх марша — Z=35.
function buildChapterGate(parent,coll){
 const X=-22,F=3.2,pi=Math.PI,H=pi/2,D=[-1,1],white=0xece9d9,ink=0x151d20,iron=0x384049,
  steel=0x839096,blue=0x155485,teal=0x37665f,pale=0xb3b3a0,coal=0x22292c,red=0x9c3825,
  ochre=0xe4ab47,wood=0x654633,rust=0x864932,brass=0xc18d47,sky=0x79b5ca;
 const child=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const root=child(parent,X,F,0);
 root.name='Школа · служебный пост';
 const props={gateKeyIn:[X+1.10,42.56,1.34],gateHold:[X+1.1,42.56,1.34],
  gateClamp:[X+1.54,42.56,1.08],gateHook:[X-.70,42.54,.52]};
 let seed=13133;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const material=(r,m=0)=>std({vertexColors:true,roughness:r,metalness:m,envMapIntensity:.55});
 const mat={p:material(.71),m:material(.38,.53),lit:new T.MeshBasicMaterial({vertexColors:true}),
  pane:std({color:0x8ba2ac,roughness:.22,metalness:.32,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})};
 for(const [k,name,mean,r] of [['wall','plaster',.58,.86],['stone','concrete',.15,.54],['wood','wood',.21,.64]]){
  const m=mat[k]=std({map:TX[name],normalMap:TX[name+'_n'],vertexColors:true,roughness:r,envMapIntensity:.31});
  m.normalScale.setScalar(k==='stone'?.21:.43);
  m.customProgramCacheKey=()=>'hotel-patina';
  m.onBeforeCompile=s=>{
   s.uniforms.level={value:mean};s.fragmentShader='uniform float level;\n'+s.fragmentShader.replace('#include <map_fragment>',
   '#ifdef USE_MAP\nvec3 tex=texture2D(map,vMapUv).rgb; diffuseColor.rgb*=clamp(.41+.59*dot(tex,vec3(.32,.54,.14))/level,.38,1.46);\n#endif')
  }
 }
 const {limewash,classroom}=ChapterFinish.pieces;
 // Два новых материала общие для всех проёмов и наружных стен.
 mat.class=std({vertexColors:true,map:classroom||null,roughness:.24,metalness:.11,envMapIntensity:.22});
 mat.lime=std({vertexColors:true,map:limewash||TX.plaster,normalMap:TX.plaster_n,roughness:.81,envMapIntensity:.28});
 mat.lime.normalScale.setScalar(.17);
 mat.lime.customProgramCacheKey=()=>'school-lime-1';
 mat.lime.onBeforeCompile=s=>{
  s.vertexShader='varying float schoolY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nschoolY=position.y;');
  s.fragmentShader='varying float schoolY;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 chalk=texture2D(map,vMapUv).rgb;
    float streak=texture2D(map,vMapUv*vec2(2.4,.39)+.37).g;
    float grime=1.-smoothstep(-2.23,-1.57,schoolY+streak*.55);
    float run=fract((.64-schoolY)/2.37);
    float drip=max(0.,.68-streak)*smoothstep(.0,.05,run)*(1.-smoothstep(.055,.31,run));
    vec3 paint=mix(vec3(dot(chalk,vec3(.28,.60,.12))),chalk,.42);
    diffuseColor.rgb*=clamp(1.82*paint+.22*streak,.22,1.48)*(1.-.61*drip);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.69,.59),grime);
    diffuseColor.rgb*=1.-.28*smoothstep(2.66,3.,schoolY);
   #endif`)
 };
 // Вывески запекаются в один атлас. У каждой свой размер букв.
 const labels=[['РАЙОННАЯ ШКОЛА',0x194351],['↑    МЕДПУНКТ     /     2 ЭТАЖ',0x18527d],['СЛУЖЕБНЫЙ   ПОСТ',0x85462e],
  ['ПРАЧЕЧНАЯ',0x285653],['ПЕРЕХОД    02',0x1b4c70],['С К О Б А',0x633e27],['СЕРВИСНАЯ ЩЕЛЬ',0x2a3032],['ШКОЛА',0x194351]];
 mat.text=std({map:canvas(1024,1024,c=>{
  c.textAlign='center';c.textBaseline='middle';
  labels.forEach(([str,color],id)=>{
   const y=id*128;c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(0,y,1024,128);
   c.strokeStyle='#e3d7b5';c.lineWidth=3;c.strokeRect(10,y+8,1004,112);
   c.font='bold 86px Arial,sans-serif';c.fillStyle='#fff3d6';c.fillText(str,512,y+68,930);
   for(let i=0;i<380;i++){c.fillStyle=i%3?'#26181439':'#f9f0d742';c.fillRect(rand()*1024,y+128*rand(),1+rand()**5*12,1+rand()*3)}
   for(const d of D)for(const k of D){c.fillStyle='#6c645a';c.beginPath();c.arc(512+d*482,y+64+k*37,6,0,2*pi);c.fill()}
  })
 }),roughness:.53,emissive:0x080704});
 const meshMap=canvas(256,256,c=>{
  c.fillStyle='#abbbb9';for(let i=0;i<256;i+=32){
   c.fillRect(i,0,7,256);c.fillRect(0,2*i,256,6)
  }
  c.fillStyle='#696f71';for(let i=0;i<256;i+=32)c.fillRect(i+7,0,3,256)
 });
 meshMap.wrapS=meshMap.wrapT=T.RepeatWrapping;meshMap.repeat.set(10,14);
 mat.grid=std({map:meshMap,alphaTest:.45,metalness:.49,roughness:.44,side:T.DoubleSide});
 const bins=new Map(),unit=new T.BoxGeometry(),pipe=new T.CylinderGeometry(.5,.5,1,14),ballG=new T.SphereGeometry(.5,12,8),
  plane=new T.PlaneGeometry(),ring=new T.TorusGeometry(.41,.09,8,24),vec=new T.Vector3(),scale=new T.Vector3(),
  rot=new T.Quaternion(),angle=new T.Euler(),world=new T.Matrix4(),normalMatrix=new T.Matrix3(),rgb=new T.Color();
 function geo(g,x,y,z,w,h,l,color,k='p',rx=0,ry=0,rz=0,id=-1){
  let b=bins.get(k);if(!b){b={p:[],n:[],c:[],t:[],i:[]};bins.set(k,b)}
  const base=b.p.length/3,{position,normal,uv}=g.attributes;
  world.compose(vec.set(x,y,z),rot.setFromEuler(angle.set(rx,ry,rz,'YXZ')),scale.set(w,h,l));normalMatrix.getNormalMatrix(world);rgb.set(color);
  for(let i=0;i<position.count;i++){
   vec.fromBufferAttribute(position,i).applyMatrix4(world);b.p.push(vec.x,vec.y,vec.z);
   const px=vec.x,py=vec.y,pz=vec.z;
   vec.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);b.n.push(vec.x,vec.y,vec.z);
   const shade=k==='class'?.72+.28*uv.getY(i):k==='stone'&&z<36&&y<-2.2&&h>.5?.39+.61*uv.getY(i):1;
   b.c.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
   let u=uv.getX(i),v=uv.getY(i);
   if(k==='lime'){
    u=(Math.abs(vec.x)>.7?pz:px)*.46+.35;v=(Math.abs(vec.y)>.7?pz:py)*.46+.18
   }else if(k==='class'){
    u=id[0]+u*(id[1]-id[0]);v=id[2]+v*(id[3]-id[2])
   }else if(id>=0)v=1-(id+.025+.95*(1-v))/8;
   if(k==='wall'||k==='stone'||k==='wood'){
    const f=i>>3,r=k==='wood'?1.4:.34;
    u*=Math.max(.15,f===0?l:w)*r;v*=Math.max(.15,f===1?l:h)*r
   }
   b.t.push(u,v)
  }
  if(g.index)for(const j of g.index.array)b.i.push(base+j);else for(let j=0;j<position.count;j++)b.i.push(base+j)
 }
 function flush(group=root){
  for(const [k,b] of bins){
   const g=new T.BufferGeometry();
   for(const [key,a,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.t,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
   g.setIndex(b.i);g.computeBoundingSphere();
   const mesh=new T.Mesh(g,mat[k]);
   mesh.receiveShadow=true;mesh.castShadow=!['lit','pane','text','grid','class'].includes(k);group.add(mesh)
  }
  bins.clear()
 }
 const box=(...a)=>geo(unit,...a),cyl=(...a)=>geo(pipe,...a),ball=(...a)=>geo(ballG,...a),
  sign=(id,x,y,z,w,h,yaw=pi)=>geo(plane,x,y,z,w,h,1,0xffffff,'text',0,yaw,0,id),
  wall=(x,z,w,d,h=7,b=0)=>coll(X+x,z,w,d,h,b);
 function tube(pts,r,color,k='m'){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal');
  geo(new T.TubeGeometry(curve,pts.length*3,r,7,false),0,0,0,1,1,1,color,k)
 }
 // Стекло в глубине проёма. Координаты рам от плоскости штукатурки,
 // положительный Z — в здание. У каждой пары створок свой фрагмент класса.
 const crops=[
  [[.04,.78,.02,.87],[.38,.98,.2,.97]],
  [[.98,.02,.38,.99]],
  [[.95,.34,.31,.97],[.87,.15,.23,.98]],
  [[.03,.96,.13,.72]],
  [[.08,.85,.3,.99],[.81,.24,.08,.81]],
  [[.96,.21,.02,.57]]
 ];
 function bank(cx,y,cz,w,yaw,id){
  const c=Math.cos(yaw),s=Math.sin(yaw),coat=id%3===0?0xe0ddca:id%3===1?0xc3c6b8:0xd2c4a8;
  const part=(a,b,t,width,h,depth,color,k='wood',tilt=0)=>
   box(cx+c*a+s*t,y+b,cz-s*a+c*t,width,h,depth,color,k,tilt,yaw);
  part(0,0,.222,w-.006,1.718,.024,0x1c292b,'p');
  const crop=crops[id%crops.length],sw=(w-.115)/crop.length;
  crop.forEach((rect,j)=>{
   const a=sw*(j-(crop.length-1)*.5),t=.191;
   const tint=[0xfff5e8,0xb4c7ca,0xd8d7bf,0xc9cdd3,0xf7f2db,0x9aaeb7][(id+j)%6];
   geo(plane,cx+c*a+s*t,y,cz-s*a+c*t,sw,1.593,1,classroom?tint:0x3e5054,'class',0,yaw+pi,0,rect)
  });
  for(const j of D){
   part(j*(w*.5-.044),0,.139,.078,1.716,.105,coat);
   part(0,j*.817,.14,w-.14,.078,.106,coat);
   part(j*(w*.5-.015),0,.049,.03,1.717,.079,0x8b8776,'lime')
  }
  const span=(w-.16)/4,bar=.321+(id%3)*.045;
  for(let k=-1;k<=1;k++){
   part(k*span,0,.177,k===0?.119:.076,1.573,.031,0x4e5149,'p');
   part(k*span,0,.122,k===0?.09:.052,1.592,.093,coat);
  }
  part(0,bar,.175,w-.135,.09,.032,0x4e5149,'p');
  part(0,bar,.12,w-.138,.063,.099,coat);
  // Форточка со старой петлёй, отгиб отлива и его нижняя тень.
  if(id%3!==1){
   const a=(id%2?1:-1)*span*1.5;
   part(a,.751,.071,span-.058,.041,.054,coat);
   part(a,bar+.063,.068,span-.058,.043,.055,coat);
   part(a,bar+.071,.025,.101,.027,.03,iron,'m')
  }
  part(0,-.886,.01,w+.205,.067,.303,0x77766b,'stone');
  part(0,-.844,.001,w+.178,.025,.36,0x91a3a2,'m',-.087);
  part(0,-.877,-.172,w+.19,.055,.019,0x586465,'m')
 }
 function schoolWing(d){
  const x=4.49*d,tone=0xc6bda9;
  // Сплошной объём сдвинут за стекло. Снаружи вокруг окон стоят откосы.
  box(x-.13*d,-.1,31.16,4.73,6.19,7.8,tone,'lime');
  const face=(y,h)=>box(x,y,27.13,4.99,h,.26,tone,'lime');
  const side=(y,h)=>box(d*6.855,y,31.16,.26,h,7.8,tone,'lime');
  for(const [a,b] of [[-3.195,-1.81],[-.09,.56],[2.28,2.995]]){
   face((a+b)*.5,b-a);side((a+b)*.5,b-a)
  }
  for(const y of [-.95,1.42]){
   for(const i of D)box(x+i*2.1325,y,27.13,.725,1.72,.26,tone,'lime');
   const id=(d<0?0:2)+(y<0?0:1);
   bank(x,y,27,3.54,0,id);
   for(const [a,b] of [[27.26,27.76],[30.72,31.62],[34.58,35.06]])
    box(d*6.855,y,(a+b)*.5,.26,1.72,b-a,tone,'lime');
   for(const j of [0,1])bank(d*6.985,y,29.24+j*3.86,2.96,-d*H,id+3*j+4)
  }
  // Цоколь потемнел от воды. Шов и металлический капельник по периметру.
  box(x,-2.69,26.97,4.99,1.01,.152,0x655f53,'stone');
  box(d*7.004,-2.69,31.04,.099,1.01,8.04,0x655f53,'stone');
  box(x,-2.174,26.937,5.03,.053,.143,0x777568,'m');
  box(d*7.019,-2.174,31.04,.136,.053,8.04,0x777568,'m');
  box(x,.11,26.945,5,.24,.19,teal,'lime');
  box(d*7.019,.11,31,.136,.24,8,teal,'lime');
  box(x,.24,26.933,5.025,.038,.212,0x627e76,'m');
  box(x,-3.007,26.881,4.995,.334,.031,0x3d4139,'stone');
  // Водосточная труба с воронкой, стяжками и коленом у земли.
  const px=d*6.64;
  cyl(px,-.063,26.755,.131,5.39,.131,0x78807b,'m');
  for(let j=0;j<6;j++){
   const y=-2.53+j*.982;
   cyl(px,y,26.755,.15,.052,.15,iron,'m');
   box(px,y,26.884,.068,.047,.223,iron,'m')
  }
  tube([[px,-2.72,26.755],[px,-2.84,26.724],[px,-2.99,26.51]],.066,0x7e8079);
  cyl(px,-2.99,26.51,.145,.096,.145,0x716657,'m',.98);
  cyl(px,-3.019,26.466,.114,.019,.114,ink,'p',.98);
  box(px,2.735,26.74,.243,.23,.201,0x555f5e,'m');
  box(px,2.88,26.739,.355,.108,.248,0x717a77,'m');
  box(x,2.956,26.729,5.148,.137,.178,0x63706d,'m');
  box(x,3.027,26.638,5.154,.03,.043,0xa2a59b,'m');
  for(let i=-2;i<=2;i++)box(x+.957*i,2.948,26.657,.043,.174,.071,iron,'m')
 }
 // Фасад и наружная лестница. Ширина прохода между перилами 4 м.
 for(const d of D){
  const x=4.49*d;
  wall(x,30.98,4.99,8.06);
  schoolWing(d);
  box(d*4.51,3.09,31.1,5.15,.24,8.59,0x4a5857,'stone');
  box(d*4.51,3.24,26.88,5.12,.16,.19,0x894b39,'m');
  // Лестничные поручни на стальных стойках.
  for(let j=0;j<=10;j++){
   const z=27+j*.8,y=j*.32-F;
   cyl(d*1.9,y+.51,z,.053,1.05,.053,steel,'m');cyl(d*1.9,y+.041,z,.115,.082,.115,iron,'m')
  }
  for(const y of [.42,1.02])cyl(d*1.90,-1.6+y,31,y<.5?.042:.078,8.73,y<.5?.042:.078,y<.5?steel:teal,'m',Math.atan2(8,3.2));
  box(2.025*d,-1.55,31,.09,.23,8.6,iron,'m',-Math.atan(.4))
 }
 for(let i=0;i<20;i++){
  const y=.16*i-F,z=27+i*.4;
  box(0,y-.09,z+.2,4,.18,.4,0x938c7b,'stone');
  box(0,y-.015,z+.019,3.98,.032,.057,iron,'m');
  for(const d of D)box(1.65*d,y-.026,z+.003,.343,.044,.064,ochre,'m')
 }
 // Вывески над маршем.
 // Короткий оцинкованный козырёк над вывеской, без опор на лестнице.
 box(0,2.782,27.404,4.24,.085,1.77,0x47645f,'m',-.107);
 box(0,2.662,26.531,4.268,.104,.069,0x394a46,'m');
 box(0,2.712,26.492,4.276,.022,.032,0x92a49b,'m');
 for(let j=-4;j<=4;j++)box(.49*j,2.837,27.41,.031,.049,1.728,0x636d63,'m',-.107);
 for(const d of D)box(d*1.972,2.627,27.43,.088,.104,1.754,iron,'m',-.107);
 box(0,2.02,27.66,4.13,1.04,.33,0x474946,'m');sign(0,0,2.07,27.483,3.66,.651);
 box(0,1.407,27.66,4.05,.19,.26,iron,'m');box(0,1.302,27.62,2.51,.062,.119,0xffe2af,'lit');
 box(0,2.54,35.06,4.21,.67,.32,iron,'m');sign(1,0,2.54,34.878,3.83,.489);


 // Металлический настил с открытым видом на двор и проход внизу.
 geo(plane,0,-.008,38.89,4.3,7.84,1,white,'grid',-H);
 box(0,-2.66,41.54,5.2,.17,13.12,0x77786b,'stone');
 for(const d of D){
  box(2.2*d,-1.31,41.5,.14,2.73,13,teal,'wall');
  box(1.94*d,-1.98,41.43,.07,.09,12.94,iron,'m');
  for(let k=0;k<13;k++)box(d*1.85,-2.56,35.5+k,.195,.017,.62,ochre);
  box(2.084*d,-.142,38.96,.146,.28,8.11,coal,'m');
  box(2.084*d,.082,38.96,.102,.177,8.11,blue,'m');
  for(const h of [.57,1.07])cyl(2.03*d,h,38.96,h>.6?.068:.034,8.05,h>.6?.068:.034,h>.6?blue:steel,'m',H);
  for(let j=0;j<=8;j++)box(2.03*d,.52,35+j,.052,1.04,.048,steel,'m');
  for(const z of [35.11,39.13,42.89]){
   box(2.12*d,1.45,z,.152,2.96,.172,iron,'m');
   box(2.12*d,.112,z,.205,.24,.24,0x1e3f48,'m');
   box(2.12*d,2.698,z,.27,.55,.24,blue,'m');
   box(2.12*d,2.04,z,.185,.247,.184,ochre);
   box(1.74*d,2.54,z,.095,1.012,.124,steel,'m',0,0,-d*.81)
  }
  wall(d*2.11,38.95,.19,8.02,3.3,F-.21);
  wall(d*4.51,45.94,4.99,6.12,7);
  box(4.52*d,.01,46.09,4.96,6.45,5.83,0xbfc2ae,'lime');
  box(4.52*d,-1.1825,43.045,4.96,4.065,.26,0xbfc2ae,'lime');
  box(4.52*d,2.9025,43.045,4.96,.665,.26,0xbfc2ae,'lime');
  for(const j of D)box(4.52*d+2.0175*j,1.71,43.045,.925,1.72,.26,0xbfc2ae,'lime');
  box(4.52*d,.383,42.865,4.96,.766,.124,teal,'lime');
  bank(4.52*d,1.71,42.915,3.11,0,d<0?4:0);
  box(d*2.11,1.33,45.95,.25,2.9,6.1,teal,'wall')
 }
 for(let j=0;j<12;j++){
  const z=35.25+j*.646;
  box(0,-.14,z,4.12,.164,.05,iron,'m');
  if(j%3===0){box(0,2.91,z,4.4,.18,.126,iron,'m');box(0,2.841,z,4.4,.048,.177,blue,'m')}
 }
 for(const x of [-2,-1,0,1,2])box(x,-.085,38.92,.055,.171,7.85,steel,'m');
 box(0,3.11,38.98,4.81,.16,8.76,0x93a7a1,'stone');
 for(const d of D){
  box(2.413*d,3.14,38.99,.13,.32,8.95,teal,'m');
  box(.81*d,2.826,38.97,.041,.052,8.29,steel,'m');
  for(const z of [36.9,40.48]){
   box(.81*d,2.79,z,.203,.115,1.37,iron,'m');
   cyl(.81*d,2.71,z,.068,1.22,.068,0xfce6b9,'lit',H)
  }
 }
 // Два нижних окна и ряд дверей за проходом. Сервисная площадка заканчивается у решётки.
 box(0,1.52,48.69,4.4,3.27,.27,0xced0b6,'wall');
 box(0,-1.6,48.82,4.4,3.24,.29,0x827b6c,'stone');wall(0,48.89,4.3,.18,6.4);
 // Низкая ограда технического двора. Над ней из галереи видна машина в воде.
 for(const d of D){
  box(6.91*d,-2.77,39,.17,.85,8.11,0x676859,'stone');
  wall(6.91*d,39,.17,8.1,1.2);
  for(let i=0;i<=8;i++)box(6.91*d,-2.06,35+i,.067,.74,.067,iron,'m');
  cyl(6.91*d,-1.70,39,.053,8.01,.053,teal,'m',H);
  for(const h of [-2.56,-2.32])cyl(4.62*d,h,39,.131,8.04,.131,steel,'m',H);
  for(const z of [35.7,38,40.3,42.6])box(4.62*d,-2.924,z,.38,.56,.31,iron,'m')
 }
 box(0,3.34,45.9,14.11,.28,6.57,0x7f8275,'stone');
 box(0,-.125,45.81,4.2,.24,6.43,0x968d7a,'stone');
 for(let i=0;i<6;i++)box(0,.011,43.48+i*.89,4,.02,.019,0x49463f);
 for(const d of D){
  box(d*1.97,1.21,46,.13,2.47,5.93,0xbeb594,'wall');
  box(d*1.906,.52,46,.103,1.06,5.93,0x386e6d,'wall');
  box(d*1.65,1.23,47,.116,2.4,3.4,0x868d7b,'wood');
  box(d*1.534,1.08,46.44,.099,2.19,1.05,0x5b3825,'wood')
 }
 box(0,2.34,45.9,3.12,.31,.12,iron,'m');sign(3,0,2.34,45.831,2.53,.273);
 box(0,1.115,46.04,3.26,2.21,.18,0xd3c6aa,'wall');
 box(0,1.51,45.881,2.26,1.24,.149,wood,'wood');
 box(0,1.51,45.798,2.08,1.083,.02,0xb79462,'lit');
 for(const d of D)box(.893*d,1.51,45.68,.037,1.049,.039,0x79563c,'wood');
 // Тень за матовым стеклом.
 ball(.075,1.069,45.746,.717,.388,.035,0x5c5144);
 ball(.069,1.465,45.731,.389,.596,.053,0x514230);ball(.081,1.425,45.685,.318,.397,.063,0x9e7451);
 for(const d of D)ball(.087+.067*d,1.469,45.64,.041,.026,.022,0x483b31);
 // Синий подъёмный затвор, направляющие, блок противовеса и смотровая щель.
 wall(0,42.825,4.18,.166,4,F-.21);
 for(const d of D){
  const x=d*1.875;
  box(x,1.31,42.784,.247,2.675,.272,iron,'m');
  box(x,1.33,42.613,.128,2.581,.074,blue,'m');
  for(let i=0;i<8;i++)cyl(x,.126+i*.331,42.567,.041,.03,.041,steel,'m',H);
  box(1.706*d,2.223,42.678,.112,.674,.116,rust,'m',0,0,-d*.61)
 }
 box(0,2.482,42.849,3.812,.484,.441,0x17435a,'m');
 box(0,2.464,42.607,3.417,.341,.07,coal,'m');sign(4,0,2.48,42.565,2.81,.302);
 box(0,2.202,42.794,3.576,.077,.209,steel,'m');
 for(const x of [-1.432,1.432])for(const d of D)cyl(x+.047*d,2.453,42.552,.036,.044,.036,brass,'m',H);
 box(0,.137,42.82,3.66,.264,.201,coal,'m');
 box(0,.708,42.818,3.66,.198,.176,blue,'m');
 for(let j=-8;j<=8;j++){
  const x=j*.191;
  if(x>-.996&&x<-.42)continue;
  box(x,.432,42.801,.031,.334,.046,steel,'m')
 }
 for(const y of [.294,.606])box(-.7,y,42.666,.836,.074,.195,ochre,'m');
 for(const d of D)box(-.7+.399*d,.448,42.665,.049,.313,.176,ochre,'m');
 sign(6,-.70,.711,42.714,1.016,.151);
 // Замок, скоба и направляющая. У ключа синий брелок.
 box(1.295,1.29,42.787,.916,1.048,.162,0x294659,'m');
 box(1.297,1.29,42.677,.83,.962,.078,0x466074,'m');
 for(const d of D)for(const l of D)cyl(1.30+d*.357,1.294+l*.397,42.62,.045,.054,.045,steel,'m',H);
 box(1.309,1.646,42.626,.667,.137,.023,0x24404e,'m');sign(5,1.309,1.646,42.605,.631,.117);
 cyl(1.10,1.34,42.603,.347,.093,.347,ink,'m',H);
 cyl(1.10,1.34,42.546,.288,.035,.288,brass,'m',H);
 cyl(1.10,1.34,42.518,.162,.036,.162,0x9d732b,'m',H);
 box(1.1,1.315,42.492,.024,.092,.025,ink);cyl(1.1,1.347,42.489,.048,.031,.048,ink,'m',H);
 box(1.493,1.02,42.59,.163,.172,.148,rust,'m');
 cyl(1.467,1.089,42.471,.088,.139,.088,steel,'m',H);
 for(let j=0;j<3;j++){
  cyl(-1.507,1.509-j*.168,42.58,.135,.093,.135,ink,'m',H);
  cyl(-1.507,1.509-j*.168,42.517,.086,.044,.086,[0x994839,0xd09b39,0x5c9074][j],'m',H)
 }
 box(-1.507,1.35,42.68,.369,.732,.134,iron,'m');
 box(0,.932,42.654,3.603,.085,.095,steel,'m');
 for(let i=-8;i<9;i++)box(.201*i,.134,42.706,.124,.116,.023,i%2?ochre:ink,'m',0,0,.47);
 flush();


 // Тележка с эмалированным чайником. Переднее колесо попало под затвор.
 const cart=child(root,-.678,0,42.984);
 for(const y of [.413,.779]){
  box(0,y,.412,.81,.054,1.102,0x8c9388,'m');
  for(const d of D){
   box(.392*d,y+.044,.413,.042,.086,1.09,steel,'m');
   box(0,y+.044,.418+.54*d,.79,.085,.034,steel,'m')
  }
 }
 for(const d of D)for(const z of [-.036,.853]){
  const x=.335*d;
  cyl(x,.579,z,.036,.629,.036,iron,'m');
  cyl(x,.32,z,.083,.148,.083,steel,'m');
  cyl(x,.155,z,.315,.079,.315,ink,'p',0,0,H);
  cyl(x,.155,z,.192,.094,.192,steel,'m',0,0,H);
  cyl(x,.155,z,.069,.107,.069,rust,'m',0,0,H)
 }
 tube([[-.341,.801,.858],[-.34,.999,1.007],[-.282,1.037,1.039],[.28,1.037,1.039],[.34,.999,1.007],[.341,.801,.858]],.021,iron);
 cyl(0,1.038,1.038,.057,.451,.057,wood,'p',0,0,H);
 // Видимое в щели наклонённое колесо и петля крюка.
 cyl(0,.433,-.137,.279,.079,.279,ink,'p',H);cyl(0,.433,-.191,.201,.061,.201,0x9a5e39,'m',H);
 cyl(0,.433,-.228,.08,.025,.08,steel,'m',H);
 for(let j=0;j<5;j++)cyl(.067*Math.sin(j*2*pi/5),.433+.067*Math.cos(j*2*pi/5),-.226,.024,.017,.024,coal,'m',H);
 tube([[.163,.417,-.132],[.177,.541,-.119],[.121,.571,-.062],[.093,.457,.074]],.025,ochre);
 box(-.16,.907,.448,.313,.207,.438,0xb7ac8d,'wall');
 const enamel=0xf6e6c3;
 ball(.139,.958,.263,.354,.309,.354,enamel);
 cyl(.139,.84,.263,.234,.036,.234,iron,'m');
 cyl(.139,1.073,.263,.244,.043,.244,iron,'m');
 ball(.139,1.10,.263,.254,.058,.254,teal,'m');cyl(.139,1.144,.263,.062,.047,.062,coal);
 tube([[.244,.943,.29],[.351,.979,.26],[.417,1.073,.253],[.455,1.109,.252]],.043,enamel);
 tube([[.014,.995,.261],[-.049,1.212,.26],[.07,1.277,.26],[.218,1.277,.26],[.314,1.201,.26],[.273,1.012,.26]],.017,iron);
 for(let j=0;j<6;j++)ball(.14+.044*Math.sin(j*pi/3),.947+.044*Math.cos(j*pi/3),.091,.039,.041,.015,red);
 ball(.14,.947,.092,.039,.039,.018,ochre);
 flush(cart);
 const shutter=child(root,0,.773,42.979);
 for(let j=-10;j<=10;j++){
  const x=.168*j;
  box(x,.741,0,.032,1.473,.051,blue,'m');
  for(const d of D)box(x,.753+d*.481,-.032,.057,.061,.018,steel,'m');
  for(let i=0;i<3;i++)box(x,.07+rand()*1.327,-.027,.029,.056*rand()+.01,.008,i%2?rust:steel,'m')
 }
 for(const y of [.02,.261,.765,1.234,1.47])box(0,y,0,3.516,.052,.071,blue,'m');
 for(const d of D)box(.89*d,.745,0,.079,2.18,.063,blue,'m',0,0,d*.87);
 flush(shutter);
 const key=child(root,1.1,1.34,42.487);
 cyl(0,0,-.064,.037,.17,.037,brass,'m',H);
 geo(ring,0,.069,-.138,.149,.159,.088,brass,'m');
 box(0,.159,-.15,.109,.117,.048,0x237dc7,'m');
 box(0,.167,-.178,.058,.032,.012,white);
 flush(key);
 const clamp=child(root,1.467,1.089,42.412);
 tube([[0,0,0],[.216,0,0],[.393,0,0],[.429,.057,.028],[.437,.091,.087]],.022,ochre);
 cyl(.175,0,0,.055,.212,.055,0xb55a2a,'p',0,0,H);flush(clamp);
 const hook=child(root,-.70,.45,42.563);
 tube([[-.27,.014,0],[-.161,0,0],[.004,0,.023],[.168,0,.197],[.225,.064,.271],[.199,.094,.289]],.014,steel);
 cyl(-.236,.009,0,.052,.179,.051,brass,'m',0,0,H);flush(hook);
 const pilot=child(root,-1.507,1.509,42.489);
 cyl(0,0,0,.077,.025,.077,white,'lit',H);flush(pilot);
 pilot.children[0].material=mat.lit.clone();
 // Конденсат на окне. За мутным стеклом сначала рука Зары с тканью, потом лицо.
 const haze=canvas(256,128,(c,w,h)=>{
  c.fillStyle='#a7b9b3';c.fillRect(0,0,w,h);
  for(let j=0;j<1500;j++){c.fillStyle=j%2?'#f8fbf535':'#2e484d19';c.fillRect(rand()*w,rand()*h,1,rand()**4*15+1)}
 });
 const mistMat=new T.MeshBasicMaterial({map:haze,transparent:true,opacity:.84,depthWrite:false});
 const wiped={value:0};
 mistMat.customProgramCacheKey=()=>'gate-mist';
 mistMat.onBeforeCompile=s=>{
  s.uniforms.wiped=wiped;
  s.fragmentShader='uniform float wiped;\n'+s.fragmentShader.replace('#include <map_fragment>',
  '#include <map_fragment>\nvec2 p=(vMapUv-vec2(.48,.48))*vec2(4.1,3.25);float d=length(p);diffuseColor.a*=1.-.84*(1.-smoothstep(.83,1.,d))*smoothstep(.0,.2,wiped-p.x*.35-.39);')
 };
 const mist=new T.Mesh(new T.PlaneGeometry(2.074,1.07),mistMat);
 mist.rotation.y=pi;mist.position.set(0,1.511,45.541);root.add(mist);
 const palm=child(root,0,1.3,45.578);
 ball(0,0,0,.17,.216,.047,0xc9936d);
 for(let j=0;j<4;j++)ball((j-1.5)*.041,.117+(.019-Math.abs(j-1.45)*.017),-.005,.036,.187,.034,0xd39f7d,'p',0,0,(1.5-j)*.116);
 ball(-.087,.015,-.002,.057,.143,.042,0xc89068,'p',0,0,.71);
 cyl(0,-.184,.007,.118,.237,.088,0xc08a67);
 ball(0,-.413,.016,.19,.45,.134,teal);
 flush(palm);
 const cloth=child(palm,.084,.107,-.02);
 for(let k=0;k<7;k++)box(.04*(k-3),-.021*Math.sin(k),.007*(k%2),.052,.256+.086*rand(),.012,k%2?white:0xebe4ce,'p',0,0,.12);
 flush(cloth);
 const smooth=t=>{const k=Math.min(1,Math.max(0,t));return k*k*(3-2*k)};
 let turned=0,pinned=0,wheel=0,lift=0,raised=false,palmT=-1,cartT=-1,prev='';
 function restore(s,cues=[]){
  const f=s.f||{};
  prev=s.scene;turned=+!!f.gateTry;pinned=+(f.gateHeld==='clamp');wheel=+!!f.gate;
  raised=!!(f.gateHeard||cues.includes('gateUp'));lift=+raised;
  palmT=f.gateHeard||cues.includes('zaraPalm')?3:-1;cartT=-1;
  update(s,0)
 }
 STORY.on('cue',name=>{
  if(name==='gateUp'||name==='gateFixed')raised=true;
  if(name==='zaraPalm')palmT=0;
  if(name==='cartHandle')cartT=0
 });
 function update(s,dt){
  const f=s.f||{};
  if(!f.gate){raised=false;lift=0;palmT=cartT=-1}
  if(f.gateHeard){raised=true;if(palmT<0)palmT=3}
  if(prev!==s.scene&&!f.gateTry)turned=pinned=wheel=0;
  prev=s.scene;
  const move=(k,on,speed)=>Math.max(0,Math.min(1,k+(on?1:-1)*dt*speed));
  turned=move(turned,f.gateTry,3.8);
  pinned=move(pinned,f.gateHeld==='clamp',3.3);
  wheel=move(wheel,f.gate,1.31);
  lift=move(lift,raised,.516);
  key.position.z=42.487-(f.gateHeld==='hand'&&!f.gate ? .046 : 0);
  key.visible=!!f.gateTry;key.rotation.z=pi*smooth(turned)+.034*Math.sin(turned*pi*8)*(1-turned);
  clamp.rotation.z=-1.06+3.68*smooth(pinned);
  hook.position.z=42.563-.26*Math.sin(pi*wheel);hook.rotation.y=.44*smooth(wheel);
  const dislodge=smooth(wheel);
  if(cartT>=0)cartT+=dt;
  cart.position.z=42.984+1.148*dislodge;
  cart.position.x=-.678-.43*dislodge;
  cart.rotation.y=-.29*dislodge;
  cart.rotation.z=.035*Math.sin(pi*wheel*4)*(1-dislodge)+(cartT>0?.032*Math.sin(2*pi*smooth(cartT/.89)):0);
  shutter.scale.y=1-.96*smooth(lift);
  shutter.position.y=.773+1.423*smooth(lift);
  shutter.visible=lift<1;
  pilot.position.y=f.gate?1.173:f.gateTry?1.341:1.509;
  pilot.children[0].material.color.setHex(f.gate?0x76f6ba:f.gateTry?0xffc352:0xff592d);
  if(palmT>=0)palmT+=dt;
  palm.visible=palmT>=0&&palmT<2.7;
  cloth.visible=palmT>.65;
  const wipe=smooth((palmT-.68)/1.11);wiped.value=wipe;
  palm.position.x=.381-.818*wipe;
  palm.position.y=.724+.703*smooth(palmT/.35)+.081*Math.sin(wipe*2*pi)-.69*smooth((palmT-1.96)/.64);
  palm.rotation.z=-.14-.35*wipe
 }
 update({f:{}},0);
 return {update,restore,props}
}

