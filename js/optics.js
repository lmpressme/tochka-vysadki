// Для сдвига оправы при поворотах оставляем запас по краю отдельной камеры.
// Центральный луч этой камеры и точка попадания всегда совпадают.
const SCOPE_MARGIN=1.14;
const OPTS={
 iron:{n:'IRON SIGHTS',t:'IRON',y:.082,z:-.205,f:.80},
 holo:{n:'HX-2 HOLO',t:'HOLO',y:.0845,z:-.158,f:.80},
 dot:{n:'R-LINE DOT',t:'DOT',y:.0805,z:-.148,f:.82},
 ring:{n:'PRISM 2×',t:'2×',y:.084,z:-.153,f:.84,zoom:2,radius:.0154,rear:.060},
 px:{n:'PX-25 2.5×',t:'2.5×',y:.084,z:-.154,f:.80,zoom:2.5,radius:.0162,rear:.070},
 long:{n:'RANGE 6×',t:'6×',y:.084,z:-.162,f:.72,zoom:6,radius:.0164,rear:.095}
};
const scopeRT=new T.WebGLRenderTarget(720,720,{type:T.HalfFloatType,samples:4,resolveDepthBuffer:false});
const scam=new T.PerspectiveCamera(14,1,.3,900);
let scopeOn=false;

