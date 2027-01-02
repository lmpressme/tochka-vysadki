// «Высота». Начало координат у середины холла. +Z указывает на главный вход.
// Вся гостиница — единое пространство, предметы и двери меняются вместе с решениями.
function buildHotel(scene,solid){
 const X=1200,N=1000,H=Math.PI*.5,pi=Math.PI,D=[-1,1],group=new T.Group(),api=TISHINA_HOTEL;
 group.name='Высота · вестибюль';group.position.set(X,0,-N);group.visible=false;scene.add(group);
 const bounds=[X-12.92,X+12.92,N-9.8,N+9.92];
 const floor=(x,z)=>{x-=X;z+=N;
  if(x< -13||x> -7||z< -10||z>3)return 0;
  if(z<=-5)return 3.2;
  if(x> -9.6)return 0;
  return 3.2-Math.floor((z+5)*2.5)*.16
 };
 const at=(x,z,h=1.3)=>[X+x,z-N,h],pair=(x,z,yaw)=>D.map(i=>[X+x+i*.53,z-N,yaw]);
 api.points={entry:{
  kitchen:pair(-9.76,6.7,-1.08),market:pair(9.76,6.7,1.08),
  side:pair(9.76,-1.5,1.99),roof:pair(-9.78,-7,-2.10)},
  upstairs:pair(-10.8,-5.66,-2.6),lobby:pair(0,1.8,0),
  desk:pair(0,-2.25,0),pantry:pair(8.9,-6.53,-.45),exit:pair(0,7.8,pi)};
 const covers={kitchen:at(-7.83,6.35,1.37),market:at(7.83,6.35,1.37),side:at(7.83,-1.12,1.37),roof:at(-8.26,-6.66,1.37)};
 const prop=(id,dict)=>Object.assign(STORY.place[id].props,dict);
 prop('S05.hide',{cover:covers.kitchen,upstairs:at(-11.25,2.74,1.05)});
 for(const id of ['S05.after','S05.pantry','S06','S06.list','S07','S07.desk'])prop(id,{gateKey:at(.96,3.32,.075)});
 prop('S05.after',{pantry:at(8.8,-5.05,1.4)});
 prop('S05.pantry',{handset:at(10.45,-8.95,1.37)});
 prop('S06',{ledger:at(-1.48,-3.52,1.10)});
 prop('S07.desk',{tag:at(-1.48,-3.51,1.13),gap:at(.91,-3.38,1.16),
  under:at(1.65,-3.26,.59),rec:at(1.65,-3.26,.59),exit:at(0,9.45,1.32)});
 const coll=(x,z,w,l,h=3,b=0)=>solid(X+x,N-z,b,w,l,h,'S0');
 let seed=26446;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ink=0x151e20,iron=0x303739,gold=0xbe9050,brass=0xe4ba73,ivory=0xe8debd,stone=0x928b78,ash=0x594436,
  wood=0x825138,walnut=0x432a22,jade=0x164842,sage=0x4a6c5d,wine=0x8f3324,paper=0xe1d8b7,teal=0x235454;
 const mat={p:std({vertexColors:true,roughness:.61,envMapIntensity:.26}),
  m:std({vertexColors:true,roughness:.36,metalness:.53,envMapIntensity:.52}),
  lit:new T.MeshBasicMaterial({vertexColors:true}),
  glass:std({vertexColors:true,roughness:.23,metalness:.4,envMapIntensity:.5,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide}),
  pool:new T.MeshBasicMaterial({map:canvas(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffce8359');g.addColorStop(.65,'#ed93461f');g.addColorStop(1,'#db761900');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),
  ao:new T.MeshBasicMaterial({map:canvas(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#0e090baa');g.addColorStop(.54,'#170d0f61');g.addColorStop(1,'#160d1000');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false})};
 for(const [k,name,mean,r] of [['wall','plaster',.51,.82],['wood','wood',.21,.6],['rock','concrete',.15,.38]]){
  const m=mat[k]=std({map:k==='wall'&&ChapterFinish.pieces.limewash||TX[name],normalMap:TX[name+'_n'],vertexColors:true,roughness:r,envMapIntensity:.34});m.normalScale.setScalar(k==='rock'?.14:.38);
  m.customProgramCacheKey=()=>'hotel-patina';
  m.onBeforeCompile=s=>{
   s.uniforms.level={value:mean};s.fragmentShader='uniform float level;\n'+s.fragmentShader.replace('#include <map_fragment>',
   '#ifdef USE_MAP\nvec3 tex=texture2D(map,vMapUv).rgb; diffuseColor.rgb*=clamp(.41+.59*dot(tex,vec3(.32,.54,.14))/level,.38,1.46);\n#endif')
  };
 }
 // Общее полотно вывесок. Текст остаётся читаемым вблизи, потёртости не затрагивают буквы.
 const signs=[
 ['Тепло домашнего очага',jade],['В Ы С О Т А',jade],['КУХНЯ',teal],['РЫНОК',teal],['СЛУЖЕБНЫЙ ВХОД',teal],
 ['ПЕРЕХОД',teal],['КЛАДОВАЯ',wine],['ЛЮКС   207',walnut],['←    НОМЕРА   201 — 218',jade],
 ['В Ы Х О Д',sage],['АРХИВ ЗВОНКОВ',ink],['ГАЛЕРЕЯ',0x124d9b],['ТЕЛЕФОН',ink],['АДМИНИСТРАТОР',walnut],
 ['ПРОХОДНАЯ   ГЭС',wine],['ЛИФТ НЕ РАБОТАЕТ',0x124d9b]];
 mat.text=std({map:canvas(1024,2048,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';
  signs.forEach(([str,bg],i)=>{
   const y=i*128;c.fillStyle='#'+bg.toString(16).padStart(6,'0');c.fillRect(0,y,1024,128);
   c.strokeStyle='#ebb979';c.lineWidth=3;c.strokeRect(10,y+8,1004,112);
   for(let j=0;j<290;j++){c.fillStyle=rand()<.5?'#17151035':'#fff0dc30';c.fillRect(rand()*1024,y+128*rand(),1+rand()**5*7,1+rand()*2)}
   c.font=i===0?'italic 94px Georgia,serif':'bold 85px Arial,sans-serif';c.fillStyle=i<=1?'#ffd590':'#fff5d8';c.fillText(str,512,y+68,967)
  })
 }),roughness:.64,emissive:0x110d06});
 // Отдельные фотоматериалы для гостиницы. Старый рисунок шести строк
 // использовал 38 пар чисел на строку. Не сдвигаем посев плитки и ключей.
 for(let j=0;j<6*38*2;j++)rand();
 const office=ChapterFinish.pieces;
 for(const k of ['memo','folder','ledger','abs']){
  const plastic=k==='abs';
  mat[k]=std({map:office[k],roughness:plastic?.48:.83,vertexColors:true,
   bumpMap:office[k],bumpScale:plastic?.0004:.00012,envMapIntensity:plastic?.39:.22})
 }
 mat.register=std({map:canvas(768,1024,(c,w,h)=>{
  c.fillStyle='#e8dfc2';c.fillRect(0,0,w,h);
  if(office.ledger)c.drawImage(office.ledger.image,0,0,w,h);
  const wash=c.createLinearGradient(0,0,0,h);
  for(const [t,col] of [[0,'#faf1de66'],[.07,'#f6f0dfe0'],[.65,'#f3ebd8dc'],[.84,'#f1e7d2ba'],[1,'#e5dec002']])wash.addColorStop(t,col);
  c.fillStyle=wash;c.fillRect(27,42,714,921);
  c.fillStyle='#302e29';c.font='bold 45px monospace';c.fillText('ВЫСОТА   /   РЕЙС 14',57,136);
  c.fillRect(54,154,655,4);c.font='bold 33px monospace';c.fillText('РАЙОННАЯ ШКОЛА',57,207);
  c.fillStyle='#163c63';c.font='bold italic 51px Georgia';c.fillText('03:40',545,214);
  c.font='31px Georgia';c.fillStyle='#342e28';c.fillText('Ночная смена   ·   6 человек',57,269);
  c.fillStyle='#494136';c.font='bold 21px monospace';c.fillText('№    ФАМИЛИЯ И ИНИЦИАЛЫ',69,324);c.fillText('ПОДПИСЬ',544,324);
  c.strokeStyle='#504c40bb';c.lineWidth=2;
  for(const x of [54,121,489,710]){c.beginPath();c.moveTo(x,289);c.lineTo(x,821);c.stroke()}
  c.fillRect(54,289,657,2);
  for(let j=0;j<7;j++){
   const y=341+80*j;c.fillStyle='#504c40bb';c.fillRect(54,y,657,2);
   if(j===6)break;
   c.font='24px monospace';c.fillText('0'+(j+1),71,y+49);
   c.save();c.translate(144,y+55);c.rotate(-.015-.018*Math.sin(j*4));
   c.font='italic 38px Georgia,serif';c.fillStyle='#21446a';if(j===5)c.fillText('Юсупова З. И.',0,0,325);
   else{
    // Неразборчивый почерк массовки не вводит новых персонажей.
    c.beginPath();c.moveTo(2,-3);c.strokeStyle='#294866';c.lineWidth=2.3;
    for(let i=0;i<38;i++){
     const x=i*(5.6+.71*j),u=Math.sin(17.3*i+23*j),v=Math.cos(i*3.8+j*5);
     if(i===27||i===33)c.moveTo(x+2,-5);
     c.bezierCurveTo(x+4,-12+13*u,x-6,-8+(i%6===0?20:8)*v,x+5,-6+6*v)
    }
    c.stroke()
   }
   c.restore()
  }
  c.strokeStyle='#1d4268';c.lineCap='round';c.lineWidth=7;c.beginPath();
  c.moveTo(665,356);c.bezierCurveTo(646,431,578,671,532,803);c.stroke();
  c.lineWidth=2;c.lineTo(553,750);c.stroke();
  const fold=c.createLinearGradient(0,486,0,529);
  fold.addColorStop(0,'#40322500');fold.addColorStop(.48,'#5d402e24');
  fold.addColorStop(.54,'#fffce766');fold.addColorStop(1,'#fffce700');
  c.fillStyle=fold;c.fillRect(0,486,w,43)
 }),roughness:.8});
 mat.register.map.anisotropy=12;
 const unit=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20),sphere=new T.SphereGeometry(.5,10,7),
 plane=new T.PlaneGeometry(),ring=new T.TorusGeometry(.375,.125,6,16),bins=new Map(),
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
   b.uv.push(u,t);
  }
  if(g.index)for(const i of g.index.array)b.i.push(at+i);else for(let i=0;i<position.count;i++)b.i.push(at+i)
 }
 function finish(target=group){
  for(const [k,b] of bins){
   const g=new T.BufferGeometry();for(const [a,arr,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.a,3]])g.setAttribute(a,new T.Float32BufferAttribute(arr,n));
   g.setIndex(b.i);g.computeBoundingSphere();
   const o=new T.Mesh(g,mat[k]);o.castShadow=k!=='pool'&&k!=='ao'&&k!=='glass'&&k!=='lit'&&k!=='text';o.receiveShadow=true;target.add(o)
  }
  bins.clear()
 }
 const box=(...p)=>geo(unit,...p),ball=(...p)=>geo(sphere,...p),cyl=(...p)=>geo(round,...p),
   sign=(i,x,y,z,w,h,a=0)=>geo(plane,x,y,z,w,h,1,0xffffff,'text',0,a,0,i);
 const pool=(x,z,w,d,y=.015,k='ao')=>geo(plane,x,y,z,w,d,1,0xffffff,k,-H);
 const cube=(x,y,z,w,h,d,c,k='p')=>{box(x,y,z,w,h,d,c,k);return coll(x,z,w,d,h,y-h*.5)};
 function bulb(x,y,z,scale=.35){
  cyl(x,(6.7+y)*.5,z,.023,6.7-y,.023,ink,'m');cyl(x,y+.05,z,.15,.15,.15,gold,'m');
  ball(x,y-scale*.55,z,scale,scale,scale,0xffdf9c,'lit');
 }
 function light(x,y,z,power,radius,color=0xffb057){
  const l=new T.PointLight(color,power,radius,2);l.position.set(x,y,z);group.add(l);return l
 }
 // Высокий холл, затёртая плитка, деревянные рёбра перекрытия, старый ковёр.
 box(0,-.13,0,26.5,.226,20.3,0x353331);
 const colors=[0x938b7a,0xa29a86,0x9e9482,0x978f82];
 for(let i=-13;i<13;i++)for(let j=-10;j<10;j++){
  const dark=Math.abs(i+.5)===4.5||j===8||j===-4;
  box(i+.5,-.021,j+.5,.992,.042,.992,dark?0x364b47:colors[Math.floor(rand()*colors.length)],'rock')
 }
 for(const z of [3.8,-1.08]){
  const a=z<0?3.2:6;
  box(0,.004,z,5.7,.008,a,wine,'wall');
  for(const k of D)for(let i=0;i<3;i++){
   const p=.14+i*.091,b=i===1?ink:0xbb965d;
   box(k*(2.86-p),.009,z,.045,.002,a-.15,b);box(0,.009,z+k*(a*.5-p),5.49,.002,.044,b)
  }
  for(let j=0;j<a-1;j++)for(const i of D){
   box(i*2.04,.009,z+j-a*.5+1,.42,.004,.42,0x573d32,'p',0,H*.5);
   box(i*2.04,.012,z+j-a*.5+1,.25,.004,.25,0xb59362,'p',0,H*.5)
  }
 }
 box(0,6.86,0,26.5,.3,20.7,0x9e957c,'wall');
 for(let x=-12;x<13;x+=3){
  box(x,6.56,0,.21,.31,20,walnut,'wood');
  for(const d of D)box(x+d*.105,6.438,0,.022,.032,20,brass,'m')
 }
 for(const z of [-9.96,9.96])for(const y of [6.26,6.42]){
  box(0,y,z,26,.12,.39,wood,'wood');box(0,y-.071,z,26,.024,.42,gold,'m')
 }
 for(const side of D){
  const x=side*13;
  cube(x,3.34,0,.26,6.7,20,0xbcb89e,'wall');
  box(x-side*.13,.74,0,.09,1.48,20,walnut,'wood');
  for(const y of [1.43,.11,4.1])box(x-.192*side,y,0,.061,.045,20,gold,'m');
  for(let j=-9;j<=9;j+=2){
   box(x-.24*side,3.18,j,.22,6.36,.16,wood,'wood');
   if(j%3===0){box(x-.48*side,2.68,j,.42,.08,.07,iron,'m');ball(x-.67*side,2.87,j,.27,.37,.27,0xffdd9c,'lit')}
  }
 }
 cube(0,3.32,-10,26,6.66,.24,0xa6a289,'wall');
 for(let i=-12.5;i<13;i+=.5)box(i,1.2,-9.83,.485,2.4,.12,wood,'wood');
 // Витражи и вход, за которым скрывается охрана.
 for(const side of D){
  const x=side*7.5;
  cube(x,.265,10,11,.53,.28,jade,'rock');
  box(x,3.32,10,11,5.65,.053,0x567175,'glass');
  for(let j=2;j<=13;j++)box(j*side,3.22,9.956,.088,6.44,.13,ink,'m');
  for(const y of [.49,2.83,4.03,5.74])box(x,y,9.932,11,.105,.13,iron,'m');
 }
 // За дверью — крытое крыльцо и машина охраны. За ней заканчивается путь охранников.
 for(const d of D){
  const x=2.65*d;
  box(x,2,12.9,.96,4,.96,jade,'rock');
  for(const y of [.24,3.72])box(x,y,12.9,1.16,.48,1.16,walnut,'wood');
  for(const y of [.51,3.45])box(x,y,12.9,1.17,.06,1.17,gold,'m')
 }
 box(0,4.16,12.02,8.14,.41,4.47,wood,'wood');box(0,4.407,12.1,8.33,.092,4.69,teal,'m');
 box(0,3.951,12.14,1.71,.059,.37,0xffdc9e,'lit');
 CH1_COACH.build(group,true);
 pool(0,16.6,7.33,3.17,.012);
 for(const x of [-1.52,1.41])for(const z of [15.69,17.51])pool(x,z,1.31,.67,.015);
 box(0,4.6,10,4.13,3.58,.14,0x30544e,'wall');
 box(0,2.915,9.76,4.47,.27,.64,walnut,'wood');
 for(const d of D){
  box(d*2.04,1.4,9.86,.23,2.8,.36,wood,'wood');box(d*2.04,1.4,9.664,.081,2.8,.062,gold,'m');
  box(d*2.25,1.37,10.99,.14,2.68,2.07,teal,'wood');
  box(d*2.125,1.24,11.34,.105,.61,.069,brass,'m')
 }
 sign(9,0,3.35,9.82,2,.49,pi);sign(1,0,4.71,9.82,3.5,.68,pi);
 // Многоярусная латунная люстра, мягкие пятна света.
 cyl(0,5.8,1.35,.174,1.9,.174,gold,'m');
 for(const [r,cy,n] of [[1.87,4.93,14],[1.04,4.45,9],[.47,4.07,6]]){
  cyl(0,cy,1.35,2*r,.115,2*r,brass,'m');
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,x=r*Math.cos(a),z=1.35+r*Math.sin(a);
   cyl(x,cy-.16,z,.045,.31,.045,brass,'m');ball(x,cy-.31,z,.22,.37,.22,0xffdda0,'lit')
  }
 }
 for(const x of [-9.6,-4.06,4.06,9.6])for(const z of [-6.9,-1.23,6.5]){
  bulb(x,x===-9.6&&z===-6.9?5.99:3.71,z,.5);pool(x,z,4.2,4.2,.016,'pool')
 }
 for(const x of [-6.1,6.1])for(const z of [-4.52,3.21]){
  cube(x,3.25,z,.64,6.5,.66,jade,'rock');coll(x,z,.93,.93,.49);
  for(const [y,w,h,m] of [[.25,.93,.5,'wood'],[.54,.91,.08,'m'],[.65,.75,.052,'m'],[5.9,.78,.17,'m'],[6.22,1.07,.42,'wood']])
   box(x,y,z,w,h,w,m==='m'?gold:walnut,m);
  for(const d of D)box(x+d*.276,3.21,z+.34,.025,5.11,.019,brass,'m');pool(x,z,2,2)
 }
 light(0,3.38,1.35,16,10);light(0,3,-4.8,16,10);light(8.48,2.5,-7,6,6,0xb9dbff);
 // Служебная лестница. Наступь 400 мм, подъём 160 мм.
 const rampX=-11.3;
 for(let i=0;i<20;i++){
  const z=2.8-i*.4,y=.16*(i+1);
  box(rampX,y*.5,z,3.4,y,.403,0xa09278,'rock');
  box(rampX,y-.022,z+.181,3.4,.049,.069,brass,'m');
  box(rampX,y+.002,z,1.89,.005,.399,0x704032,'wall');
  if(i%2===0)box(-9.69,y+.51,z,.04,1.04,.04,brass,'m')
 }
 box(-9.69,2.76,-1,.113,.095,8.6,walnut,'wood',Math.atan(.4));
 coll(-9.65,-1,.18,7.99,4.22);
 box(-10,1.6,-7.5,6,3.2,5,0x6f6c5b,'rock');
 coll(-8.29,-5,.22,.12,4.3);
 for(let i=0;i<=16;i++)box(-7.12,3.7,-9.77+i*.29,.035,1,.036,gold,'m');
 box(-7.11,4.21,-7.5,.107,.105,5,walnut,'wood');coll(-7.1,-7.5,.2,5,4.26);
 box(-8.37,3.71,-5.05,2.52,1.05,.16,walnut,'wood');coll(-8.39,-5.03,2.51,.185,4.2);
 box(-10,3.08,-4.94,6,.22,.14,wood,'wood');
 sign(8,-11.14,3.79,-9.732,2.49,.47);
 // Четыре укрытия. У каждого входа своя подпись с внутренней стороны перегородки.
 function screen(x,z,w,h,y,id){
  const d=Math.sign(x),l=x+.244*d;
  cube(x,y+.5*h,z,.424,h,w,teal,'wood');
  for(let i=0;i<19;i++){
   const a=z+(i-9)*(w-.19)/19;
   box(x+.22*d,y+.685,a,.057,1.237,(w-.19)/19-.007,i%2?wood:0x7d5836,'wood')
  }
  for(const j of D){
   for(const side of D){
    box(x+j*.228,y+h*.5,z+side*(w*.5-.092),.096,h,.14,wood,'wood');
    box(x+j*.228,y+h*.5,z+side*1.188,.096,h,.109,walnut,'wood');
    box(x+j*.271,y+h*.5,z+side*1.188,.019,h,.021,gold,'m')
   }
   box(x+j*.238,y+1.289,z,.121,.064,w,walnut,'wood');
   box(x+j*.288,y+1.327,z,.016,.022,w,brass,'m');
   box(x+j*.236,y+1.717,z,.064,.466,1.943,walnut,'wood');
   // Изогнутая латунная планка над названием входа, тёплая линия подсветки.
   box(x+j*.302,y+2.127,z,.191,.034,1.081,gold,'m');box(x+j*.353,y+2.106,z,.086,.015,1.004,0xffdea1,'lit');
   for(const a of D)box(x+j*.3,y+2.17,z+a*.446,.13,.061,.039,iron,'m')
  }
  for(const v of [.11,h-.13])box(x,y+v,z,.55,.143,w+.1,walnut,'wood');
  box(x,y+h-.25,z,.57,.042,w+.09,brass,'m');
  sign(id,l+.044*d,y+1.71,z,1.87,.36,H*d);
  sign(id,x-.287*d,y+1.71,z,1.87,.36,-H*d);
  // Расписания смен и свёрнутая куртка дежурного на соседней секции перегородки.
  for(const a of D){
   const f=z+a*1.574;
   if(a===d){
    for(let j=0;j<10;j++)rand(); // прежние штрихи ведомости
    box(l+.036*d,y+1.731,f,.004,.539,.381,paper);
    geo(plane,l+.039*d,y+1.731,f,.381,.539,1,0xffffff,id%2?'memo':'ledger',0,H*d,-.019*d);
    for(const j of D)ball(l+.054*d,y+1.975,f+.151*j,.012,.019,.019,iron,'m')
   }else{
    box(l+.094*d,y+1.962,f,.247,.036,.037,gold,'m');
    box(l+.196*d,y+1.996,f,.04,.107,.04,gold,'m');
    ball(l+.106*d,y+1.535,f,.17,.858,.311,0x42483c,'wall');
    for(const j of D)ball(l+.161*d,y+1.437,f+.11*j,.13,.693,.179,0x585543,'wall',-.11*j)
   }
  }
  pool(x,z,.86,w*1.58,y+.011)
 }
 screen(-7.5,6.45,4.94,2.45,0,2);screen(7.5,6.45,4.94,2.45,0,3);screen(7.5,-1.43,4.58,2.45,0,4);
 screen(-8,-7.38,4.53,2.37,3.2,5);sign(8,-11.32,3.426,1.4,2,.33);
 box(-11.32,3.429,1.376,2.08,.408,.034,walnut,'wood');
 for(const d of D)box(-11.32+.728*d,5.05,1.373,.019,3.19,.019,gold,'m');

 // Крыло люксов, сорванная дверь, протечка под люстрой.
 finish();
 const deluxe=child(group,-4.4,0,-9.43);
 box(0,1.46,-.22,1.58,2.92,.16,ink);
 for(const d of D)box(.79*d,1.46,-.1,.16,2.92,.31,wood,'wood');
 box(0,2.96,-.08,1.7,.17,.33,walnut,'wood');finish(deluxe);
 const door=child(deluxe,-.075,1.383,.49);door.rotation.set(.39,-.14,.12);
 box(0,0,0,1.395,2.759,.14,wood,'wood');box(0,0,.072,1.13,2.49,.051,walnut,'wood');
 sign(7,0,.62,.12,.92,.265);ball(.53,-.26,.179,.106,.1,.16,brass,'m');finish(door);
 coll(-4.46,-8.87,1.78,1.27,2.95);
 // Горный пейзаж из цветного шпона и вывеска стойки.
 cube(0,3.34,-8.26,7,6.68,.26,walnut,'wood');
 for(const d of D){
  box(3.5*d,3.06,-8.06,.22,6.12,.21,wood,'wood');
  box(3.33*d,3.15,-8.01,.04,6.23,.064,gold,'m')
 }
 for(let i=0;i<36;i++)box(i*.18-3.15,3.1,-8.042,.124,6.2,.14,i%2?wood:ash,'wood');
 const scenery=canvas(1536,488,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1e3939');g.addColorStop(.56,'#a9855a');g.addColorStop(1,'#e1b165');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#edce95';c.beginPath();c.arc(w*.65,h*.29,72,0,pi*2);c.fill();
  const peaks=[[.71,.62,.37,.53,.23,.12,.27,.47,.68,.41,.32,.63,.48,.67,.58,.34,.49],[.62,.41,.55,.46,.61,.58,.66,.75,.55,.68,.73,.57,.81,.51,.46,.62,.55],[.66,.68,.69,.72,.81,.86,.89,.87,.84,.81,.9,.76,.65,.69,.59,.64,.67]];
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(0,h);peaks[j].forEach((v,i)=>c.lineTo(i*w/16,v*h));c.lineTo(w,h);c.closePath();c.fillStyle=['#776548','#274644','#102e31'][j];c.fill();
   if(j===0){c.fillStyle='#caac73';for(let i=1;i<16;i++){let y=peaks[0][i];if(y>peaks[0][i+1]||y>peaks[0][i-1])continue;
    c.beginPath();c.moveTo(i*w/16,y*h);c.lineTo((i+.87)*w/16,(y+.87*(peaks[0][i+1]-y))*h);c.lineTo((i+.07)*w/16,(y+.14)*h);c.lineTo((i-.21)*w/16,(y+.08)*h);c.fill()}}
  }
  for(let i=0;i<6000;i++){c.fillStyle=rand()>.5?'#ffdb9820':'#43321c20';c.fillRect(w*rand(),h*rand(),.4+rand()*2,1+rand()**4*31)}
 });
 mat.peak=std({map:scenery,roughness:.56,emissiveMap:scenery,emissive:0x544230});
 geo(plane,0,4.52,-7.93,6.36,2.02,1,0xffffff,'peak');
 for(const y of [3.46,5.58])box(0,y,-7.92,6.55,.065,.06,brass,'m');
 sign(0,0,3.035,-7.916,6.34,.742);
 // Старая ключница и висячие бирки.
 for(const side of D){
  box(1.93*side,1.66,-7.86,2.36,1.66,.23,walnut,'wood');
  for(let i=0;i<5;i++)for(let j=0;j<6;j++){
   const x=1.93*side+(j-2.5)*.365,y=.98+i*.314;
   box(x,y,-7.735,.28,.23,.05,ink);
   if(rand()<.78){box(x,y+.026,-7.655,.014,.092,.073,brass,'m');box(x,y-.053,-7.6,.072,.103,.014,rand()<.23?wine:paper)}
  }
 }
 function dial(x,y,z,r){
  cyl(x,y,z,r,.095,r,brass,'m',H);cyl(x,y,z+.055,r*.935,.03,r*.935,ivory,'p',H);
  for(let i=0;i<12;i++){const a=pi*i/6;box(x+Math.sin(a)*r*.4,y+Math.cos(a)*r*.4,z+.077,r*.017,r*.063,.018,ink,'p',0,0,-a)}
  box(x+.016*r,y-.134*r,z+.087,r*.041,r*.288,.022,ink,'p',0,0,.13);
  box(x-.15*r,y-.097*r,z+.092,r*.016,r*.388,.022,ink,'p',0,0,-1)
 }
 dial(0,1.962,-7.762,.86);
 for(const x of [-2.72,-.95,.95,2.72])bulb(x,3.18,-4.85,.315);
 // Стойка из ореха. В правой нише за кромкой скрыт второй блок записи.
 coll(0,-4,6.16,1.56,1.09);pool(0,-4,11,3.34);
 box(0,.508,-4.19,6,1.016,1.06,walnut,'wood');
 box(0,1.032,-4,6.18,.115,1.55,0x3d5955,'rock');
 box(0,.945,-3.27,6.06,.074,.086,brass,'m');
 box(0,.111,-3.305,6.06,.14,.12,brass,'m');
 for(let i=0;i<31;i++){
  const x=-2.88+i*.192;if(x>.99&&x<2.29)continue;
  box(x,.495,-3.486,.176,.841,.421,i%2===0?wood:0x76492b,'wood')
 }
 sign(13,-.57,.599,-3.25,2.36,.251);
 // Рабочие мониторы повернуты к дежурной. Со стороны игрока — задние
 // панели с креплениями и вентиляцией. Все детали остаются в общих буферах.
 const shell=0xddddda;
 mat.screen=std({map:canvas(512,320,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,90,h);g.addColorStop(0,'#23373b');g.addColorStop(1,'#0a171a');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.font='bold 19px monospace';c.fillStyle='#adc9be';c.fillText('ВЫСОТА   /   НОМЕРНОЙ ФОНД',24,36);
  for(let i=0;i<18;i++){
   const x=24+i%6*78,y=57+Math.floor(i/6)*78;c.fillStyle=i%4?'#314a48':'#5b5347';c.fillRect(x,y,72,68);
   c.fillStyle='#ced2c5';c.fillText(String(201+i),x+18,y+38)
  }
 }),roughness:.19,metalness:.25,emissive:0x081617});
 const cable=(path,r=.005)=>geo(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),14,r,6,false),0,0,0,1,1,1,0x191a19);
 for(const x of [-2.61,-.38,2.46]){
  const z=-4.443;
  pool(x,z,.71,.44,1.091);
  cyl(x,1.101,z,.439,.022,.265,shell,'abs');
  cyl(x,1.116,z,.394,.013,.244,0x888b84,'abs');
  box(x,1.262,z+.047,.083,.29,.061,shell,'abs',.158);
  box(x,1.413,z+.069,.121,.099,.035,iron,'m');
  box(x,1.437,z,.619,.389,.046,shell,'abs');
  box(x,1.437,z+.028,.547,.312,.028,0xc6c4bd,'abs');
  box(x,1.426,z+.049,.276,.202,.024,shell,'abs');
  box(x,1.437,z-.024,.613,.385,.009,ink);
  geo(plane,x,1.445,z-.03,.581,.348,1,0xffffff,'screen',0,pi);
  for(const d of D){
   for(let j=0;j<12;j++)box(x+d*(.084+.014*j),1.556,z+.043,.006,.051,.006,0x0d0e0e);
   for(const y of [1.355,1.492])cyl(x+.115*d,y,z+.062,.01,.005,.01,iron,'m',H)
  }
  box(x-.196,1.37,z+.043,.111,.044,.003,0x88867b);
  for(let j=0;j<13;j++)box(x-.233+j*.006,1.37,z+.045,j%3?.004:.002,.025,.002,ink);
  cable([[x+.104,1.337,z+.055],[x+.115,1.19,z+.083],[x+.164,1.105,z+.074],[x+.244,1.098,z-.145],[x+.191,1.091,z-.335],[x+.19,.98,z-.382]])
 }
 const micZ=-3.645;
 cyl(-.499,1.109,micZ,.245,.044,.245,gold,'m');cyl(-.499,1.316,micZ,.021,.433,.021,iron,'m',-.326);
 ball(-.5,1.56,micZ-.079,.116,.174,.116,ink);
 // Золотой звонок, сумка, приборы и забытый стакан.
 cyl(-2.55,1.12,-3.53,.295,.045,.295,ink);ball(-2.55,1.16,-3.53,.255,.153,.255,brass,'m');cyl(-2.55,1.248,-3.53,.069,.028,.069,gold,'m');
 box(2.56,1.246,-3.72,.646,.287,.512,0x484536,'wall');box(2.56,1.414,-3.94,.639,.042,.444,0x54523c,'wall',-.66);
 for(const side of D)box(2.56+.176*side,1.25,-3.448,.064,.307,.041,ink);
 for(let i=0;i<5;i++){
  const x=2.32+.12*i;box(x,1.401,-3.677,.014,.014,.23,0xc0c7c5,'m');ball(x,1.402,-3.517,.069,.024,.1,0xc2c9c7,'m')
 }
 // Под листами видны кромки папок. Приподнятые уголки читаются на скользящем свету.
 function sheet(x,y,z,w,a,k,lift=.003){
  const g=new T.PlaneGeometry(w,w*1.404,8,10),p=g.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=p.getX(j)/w+.5,v=.5-p.getY(j)/(w*1.404);
   p.setZ(j,lift*(Math.max(0,(u+v-1.68)/.32)**2+.31*Math.max(0,(v-u-.61)/.39)**2))
  }
  g.computeVertexNormals();geo(g,x,y,z,1,1,1,0xffffff,k,-H,a);g.dispose()
 }
 function file(x,z,w,a){
  pool(x,z,w*1.68,w*2.17,1.091);
  box(x,1.095,z,w,.01,w*1.405,0x967844,'p',0,a);
  for(let j=0;j<4;j++)box(x+.003*Math.sin(j*2),1.102+j*.003,z,w-.014,.003,w*1.40-.014,j%2?paper:0xbca885,'p',0,a+.013*Math.sin(j));
  sheet(x,1.115,z,w,a,'folder')
 }
 file(-2.052,-4.049,.345,.18);
 sheet(-2.006,1.12,-4.036,.289,.313,'memo',.012);
 file(.096,-3.863,.368,-.22);
 sheet(.156,1.12,-3.845,.299,-.09,'ledger',.008);
 sheet(.134,1.125,-3.871,.292,.037,'memo',.019);
 box(-1.48,1.101,-3.73,.616,.022,.877,ash,'wood',0,-.124);
 for(let i=0;i<4;i++)box(-1.48+i*.001,1.114+i*.003,-3.726,.528,.003,.751,i%2?paper:0xceb989,'p',0,-.154+.014*i);
 sheet(-1.48,1.126,-3.726,.529,-.124,'register',.012);
 box(-1.436,1.136,-4.076,.275,.017,.048,iron,'m',0,-.124);
 cyl(-1.436,1.15,-4.083,.023,.251,.023,stone,'m',0,-.124,H);
 for(const d of D)cyl(-1.436+d*.108,1.147,-4.076+d*.0134,.014,.005,.014,brass,'m');
 for(const [x,z] of [[-.91,-3.845],[-.99,-3.71]]){
  cyl(x,1.1,z,.018,.251,.018,0x253744,'p',H,.6);
  cyl(x+.065,1.1,z+.095,.02,.021,.02,brass,'m',H,.6);
  cyl(x-.056,1.109,z-.083,.006,.065,.006,stone,'m',H,.6)
 }
 // Пустой слот и гнёзда, резервный блок ниже столешницы.
 pool(.91,-3.835,1.09,.899,1.092);
 box(.91,1.18,-3.844,.797,.173,.617,shell,'abs');
 box(.91,1.259,-3.84,.783,.021,.586,0x989b93,'abs');
 for(const d of D){
  for(let j=0;j<14;j++)box(.91+d*.271,1.27,-4.055+j*.027,.141,.003,.013,ink);
  box(.91+d*.37,1.18,-3.518,.035,.159,.05,stone,'m');
  for(const h of D)cyl(.91+d*.369,1.18+h*.058,-3.492,.015,.01,.015,ink,'m',H)
 }
 box(.91,1.18,-3.515,.69,.124,.069,0x080b0a);
 for(let j=0;j<4;j++){
  const x=.68+.082*j;
  cyl(x,1.174,-3.471,.052,.026,.052,gold,'m',H);
  cyl(x,1.174,-3.456,.036,.006,.036,0x121313,'p',H);
  cyl(x,1.174,-3.451,.009,.008,.009,brass,'m',H)
 }
 for(let j=0;j<8;j++)box(.992+j*.032,1.173,-3.48,.006,.058,.006,iron,'m');
 cable([[1.015,1.205,-4.151],[1.107,1.11,-4.254],[1.454,1.101,-4.201],[1.652,1.206,-3.948]],.009);
 box(1.646,.484,-3.489,1.22,.444,.29,shell,'abs');
 for(const d of D){
  box(1.646,.484+.204*d,-3.337,1.182,.015,.032,iron,'m');
  box(1.646+.565*d,.484,-3.327,.056,.398,.022,0x89837a,'m')
 }
 sign(10,1.65,.592,-3.327,.982,.129);
 // Резервная кассета находится в тени под столешницей, красный индикатор справа.
 box(1.635,.432,-3.33,.54,.145,.037,ink);
 for(const side of D){
  for(let j=0;j<4;j++)box(1.635+side*(.326+.035*j),.427,-3.33,.014,.124,.037,ink);
  for(const y of [.308,.662])cyl(1.646+side*.568,y,-3.337,.027,.02,.027,stone,'m',H);
  box(1.635+side*.266,.427,-3.305,.014,.151,.023,stone,'m');
 }
 cyl(1.996,.431,-3.295,.079,.026,.079,ink,'m',H);
 // Табло над блоком. Слева по-прежнему пустое место основного регистратора.
 pool(1.687,-3.863,.97,.67,1.092);
 box(1.687,1.104,-3.863,.714,.028,.38,shell,'abs');
 box(1.687,1.125,-3.863,.57,.018,.305,0x999a98,'abs');
 box(1.687,1.275,-3.919,.143,.243,.087,shell,'abs',.154);
 cyl(1.687,1.345,-3.867,.072,.237,.072,iron,'m',0,0,H);
 box(1.687,1.239,-3.906,.095,.245,.095,iron,'m');
 const crtX=1.687,crtY=1.39,crtZ=-3.786;
 box(crtX,crtY,crtZ,.831,.466,.135,shell,'abs',-.203);
 box(crtX,crtY-.012,crtZ-.076,.713,.334,.05,0xbfbeb5,'abs',-.203);
 for(const d of D){
  box(crtX+.414*d,crtY,crtZ,.01,.45,.112,0x99948a,'m',-.203);
  for(let j=0;j<8;j++)box(crtX+.42*d,crtY-.051+j*.023,crtZ+.012-j*.0047,.006,.01,.071,ink,'p',-.203)
 }
 for(let j=0;j<4;j++)box(crtX+.233+j*.032,crtY-.191,crtZ+.115,.021,.009,.014,stone,'m',-.203);
 cyl(crtX+.365,crtY-.19,crtZ+.116,.01,.008,.01,0xafffaf,'lit',H-.203);
 box(crtX,crtY+.012,crtZ+.066,.77,.408,.019,ink,'p',-.203);
 for(const side of D){
  for(const y of [-.202,.194])cyl(crtX+side*.391,crtY+y+.016,crtZ+.071-y*.21,.015,.008,.015,stone,'m',H-.203);
  box(crtX+side*.396,crtY+.016,crtZ+.075,.013,.271,.013,iron,'m',-.203)
 }
 for(let j=0;j<18;j++)box(crtX-.215+.027*j,crtY+.231,crtZ-.046,.011,.008,.087,ink,'p',-.203);
 box(2.244,.82,-3.464,.051,.39,.055,ink);
 box(3.039,.498,-3.932,.027,.039,1.302,ink);box(3.578,.49,-4.5,1.12,.028,.029,ink);
 box(4.145,3.43,-4.5,.023,5.91,.027,ink);box(4.145,6.337,2.6,.024,.029,14.19,ink);
 box(2.125,6.337,9.642,4.065,.027,.034,ink);box(.119,5.824,9.641,.031,1.047,.036,ink);
 ball(.119,5.294,9.64,.145,.221,.152,iron,'m');
 // Рупор у ключницы и телефонный провод.
 box(-3.058,2.97,-7.286,.126,.058,.88,ink);
 cyl(-3.05,2.872,-6.931,.216,.369,.216,iron,'m',H);
 cyl(-3.05,2.872,-6.705,.451,.097,.451,stone,'m',H);
 cyl(-3.05,2.872,-6.642,.366,.051,.366,ink,'p',H);

 // Кладовая находится за приоткрывающейся дверью справа от администратора.
 cube(5.85,1.923,-5.211,4.17,3.849,.275,0xa49d84,'wall');
 cube(11.25,1.923,-5.211,3.438,3.849,.275,0xa49d84,'wall');
 cube(3.92,1.923,-7.58,.288,3.849,4.812,0xb5ac91,'wall');
 box(8.29,3.976,-7.59,9.43,.255,5.056,jade,'wood');
 cube(8.73,3.15,-5.211,1.606,1.39,.265,0xa49d84,'wall');
 for(const d of D){
  box(8.73+.801*d,1.23,-5.18,.112,2.446,.47,jade,'wood');
  box(8.73+.792*d,1.225,-4.932,.035,2.41,.035,gold,'m')
 }
 box(8.73,2.471,-5.18,1.78,.14,.47,jade,'wood');
 sign(6,8.73,2.836,-5.052,1.923,.414);
 const gate=coll(8.73,-5.161,1.496,.122,2.412);
 for(let k=0;k<2;k++){
  const x=5.27+6.54*k;
  coll(x,-8.689,1.407,1.254,2.414);
  for(const d of D)for(const h of D)box(x+.61*d,1.245,-8.81+.534*h,.049,2.48,.047,iron,'m');
  for(const y of [.32,.99,1.72,2.37]){
   box(x,y,-8.81,1.36,.053,1.173,sage,'m');
   for(let i=0;i<3;i++){
    const cx=x-.414+i*.419,z=-8.757+rand()*.232;
    if(rand()<.6){
     box(cx,y+.196,z,.371,.338,.433,0x926842,'wall');box(cx,y+.197,z,.075,.344,.441,0xad8a5f)
    }else{
     cyl(cx,y+.165,z,.287,.281,.287,0xa89f84,'m');cyl(cx,y+.236,z,.295,.055,.295,wine)
    }
   }
  }
 }
 // Панель со второй трубкой, закрученный провод и стальной ковш на полу.
 const telX=10.45,telZ=-9.557;
 box(telX,1.426,telZ,.54,.85,.144,teal,'m');
 sign(12,telX,1.66,telZ+.083,.459,.099);
 for(let i=0;i<7;i++)box(telX+.106,1.441-i*.039,telZ+.086,.181,.012,.019,ink);
 for(let i=0;i<22;i++)box(telX-.12+Math.sin(i*1.746)*.033,1.205-i*.036,telZ+.149+i*.004,.032,.046,.026,ink);
 box(telX,.505,telZ+.235,.272,.04,.032,ink);
 box(telX+.131,.81,telZ+.235,.038,.65,.04,ink);
 cyl(7.1,3.48,-7.1,.06,2,.06,0xe1f7ff,'lit',0,0,H);
 // Кухонное оборудование и груз из рыночной части различают входы.
 cube(-12.19,.458,6.741,1.05,.916,4.48,iron,'m');
 box(-12.17,.934,6.741,1.163,.061,4.591,0xb4b4ab,'m');
 for(let j=0;j<4;j++){
  const z=5.16+j*1.046;
  box(-11.635,.488,z,.069,.751,.946,0x9b9d8f,'m');box(-11.55,.758,z,.098,.047,.391,iron,'m');
  if(j%2===1){
   cyl(-12.136,1.154,z,.653,.375,.653,0xaeaea8,'m');cyl(-12.136,1.347,z,.706,.041,.706,0x555b5a,'m');
   cyl(-12.136,1.397,z,.143,.072,.143,ink)
  }else{
   box(-12.11,1.025,z,.563,.114,.837,wood,'wood');for(let i=0;i<4;i++)ball(-12.11,1.144,z+(i-1.5)*.185,.446,.151,.169,0xc99342,'rock')
  }
 }
 for(const z of [6.2,7.9,-2.3,-.75]){
  const x=12.15;
  coll(x,z,1.245,1.415,z<0?1.230:1.840);
  for(let i=0;i<(z<0?2:3);i++){
   box(x,.319+i*.61,z,1.245,.602,1.415,i%2?ash:wood,'wood');
   for(const j of D)box(x,.319+i*.61+j*.21,z,1.301,.076,1.474,0x9c8657,'wood');
   box(x-.634,.32+i*.61,z,.024,.274,.441,paper)
  }
 }
 // Лаунж с креслами, чайными столиками и зелёными абажурами.
 for(const d of D){
  const x=d*4.871;
  coll(x,5.042,1.026,2.81,.981);pool(x,5.041,2.35,4.421,.02);
  box(x,.27,5.042,1.028,.361,2.813,walnut,'wood');
  box(x+d*.411,.676,5.042,.2,.713,2.801,jade);
  for(const j of D){
   box(x,.535,5.042+j*1.309,.957,.394,.213,jade);box(x,.481,5.042+j*.598,.88,.16,1.176,teal);
   box(x+d*.333,.783,5.042+j*.597,.275,.569,1.178,teal,'p',0,0,-d*.132)
  }
  const z=7.712;
  coll(x,z,.96,.96,.69);pool(x,z,1.9,1.87);
  cyl(x,.325,z,.132,.61,.132,gold,'m');cyl(x,.041,z,.552,.074,.552,ink);
  cyl(x,.663,z,.975,.069,.975,wood,'wood');cyl(x,.88,z,.044,.366,.044,gold,'m');
  cyl(x,.726,z,.222,.043,.222,gold,'m');cyl(x,1.194,z,.478,.32,.478,0x67885a);
  cyl(x,1.054,z,.489,.018,.489,0xffcb7f,'lit');
  // Кресла у окон.
  const a=d*4.978;
  coll(a,-.78,1.2,2.821,.93);pool(a,-.78,2.45,4.427);
  box(a,.286,-.78,1.124,.425,2.821,walnut,'wood');
  box(a+d*.506,.683,-.78,.198,.656,2.816,0x734632);
  for(const j of D){
   box(a,.464,-.78+j*1.32,1.053,.532,.149,0x714731);
   box(a,.5,-.78+j*.614,.988,.172,1.181,0x815334);
   box(a+d*.392,.766,-.78+j*.614,.203,.539,1.168,0x815334,'p',0,0,-d*.119)
  }
 }
 // Ведро для шампанского под течью.
 const bx=-3.51,bz=.749;
 pool(bx,bz,1.6,1.534,.026);
 cyl(bx,.012,bz,.931,.014,1.174,0x345360,'glass');
 cyl(bx,.19,bz,.277,.371,.277,0xa3adac,'m');cyl(bx,.381,bz,.333,.031,.333,0xcdc9bf,'m');
 cyl(bx,.403,bz,.305,.017,.305,0x293d47,'m');coll(bx,bz,.285,.278,.405);
 for(const d of D)geo(ring,bx+d*.15,.265,bz,.156,.118,.059,brass,'m',0,H);
 cyl(bx,6.7,bz,1.17,.038,.924,0x756a57,'wall');cyl(bx,6.659,bz,.787,.043,.603,0x60574a,'rock');
 for(const d of D)for(const z of [8.79,-4.39]){
  const x=d*3.564;
  coll(x,z,.74,.736,.791);pool(x,z,1.75,1.735);
  cyl(x,.361,z,.729,.726,.729,0x93482e,'rock');
  cyl(x,.704,z,.845,.112,.845,0xb48451,'rock');
  cyl(x,.766,z,.748,.022,.748,0x302923);
  for(let j=0;j<19;j++){
   const a=pi*2*j/19,r=.119+rand()*.168;
   ball(x+Math.cos(a)*r,1.014+rand()*.211,z+Math.sin(a)*r,.143,.811,.067,j%2===0?0x445834:0x657344,'p',0,-a,-r*3.15)
  }
 }
 finish();
 // Выделяем только те узлы, которые двигаются или исчезают вместе с сюжетом.
 const hinge=child(group,7.991,0,-5.18);
 box(.746,1.193,0,1.493,2.383,.105,teal,'wood');
 for(const y of [.59,1.707])box(.746,y,.055,1.22,.934,.038,jade,'wood');
 box(1.336,1.12,.115,.116,.292,.063,ink,'m');box(1.246,1.179,.192,.264,.05,.058,brass,'m');finish(hinge);
 const ladle=child(group,9.587,.012,-7.646);
 cyl(0,.071,0,.276,.139,.276,0xa2aaa8,'m');cyl(0,.146,0,.247,.015,.247,0x414649,'m');
 box(.297,.134,0,.391,.037,.062,0xb2b3b0,'m');finish(ladle);
 const handset=child(group,telX-.111,1.372,telZ+.194);
 box(0,0,0,.093,.342,.087,ink);for(const d of D)box(0,.186*d,.028,.154,.109,.166,iron);finish(handset);
 const key=child(group,.96,.046,3.32);
 geo(ring,-.119,0,0,.159,.167,.067,brass,'m',H);box(.053,0,0,.256,.016,.036,brass,'m');
 for(let i=0;i<3;i++)box(.152-.04*i,0,.025,.023,.016,.052,gold,'m');
 box(-.166,.006,.116,.256,.014,.103,wine);geo(plane,-.166,.016,.116,.25,.088,1,0xffffff,'text',-H,0,0,14);finish(key);
 const tag=child(group,-1.48,1.174,-3.514);
 geo(ring,-.24,0,0,.15,.151,.064,brass,'m',H);box(-.198,0,.114,.034,.034,.193,gold,'m');box(-.037,0,0,.345,.043,.162,0x284ecb);
 geo(plane,-.034,.023,.001,.323,.115,1,0xffffff,'text',-H,0,0,11);
 geo(plane,-.034,-.023,.029,.323,.064,1,0xffffff,'text',H,0,0,15);
 for(const d of D)box(-.037+.114*d,-.024,-.044,.068,.002,.043,0xc8dfdf);
 box(-.037,-.024,-.044,.175,.002,.009,0xc8dfdf);finish(tag);
 const led=child(group,1.996,.431,-3.285);ball(0,0,0,.05,.05,.048,0xff2405,'lit');finish(led);
 const cassette=child(group,1.635,.43,-3.337);
 box(0,0,0,.485,.113,.163,shell,'abs');
 box(0,.001,.084,.466,.094,.012,ink);
 box(.056,0,.094,.312,.074,.009,0xbcc6b8,'p');
 for(const d of D){
  box(d*.227,0,.089,.022,.102,.023,0x788682,'m');
  box(-.131,d*.021,.101,.102,.008,.008,iron,'m')
 }
 for(let i=0;i<6;i++)box(-.172+i*.018,0,.109,.006,.038,.018,stone,'m');
 finish(cassette);
 // Бумажная полоса на корпусе остаётся, когда сам носитель убрали.
 const note=child(group,1.117,1.205,-3.454);
 mat.note=std({map:canvas(384,140,c=>{
  c.fillStyle='#e2d7b2';c.fillRect(0,0,384,140);
  if(office.memo){const a=office.memo.image;c.drawImage(a,0,a.height*.75,a.width*.43,a.height*.25,0,0,384,140)}
  c.translate(192,73);c.rotate(-.05);
  c.font='italic bold 101px Georgia';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#4c483c';c.fillText('03:36',0,1);c.fillStyle='#73674b';c.fillRect(-122,45,247,2)
 }),roughness:.92});
 geo(plane,0,0,0,.264,.085,1,0xffffff,'note',0,0,-.038);finish(note);note.visible=false;
 const display=canvas(768,384,()=>{}),panel=display.image.getContext('2d');
 const recLCD=child(group,crtX,crtY+.014,crtZ+.083);recLCD.rotation.x=-.203;
 mat.recLCD=new T.MeshBasicMaterial({map:display,toneMapped:false});
 geo(plane,0,0,0,.736,.376,1,0xffffff,'recLCD');finish(recLCD);
 const cursor=child(recLCD);
 box(0,0,0,.0025,.228,.001,0xffe1a6,'lit');finish(cursor);
 let displayState='',marked=false;
 // Дорожки схематические. Линейка движется по репликам с учётом длительности голоса.
 function drawPanel(state){
  if(state===displayState)return;
  displayState=state;
  const c=panel,phone=state==='phone'||state==='hangup',mic=['entry','struggle','bell'].includes(state);
  const bg=c.createLinearGradient(0,0,0,384);bg.addColorStop(0,'#152928');bg.addColorStop(1,'#041818');
  c.fillStyle=bg;c.fillRect(0,0,768,384);
  const label=(str,x,y,size,clr)=>{c.font='bold '+size+'px Arial';c.fillStyle=clr;c.fillText(str,x,y)};
  const dull='#698581',ice='#a1eddb',amber='#ffcc73';
  if(state!=='off'){
   label('АРХИВ ЗВОНКОВ',26,51,34,ice);
   label('03:36',600,51,43,amber);
   for(let row=0;row<2;row++){
    const y=140+row*106,active=row?mic:phone,fg=active?(row?amber:ice):dull;
    c.fillStyle=active?'#224340':'#112322';c.fillRect(15,y-49,738,98);
    label(row?'ВХОД':'ТЕЛЕФОН',29,y+10,30,fg);
    c.fillStyle='#35514d';c.fillRect(222,y,502,2);
    for(let j=0;j<100;j++){
     if(!row&&j>30)break;
     const signal=(!row||j>34)?1:.19,amp=signal*(.5+.5*Math.sin(j*1.78+row))*(.64+.36*Math.cos(.44*j-row));
     const half=2+amp*(row&&j>84?42:37);
     c.fillStyle=fg;c.fillRect(222+j*5,y-half,3,2*half)
    }
   }
   const states={ready:'ВХОДЯЩИЙ',phone:'ЛИНИЯ  01',hangup:'ЛИНИЯ ЗАКРЫТА',entry:'МИКРОФОН  02',struggle:'МИКРОФОН  02',bell:'МИКРОФОН  02',end:'КОНЕЦ ЗАПИСИ',empty:'НОСИТЕЛЬ ИЗВЛЕЧЁН'};
   label(states[state],26,351,27,amber);
   label('01   /   02',604,351,28,dull)
  }
  c.fillStyle='#080e1322';for(let j=0;j<384;j+=4)c.fillRect(0,j,768,1);
  // Стекло и краевой шов нарисованы в существующем буфере при смене реплики.
  const glare=c.createLinearGradient(340,-90,548,435);
  for(const [u,col] of [[0,'#d2e6ff22'],[.27,'#c0d5ea12'],[.275,'#98b4d106'],[.48,'#e7f7ff0c'],[.49,'#a6baf000'],[1,'#e4c89909']])glare.addColorStop(u,col);
  c.fillStyle=glare;c.fillRect(0,0,768,384);
  c.strokeStyle='#03040666';c.lineWidth=9;c.strokeRect(0,0,768,384);
  c.strokeStyle='#cce2d73a';c.lineWidth=2;c.strokeRect(3,3,762,378);
  display.needsUpdate=true
 }
 function maximAtDesk(){
  const pos=typeof NET!=='undefined'&&NET.on&&!NET.host?[P.p.x,P.p.y,P.p.z]:
   typeof TISHINA_MATE!=='undefined'&&TISHINA_MATE.body?.at()||typeof NET!=='undefined'&&NET.list()[0]?.chapter?.slice(1,4);
  return pos&&Math.hypot(pos[0]-X-1.65,pos[2]+N+3.26)<5
 }
 function recorder(s,dt){
  const f=s.f,playing=(s.scene==='REC.play'&&s.run?.k==='main')||(s.scene==='ROAD'&&s.run?.k==='rec');
  const i=playing?s.run.i:-1;
  const state=playing?(i<2?'ready':i<6?'phone':i<8?'hangup':i<14?'entry':i<16?'struggle':i<18?'bell':'end'):
   f.recHeard?'empty':f.archive||s.scene==='REC'||s.run?.k==='under'?'ready':'off';
  drawPanel(state);
  cursor.visible=playing&&i>=2&&i<18;
  if(cursor.visible){
   const b=STORY.core?.beat?.(),len=b?STORYCORE.lasts(b):1;
   const frac=Math.min(1,(s.t||0)/(len||1));
   cursor.position.set((222+5*(i-2+frac)*6.25-384)*.736/768,0,.002)
  }
  if(!f.rec)marked=false;
  if(i>=20&&maximAtDesk())marked=true;
  note.visible=marked;
  // Кассета остаётся в блоке до окончания прослушивания. Затем видно пустое гнездо.
  const out=f.recHeard||playing&&i>=22;
  const to=out?.37:playing?.108:f.archive?.051:0;
  const a=dt>0?1-Math.exp(-10*dt):1;
  cassette.position.z+=(-3.337+to-cassette.position.z)*a;
  cassette.visible=!out||cassette.position.z< -3.025;
  led.visible=archiveLit&&!f.recHeard&&(playing||Math.sin(6*time)>-.48)
 }
 const paperMark=child(group,-1.331,1.129,-3.454);
 mat.correction=std({map:canvas(512,152,c=>{
  c.fillStyle='#84331e';c.font='italic bold 47px Georgia';c.fillText('Шестеро ждут помощи',8,51,490);
  c.fillText('Илью и Сашу ищем',16,110,470);
  c.fillRect(11,127,402,3)
 }),transparent:true,depthWrite:false,roughness:.84});
 geo(plane,0,0,0,.203,.06,1,0xffffff,'correction',-H,-.088);finish(paperMark);
 const drops=Array.from({length:6},()=>{const d=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xc9e0ea,transparent:true,opacity:.6,depthWrite:false}));group.add(d);d.scale.set(.018,.087,.018);return d});
 let time=0,knock=0,opened=0,lastScene='',inspect=0,archiveLit=false;
 STORY.on('cue',name=>{
  if(name==='pantryKnock')knock=1.4;
  if(name==='archiveLamp')archiveLit=true
 });
 const road=id=>id==='REC'||id==='REC.play'||id==='ROAD'||id==='ROAD.out';
 const pantryOpen=id=>id==='S05.pantry'||/^S0[67]/.test(id)||road(id);
 const readingTag=s=>(s.scene==='S07.desk'||road(s.scene))&&s.run?.k==='tag';
 // При возврате к реплике механика двери и её коллизия должны совпасть
 // уже в первом кадре. Действия и одноразовые эффекты заново не вызываем.
 function restore(s,cues=[]){
  if(typeof s==='string')s=STORY.core?.S;
  if(!s||!api.SCENES.includes(s.scene)&&!road(s.scene))return;
  lastScene=s.scene;knock=0;opened=Number(pantryOpen(lastScene));
  archiveLit=cues.includes('archiveLamp')||lastScene==='S07.desk'||lastScene==='S07.out'||road(lastScene);
  marked=!!s.f.recHeard||cues.includes('recMark');
  inspect=Number(readingTag(s));
  tag.rotation.x=inspect?(s.run.i>=2?pi+.48:.48):0;
  update(s,0)
 }
 function update(s,dt){
  if(!api.SCENES.includes(s.scene)&&!road(s.scene))return;
  time+=dt;
  const id=s.scene,f=s.f,open=pantryOpen(id);
  if(id==='S07.desk'||id==='S07.out'||road(id))archiveLit=true;
  else if(id!=='S07')archiveLit=false;
  prop('S05.hide',{cover:covers[f.entry]||covers.kitchen});
  if(open&&lastScene==='S05.after')opened=0;
  if(!open)opened=0;else opened=lastScene?Math.min(1,opened+dt*2.67):1;
  knock=Math.max(0,knock-dt);
  hinge.rotation.y=1.543*(1-(1-opened)**3)+Math.sin(knock*28)*.013*knock;
  if(gate&&typeof gate==='object')gate.disabled=open;
  ladle.rotation.x=.117*Math.sin(time*37)*(id==='S05.pantry'?1:.12);
  handset.visible=!/^S0[67]/.test(id)&&!road(id);
  key.visible=!f.gateKey&&(open||id==='S05.after');
  tag.visible=!!f.blueKey&&!f.sent&&!f.gateTry;paperMark.visible=!!f.ledger;
  const viewing=readingTag(s);
  inspect=Math.max(0,Math.min(1,inspect+(viewing?1:-1)*dt*3.75));
  const lift=inspect*inspect*(3-2*inspect);
  tag.position.set(-1.48,1.174+.295*lift,-3.514+.31*lift);
  // Поднять связку со стойки, перевернуть на второй реплике и положить обратно.
  const target=viewing&&s.run.i>=2?pi+.48:.48*lift;
  tag.rotation.x+=(target-tag.rotation.x)*(1-Math.exp(-dt*12));
  if(!viewing&&inspect===0)tag.rotation.x=0;
  recorder(s,dt);
  drops.forEach((drop,i)=>{
   const a=(time*.877+i*.142+i*i*.007)%1;
   drop.position.set(bx+Math.sin(i*13)*.034,6.58-6.158*a*a,bz+.021*Math.cos(i*5))
  });
  lastScene=id
 }
 function navigation(s){
  const f=s.f;
  switch(s.scene){
   case 'S05.hide':return f.entry==='kitchen'?'Останьтесь за перегородкой или пройдите к лестнице':'Пропустите охрану у перегородки';
   case 'S05.fight':return 'Укройтесь от огня';
   case 'S05.after':return 'Справа от стойки — дверь в кладовую';
   case 'S05.pantry':return 'Поднимите трубку у стеллажа';
   case 'S06':return f.zara?'Проверьте ведомость на стойке дежурной':'';
   case 'S07.desk':return f.archive?'Достаньте носитель или идите к выходу':f.recorderGap?'Загляните под стойку':'Осмотрите пустой слот на стойке или идите к выходу';
   case 'REC':return 'Достаньте носитель из блока под стойкой или вернитесь к выходу';
   default:return ''
  }
 }
 return {group,bounds,floor,update,restore,navigation,handset};
}
