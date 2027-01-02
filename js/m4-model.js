// M4A1 · оригинальная графика этапа 5. Одна система координат для вида
// от первого лица, лобби и предметов. Силуэт для удалённых бойцов упрощён.
// Координаты декоративных деталей заданы в локальных единицах модели.
function buildM4Art(model){
 const {Group,Vector2,Shape,Path,ExtrudeGeometry,CylinderGeometry,LatheGeometry,Mesh,Color,BufferAttribute}=T;
 const PI=Math.PI, half=PI/2, tau=2*PI;
 const black=0x111317, recess=0x070809, rubber=0x1b1c1e, poly=0x292b2c, body=0x343638,
  parker=0x2e3033, charcoal=0x222427, steel=0x44474a, zinc=0x676b6c, rubbed=0x858784;
 // Мелкая шагрень, приглаженные места на полимере, направленная риска на металле.
 let seed=5239;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grain=canvas(512,512,(c,w,h)=>{
  const img=c.createImageData(w,h),d=img.data;
  for(let y=0;y<h;y++){
   const lathe=4*rnd();
   for(let x=0;x<w;x++){
    const i=4*(y*w+x),n=(rnd()+rnd()+rnd()-1.5)*26;
    const m=205+n+lathe+5*Math.sin(x*.071+Math.sin(y*.032))*Math.sin(y*.065);
    d[i]=m+1;d[i+1]=m;d[i+2]=m-1;d[i+3]=255
   }
  }
  c.putImageData(img,0,0);
  for(let i=0;i<430;i++){
   const x=rnd()*w,y=rnd()*h;
   c.fillStyle=i%2?'rgba(254,249,237,.27)':'rgba(81,79,71,.24)';
   c.fillRect(x,y,2+28*rnd()**3,.38+rnd()*.5)
  }
 });
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
 const mat=(roughness,metalness,bumpScale)=>std({vertexColors:true,map:grain,bumpMap:grain,bumpScale,roughness,metalness});
 const metal=mat(.421,.57,.000055),nylon=mat(.74,.055,.000203),hard=mat(.57,.29,.000069);
 for(const m of [metal,nylon,hard]){
  m.userData.m4Finish=true;m.onBeforeCompile=m4Finish;
  m.userData.weaponMetal=true;m.envMapIntensity=.53
 }
 const simple=std({vertexColors:true,roughness:.61,metalness:.36});
 model.carrier=new Group();model.carrier.name='m4_eject';model.root.add(model.carrier);
 model.round=new Group();model.round.name='m4_feed';model.mag.add(model.round);
 model.world=new Group();
 const v2=pts=>pts.map(([x,y])=>new Vector2(x,y));
 const tint=new Color();
 // Объединяем неподвижные детали с общим материалом. Для ботов одна сетка.
 function make(full){
  const lists=new Map();
  function submit(geo,x,y,z,c,m=metal,bevel=false){
   geo.translate(x,y,z);
   const g=geo.index?geo.toNonIndexed():geo;
   const {position:p,normal:n,uv}=g.attributes;
   const cols=new Float32Array(p.count*3);
   tint.set(c);
   for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
    const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i));
    const roll=bevel?Math.min(1,(1-Math.max(a,b,d))*4):0;
    const wear=full&&c!==recess&&c!==black?roll*(m===metal?.052:.012)*(.19+.81*Math.sin(X*.21+Y*.093+Z*.054)**2):0;
    const vert=.88+.12*n.getY(i);
    cols[i*3]=tint.r*vert+wear;cols[i*3+1]=tint.g*vert+wear*.972;cols[i*3+2]=tint.b*vert+wear*.91;
    if(full)uv.setXY(i,(Z*.97+X*.59)/74,(Y-X*.68+Z*.063)/74)
   }
   g.setAttribute('color',new BufferAttribute(cols,3));
   if(!full){g.deleteAttribute('uv');m=simple}
   if(!lists.has(m))lists.set(m,[]);
   lists.get(m).push(g)
  }
  function flush(group){
   if(!full&&group!==model.world)return;
   for(const [m,arr]of lists){
    const g=T.mergeGeometries(arr);g.scale(.001,.001,.001);
    const mesh=new Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
   }
   lists.clear()
  }
  function profile(pts,depth,b,holes=[]){
   const shape=new Shape(v2(pts));
   for(const h of holes)shape.holes.push(new Path(v2(h)));
   return new ExtrudeGeometry(shape,{depth,bevelEnabled:full&&b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:2})
  }
  // Профиль в плоскости ZY, затем в XY. Вперёд смотрит -Z.
  function side(pts,w,c,x=0,b=.44,m=metal,holes=[]){
   submit(profile(pts,w,b,holes).rotateY(-half),x+w/2,0,0,c,m,b>0)
  }
  function along(pts,z0,z1,c,b=.38,m=metal,holes=[]){
   submit(profile(pts,z1-z0,b,holes),0,0,z0,c,m,b>0)
  }
  const box=(x,y,z,w,h,d,c,m=metal)=>submit(new T.BoxGeometry(w,h,d),x,y,z,c,m);
  function cyl(axis,x,y,z,r,len,c,m=metal,N=18,top=r){
   const g=new CylinderGeometry(top,r,len,full?N:Math.min(10,N));
   if(axis==='x')g.rotateZ(-half);
   if(axis==='z')g.rotateX(half);
   submit(g,x,y,z,c,m)
  }
  // Поверхность вращения с реальным просветом в кольцах и диоптре.
  function turn(path,y,c,m=metal,segments=32,x=0,angle=0,sweep=tau){
   const g=new LatheGeometry(v2(path),full?segments:Math.min(12,segments),angle,sweep);
   submit(g.rotateX(half),x,y,0,c,m)
  }
  function hoop(z,y,d,r,h,c,m=metal,x=0){
   const a=z-d*.5,b=z+d*.5,k=Math.min(d*.23,.37,(r-h)*.35);
   turn([[h,a],[r-k,a],[r,a+k],[r,b-k],[r-k,b],[h,b],[h,a]],y,c,m,40,x)
  }
  function pin(x,y,z,r,face=steel,slot=false){
   const s=Math.sign(x);
   cyl('x',x,y,z,r+.45,.52,black,metal,16);
   cyl('x',x+s*.53,y,z,r,1,face,metal,18,r*.88);
   if(slot)box(x+s*1.08,y,z,.24,r*.33,r*1.43,black);
   else cyl('x',x+s*1.065,y,z,r*.39,.12,recess,metal,6)
  }
  // Галтели штампованных прорезей.
  function pill(z,y,d,h){
   const r=h/2,k=d/2-r;const p=[];
   for(const s of [1,-1])for(let i=-2;i<=2;i++){
    const a=i*PI/4;p.push([z+s*(k+r*Math.cos(a)),y+s*r*Math.sin(a)])
   }
   return p
  }
  function collar(z,d,r,c,inside=9.1){hoop(z,10,d,r,inside,c)}
  function serration(z,y,r,count,width,len,c,material=metal){
   for(let i=0;i<count;i++){
    const a=i*tau/count;
    submit(new T.BoxGeometry(width,1.23,len).translate(0,r,0).rotateZ(a),0,y,z,c,material)
   }
  }
  // Чёрный полимерный телескопический приклад. Открытые проушины,
  // щёка, рычаг регулировки, рёбра и резиновая пятка.
  function stock(){
   cyl('z',0,10,215,14.6,182,parker,metal,28);
   box(0,-5.4,185,9,8,117,charcoal);
   collar(136,10,18.5,steel);collar(145,8,17,parker);collar(128,4,19,charcoal);
   if(full){
    serration(135,10,18.4,12,3.4,7.6,black);
    for(let i=0;i<4;i++)cyl('y',0,-9.54,156+i*14,3,.3,recess);
    for(let s of [-1,1])for(let i=0;i<4;i++)box(s*14.61,10,159+i*12,.18,4.1,.73,zinc)
   }
   const outer=[[192,14],[199,25],[208,28],[337,28],[344,24],[347,15],[339,-88],[326,-94],[304,-86],[294,-80],[225,-24],[195,-14]];
   const slot=[[254,-25],[298,-25],[303,-30],[302,-55],[297,-55],[255,-29]];
   const port=[[323,-22],[330,-22],[331,-25],[328,-61],[321,-61],[320,-58]];
   side(outer,19,poly,0,1.35,nylon,[slot,port]);
   turn([[14.9,191],[17,191],[18.3,195],[18.3,329],[17.5,343],[14.9,344],[14.9,191]],10,poly,nylon);
   along([[-18,16],[-21,6],[-21,0],[-16,-8],[16,-8],[21,0],[21,6],[18,16],[12,21],[-12,21]],198,339,poly,.98,nylon);
   side([[339,27],[348,28],[354,24],[355,16],[347,-86],[343,-94],[334,-97],[330,-90]],35,rubber,0,1.45,nylon);
   side([[346,26],[353,24],[358,18],[350,-87],[345,-94],[340,-94],[343,-85],[350,15]],32,black,0,.73,nylon);
   side([[213,-9],[261,-9],[272,-17],[264,-28],[254,-30],[208,-23],[201,-20],[201,-15]],23,black,0,.87,nylon);
   cyl('x',0,-16,253,5,27,parker);
   for(const s of [-1,1]){
    const X=s*11;
    side([[223,-16],[234,-16],[312,-76],[335,-86],[335,-92],[323,-92],[303,-82]],3,parker,X,.64,nylon);
    side([[311,-18],[319,-18],[316,-76],[310,-73]],3,poly,X,.6,nylon);
    if(!full)continue;
    pin(s*13.65,-16,253,3.6,zinc);
    side([[220,-11],[304,-11],[314,-17],[221,-17]],3,poly,X,.75,nylon);
    side([[244,-21],[300,-21],[307,-27],[305,-64],[301,-64],[302,-29],[298,-24],[244,-24]],3,body,12*s,.58,nylon);
    side([[243,-24],[251,-24],[302,-60],[304,-67]],3,parker,s*12,.62,nylon);
    for(const [z,y] of [[232,-8],[287,-15],[329,-8],[309,-62]]){
     cyl('x',s*11.72,y,z,2.45,1.17,rubber,nylon,14);
     cyl('x',s*12.39,y,z,1.84,.41,parker,nylon,14)
    }
    side([[313,-76],[317,-76],[321,-16],[338,-14],[336,-71],[334,-81],[322,-83]],2,poly,X,.6,nylon,[port]);
    side([[198,10],[202,17],[331,17],[335,13],[333,4],[208,4]],1.6,parker,s*20,.6,nylon);
    for(let j=0;j<9;j++)box(21.35*s,10,212+j*13,1.1,8.3,1.8,poly,nylon);
    for(let j=0;j<5;j++)box(s*12.1,-20.2+j*.23,210+j*5,1,5,1.65,parker,nylon);
    pin(s*21.25,1,312,6.45,charcoal);
    cyl('x',s*22.42,1,312,4.69,.38,recess,metal,20);
    pin(s*18.95,13,347,2.4,parker);pin(s*18.95,-78,340,2.4,parker)
   }
   if(full)for(let i=0;i<21;i++)box(0,14-i*4.83,358-i*.376,30-i*.32,2,1.55,poly,nylon)
  }
  function receiver(){
   // Корпус. Ступеньки фрезеровки, упоры и скругления отбрасывают тень на боковины.
   side([[-74,0],[-68,-39],[-65,-45],[-33,-48],[13,-54],[23,-48],[24,-25],[76,-25],[80,-42],[106,-38],[109,-18],[123,-13],[127,-6],[127,11],[-73,11]],32,body,0,1.48);
   side([[-75,-8],[-69,-46],[-63,-49],[18,-57],[22,-53],[19,-42],[16,-9]],35,body,0,1.15);
   side([[-71,-41],[19,-50],[23,-56],[18,-60],[-68,-51],[-72,-49]],38,parker,0,.82);
   side([[-68,-51],[18,-60],[17,-61],[-67,-52]],34,recess,0,.21);
   // Upper, rail base and charging channel.
   along([[-17,-7],[17,-7],[17,9],[15,20],[11,26],[10,33],[-10,33],[-11,26],[-16,20],[-17,13]],-87,116,parker,1.1);
   side([[84,-8],[91,-6],[100,0],[104,6],[106,18],[108,24],[118,24],[128,19],[128,-10],[108,-17],[100,-19]],34,parker,0,1.22);
   cyl('z',0,10,118,17.8,21,parker);
   side([[-89,30],[-88,37],[95,37],[97,31],[88,27],[-81,27]],24,body,0,.65);
   // Скоба и спуск в просвете.
   side([[17,-49],[24,-50],[35,-54],[73,-54],[82,-44],[87,-44],[83,-53],[75,-59],[34,-59],[18,-55]],11,parker,0,.68);
   side([[46,-24],[61,-24],[63,-33],[59,-40],[55,-45],[50,-48],[47,-48],[52,-42],[54,-35],[52,-30]],7.7,charcoal,0,.69);
   // Рукоять с приливом под палец и тиснением.
   side([[74,-26],[96,-20],[112,-13],[124,-16],[119,-31],[122,-48],[156,-121],[154,-129],[109,-136],[106,-127],[101,-100],[92,-80],[86,-79],[85,-74],[87,-71],[78,-58],[82,-43]],26.7,poly,0,1.4,nylon);
   side([[107,-128],[156,-122],[157,-129],[152,-132],[111,-138]],28,black,0,.68,nylon);
   if(!full)return;
   for(const s of [-1,1]){
    side([[91,-56],[110,-49],[116,-52],[146,-118],[114,-122],[110,-101],[97,-73]],.78,charcoal,s*14.63,.4,nylon);
    // Штампованная накатка.
    for(let i=0;i<21;i++){
     const y=-59-i*3;
     const z=104+i*1.27;
     const w=i<4?8:12.3;
     side([[z-w,y],[z+w,y+2],[z+w,y+1.25],[z-w,y-.75]],.42,poly,15.46*s,.06,nylon)
    }
    for(let i=0;i<7;i++)box(s*15.56,-126+i*.41,115+i*5,.72,4.5,1.2,body,nylon);
    side([[-77,-9],[87,-9],[104,-8],[110,-5],[-77,-5]],1.04,charcoal,s*17,.14);
    side([[-77,-7.7],[91,-7.7],[98,-7.2],[-77,-7]],.43,recess,s*17.83,0);
    side([[-67,-9],[-63,-9],[-59,-41],[-64,-41]],.9,steel,s*18.84,.37);
    side([[9,-32],[15,-35],[16,-45],[11,-46]],1.3,body,s*18.94,.36);
    pin(18.2*s,-7.2,-72,4.4);pin(18*s,-6,98,4.43);
    pin(17.53*s,-16,50,2.54);pin(17.6*s,-11,32,2.6);
    pin(s*18.05,-50,23,2.65);pin(s*15.3,-49,81,2.62);
    side([[96,3],[107,2],[113,10],[112,14],[101,11]],2,body,s*17,.41);
   }
   // Рычаги, указатель перевода и задержка с насечкой.
   cyl('x',-18.46,-16,79,6.29,3.1,black);
   cyl('x',-20.27,-16,79,5.73,1.36,steel);
   side([[74,-18],[75,-13],[81,-12],[99,-15],[100,-20],[98,-21],[83,-18]],3.3,parker,-21.74,.37);
   for(let i=0;i<6;i++)box(-23.7,-16.45-i*.23,86+2.19*i,.8,4.87,.8,steel);
   cyl('x',17.6,-16,79,5,1.46,charcoal);
   box(18.48,-16,79,.34,1.37,7,zinc);
   side([[-9,-15],[9,-13],[14,-20],[9,-23],[-10,-21]],3,charcoal,18.6,.66);
   side(pill(4,-18,14,7),2,black,20.55,.6);
   for(let i=0;i<6;i++)box(22.23,-17.94,-1.3+i*2,.47,4,.68,steel);
   side([[-22,-24],[15,-23],[16,-16],[10,-13],[3,-14],[-5,-18],[-22,-18]],2,parker,-19.7,.57);
   pin(-21.31,-19,8,3.54);
   side([[-7,-23],[4,-23],[3,-12],[2,-6],[8,2],[6,9],[-6,9],[-8,5],[-5,0],[-4,-9]],3.4,parker,-21,.62);
   side([[-8,2],[-5,9],[5,9],[9,5],[7,-1],[-6,-1]],1.8,charcoal,-23.3,.44);
   for(let i=0;i<5;i++)box(-24.65,1+i*1.63,0,.64,.61,12.53,steel);
   // Отражатель, видимый затвор и откинутая крышка справа.
   side(pill(14,10,77,16),1.6,black,17.84,.63);
   side(pill(14,10,73,13),.44,recess,18.92,0);
   side([[52,2],[54,17],[60,22],[73,17],[77,2]],9,body,20,.74);
   side([[52,2],[56,17],[63,17],[72,2]],2,steel,24.5,.6);
   cyl('z',20,.65,14,1.84,81,steel);
   for(let i=0;i<4;i++)cyl('z',20,.65,-18+i*21,2.14,10,parker);
   side([[-24,-2],[-24,-16],[49,-16],[52,-13],[52,-2]],1.3,parker,22,.44);
   side(pill(13,-9,52,9),1.04,body,23.52,.56);
   box(24.5,-11,13,2,7,13,charcoal);
   // Кнопка досылателя.
   const plunger=(length,r,z,x,c)=>submit(new CylinderGeometry(r,r,length,18).rotateX(half).rotateY(.46),x,8,z,c);
   plunger(30,8.45,91,20,body);plunger(7,6.9,107,28,charcoal);
   plunger(5,9.05,111,30,parker);
   for(let i=-3;i<=3;i++)box(31-1.7*i,8,113+.77*i,.85,14-Math.abs(i)*1.4,.92,steel);
   // Узел у основания ствола.
   collar(-90,9,22.2,parker);collar(-99,11,23.5,black);collar(-107,9,25,parker);
   serration(-101,10,24,26,2.4,14,steel);
   cyl('z',0,24,-103,2.7,35,steel);
   // Рельеф на левой стороне и рычаг фиксации.
   side([[-81,10],[-72,6],[-33,5],[-28,10],[-29,16],[-80,16]],2.4,parker,-17.2,.9);
   side([[-45,-15],[-13,-15],[-10,-19],[-14,-23],[-48,-23]],2,body,-19.34,.37);
   box(-20.59,-19,-30,.65,3.6,31,charcoal)
  }
  function action(){
   if(!full)return;
   side(pill(14,10,71,11),.66,steel,19.23,.25);
   side(pill(31,10,32,10),.75,parker,19.79,0);
   for(const z of [-16,-14,2,4])box(19.77,10,z,.27,10,.6,black);
   for(const z of [-7,-1])cyl('x',19.8,10,z,1.79,.28,recess,metal,14);
   flush(model.carrier);
   side([[75,24],[117,24],[127,22],[135,23],[135,31],[124,33],[79,33]],19,parker,0,.56);
   side([[112,24],[116,22],[131,22],[136,25],[136,30],[131,33],[121,33],[112,31]],49,parker,0,.93);
   for(const s of [-1,1]){
    side([[111,24],[116,20],[130,19],[137,22],[137,32],[126,35],[113,33]],10,body,22*s,.64);
    for(let j=0;j<6;j++)box(s*(17+j*1.68),27,137,1.02,9.26,1.25,parker);
    cyl('y',s*21,34.25,125,2.38,.68,black);
    cyl('y',s*21,34.7,125,1.43,.34,zinc,metal,8)
   }
   side([[98,23],[102,28],[126,31],[135,30],[134,23],[118,20]],5,charcoal,-29,.44);
   for(let i=0;i<7;i++)box(-31.92,23.45+.34*i,110+i*3.2,1.26,6.48,1.37,steel);
   flush(model.bolt)
  }
  function magazine(){
   // Изогнутый металлический магазин. Все рёбра и пятка идут по одной дуге.
   const center=u=>-19-28*u*u-2*u, high=u=>-14-155*u;
   const pt=(u,d)=>[center(u)+d,high(u)-.36*u*d];
   const curved=(a,b,l,r,n=8)=>{
    const pts=[];
    for(let i=0;i<=n;i++)pts.push(pt(a+(b-a)*i/n,l));
    for(let i=n;i>=0;i--)pts.push(pt(a+(b-a)*i/n,r));
    return pts
   };
   side(curved(0,.987,-31.3,31.3),24.4,parker,0,.84,hard);
   side(curved(.973,1.012,-32.4,32.4,1),26.7,black,0,1.05,hard);
   side(curved(.987,1.017,-31.9,31.9,1),27.6,body,0,.49,hard);
   if(!full)return;
   for(const s of [-1,1]){
    for(const d of [-24,-11.7,1.8,15.4,25]){
     const width=d===25?2.12:3.61;
     side(curved(.113,.952,d-width,d+width),.65,charcoal,s*13,.59,hard);
     side(curved(.134,.943,d-width+.92,d+width-.92),.27,0x191c1e,s*13.91,.37,hard);
     side(curved(.136,.934,d+width-.2,d+width+.27),.21,0x515357,s*13.72,.07,hard)
    }
    side(curved(.967,.979,-30,31,1),.7,steel,s*13.63,.21,hard);
    for(const u of [.52,.73,.9]){
     const [z,y]=pt(u,-17.8);
     cyl('x',s*13.24,y,z,1.27,.83,recess,metal,12)
    }
    side([[-48,-13],[9,-14],[10,-30],[-48,-29]],1.48,steel,s*11.87,.32,hard)
   }
   box(0,-13,-19,18,3,55,recess);
   flush(model.mag);
   for(const [x,y]of [[4,-11.9],[-4.72,-15.3]]){
    turn([[0,-47],[2.2,-41],[2.63,-38],[3.2,-36],[3.5,-33],[4.5,-30],[4.75,3],[4.3,4],[4.87,5],[4.87,6],[.01,6]],y,0xc49e5c,metal,16,x);
    cyl('z',x,y,6.3,2,.53,0xac7642,metal,12)
   }
   flush(model.round)
  }
  function rail(y,z,n,angle,hand){
   const rot=(g,z0)=>g.translate(0,y-10,z0).rotateZ(angle);
   const len=n*10.08-2;
   submit(rot(new T.BoxGeometry(14.4,hand?6.9:7.9,len),z-len*.5),0,10,0,parker,metal);
   if(!full){
    submit(rot(new T.BoxGeometry(21,3.33,len).translate(0,4.39,0),z-len*.5),0,10,0,body);
    return
   }
   const tooth=[[-6.91,1.1],[-10.5,3.2],[-10.5,4.45],[-8.24,6.26],[8.24,6.26],[10.5,4.45],[10.5,3.2],[6.91,1.1]];
   const block=profile(tooth,5.24,.20);
   for(let i=0;i<n;i++){
    const a=z-i*10.08;
    submit(rot(block.clone(),a-5.54),0,10,0,i%5?body:0x3b3d40,metal,true)
   }
  }
  function front(){
   // Цевьё с четырьмя планками, сквозными вентиляционными щелями и теневым кожухом.
   cyl('z',0,10,-286,10.5,397,charcoal,metal,24);
   collar(-111,7,25.5,parker);
   collar(-303,8,24.4,parker);
   if(full){
    cyl('z',0,10,-203,17.1,185,recess,metal,24);
    cyl('z',0,25,-218,2.9,204,steel,metal,10);
    for(let j=0;j<4;j++){
     const phi=PI*.25+j*half;
     const vent=[];
     for(let i=0;i<9;i++)vent.push(pill(-125-20*i,0,14.6,6.1));
     const g=profile([[-297,-8.8],[-115,-8.8],[-115,8.8],[-297,8.8]],2.5,.34,vent);
     g.rotateY(-half).translate(21.2,0,0).rotateZ(phi);
     submit(g,0,10,0,parker,metal,true);
     submit(new T.BoxGeometry(16,5,183).translate(0,18,0).rotateZ(j*half),0,10,-206.5,body)
    }
    along([[-9,23],[-8,39],[8,39],[9,23]],-301,-114,charcoal);
    for(const s of [-1,1]){
     pin(s*24.7,9,-112,3.12,zinc);pin(s*24.7,9,-302,2.82);
     for(let i=0;i<9;i++){
      const z=-125-20*i;
      cyl('x',s*21.71,10,z,2.46,.38,black,metal,10)
     }
    }
   }else{
    cyl('z',0,10,-205,22,186,parker,metal,10);
    box(0,34,-205,17,14,190,body);
    box(0,10,-100,41,38,27,body)
   }
   rail(41.16,92,18,0,false);
   rail(41.16,-114.1,19,0,true);
   for(let i=1;i<=3;i++)rail(31,-114.1,19,i*half,true);
   // Ступенчатый ствол, газовый узел и дульная насадка с прорезями.
   turn([[0,-486],[9,-486],[9,-447],[8.5,-446],[8.5,-428],[10.2,-426],[10.2,-349],[12,-347],[12,-304],[0,-304]],10,body);
   collar(-314,9,15,parker);collar(-340,10,14,parker);
   collar(-471,6,10.85,zinc);collar(-478,10,12.36,parker);
   if(full){
    collar(-486,12,12.8,parker);collar(-484,1.4,12.97,black);
    for(let i=0;i<6;i++){
     const a=tau*i/6;
     turn([[7,-520],[12.7,-520],[12.7,-490],[7,-490],[7,-520]],10,parker,metal,6,0,a,.56);
     for(const k of [a,a+.56]){
      submit(new T.PlaneGeometry(5.87,30).rotateY(half).translate(0,0,9.85).rotateY(k).translate(0,-505,0).rotateX(half),0,10,0,black)
     }
    }
    collar(-521.5,6.3,12.8,body,6.1);collar(-524.37,1.5,11.9,steel,6.25);
    cyl('z',0,10,-492,6,.75,recess);
    cyl('x',0,-8,-338,3.3,21,body);
    side(pill(-338,-9,13,8),14,charcoal,0,.44);
    side([[-322,-9],[-304,-8],[-306,-18],[-312,-24],[-320,-22]],12,parker,0,.53);
    for(const s of [-1,1]){pin(s*12.45,2,-316,2.1);pin(s*12.45,2,-339,2.2)}
   }else{collar(-503,43,12.5,parker,5)}
  }
  function sights(){
   // Передняя стойка с треугольным окном и двумя защитными крыльями.
   const front=[[-348,6],[-343,59],[-341,68],[-336,71],[-326,70],[-322,65],[-301,22],[-300,7]];
   side(front,12,parker,0,.63,metal,[[[-337,25],[-311,25],[-328,58],[-335,58]]]);
   side([[-344,58],[-342,68],[-324,68],[-322,58]],17,body,0,.49);
   for(const s of [-1,1]){
    const ear=[[7.7,65],[7.7,78],[10,86],[13,90],[15,90],[12.8,85],[10.5,77],[10.5,65]];
    along(ear.map(([x,y])=>[x*s,y]),-340,-326,parker,.3)
   }
   cyl('y',0,69,-333,4.2,3.5,charcoal);
   cyl('y',0,76,-333,1.61,13.9,black,metal,10);
   cyl('y',0,82.58,-333,1.64,.85,0xcac2a8,hard,12);
   // Откидной диоптр. Тонкий просвет и неокрашенная кромка.
   along([[-14,47],[-16,49],[-16,55],[-12,58],[12,58],[16,55],[16,49],[14,47]],37,85,parker,.66);
   for(const s of [-1,1]){
    side([[48,55],[50,68],[54,74],[57,85],[61,89],[67,89],[71,85],[77,55]],2.4,parker,13*s,.55);
    if(full){
     for(let i=0;i<4;i++)box(s*13,61+i*4.6,76.46-i*.86,1.21,.85,.42,steel);
     cyl('z',s*10.26,52.14,85.7,2.12,1.3,steel,metal,16);
     cyl('z',s*10.26,52.14,86.4,1.16,.45,black,metal,6);
     pin(s*16.3,52.3,46,3.64,steel,true)
    }
   }
   cyl('x',1,63,64,4.5,36,steel);
   side([[60,59],[60,76],[67,76],[67,59]],8,parker,0,.38);
   hoop(65,83,4.7,10.3,7.5,parker);
   if(!full)return;
   // Фиксатор, стопор и градуировка задней опоры.
   for(const sideSign of [-1,1]){
    cyl('x',sideSign*14.67,63,64,5.69,1.3,steel);
    cyl('x',sideSign*15.42,63,64,4.16,1.2,charcoal);
    cyl('x',sideSign*16.08,63,64,2.68,.4,black,metal,8)
   }
   hoop(67.38,83,.36,9.1,7.55,steel);
   hoop(67.58,83,.18,7.97,7.58,rubbed);
   cyl('x',18,63,64,7.4,6.4,charcoal,metal,24);
   cyl('x',21.43,63,64,6.5,.72,steel);
   for(let k=0;k<24;k++){
    const a=k*PI/12;
    submit(new T.BoxGeometry(6.3,1,.81).translate(0,7.25,0).rotateX(a),18,63,64,k%3?body:steel)
   }
   for(let i=-5;i<=5;i++)box(i*1.32,53,85.83,.26,i===0?3.65:i%2?1.2:2.31,.36,i===0?0xf4e6bb:rubbed);
   box(0,60,68.41,1.8,1.3,.74,0xc8ccc0);
   cyl('z',0,69,67.49,2.68,1.03,black);
   cyl('z',0,69,68.07,1.94,.53,zinc);
   box(0,69,68.44,3.3,.48,.24,charcoal)
  }
  stock();receiver();front();
  flush(model.root);action();magazine();flush(model.mag);sights();flush(model.sight);
  if(!full)flush(model.world)
 }
 make(true);make(false);
 // Декали мелкой гравировки. Оригинальная горная эмблема проекта.
 function stamp(x,y,z,w,h,paint){
  const a=canvas(512,256,(ctx,W,H)=>{
   ctx.fillStyle='#dddccf';ctx.textAlign='center';ctx.textBaseline='middle';
   paint(ctx,W,H);
   ctx.globalCompositeOperation='destination-out';
   for(let i=0;i<2100;i++){ctx.fillStyle='rgba(0,0,0,.34)';ctx.fillRect(rnd()*W,rnd()*H,1+rnd()*4,rnd()*3)}
  });
  const foil=new T.MeshStandardMaterial({map:a,alphaTest:.25,roughness:.74,metalness:.18,color:0x98958b,envMap:ENV,envMapIntensity:.21});
  const o=new Mesh(new T.PlaneGeometry(w*.001,h*.001),foil);
  o.rotation.y=half*Math.sign(x);o.position.set(x*.001,y*.001,z*.001);
  model.root.add(o)
 }
 stamp(-18.99,-33,-27,51,18,c=>{
  c.beginPath();c.moveTo(4,128);c.lineTo(84,17);c.lineTo(108,58);c.lineTo(154,0);c.lineTo(238,128);c.lineTo(200,128);c.lineTo(151,48);c.lineTo(93,109);c.lineTo(83,69);c.lineTo(32,128);c.fill();
  c.font='bold 39px Arial';c.fillText('lmpressme',123,162);
  c.font='bold 83px Arial';c.fillText('M4A1',376,61);
  c.font='bold 35px Arial';c.fillText('CAL. 5.56',376,140);
  c.font='34px monospace';c.fillText('LMP   026  045  71',256,222)
 });
 stamp(-17.61,-16.35,67,14,5,c=>{c.font='bold 163px Arial';c.fillText('SAFE',256,126,504)});
 stamp(-17.61,-16.35,94,14,5,c=>{c.font='bold 163px Arial';c.fillText('AUTO',256,126,504)});
 stamp(-17.61,-1.5,80,14,4.5,c=>{c.font='bold 163px Arial';c.fillText('SEMI',256,126,504)});
 stamp(18.99,-32,-32,39,15,c=>{
  for(let a=0;a<14;a++)for(let b=0;b<14;b++)if(!a||b===13||rnd()<.46)c.fillRect(28+a*12,49+b*12,12,12);
  c.font='bold 39px Arial';c.fillText('M4A1  5.56',350,81);
  c.font='36px monospace';c.fillText('LMP 04571',350,145);
  c.fillRect(230,188,240,4)
 });
 model.world.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=true}});
}