// Один набор геометрии и материалов и для рук, и для выпавшей винтовки.
// Окуляр, резьба, переходные конусы и торец сделаны поверхностями вращения.
// Рабочая система координат для сборки в миллиметрах.
const scopeParts={};
function scopeHousing(id){
 if(scopeParts[id])return scopeParts[id].clone();
 const g=new T.Group(),o=OPTS[id],long=id==='long',px=id==='px';
 const Y=o.y*1000,back=o.rear*1000,r=o.radius*1000,front=long?-139:px?-66:-49;
 const lensR=long?21:px?18.4:16.4,pipe=long?13:px?15.3:14.25;
 const black=0x191b1d,oil=0x2b2d2e,alloy=0x393b3a,edge=0x656460,ink=0xc6c1ac;
 const parts=[[],[]],V=T.Vector2;
 function part(geo,x,y,z,col,mat=0){
  geo.translate(x,y,z);
  const c=new T.Color(col),rgb=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));parts[mat].push(geo)
 }
 function shell(profile,c,mat=0,n=64){
  const p=profile.map(([z,rr])=>new V(rr,z));
  part(new T.LatheGeometry(p,n).rotateX(Math.PI/2),0,Y,0,c,mat)
 }
 function band(z0,z1,rad,col,step=.25,mat=0){
  shell([[z0,rad-step],[z0+step,rad],[z1-step,rad],[z1,rad-step]],col,mat)
 }
 function box(x,y,z,w,h,d,c,a=0,mat=0){part(new T.BoxGeometry(w,h,d).rotateZ(a),x,y,z,c,mat)}
 function pin(x,y,z,rad,h,c,side=false,n=20){
  part(new T.CylinderGeometry(rad,rad,h,n).rotateZ(side?Math.PI/2:0),x,y,z,c)
 }
 // Короткая призма, призма с расширением и длиннофокусная труба с блендой.
 const bell=long?-113:front+11,neck=long?-53:px?-39:-31,tail=long?27:px?21:17;
 shell([[front,lensR+.3],[front+.8,lensR+1.15],[bell,lensR+1.15],[bell+3,lensR+.86],
        [neck-3,pipe+.4],[neck,pipe],[tail,pipe],[tail+5,pipe+.36],[back-35,r+.42],[back-5,r+.42]],oil);
 band(front-1,front+3.5,lensR+1.45,black,.42);
 band(front+4,front+4.9,lensR+1.24,edge,.18);
 band(neck-1,neck+1.7,pipe+.65,alloy);
 // Барабан фокуса и продольная накатка. Утопленная линза и тонкое кольцо окуляра.
 const sleeve=back-(long?36:px?30:19);
 band(sleeve-3,sleeve-.4,r+1.1,alloy,.36);
 band(sleeve,back-6,r+1.24,black,.44,1);
 for(let j=0,n=long?40:px?32:26;j<n;j++){
  const a=j*Math.PI*2/n,L=back-sleeve-9,rr=r+1.27;
  box(-Math.sin(a)*rr,Y+Math.cos(a)*rr,sleeve+1.5+L*.5,px?1.55:1.05,.6,L,0x262728,a,1)
 }
 band(back-6.1,back-5.4,r+.99,edge,.17);
 // Плоский матовый торец с двумя фасками и металлической внутренней проточкой.
 const face=(z0,z1,ra,rb,c)=>shell([[back+z0,r+ra],[back+z1,r+rb]],c,1,128);
 face(-5.6,-4.84,.45,1.27,oil);face(-4.84,-.13,1.27,1.27,black);
 face(-.13,.12,1.27,1.07,0x484843);
 face(.12,.12,1.07,.52,0x1e2021);
 face(.12,.12,.52,.38,0x0b0c0e);
 face(.12,.12,.38,.24,0x4a4743);
 face(.12,-.08,.24,-.04,0x151719);
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  box(-(r+.79)*Math.sin(a),Y+(r+.79)*Math.cos(a),back+.145,i?1.04:.41,.53,.045,i?0x0e0e0d:ink,a,1)
 }
 if(long){
  // Метки поворота кольца диоптрийной настройки.
  for(let i=-5;i<=5;i++)if(i){
   const a=i*.074;
   box(-(r+.8)*Math.sin(a),Y+(r+.8)*Math.cos(a),back+.148,.1,i%5?.21:.39,.04,i%5?0x5b5c57:0x969287,a,1)
  }
 }
 // Крепления с проточками зажимов, отдельные хомуты, шестигранные головки.
 const z1=long?-40:px?-31:-24,z2=long?17:px?12:10;
 const mid=(z1+z2)*.5,len=z2-z1+17;
 box(0,50,mid,27,6.5,len,black);
 box(0,54,mid,24,1.6,len-.65,alloy);
 for(const s of [-1,1])box(13*s,48,mid,3.2,6.5,len,oil);
 for(const z of [z1,z2]){
  const R=pipe+2.2;
  box(0,61,z,16,15,12,oil);
  for(const s of [-1,1]){
   box(s*8.6,61.7,z,3,16,12,alloy,s*-.18);
   pin(s*15,49.4,z,4.1,4.3,oil,true);pin(s*17.4,49.4,z,3.2,1.15,edge,true,6);
   pin(s*18.04,49.4,z,1.94,.3,0x0d0e0d,true,6);
   box(s*R,Y-1.8,z,6,2.8,10.9,oil);
   box(s*R,Y+1.4,z,6,2.3,10.9,alloy);
   for(const d of [-2.6,2.6]){
    pin(s*(R+.65),Y+2.6,z+d,1.92,.96,black);
    pin(s*(R+.65),Y+3.1,z+d,1.1,.18,edge,false,6)
   }
  }
  band(z-5.5,z+5.5,R,alloy,.65);
  for(const sign of [-1,1])band(z+sign*3.7-.22,z+sign*3.7+.22,R+.12,black,.08)
 }
 // Пара барабанов поправки, смещённые индексы и крышка батареи сбоку.
 const z=(z1+z2)/2;
 for(const side of [0,1,-1]){
  const h=pipe+(long?9:px?8:5.5)-(side===-1?2:0),rad=side===-1?10.6:long?10:px?9.5:8;
  const disk=(q,d,w,col,n=36)=>pin(side*q,Y+(side?0:q),z,w,d,col,!!side,n);
  disk(pipe,6,rad-.5,oil);
  disk(pipe+2.8,1.2,rad,alloy);
  disk((pipe+3+h)/2,h-pipe-2,rad-.85,black);
  disk(h-.2,2.9,rad,oil);disk(h+1.35,.41,rad-.45,edge);
  disk(h+1.72,.65,rad-1.13,black);
  if(side)box((h+2.12)*side,Y,z,.28,1.05,rad*1.13,alloy);
  else box(0,Y+h+2.12,z,rad*1.13,.28,1.05,alloy);
  for(let i=0;i<28;i++){
   const a=i*Math.PI/14,x=Math.sin(a)*rad,d=Math.cos(a)*rad;
   const b=new T.BoxGeometry(.71,2.4,.65).rotateY(a);
   if(side)b.rotateZ(-Math.PI/2);
   part(b,side?side*(h-.2):x,Y+(side?-x:h-.2),z+d,i%7?alloy:edge);
   if(long&&side!==-1){
    const tick=new T.BoxGeometry(i%7?.24:.44,i%7?1.75:3.47,.24).rotateY(a);
    if(side)tick.rotateZ(-Math.PI/2);
    part(tick,side?h-3.5:x*.916,Y+(side?-x*.916:h-3.5),z+d*.916,i%7?edge:ink)
   }
  }
 }
 for(let i=0;i<parts.length;i++){
  const geo=T.mergeGeometries(parts[i]);geo.scale(.001,.001,.001);
  for(const p of parts[i])p.dispose();
  const material=std({vertexColors:true,roughness:i?.76:.49,metalness:i?.26:.64});
  g.add(new T.Mesh(geo,material))
 }
 const glass=new T.Mesh(new T.CircleGeometry((lensR+.55)*.001,64),std({color:0x1b3b41,metalness:.82,roughness:.085}));
 glass.position.set(0,o.y,front*.001);glass.rotation.y=Math.PI;g.add(glass);
 scopeParts[id]=g;return g.clone()
}
function buildLongScope(id='long'){
 const g=scopeHousing(id),o=OPTS[id];
 const lens=new T.Mesh(new T.CircleGeometry(o.radius,64),std({color:0x203846,roughness:.11,metalness:.79}));
 lens.position.set(0,o.y,o.rear);g.add(lens);return g
}

