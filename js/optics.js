// Оптика с отдельной камерой внутри линзы. На брошенном оружии стекло отражает небо.
function scopeHousing(long){
 const pieces=[],group=new T.Group(),o=OPTS[long?'long':'ring'],Y=1000*o.y;
 const dark=0x191b1d,ring=0x303236,steel=0x515051;
 const part=(geo,x,y,z,color)=>{
  geo.translate(x,y,z);
  const g=geo.index?geo.toNonIndexed():geo,c=new T.Color(color),t=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<t.length;i+=3)c.toArray(t,i);
  g.setAttribute('color',new T.BufferAttribute(t,3));pieces.push(g)
 };
 const box=(x,y,z,a,b,d,m)=>part(new T.BoxGeometry(a,b,d),x,y,z,m);
 const cyl=(x,y,z,r,d,m,side=false)=>part(new T.CylinderGeometry(r,r,d,28).rotateZ(side?Math.PI*.5:0),x,y,z,m);
 const tube=(z,l,a,b,m)=>part(new T.CylinderGeometry(b,a,l,56,1,true).rotateX(Math.PI/2),0,Y,z,m);
 const lip=(z,r,w,m)=>part(new T.TorusGeometry(r,w,6,60),0,Y,z,m);
 const rear=1000*o.rear,front=long?-132:-53,r=1000*o.radius,F=long?20:18.5;
 // Объектив, диоптрийное кольцо и резиновый наглазник
 const body=long?12:14.5;
 if(long)tube(-76,64,F,body,ring);
 tube(long?-120:-42,long?24:22,F,F,ring);
 tube(long?-47:-30,long?6:8,body,body,steel);
 tube(long?-12:0,long?70:56,body,body,dark);
 tube(long?28:30,long?12:8,body,r+1.7,ring);
 tube((rear+(long?34:34))/2,rear-(long?34:34),r+1.7,r+1.7,ring);
 for(let i=0;i<7;i++)lip(rear-6-i*1.45,r+1.8,.5,i===6?steel:dark);
 lip(front,F-.45,1.3,dark);lip(rear,r+.9,1.1,dark);lip(rear+.6,r,.4,steel);
 for(let j=0;j<52;j++){
  const a=(2*Math.PI*j)/52;
  part(new T.BoxGeometry(1.55,.92,long?21:9).rotateZ(a),-(r+1.7)*Math.sin(a),Y+(r+1.7)*Math.cos(a),rear-(long?28:21),j%4?dark:steel)
 }
 box(0,51,-9,34,7,98,ring);
 for(const z of [-36,14]){
  box(0,61,z,21,18,10,dark);tube(z,11,body+2,body+2,ring);
  lip(z-5,body+1,.9,steel);lip(z+5,body+1,.9,steel);
  for(const j of [-1,1]){
   box(j*(body+1),Y,z,6,5,11,ring);cyl(j*(body+1),Y+2.8,z,2.3,1.8,steel);
   cyl(j*17,50,z,4,5,dark,true)
  }
 }
 // Барабаны с накаткой, делениями и белым индексом настройки
 for(const side of [false,true]){
  for(const [h,rad,d,c]of [[16,9.5,10,ring],[18.5,9.8,1,steel],[21.5,10.3,5,dark],[24,8.8,1,steel],[24.8,6.6,1,dark]]){
   cyl(side?h:0,side?Y:Y+h,-11,rad,d,c,side)
  }
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,x=Math.sin(a)*10.3,z=Math.cos(a)*10.3-11;
   const g=new T.BoxGeometry(.88,i%4?2.4:4.6,1).rotateY(a);
   if(side)g.rotateZ(-Math.PI/2);
   part(g,side?21.5:x,side?Y-x:Y+21.5,z,i%4?ring:0xa2937e)
  }
 }
 const merged=T.mergeGeometries(pieces);merged.scale(.001,.001,.001);
 for(const g of pieces)g.dispose();
 group.add(new T.Mesh(merged,std({vertexColors:true,metalness:.59,roughness:.49})));
 const glass=new T.Mesh(new T.CircleGeometry(F*.001,52),std({color:0x213b43,envMap:ENV,roughness:.07,metalness:.75}));
 glass.position.set(0,o.y,front*.001);glass.rotation.y=Math.PI;group.add(glass);
 return group
}
function buildLongScope(){
 const g=scopeHousing(true),o=OPTS.long;
 const lens=new T.Mesh(new T.CircleGeometry(o.radius,56),std({color:0x1a313d,envMap:ENV,roughness:.11,metalness:.76}));
 lens.position.set(0,o.y,o.rear);g.add(lens);return g
}
function mountScopeMesh(id){
 const o=OPTS[id],g=scopeHousing(id==='long');
 const shader=RETF+`
 uniform sampler2D t;uniform float lensRadius,axis;
 void main(){
  vec2 u=q/lensRadius,b=abs(u);float r=length(u);
  vec2 offset=ang()/axis-u;
  float eye=1.-smoothstep(.82,1.04,length(u-offset*1.18));
  vec2 s=.5+u*.5*(1.-.022*r*r);
  vec3 c=texture2D(t,s).rgb*vec3(.99,1.02,1.025);
  c.r=texture2D(t,s+.00135*r*u).r;
  c*=eye*(1.-.44*smoothstep(.66,1.,r));
  float a=min(b.x,b.y),v=max(b.x,b.y);
  #ifdef TELE
   float L=ln(a,.0037)*step(.012,v);
   L=max(L,ln(a,.017)*smoothstep(.54,.55,v)*step(u.y,.03));
   for(int i=1;i<=8;i++){
    float f=float(i), size=mix(.017,.041,mod(f+1.,2.));
    L=max(L,ln(v-.076*f,.0036)*step(a,size));
    L=max(L,ln(length(vec2(a,v-.076*f)),.008));
    L=max(L,ln(u.y+.076*f,.0026)*step(b.x,.028*f)*step(4.,f));
   }
   c=mix(c,vec3(.003),clamp(L,0.,.98));
   c+=vec3(1.1,.048,.02)*ln(r,.005);
  #else
   float ring=ln(r-.224,.0075)*smoothstep(.026,.046,a);
   float ticks=ln(a,.006)*step(.18,v)*step(v,.31);
   float chevron=ln(u.y+.92*b.x,.011)*(1.-smoothstep(.056,.067,b.x));
   c=mix(c,vec3(.003),.85*ln(u.x,.005)*step(u.y,-.108));
   c+=vec3(1.16,.132,.021)*(ring+ticks+chevron);
  #endif
  vec3 reflection=vec3(.018,.033,.045)*(.8+.5*u.y+.16*u.x);
  gl_FragColor=vec4(mix(reflection,c,k),1.);
 }`;
 const mat=new T.ShaderMaterial({uniforms:{k:{value:0},t:{value:scopeRT.texture},lensRadius:{value:o.radius},axis:{value:1000*o.radius/Math.abs(o.z+o.rear)}},defines:id==='long'?{TELE:1}:{},vertexShader:RETV,fragmentShader:shader});
 const lens=new T.Mesh(new T.CircleGeometry(o.radius+.0001,64),mat);
 lens.position.set(0,o.y,o.rear);o.lens=lens;g.add(lens);
 VMD.smg.add(g);VMD.opt[id]=g
}