// Шлифованная сталь и полимер по-разному отражают небо. Локальные
// контактные тени сохраняются и в слое рук, где нет теней мира.
function m4Finish(s){
 fieldWear(s,false);
 s.fragmentShader=s.fragmentShader
  .replace('vec3(.136,.132,.114)*chip','vec3(.073,.068,.057)*chip')
  .replace('dirt*.41','dirt*.24')
  .replace('#include <opaque_fragment>',`
    vec3 mm=marksLocal*1000.0;
    float sideFace=abs(mm.x);
    float cavity=1.0;
    if(mm.z<132.0 && mm.z>-90.0){
      float seam=abs(mm.y+7.);
      cavity-=.36*exp(-.34*seam);
      if(mm.y<31.)cavity-=.20*exp(-.13*abs(mm.y-29.0));
      if(mm.y<-47.0 && mm.z<22.)cavity-=.44*exp(-.083*abs(mm.y+58.+mm.z*.095));
      if(mm.y>-46. && mm.y<0. && mm.z>20. && mm.z<72.)cavity-=.20*exp(-.25*abs(mm.y+24.));
    }
    if(mm.z<-96. && mm.z>-304.){
      cavity-=.33*exp(-.11*abs(mm.z+112.))+.24*exp(-.13*abs(mm.z+299.));
      cavity-=.23*(1.-smoothstep(20.,26.,length(mm.xy-vec2(0.,10.))));
    }
    if(mm.z>119. && mm.z<207.)cavity-=.32*exp(-.088*abs(mm.z-191.))+.33*exp(-.123*abs(mm.z-149.));
    if(mm.z>190.)cavity-=.26*exp(-.13*abs(mm.y+11.));
    if(mm.y>37. && mm.y<55.)cavity-=.33*exp(-.4*abs(mm.y-44.));
    float lum=dot(outgoingLight,vec3(.29,.60,.11));
    float neutral=smoothstep(.002,.027,outgoingLight.b-outgoingLight.r);
    outgoingLight=mix(outgoingLight,lum*vec3(1.,1.003,1.025),.34+.56*neutral);
    outgoingLight*=clamp(cavity,.39,1.)*(.82+.22*smoothstep(.021,.15,lum));
    #include <opaque_fragment>`);
}