// Оправа и край стекла движутся вместе с оружием. Координаты сетки заданы лучом
// камеры, поэтому дыхание, ходьба и инерция рук не сдвигают метку с точки попадания.
const OPTIC_VERTEX=`
 varying vec3 vP,vR,vU,vF;
 varying vec2 q;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vP=p.xyz;q=position.xy;
  vR=normalize(modelViewMatrix[0].xyz);
  vU=normalize(modelViewMatrix[1].xyz);
  vF=-normalize(modelViewMatrix[2].xyz);
  gl_Position=projectionMatrix*p;
 }`;
const SCOPE_FRAGMENT=`
 varying vec3 vP,vR,vU,vF;
 varying vec2 q;
 uniform float radius,axis,k,outdoor;
 uniform sampler2D t;
 uniform samplerCube coatSky;
 // Плавный сине-зелёный отблеск многослойного покрытия остаётся заметен сбоку.
 vec3 coating(vec2 u,float r){
  vec3 view=normalize(vP);
  vec3 normal=normalize(-vF+.26*(vR*u.x+vU*u.y));
  vec3 refl=reflect(view,normal)*mat3(viewMatrix);
  vec3 sky=min(textureCube(coatSky,refl).rgb,vec3(1.5));
  float facing=max(.0,dot(-view,normal));
  vec2 off=vec2(dot(vR,view),dot(vU,view));
  float rim=smoothstep(.68,1.,r);
  vec3 tint=mix(vec3(.009,.022,.022),vec3(.01,.032,.055),u.y*.5+.5);
  vec3 coat=mix(vec3(.064,.107,.140),vec3(.105,.064,.097),rim);
  vec3 c=tint*(.89-.62*rim)+coat*mix(sky,vec3(dot(sky,vec3(.26,.59,.15))),.34)*(.24+.6*rim+1.6*(1.-facing));
  float rr=length(u+.46*off);
  float h=dot(u,vec2(-.37,.94))-.52+dot(off,vec2(-.81,.5))+.11*r*r;
  float glint=exp(-h*h*24.)*(1.-smoothstep(-.2,.97,u.x));
  float edge=exp(-abs(r-.952)*105.)*smoothstep(-.45,.84,-u.x+u.y*.67);
  c+=vec3(.32,.55,.60)*(.22*glint+.28*edge+.047*exp(-abs(rr-.82)*69.));
  c+=vec3(.063,.022,.016)*smoothstep(.7,1.,-u.y);
  return c*mix(.24,1.,outdoor)*(1.-smoothstep(.965,1.015,r)*.76);
 }
 // Антиалиасинг ограничен одним пикселем текущего буфера, в том числе
 // при динамическом разрешении и при выборе режима «Быстро».
 float edgeAA(float d,float px){return 1.-smoothstep(-.6*px,.6*px,d);}
 void main(){
  vec2 u=q/radius;float r=length(u);
  vec3 glass=coating(u,r);
  if(k<=.001){gl_FragColor=vec4(glass,1.);return;}
  vec2 a=vP.xy/(max(-vP.z,.001)*axis);
  float px=max(.00001,abs(dFdx(a.x)));
  vec2 b=abs(a);
  float small=min(b.x,b.y),large=max(b.x,b.y),d=length(a);
  // Отдельный запас изображения за оправой исключает растяжение крайних пикселей.
  vec2 s=.5+a*(.5/${SCOPE_MARGIN})*(1.-.004*r*r*r*r);
  vec3 c=texture2D(t,s).rgb*vec3(.994,1.012,1.009);
  float shade=1.-.28*smoothstep(.76,.999,r)-.44*smoothstep(.932,1.,r);
  float eye=1.-smoothstep(.966,1.075,length(u+(a-u)*.64));
  eye*=1.-smoothstep(${SCOPE_MARGIN-.04},${SCOPE_MARGIN},large);
  c*=shade;
  float mark=0.,lit=0.;
  float stroke=max(.71*px,.00205);
  float dotR=max(1.74*px,.0051);
  #if defined(TELE)
   // Тонкое перекрестие с центральным просветом, риски двух длин, три пенька.
   float post=(a.y<0.||b.x>b.y)?smoothstep(.655,.69,large):0.;
   float line=mix(stroke,.0094,post);
   float gap=max(.021,px*4.7);
   float crossD=max(small-line,gap-large);
   float pitch=.079;
   float n=clamp(floor(large/pitch+.5),1.,8.);
   float len=mix(.019,.037,mod(n+1.,2.));
   float tick=max(abs(large-pitch*n)-stroke,small-len);
   mark=edgeAA(min(crossD,tick),px);
  #elif defined(PRISM)
   // Открытая снизу подкова с отдельной точкой, короткие боковые ориентиры.
   float arc=max(abs(d-.164)-max(.0068,px*.95),-.105-a.y);
   lit=edgeAA(arc,px);
   float bars=max(abs(b.x-.273)-.062,b.y-max(stroke,.004));
   float tick=max(b.x-max(stroke,.004),abs(a.y+.312)-.073);
   mark=edgeAA(min(tick,bars),px);
   dotR=max(dotR,.0083);
  #else
   // PX-25. Боковые указатели и короткая вертикальная шкала.
   float width=mix(stroke,.011,smoothstep(.35,.48,large));
   float sideD=max(b.y-width,.047-b.x);
   float baseD=max(b.x-width,.051+a.y);
   float n=clamp(floor(-a.y/.101+.5),1.,4.);
   float tick=max(abs(a.y+n*.101)-stroke,b.x-(.07-n*.009));
   mark=edgeAA(min(min(sideD,baseD),tick),px);
   dotR=max(dotR,.0065);
  #endif
  float center=edgeAA(d-dotR,px);
  float edge=edgeAA(d-dotR-.95*px,px);
  vec3 ink=vec3(.0024,.0028,.0031);
  vec3 led=vec3(1.52,.047,.012);
  vec3 readable=mix(vec3(.083),ink,smoothstep(.003,.034,dot(c,vec3(.24,.62,.14))));
  c=mix(c,readable,mark*.985);
  c=mix(c,ink,edge*.985);
  c=mix(c,led,max(center,lit));
  c=mix(glass,c+glass*(.016+.38*smoothstep(.918,1.,r)),eye*k);
  gl_FragColor=vec4(c,1.);
 }`;