// Отражение на внешнем стекле следует повороту оружия. Кромка линзы затемнена,
// отражённый свет ослабевает при совмещении зрачка с оптической осью.
function coatScope(o){
 const m=o.lens.material;
 m.uniforms.coatSky={value:scene.background};m.uniforms.outdoor={value:1};
 m.fragmentShader=m.fragmentShader.replace('void main(){',`
 uniform samplerCube coatSky;
 uniform float outdoor;
 vec3 lensReturn(vec2 uv) {
  vec3 viewRay=normalize(vP),normal=normalize(-vF+.31*(vR*uv.x+vU*uv.y));
  vec3 refl=reflect(viewRay,normal)*mat3(viewMatrix);
  float r=length(uv),facing=max(.01,dot(-viewRay,normal));
  float edge=smoothstep(.59,1.,r);
  vec3 tint=mix(vec3(.012,.028,.031),vec3(.017,.04,.068),uv.y*.5+.5);
  vec3 skyCol=textureCube(coatSky,refl).rgb;
  vec2 off=vec2(dot(vR,viewRay),dot(vU,viewRay));
  float rr=length(uv+.55*off);
  // Смещённое кольцо внутреннего отражения и полоска света на просветляющем покрытии.
  float inner=exp(-pow(abs(rr-.784)*48.,2.))*.10;
  float horizon=dot(uv,vec2(-.33,.94))-.48+dot(off,vec2(-.81,.5))+.15*r*r;
  float gleam=exp(-horizon*horizon*21.)*(1.-smoothstep(.15,.96,uv.x));
  float rim=exp(-abs(r-.943)*86.)*smoothstep(-.62,.75,-uv.x+uv.y*.63);
  vec3 coat=mix(vec3(.055,.103,.135),vec3(.122,.06,.091),r);
  vec3 c=tint*(.69-edge*.51)+coat*mix(min(skyCol,vec3(1.65)),vec3(dot(skyCol,vec3(.23,.6,.17))),.37)*(.23+edge*.68+1.4*(1.-facing));
  c+=vec3(.37,.59,.66)*(gleam*.29+rim*.44+inner*.34);
  c+=vec3(.19,.088,.042)*smoothstep(.68,1.0,-uv.y)*.34;
  return c*mix(.31,1.,outdoor)*(1.-smoothstep(.962,1.02,r)*.85);
 }
 void main(){`).replace(/gl_FragColor=vec4\(mix\((reflection|dk),c,k\),1\.\);/,
 'vec3 coating=lensReturn(u);gl_FragColor=vec4(mix(coating,c+coating*.058,k),1.);');
 m.needsUpdate=true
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
