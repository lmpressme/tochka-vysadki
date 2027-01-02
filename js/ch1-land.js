// Общий горизонт. Для коротких пеших сцен масштаб меньше, направления
// ущелий и вершин те же. Геометрия и материалы создаются один раз.
function buildChapterRange(parent,x,z,y,scale=.54){
 const group=new T.Group();
 group.name='Верхний Ключ · три хребта';group.position.set(x,y,z);group.scale.setScalar(scale);
 parent.add(group);
 if(buildChapterRange.model){group.add(buildChapterRange.model.clone());return group}
 const {sin,cos,PI,floor,abs,max,min}=Math,clamp=t=>min(1,max(0,t));
 let seed=727407;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const table=Float32Array.from({length:1024},()=>2*rand()-1);
 // Циклический шум по азимуту. Сдвиг нижних сечений искривляет рёбра гор.
 function noise(u,count,offset){
  const x=u*count,i=floor(x),a=x-i,t=a*a*(3-2*a),j=offset+((i%count+count)%count);
  return table[j&1023]*(1-t)+table[(offset+((i+1)%count+count)%count)&1023]*t
 }
 const p=[],uv=[],field=[],idx=[],seams=[];
 const foliage=canvas(256,256,c=>{
  // Четыре силуэта елей с просветами между ветвями для склонов.
  for(let i=0;i<4;i++){
   const x=i*64+32;
   c.fillStyle='#d9ded7';c.fillRect(x-1,12,2,244);
   for(let j=0;j<106;j++){
    const v=j/106,y=8+v*219,r=(2+v*(26-i))*(.47+.53*rand()),s=j%2?1:-1;
    const h=5+rand()*(10+6*v);
    c.fillStyle=rand()<.5?'#a7b39b':'#fbfff4';
    c.beginPath();c.moveTo(x-s,y-6);c.lineTo(x+s*r,y+h);
    c.lineTo(x+s*r*.47,y+h*.69);c.lineTo(x+s*r*.72,y+h+4);
    c.lineTo(x,y+7);c.fill()
   }
  }
 });
 for(let k=0;k<3;k++){
  const slices=[704,832,1136][k],rows=[14,12,10][k],shift=213*k,first=p.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=slices;i++){
   const t=j/rows,u=i/slices,a=u*2*PI,low=1-t;
   const q=u+low*(.009*noise(u,12,shift)+.004*sin(a*7+3*t+k));
   const peak=.39*noise(q,7,shift+18)+.23*noise(q,17,shift+37)+.115*noise(q,37,shift+85)
    +.067*noise(q,83,shift+139)+.035*noise(q,181,shift+244)+.013*noise(q,397,shift+511);
   const gully=abs(noise(q+.002*sin(t*6+a*8),27,shift+181));
   const crack=abs(noise(q-.0014*cos(t*4+a*9),89,shift+317));
   const channel=(1-clamp(gully*4))*.69+(1-clamp(4*crack))*.31;
   const crest=[65,119,183][k]+peak*[94,128,151][k];
   const r=[249,362,473][k]+t*(131+13*k)+noise(u,9,shift+173)*26+
    (channel*19-9*gully)*sin(t*PI)+noise(q,124,shift+543)*3.1;
   const h=-73+(crest+73)*(.69*t+.31*t*t)-channel*(6+12*sin(t*PI))+.91*sin(53*t+34*a);
   const wood=clamp((110-h+noise(q,36,shift+622)*42+noise(u,143,shift+54)*19)/36-k*.38-channel*.82);
   p.push(r*sin(a),h,r*cos(a));
   uv.push(u*(60+20*k),h/34);field.push(k,wood,channel);
   if(!i)seams.push(first+j*(slices+1),first+j*(slices+1)+slices);
   if(j&&i){
    const b=first+(j-1)*(slices+1)+i-1,d=b+1;
    idx.push(b,b+slices+1,d,d,b+slices+1,d+slices+1)
   }
  }
  // Небольшие хвойные куртины по изолиниям склона.
  if(k<2)for(let j=4;j<=rows;j++)for(let i=0;i<slices;i++){
   const off=(first+j*(slices+1)+i)*3;
   if(rand()>field[off+1]*(k?.29:.66))continue;
   const a=2*PI*i/slices,h=5+rand()*7.4,w=h*(.16+.11*rand()),s=rand()*3-1.5;
   const tx=cos(a),tz=-sin(a),left=floor(rand()*4)*.25;
   const b=p.length/3,tint=.53+.6*rand();
   for(const [l,v] of [[-1,0],[1,0],[-1,1],[1,1]]){
    p.push(p[off]+tx*(s+w*l)-sin(a)*.65,p[off+1]+v*h-2.82,p[off+2]+tz*(s+w*l)-cos(a)*.65);
    uv.push(left+.125+.119*l,v);field.push(k,-1,tint)
   }
   idx.push(b,b+2,b+1,b+1,b+2,b+3)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('ridge',new T.Float32BufferAttribute(field,3));
 g.setIndex(idx);g.computeVertexNormals();
 // Обе стороны шва получают одинаковую нормаль, а UV продолжается до края.
 const norm=g.attributes.normal.array;
 for(let i=0;i<seams.length;i+=2)for(let j=0;j<3;j++){
  const a=3*seams[i]+j,b=3*seams[i+1]+j;
  norm[a]=norm[b]=(norm[a]+norm[b])*.5
 }
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{stone:{value:TX.concrete},fir:{value:foliage},haze:{value:new T.Color(0xa8b8bc)}},
  vertexShader:`attribute vec3 ridge;
   varying vec3 gc,ec;varying vec2 tc;varying float mist;
   void main(){
    vec4 pt=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*pt;
    ec=ridge; tc=uv;
    float level=position.y;
    vec3 n=normalize(normal);
    float light=dot(n,normalize(vec3(-.68,.48,-.74)));
    float forest=clamp(ridge.y-.37*(1.-smoothstep(.24,.57,n.y)),0.,1.);
    float cool=clamp(.5+.49*light,0.,1.);
    vec3 rock=mix(vec3(.048,.067,.076),vec3(.29,.297,.267),cool*cool);
    vec3 trees=mix(vec3(.011,.028,.027),vec3(.088,.132,.089),cool*cool);
    gc=mix(rock,trees,forest)*(1.-ridge.z*.46);
    float frost=smoothstep(149.,214.,level+25.*n.y+17.*ridge.z);
    gc=mix(gc,vec3(.56,.63,.65)*(.76+.32*light),frost*.91);
    if(ridge.y<0.)gc=vec3(.019,.043,.035)*ridge.z;
    float d=length(pt.xyz)/length(modelMatrix[0].xyz);
    float cloud=.13*(1.-smoothstep(6.,107.,level))+.056*sin(position.z*.038+level*.059);
    mist=clamp(.07+ridge.x*.095+.61*smoothstep(64.,727.,d)+cloud,.11,.89);
   }`,
  fragmentShader:`uniform sampler2D stone,fir;
   uniform vec3 haze;
   varying vec3 gc,ec;varying vec2 tc;varying float mist;
   void main(){
    vec3 col=gc;
    if(ec.y<0.){
     vec4 tree=texture2D(fir,tc);
     if(tree.a<.37)discard;
     col*=.64+.47*tree.r;
    }else{
     vec2 q=tc;
     float crag=texture2D(stone,q*vec2(.85,1.34)).r-.16;
     float flake=texture2D(stone,q*vec2(4.8,2.4)+crag*.33).g-.16;
     col*=clamp(1.+crag*1.68+flake*1.57,.56,1.52);
    }
    gl_FragColor=vec4(mix(col,haze,mist),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const model=buildChapterRange.model=new T.Mesh(g,m);
 model.name='Скальные осыпи и ельники';group.add(model);
 return group
}
// Одна система координат для спуска, посёлка и кабины. Трасса отрисована за последней путевой точкой.
function chLand(world,A,solid){
 const {sin,cos,PI,abs,hypot}=Math,C=x=>new T.Color(x);
 let seed=3301;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 world.background=C(0xa6b6bb);world.fog=new T.FogExp2(0xa6b6bb,.00382);
 const key=new T.DirectionalLight(0xffebca,1.84);key.castShadow=true;key.shadow.mapSize.set(1536,1536);
 key.shadow.normalBias=.028;key.shadow.bias=-.00034;Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:145});
 world.add(key,key.target,new T.HemisphereLight(0xd9edff,0x8d8273,1.99));
 const sky=new T.Mesh(new T.SphereGeometry(850,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;
 float h(vec2 p){return fract(sin(dot(p,vec2(49.12,136.7)))*23759.37);}
 float n(vec2 q){vec2 p=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(h(p),h(p+vec2(1,0)),u.x),mix(h(p+vec2(0,1)),h(p+1.),u.x),u.y);}
 void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec2 q=d.xz/(y+.095)*1.3;
 float f=.50*n(q)+.27*n(q*2.3)+.15*n(q*5.4)+.08*n(q*11.);
 float a=max(0.,dot(d,normalize(vec3(-.65,.23,-.77))));
 vec3 c=mix(vec3(.41,.49,.52),mix(vec3(.12,.21,.28),vec3(.72,.79,.88),f),smoothstep(.0,.36,y));
 c+=vec3(1.,.69,.35)*(.48*pow(a,9.)+.65*pow(a,130.))*(.24+f);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 sky.renderOrder=-20;world.add(sky);
 const material=(color,map,o={})=>new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide,...(map?{map:TX[map],normalMap:TX[map+'_n'],normalScale:new T.Vector2(.55,.55)}:{}),...o});
 const mesh=(g,m)=>{let q=new T.Mesh(g,m);world.add(q);q.receiveShadow=true;return q};
 function surface(p,uv,idx,mat,colors){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();return mesh(g,mat)
 }
 const mountain=buildChapterRange(world,63,-215,-32,1);
 // Сохранить последовательность генератора рельефа и расстановки деревьев.
 for(let i=0;i<3*7*193;i++)rand();
 const dRoad=(x,n)=>{
  let dd=1e8;for(let i=0;i<A.road.length;i+=6){const a=A.road[i];let d=(a[0]-x)**2+(a[1]-n)**2;if(d<dd)dd=d}return Math.sqrt(dd)
 };
 const p=[],uv=[],ii=[],colors=[],nx=358,ny=300;
 function distanceToHouse(x,n){
  let v=Infinity;
  for(const b of A.buildings)v=Math.min(v,Math.max(abs(b[0]-x)-b[2]*.5,abs(b[1]-n)-b[3]*.5));
  return v
 }
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=i*2-218,n=j*2-56,d=dRoad(x,n),h=A.y(x,n),k=j*(nx+1)+i;
  // Запас в одну ячейку (2 м), чтобы и между вершинами на первых
  // 2,5 м от стен шум не менял заданный в A.y уровень двора.
  const relief=n>380||x>212||n>340&&x>100&&x<190?0:A.smooth((distanceToHouse(x,n)-4.5)/3.5);
  p.push(x,h+A.smooth((d-5)/12)*(sin(x*.71)*cos(n*.32)*.27+rand()*.16)*relief,-n);
  uv.push(x/7,n/7);
  const t=.44+.13*cos(.13*n)+.21*sin(.048*x+.23*cos(n))+.14*sin(.42*x)*sin(.112*n);
  colors.push(...C(0x625647).lerp(C(0xb5b790),t).lerp(C(0xa49586),A.smooth((10-d)/5)).toArray());
  if(i*j)ii.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 surface(p,uv,ii,material(0xffffff,'grass',{vertexColors:true}),colors);
 const details=[],batches=new Map(),boxG=new T.BoxGeometry(),boulder=new T.DodecahedronGeometry(1,0),o=new T.Object3D();
 const add=(g,m,x,y,n,w,h,d,yaw=0,color=0xffffff,rz=0,rx=0)=>{
  if(!batches.has(m))batches.set(m,new Map());const b=batches.get(m);const k=Math.floor(x/58)+Math.floor(n/58)*100;
  if(!b.has(g))b.set(g,new Map());const chunk=b.get(g);if(!chunk.has(k))chunk.set(k,[]);
  o.position.set(x,y,-n);o.scale.set(w,h,d);o.rotation.set(rx,yaw,rz,'YXZ');o.updateMatrix();chunk.get(k).push([o.matrix.clone(),C(color)])
 };
 const metal=material(0x949d9d,'gmetal',{metalness:.34,roughness:.53}),stone=material(0xa49c92,'concrete'),wood=material(0x76654c,'wood'),matte=material(0xffffff);
 const bar=(m,x,y,n,w,h,d,Y=0,c=0xffffff)=>add(boxG,m,x,y,n,w,h,d,Y,c);
 const beam=(m,a,b,w,h,c)=>{const [x,y,n]=a,dx=b[0]-x,dy=b[1]-y,dn=b[2]-n;add(boxG,m,x+dx/2,y+dy/2,n+dn/2,w,h,hypot(dx,dy,dn),-Math.atan2(dx,dn),c,0,Math.atan2(dy,hypot(dx,dn)))};
 function strip(arr,step,lo,hi,H,mat,rx,ry){
  const pts=[],uv=[],id=[],L=arr.at(-1)[2];
  for(let i=0;i<=Math.ceil(L/step);i++){
   const s=Math.min(i*step,L),[x,n]=A.along(arr,s),a=A.along(arr,s-.5),b=A.along(arr,s+.5),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
   for(const u of [lo,hi]){pts.push(x+cos(ang)*u,H(s,u),-n+sin(ang)*u);uv.push((u-lo)/rx,s/ry)}
   const k=i*2;if(i)id.push(k-2,k-1,k,k,k-1,k+1)
  }
  return surface(pts,uv,id,mat)
 }
 const river=material(0x576f6d,'concrete',{roughness:.25,metalness:.17});
 for(const [stream,w] of [[A.river,7.5],[A.branch,4.7]]){
  strip(stream,1,-w,w,()=>-51.35,river,12,4);
  for(let i=0;i<450;i++){const [x,n]=A.along(stream,rand()*stream.at(-1)[2]),s=.12+rand()*.8;
   add(boulder,stone,x+(rand()-.5)*w*2,-51.51,n,s,.17+s*.65,s*.74,rand()*6,0x847e72)}
 }
 const asphalt=(()=>{
  const el=document.createElement('canvas');el.width=el.height=768;const g=el.getContext('2d'),im=g.createImageData(768,768);
  for(let i=0;i<im.data.length;i+=4){const x=i/4%768,y=i/3072|0,u=x/768;
   const grit=(rand()+rand()+rand()-1.5)*24;
   const v=66+grit+sin(.082*x+.32*sin(.056*y))*2+cos(.041*y)*2+12*abs(2*u-1)**7-10*(.5+.5*sin(.033*x-.2))**4;
   im.data.set([v-1,v+1,v+2,255],i)}
  g.putImageData(im,0,0);for(let i=0;i<14;i++){let x=rand()*768,y=rand()*768;g.strokeStyle='#211c1a55';g.lineWidth=.45+rand()*1.5;g.beginPath();g.moveTo(x,y);for(let j=0;j<12;j++){x+=rand()*15-4;y+=rand()*16-6;g.lineTo(x,y)}g.stroke()}
  for(const x of [21,379,735])for(let y=0;y<768;y++){if(x===379&&y>282||rand()<.11)continue;g.fillStyle='rgba(210,210,190,'+(.23+rand()*.41)+')';g.fillRect(x+rand()*3,y,10-rand()*3,1)}
  const a=new T.CanvasTexture(el);a.wrapS=a.wrapT=T.RepeatWrapping;a.colorSpace=T.SRGBColorSpace;a.anisotropy=8;return a
 })();
 const road=material(0xffffff,null,{map:asphalt,normalMap:TX.concrete_n,normalScale:new T.Vector2(.12,.12),roughness:.46});
 strip(A.road,.8,-4.68,4.68,s=>A.elev(s)+.082,material(0x9b8a74,'dirt'),4,4);
 strip(A.road,.7,-3.56,3.56,s=>A.elev(s)+.116,road,7.12,7.12);
 // Широкий карман для съезда к складу, с плавным сужением за фургоном.
 const bay=material(0x87817a,'dirt',{roughness:.64});
 const kerb=[105,112,130,150,165],verts=[],tex=[],index=[];
 for(const [i,x] of kerb.entries()){
  const n=A.turnout(x)-[.52,1.86,1.83,1.33,.38][i];
  verts.push(x,-47.935,-n,x,-47.935,-358);
  tex.push(x/4,n/4,x/4,358/4);
  const k=i*2;
  if(i)index.push(k-2,k,k-1,k-1,k,k+1)
 }
 surface(verts,tex,index,bay);
 // Подъездная площадка перед воротами склада совпадает с объездом на радаре.
 const apron=material(0x99958d,'dirt');
 surface([111,-47.979,-356,118,-47.979,-351.15,129,-47.979,-351.15,139,-47.979,-356],
   [0,0,1.75,1.21,4.5,1.21,7,0],[0,1,2,0,2,3],apron);
 const at=(s,u=0,h=0)=>{let [x,n,y]=A.at(s),a=A.at(s-.4),b=A.at(s+.4),q=Math.atan2(b[0]-a[0],b[1]-a[1]);return [x+cos(q)*u,y+.116+h,n-sin(q)*u,-q]};
 bar(stone,0,-48.5,297,29,1.14,9.45);for(let x of [-9,9])bar(stone,x,-50.27,297,1.65,4,8.4);
 for(const j of [-1,1]){
  for(let x=-14;x<=14;x+=2)bar(metal,x,-47.35,297+j*4.15,.081,1.06,.09);
  for(let h of [.46,.96])bar(metal,0,-47.88+h,297+j*4.15,28,.075,.096);
 }
 for(let s=16;s<A.finish-69;s+=4){
  if(abs(s-A.bridge)<15)continue;
  const j=s<134?1:s<365?-1:s<449?1:s<605?-1:1;
  if(s%20===0){const [x,y,n,Y]=at(s,-4*j);bar(matte,x,y+.35,n,.129,.84,.11,Y,0xd4d1bf);bar(matte,x,y+.62,n,.131,.15,.115,Y,0x2a3033)}
  if(s>510&&s<596||s>680||s<28)continue;
  let [x,y,n,Y]=at(s,3.96*j);
  bar(metal,x,y+.27,n,.108,.88,.135,Y);
  beam(metal,at(s,3.96*j,.56),at(s+4,3.96*j,.56),.09,.215,0xcacaca);
  bar(matte,x,y+.728,n,.073,.096,.044,Y,0xe69b52)
 }
 let prev;
 for(let s=12;s<A.bridge+64;s+=33){
  if(abs(s-A.bridge)<18)continue;const [x,y,n,Y]=at(s,6.65);
  bar(wood,x,y+2.68,n,.24,8.4,.24,Y);bar(metal,x,y+6.41,n,2.32,.102,.12,Y);
  const wires=[-.91,.91].map(l=>[x+cos(Y)*l,y+6.55,n+sin(Y)*l]);
  if(prev)wires.forEach((v,k)=>{let a=prev[k];for(let i=1;i<=8;i++){let b=v.map((q,j)=>A.interp(prev[k][j],q,i/8)-(j===1?sin(i*PI/8)*.78:0));beam(matte,a,b,.032,.032,0x292a29);a=b}});
  prev=wires
 }
 const [sx,sy,sn,syaw]=at(151,4.45),sg=document.createElement('canvas');sg.width=1024;sg.height=260;
 const g=sg.getContext('2d');g.fillStyle='#1b4666';g.fillRect(0,0,1024,260);g.strokeStyle=g.fillStyle='#ecece4';g.lineWidth=10;g.strokeRect(12,12,1000,236);g.font='bold 86px Arial';g.textAlign='center';g.fillText('ВЕРХНИЙ КЛЮЧ',512,122);g.font='63px Arial';g.fillText('2 км',512,206);
 for(let i=0;i<3200;i++){g.fillStyle=rand()>.5?'#80633b28':'#ffffff20';g.fillRect(rand()*1024,rand()*260,rand()*6,rand()*3)}
 const tx=new T.CanvasTexture(sg);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 const plaque=mesh(new T.PlaneGeometry(3.69,.94),new T.MeshBasicMaterial({map:tx}));plaque.position.set(sx,sy+2.07,-sn);plaque.rotation.y=syaw-.17;
 for(const v of [-1,1])bar(metal,sx+v*cos(syaw-.17),sy+1,sn+v*sin(syaw-.17),.093,2.6,.09);
 bar(metal,sx-sin(syaw-.17)*.056,sy+2.07,sn+cos(syaw-.17)*.056,3.74,.977,.087,syaw-.17);

 // Выезд из двора виден в зеркалах. За поворотом асфальт уходит под дальний склон.
 bar(stone,-36.55,-.028,-10,7.5,.24,62,0,0x686965);
 for(let sign of [-1,1]){
  bar(stone,-36.6+sign*5,1.8,15,1.1,3.6,1.08);
  bar(stone,-36.6+sign*16,1.35,15,21,2.7,.32);
 }
 for(let [x,n,w,d,h] of A.buildings.slice(0,4)){
  bar(stone,x,h/2,n,w,h,d);bar(metal,x,h+.14,n,w+.7,.28,d+.7,0,0x944633);
  for(let u=-w/2+1.4;u<w/2;u+=2.45)bar(matte,x+u,h*.55,n+d/2,1.23,1.32,.06,0,0x253540)
 }
 // Гравийные ответвления до закрытых участков и места будущих подъездов.
 for(const [j,line] of A.trails.entries()){
  for(let i=1;i<Math.min(3,line.length);i++){
   const [x,n]=line[i-1],[u,v]=line[i],len=hypot(x-u,n-v);
   const a=[[x,n,0],[u,v,len]];strip(a,.55,-1.73,1.73,s=>A.y(...A.along(a,s))+.07,material(0xa89e8d,'dirt'),3,3)
  }
  if(j<2){const [x,n]=line[1],a=j?.75:-.1;
   for(const i of [-1,1])bar(wood,x+i*2*cos(a),-47.42,n+i*2*sin(a),.154,1.36,.15,a);
   bar(matte,x,-47.18,n,4.72,.17,.109,a,0xe8d4ae);
   for(let i=-4;i<=4;i++)bar(matte,x+i*.52*cos(a),-47.18,n+i*.52*sin(a),.26,.175,.119,a,0xa03924);
   for(let i=0;i<22;i++){let h=.42+rand()*1.39;add(boulder,stone,x+rand()*12-6,-48,n+(j?-4:4)+rand()*3,h*1.2,h*.62,h,rand()*4,0x847d6c,rand())}
  }
 }
 // Небольшой пешеходный мост на старых каменных опорах.
 const bridgeX=127;
 for(let i=0;i<80;i++){
  const n=380+(i+.5)*.25;
  bar(wood,bridgeX,-47.991,n,3.59+.029*sin(i*7),.14,.243,.0012*sin(i*5),i%5?0xc4b9ac:0xaba494);
  for(const x of [125.62,128.38])bar(metal,x,-47.914,n,.035,.016,.035,0,0x484644)
 }
 for(const side of [-1,1]){
  const x=bridgeX+1.72*side;
  bar(metal,x-.33*side,-48.2,390,.23,.36,20);
  solid(x,390,-48.13,.14,20,1.33);
  for(const y of [-47.51,-47.21,-46.87])bar(wood,x,y,390,.13,.095,20);
  for(let i=0;i<=10;i++){
   const n=380+i*2;
   bar(wood,x,-47.45,n,.149,1.34,.154);bar(metal,x,-46.774,n,.16,.056,.165);
   if(i===2||i===5||i===8)bar(stone,x-.34*side,-50.96,n,.61,5.28,.79);
   if(i<10)beam(wood,[x,-47.86,n],[x,-47.23,n+2],.067,.087,0xa99983);
  }
 }
 // Каждую кромку ведём по своей высоте, чтобы на поворотах земля не резала тропу.
 const climb=A.trail,climbLength=climb.at(-1)[2],gravel=material(0x958571,'dirt');
 strip(climb,.48,-1.75,1.75,(s,u)=>{
  const [x,n]=A.along(climb,s),a=A.along(climb,s-.5),b=A.along(climb,s+.5);
  const t=Math.atan2(b[0]-a[0],b[1]-a[1]);
  return A.y(x+cos(t)*u,n-sin(t)*u)+.09
 },gravel,3.5,3.5);
 for(let i=3;i<climbLength-1;i+=1.19){
  for(const side of [-1,1]){
   const [x,n]=A.along(climb,i),[u,v]=A.along(climb,i+1),ang=Math.atan2(u-x,v-n);
   const d=side*(1.86+.55*sin(i)*sin(i*.39)),a=x+d*cos(ang),b=n-d*sin(ang),r=.18+.17*sin(i*8.72);
   add(boulder,stone,a,A.y(a,b)-r*.11,b,r*1.45,r*.7,r*.96,ang+i,0x8c887c,.14)
  }
 }
 // Скальный пояс за крайними елями. Его форма и коллизии строятся вместе.
 const rim=(x,n,t)=>{
  if(dRoad(x,n)<9.5)return;
  const y=A.y(x,n),r=3.25+.61*cos(t),h=3.95+1.1*sin(t*2.1);
  add(boulder,stone,x,y-.6,n,r,h,r*1.2,t,0x878882,.23*sin(t),.17*cos(t));
  solid(x,n,y-2.6,4.25,4.1,h+1.77)
 };
 for(let x=25;x<224;x+=3.6){rim(x,532+sin(x),x);rim(x,278+sin(x*.58),x*.83)}
 for(let n=278;n<=533;n+=3.65){rim(26+cos(n),n,n);if(n<332||n>381)rim(220+sin(n),n,n*1.28)}
 // Старая дорога от пекарни огибает здания перед западным въездом.
 for(let x=220;x<=451;x+=3.6){
  const shoulder=A.smooth((x-221)/68);
  rim(x,332-28*shoulder+sin(x*.4),x*.8);
  rim(x,381+50*shoulder+cos(x*.28),x*.4)
 }
 for(let n=304;n<433;n+=3.6)rim(452+cos(n),n,n*.45);
 // Въезды с дороги остаются свободны во время проезда машины.
 // Закрытая сетчатая створка совпадает с объёмом, в который упирается игрок.
 const lattice=canvas(128,128,(ctx,w,h)=>{
  ctx.strokeStyle='#b9bcb5';ctx.lineWidth=5;ctx.beginPath();
  for(let i=-1;i<2;i++){
   ctx.moveTo(i*w,0);ctx.lineTo(i*w+w,h);ctx.moveTo(i*w,h);ctx.lineTo(i*w+w,0)
  }
  ctx.stroke()
 });
 lattice.wrapS=lattice.wrapT=T.RepeatWrapping;lattice.repeat.set(16,9);
 const meshM=material(0x667065,null,{map:lattice,alphaTest:.18});
 const gates=[];
 for(const [x,n] of [[26,296.8]]){
  const h=-47.91;
  for(const side of [-1,1]){
   const z=n+side*4.98;
   bar(stone,x,h+1,z,.39,3.68,.42);
   bar(metal,x,h+2.87,z,.47,.12,.49);
   bar(metal,x,h+2.45,z,.43,.18,.44,0,0xf6b14f);
   for(let k=0;k<4;k++){
    const b=z+side*(1.3+2.6*k),f=A.y(x,b);
    bar(stone,x,f+.71,b,.27,4.28,2.65);bar(metal,x,f+2.84,b,.33,.085,2.64);
    solid(x,b,f-1.43,.27,2.65,4.28)
   }
   // Скользящие створки уходят за ограду по сторонам шоссе.
   const leaf=new T.Group();leaf.position.set(x,h,-n);world.add(leaf);
   const panel=new T.Mesh(new T.PlaneGeometry(4.92,2.52),meshM);
   panel.position.y=1.34;panel.rotation.y=PI/2;leaf.add(panel);
   const frame=(y,z,w,l,m)=>{
    const piece=new T.Mesh(boxG,m);piece.scale.set(.094,w,l);piece.position.set(0,y,z);piece.castShadow=true;leaf.add(piece)
   };
   for(const z of [-2.42,0,2.42])frame(1.33,z,2.62,.08,metal);
   for(const y of [.1,1.1,2.58])frame(y,0,.086,4.9,metal);
   gates.push({leaf,side,x,n,post:solid(x,n+side*2.45,h,.12,4.9,2.65)})
  }
 }
 const sight=(x,n)=>n<=320&&n>=136&&x>-129+.82*(n-136)&&x<-34+.55*(n-136)||
   n>=162&&n<385&&x>34+.36*(n-162)&&x<103+.28*(n-162);
 const trees=window.chTrees;
 const clear=(x,n)=>x>=287&&n>302&&n<434||x>177&&x<221&&n>337&&n<383||x>80&&x<94&&n>353&&n<357||x>25&&x<52&&n>301&&n<321||distanceToHouse(x,n)<3;
 for(let k=0;k<3200;k++){
  const x=rand()*561-207,n=rand()*508-25;
  if(clear(x,n)||x>96&&x<181&&n>328&&n<391||sight(x,n)||x< -21&&x> -56&&n<24)continue;
  let d=dRoad(x,n);if(d<6.8)continue;
  const y=A.y(x,n);if(y< -50.35)continue;
  let s=.55+rand()*1.14;if(n>408||x< -159||x>192)s*=1.4;
  const yaw=rand()*6;
  if(trees){
   let leaf=rand()<.16&&d<32,scale=s*(leaf?1:.83);
   if(n>380&&climb.some(p=>hypot(p[0]-x,p[1]-n)<4.6))continue;
   if(n>396&&x>25&&x<222||x>218&&n>300&&n<420)solid(x,n,y-.57,.32*s,.32*s,5*s);
   add(leaf?trees.bu:trees.ge[d>65?2:d>24?1:0],leaf?trees.mLeaf:trees.mPine,x,y-.48,n,scale,s,scale,yaw,leaf?(rand()>.53?0x85863e:0x9c652c):C(0x586f5d).lerp(C(0x94a476),rand()));
   const tint=yaw<2?0xe2d6c6:yaw<3.6?0xdfdfdb:0xfffefd;
   add(leaf?trees.tr2:trees.trunk,trees.mTr,x,y-.38,n,s,s,s,yaw,tint)
  }
 }
 // Опушка за домами боевой карты. Проёмы вдоль дороги остаются свободными.
 if(trees)for(let k=0;k<329;k++){
  const x=288+rand()*175,n=298+rand()*140;
  if(x>298&&x<438&&n>321&&n<411||dRoad(x,n)<9)continue;
  const y=A.y(x,n),s=.72+rand()*1.19,yaw=rand()*6.28;
  add(trees.ge[1],trees.mPine,x,y-.46,n,s*.78,s,s*.78,yaw,C(0x586f5d).lerp(C(0x94a476),rand()));
  add(trees.trunk,trees.mTr,x,y-.38,n,s,s,s,yaw,0xe2d6c6);
  solid(x,n,y-.57,.32*s,.32*s,5*s)
 }
 // Обочина с тёмным камнем и мелкой осенней порослью.
 for(let i=0;i<1810;i++){
  const s=rand()*(A.finish+130),side=rand()>.5?1:-1,u=side*(4.92+rand()*15),[x,_,n]=at(s,u);
  if(clear(x,n)||s>A.finish-28&&s<A.finish+51)continue;
  let r=.09+rand()**3*Math.min(abs(u)*.22,2.15),y=A.y(x,n);if(y< -50)continue;
  if(i%3===0&&trees)add(trees.bu,trees.mLeaf,x,y-r*.56,n,.18*r,.165*r,.18*r,rand()*6,i%2?0x756f3e:0x555835);
  else add(boulder,stone,x,y-r*.23,n,r*1.25,r*.61,r*.81,rand()*6,rand()>.4?0x9f998a:0x6e746b,rand()*.62)
 }
 for(const [m,b] of batches)for(const [g,chunks] of b)for(const L of chunks.values()){
  const v=new T.InstancedMesh(g,m,L.length);
  L.forEach(([p,c],i)=>{v.setMatrixAt(i,p);v.setColorAt(i,c)});
  v.castShadow=m!==trees?.mPine&&m!==trees?.mLeaf;v.receiveShadow=true;v.computeBoundingSphere();details.push([v,m===trees?.mPine?270:g===boulder?74:m===trees?.mLeaf?117:165]);world.add(v)
 }
 // Низкие неоднородные полосы между строениями. Закреплены на улице,
 // поэтому дальняя часть просматривается через дверь и оконные проёмы.
 const mistMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{flow:{value:0},cloud:{value:NZ}},
  vertexShader:`varying vec2 field;varying vec3 coord;varying float alpha;
   void main(){
    vec3 c=instanceMatrix[3].xyz;
    vec2 w=c.xz-cameraPosition.xz;
    float dist=length(w);
    vec2 side=vec2(-w.y,w.x)/max(.01,dist);
    vec2 local=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    coord=c+vec3(side.x*local.x,local.y,side.y*local.x);
    field=position.xy*2.;
    alpha=.078*smoothstep(4.,13.,dist)*(1.-smoothstep(48.,86.,dist));
    gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
   }`,
  fragmentShader:`uniform float flow;uniform sampler2D cloud;
   varying vec2 field;varying vec3 coord;varying float alpha;
   void main(){
    vec2 p=vec2(coord.x+.68*coord.z,coord.y);
    float f=texture2D(cloud,p*vec2(.037,.124)+vec2(flow,.09)).g;
    float soft=max(0.,1.-dot(field,field));
    gl_FragColor=vec4(.465,.554,.596,alpha*soft*soft*(.48+f));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const pools=[];
 for(let i=0;i<18;i++){
  const x=51+i*10.6,n=359+sin(i*3.79)*6;
  pools.push([x,A.y(x,n),-n]);
 }
 for(const [x,n] of [[34,296],[43,313],[59,310],[72,325],[97,344],[122,370],[158,347],[185,373],[201,350]]){
  pools.push([x,A.y(x,n),-n])
 }
 for(const [x,z] of [[166,-500],[157,-510],[171,-515],[1193,-978],[1206,-976],[1219,-962],[1180,-968],[1196,-951],[1214,-951]])pools.push([x,0,z]);
 for(const [x,n] of A.ascent.slice(2,-1))pools.push([x+5*sin(n),A.y(x,n),-n]);
 const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),mistMat,pools.length);
 pools.forEach(([x,h,z],i)=>{
  const b=new T.Matrix4().makeScale(27+8*sin(i*1.17),5.1+1.2*cos(i*2.13),1);
  b.setPosition(x,h+.63+.51*sin(i),z);mist.setMatrixAt(i,b)
 });
 mist.name='Уличная дымка';mist.frustumCulled=false;mist.renderOrder=-1;world.add(mist);
 const rainGeo=new T.BufferGeometry(),points=new Float32Array(560*6);
 for(let i=0;i<points.length;i+=6){points[i]=rand()*27-13.5;points[i+1]=rand()*12-5;points[i+2]=rand()*27-13.5}
 const position=new T.BufferAttribute(points,3);rainGeo.setAttribute('position',position);
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd4edfc,transparent:true,opacity:.22,depthWrite:false}));rain.frustumCulled=false;world.add(rain);
 return (camera,dt,inCab,focus,manual=false)=>{
  const p=camera.position;sky.position.copy(p);key.target.position.copy(p);key.position.set(p.x-28,p.y+42,p.z-39);world.fog.density=(p.x<520&&p.z>-268?.00415:.00595)-focus*.00185;
  for(const g of gates){
   const open=inCab?A.smooth((57-hypot(p.x-g.x,p.z+g.n))/32):0;
   g.leaf.position.z=-g.n-g.side*(2.46+5.12*open);
   g.post.disabled=open>0
  }
  mistMat.uniforms.flow.value+=Math.min(.06,dt)*.005;
  mountain.visible=p.x<520;
  // У подножья ближайшего хребта нет коллизий. За пределами старой
  // панорамы держим этот дальний план за посёлком и двором.
  if(mountain.visible){
   const dx=p.x-63,dz=p.z+215,dist=hypot(dx,dz);
   const follow=dist<=160?0:((dist-160)**2/(dist-160+58))/dist;
   mountain.position.set(63+dx*follow,-32,-215+dz*follow)
  }
  for(const [batch,range] of details){
   const b=batch.boundingSphere;
   batch.visible=p.distanceToSquared(b.center)<(b.radius+range)**2
  }
  const underRoof=!inCab&&p.x<230&&A.buildings.some(([x,n,w,d,h,,id])=>
   n>200&&Math.abs(x-p.x)<(id==='home'?7:w*.5)&&Math.abs(n+p.z)<d*.5&&p.y<h-48);
  rain.visible=p.x<1170&&!underRoof;rain.position.copy(p);
  for(let i=0;i<points.length;i+=6){
   if((points[i+1]-=dt*10)<-5)points[i+1]+=12;
   points[i+3]=points[i]+.018;points[i+4]=points[i+1]-.19;points[i+5]=points[i+2]+.009;
   if((manual||inCab)&&Math.abs(points[i])<2.7&&Math.abs(points[i+2])<2.7)points[i+3]=points[i],points[i+4]=points[i+1],points[i+5]=points[i+2]
  }
  position.needsUpdate=true
 }
}