function mountScopeMesh(id){
 const o=OPTS[id],group=scopeHousing(id);
 const lens=o.lens=new T.Mesh(new T.CircleGeometry(o.radius+.00002,128),
  new T.ShaderMaterial({uniforms:{
   k:{value:0},outdoor:{value:1},coatSky:{value:scene.background},
   t:{value:scopeRT.texture},radius:{value:o.radius},axis:{value:o.radius/Math.abs(o.z+o.rear)}
  },defines:id==='long'?{TELE:1}:id==='ring'?{PRISM:1}:{},vertexShader:OPTIC_VERTEX,fragmentShader:SCOPE_FRAGMENT}));
 lens.position.set(0,o.y,o.rear);group.add(lens);
 VMD.opt[id]=group;VMD.smg.add(group);
 if(id==='px')VMD.scope=lens
}
// Коллиматоры используют свои корпуса из исходной игры и отдельное стекло.
// Красная метка не складывается с белым светом неба и не даёт ореола от bloom.
function mountReflex(id){
 const dot=id==='dot',w=dot?.0276:.0344,h=dot?.0270:.0304;
 const g=VMD.opt[id],o=OPTS[id];
 const shader=`
 varying vec3 vP;varying vec2 q;
 uniform vec2 size;
 void main(){
  vec2 a=vP.xy/max(-vP.z,.001),b=abs(a);
  float px=max(.00001,abs(dFdx(a.x))),r=length(a);
  float radius=max(1.64*px,${dot?.00163:.00138});
  float d=r-radius;
  #ifdef HOLO
   float ring=abs(r-.020)-max(.68*px,.00056);
   float bars=max(abs(max(b.x,b.y)-.0232)-.0033,min(b.x,b.y)-max(.71*px,.00056));
   d=min(d,min(bars,ring));
  #endif
  float m=1.-smoothstep(-.6*px,.6*px,d);
  float rim=1.-smoothstep(.2*px,1.15*px,d);
  vec2 uv=q/size;
  float glare=.046+.036*uv.y+.10*pow(min(1.,dot(uv,uv)*.5),3.);
  vec3 tint=${dot?'vec3(.33,.20,.065)':'vec3(.11,.21,.24)'};
  vec3 col=mix(tint,vec3(.016,.004,.002),rim);
  gl_FragColor=vec4(mix(col,vec3(1.68,.037,.008),m),max(glare,max(m,rim*.53)));
 }`;
 const glass=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({
  transparent:true,depthWrite:false,defines:dot?{}:{HOLO:1},
  uniforms:{size:{value:new T.Vector2(w*.5,h*.5)}},
  vertexShader:OPTIC_VERTEX,fragmentShader:shader
 }));
 glass.position.set(0,o.y,dot?-.0225:-.022);g.add(glass)
}
// Формованные кнопки регулировки и крепёж на исходных моделях.
function reflexControls(g,dot){
 const parts=[];
 function add(geo,x,y,z,color){
  geo.translate(x,y,z);
  const c=new T.Color(color),rgb=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(geo)
 }
 function screw(x,y,z){
  add(new T.CylinderGeometry(1.6,1.6,.53,24).rotateX(Math.PI/2),x,y,z,0x121414);
  add(new T.CylinderGeometry(1.22,1.22,.55,20).rotateX(Math.PI/2),x,y,z+.04,0x444441);
  add(new T.CylinderGeometry(.74,.74,.58,6).rotateX(Math.PI/2),x,y,z+.07,0x111313)
 }
 for(const s of [-1,1]){
  if(dot){
   screw(10.2*s,60.2,20);
   for(let j=0;j<3;j++)add(new T.BoxGeometry(1.28,4,.54),s*(3.2+j*1.75),60.2,20,0x202224)
  }else{
   screw(16.5*s,60.8,30.18);
   add(new T.BoxGeometry(3.6,.5,.42),s*8.5,60.8,32.13,0x90918a)
  }
 }
 if(!dot)add(new T.BoxGeometry(.5,3.6,.42),8.5,60.8,32.13,0x90918a);
 const geo=T.mergeGeometries(parts);geo.scale(.001,.001,.001);
 for(const p of parts)p.dispose();
 g.add(new T.Mesh(geo,std({vertexColors:true,roughness:.73,metalness:.21})))
}
function buildSights(){
 const opt=VMD.opt={};
 for(const [key,prefab] of [['iron',G3.smg_iron],['holo',G3.opt_holo],['dot',G3.opt_dot]]){
  const g=opt[key]=new T.Group(),model=prefab.clone();
  model.position.set(0,0,0);g.add(model);VMD.smg.add(g);
  if(key!=='iron'){
   model.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material?.isMeshStandardMaterial)return;
    const m=mesh.material=mesh.material.clone();
    m.color.multiplyScalar(.60);m.roughness=1;m.metalness=.72
   });
   reflexControls(g,key==='dot');mountReflex(key)
  }
 }
 for(const id of ['px','long','ring'])mountScopeMesh(id);
 G3.opt_px=buildLongScope('px')
}

// Низкий матовый целик с открытой прорезью и одной светлой меткой на мушке.
function fitPistolSight(slide){
 const g=slide.geometry=slide.geometry.clone(),pos=g.attributes.position,old=g.index?.array,ids=[];
 for(let j=0;j<(old?.length||pos.count);j+=3){
  const a=old?old[j]:j,b=old?old[j+1]:j+1,c=old?old[j+2]:j+2;
  const y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
  if((z>.087||z<-.064)&&y>.02256)continue;
  ids.push(a,b,c)
 }
 g.setIndex(ids);
 const matte=std({color:0x1f2124,metalness:.16,roughness:.79}),ridge=std({color:0x35373a,roughness:.66,metalness:.24});
 const parts=[];
 function profile(path,depth,z,mat=matte){
  const geo=new T.ExtrudeGeometry(new T.Shape(path.map(([x,y])=>new T.Vector2(x,y))),{depth,bevelEnabled:true,bevelSize:.135,bevelThickness:.135,bevelSegments:2});
  geo.translate(0,0,z);geo.scale(.001,.001,.001);
  const b=new T.Mesh(geo,mat);slide.add(b);parts.push(b)
 }
 profile([[-11,21.9],[11,21.9],[11,24.3],[8.9,26.2],[3,26.2],[2.65,23.4],[-2.65,23.4],[-3,26.2],[-8.9,26.2],[-11,24.3]],10.4,89.5);
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const y=23.1+.78*i;
  profile([[s*3.6,y],[s*(9.7-i*.59),y],[s*(9.6-i*.59),y+.12],[s*3.6,y+.12]],.14,99.9,ridge)
 }
 profile([[-1.95,22],[1.95,22],[1.7,27.6],[-1.7,27.6]],6,-72);
 const dot=new T.Mesh(new T.CircleGeometry(.00106,20),new T.MeshBasicMaterial({color:0xf8efca}));
 dot.position.set(0,.0262,-.06577);slide.add(dot)
}
