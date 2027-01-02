// Детальная и дальняя версии в общих локальных координатах.
// Рука, зеркало затвора, оптика и точка вспышки остаются на штатных осях.
function refineAWP(awp){
 const {Vector2,Color,BufferAttribute,Mesh,Shape,Path,BoxGeometry,CylinderGeometry,ExtrudeGeometry,LatheGeometry}=T;
 const half=Math.PI/2,tau=Math.PI*2;
 const black=0x131617,voidC=0x080a0a,steel=0x393d3f,park=0x272b2c,hi=0x64696b,lip=0x9d9e91;
 const od=0x41442f,dull=0x343728,edge=0x4f5239,groove=0x23261a;
 const base=awp.bolt.children.find(o=>o.isMesh).material;
 const metal=base.clone(),shell=base.clone(),rubber=base.clone();
 Object.assign(metal,{metalness:.56,roughness:.47,envMapIntensity:.60,bumpScale:.000055});
 Object.assign(shell,{metalness:.025,roughness:.77,envMapIntensity:.45,bumpScale:.000155});
 Object.assign(rubber,{metalness:.035,roughness:.89,envMapIntensity:.39,bumpScale:.00012});
 shell.userData.rifleStock=rubber.userData.rifleStock=true;
 // Просветление линзы для неподвижной модели подбора.
 for(const o of awp.pickupSight?.children||[])if(o.geometry?.isCircleGeometry||o.geometry?.type==='CircleGeometry'){
  const mat=o.material=o.material.clone();
  mat.color.setHex(0x163441);mat.roughness=.15;mat.metalness=.56;
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float view=clamp(dot(normalize(vViewPosition),normal),0.,1.);
    float line=1.-smoothstep(.04,.16,abs(vViewPosition.y/max(length(vViewPosition),.001)-.22));
    outgoingLight+=vec3(.012,.057,.077)*(.23+.61*view+line);
    #include <opaque_fragment>`)
  }
 }
 const remote=std({vertexColors:true,roughness:.59,metalness:.26});
 // Торец рукояти и сам затвор — отдельная анимированная группа.
 for(const o of awp.root.children.slice())if(o!==awp.bolt)awp.root.remove(o);
 awp.mag.clear();awp.world.clear();
 awp.feed=new T.Group();awp.feed.name='awp_feed';awp.mag.add(awp.feed);
 for(const full of [true,false]){
  const bins=new Map(),tint=new Color();
  const v=pts=>pts.map(p=>new Vector2(...p));
  function add(raw,x,y,z,c,m=metal){
   const g=raw.index?raw.toNonIndexed():raw;
   g.translate(x,y,z);
   const {position:p,normal:n,uv}=g.attributes,co=new Float32Array(p.count*3);
   tint.set(c);
   for(let j=0;j<p.count;j++){
    const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j);
    const d=Math.max(Math.abs(n.getX(j)),Math.abs(n.getY(j)),Math.abs(n.getZ(j)));
    const burnish=(c===voidC||c===black?0:m===metal?.067:.037)*(1-d)*(.68+.31*Math.sin(.44*X+.31*Z));
    const side=.94+.06*n.getY(j);
    // Тень от кромки шасси, оптической планки и шахты.
    let ao=1;
    if(m===metal&&Z>-350&&Z<78&&Y>0&&Y<31)ao-=.42*Math.exp(-.14*Math.abs(Y-3));
    if(Z<-13&&Z>-107&&Y<-36)ao-=.43*Math.exp(-.09*Math.abs(Y+43));
    if(m===shell&&Z>215&&Y>0)ao-=.33*Math.exp(-.17*Math.abs(Y-12));
    const shade=side*ao;
    co[3*j]=tint.r*shade+burnish;co[3*j+1]=tint.g*shade+burnish;co[3*j+2]=tint.b*shade+burnish*.85;
    if(full)uv.setXY(j,(Z+.52*X+.04*Y)/77,(Y-.63*X-.095*Z)/71)
   }
   g.setAttribute('color',new BufferAttribute(co,3));
   if(!full){m=remote;g.deleteAttribute('uv')}
   if(!bins.has(m))bins.set(m,[]);
   bins.get(m).push(g)
  }
  function flush(group){
   if(!full&&group!==awp.world)return;
   for(const [mat,items] of bins){
    const geo=T.mergeGeometries(items);
    geo.scale(.001,.001,.001);
    const o=new Mesh(geo,mat);o.castShadow=o.receiveShadow=true;group.add(o)
   }
   bins.clear()
  }
  const box=(x,y,z,w,h,d,c,m)=>add(new BoxGeometry(w,h,d),x,y,z,c,m);
  function side(pts,w,c,x=0,b=.5,m=metal,holes=[]){
   const sh=new Shape(v(pts));
   for(const hole of holes)sh.holes.push(new Path(v(hole)));
   const g=new ExtrudeGeometry(sh,{depth:w,bevelEnabled:full&&b>0,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments:2});
   add(g.rotateY(-half),x+w/2,0,0,c,m)
  }
  function cyl(ax,x,y,z,r,l,c,m=metal,n=20,r2=r){
   const g=new CylinderGeometry(r2,r,l,full?n:8);
   if(ax==='x')g.rotateZ(-half);
   if(ax==='z')g.rotateX(half);
   add(g,x,y,z,c,m)
  }
  function turned(z,path,c,n=32,y=18){
   add(new LatheGeometry(v(path),full?n:10).rotateX(half),0,y,z,c)
  }
  function screw(x,y,z,r=3.5){
   const s=Math.sign(x);
   cyl('x',x,y,z,r+.65,.64,voidC,metal,16);
   cyl('x',x+s*.43,y,z,r-.11,.58,hi,metal,16,r-.48);
   cyl('x',x+s*.81,y,z,r*.55,.22,black,metal,6)
  }
  // Монолитный профиль с закруглённым сквозным окном. Сверху оставлен
  // просвет под отходящую часть затвора вплоть до передней грани гребня.
  const body=[[-342,0],[-339,3],[-128,3],[-105,1],[77,1],[80,-3],[190,-3],[213,7],[225,13],[370,13],[383,8],
   [385,-98],[376,-104],[334,-104],[275,-93],[209,-87],[167,-86],[125,-104],[85,-124],[69,-130],[36,-130],
   [30,-127],[31,-118],[37,-106],[37,-94],[27,-76],[22,-54],[11,-41],[-86,-41],[-110,-33],[-124,-25],[-331,-24],[-342,-15]];
  const hole=[[69,-25],[98,-20],[152,-20],[168,-22],[183,-28],[193,-38],[197,-46],[196,-53],[188,-57],
   [171,-57],[155,-59],[139,-64],[119,-76],[92,-88],[76,-88],[70,-83],[69,-73],[72,-55],[65,-40],[63,-32]];
  side(body,34,od,0,2.45,shell,[hole]);
  // Две отлитые половины, усиление шахты, упор гребня и мягкая пятка.
  side([[-342,-5],[-337,1],[-105,1],[-90,-6],[-96,-26],[-126,-19],[-330,-19],[-342,-14]],39,dull,0,1.45,shell);
  side([[215,11],[219,22],[233,30],[362,30],[380,22],[380,11],[368,7],[227,7]],35,black,0,3.4,rubber);
  side([[385,10],[390,12],[404,12],[403,-104],[385,-104]],34,park,0,1);
  side([[405,13],[415,11],[421,6],[417,-48],[420,-98],[415,-105],[405,-105]],35,0x26282a,0,2.3,rubber);
  if(full){
   for(const z of [388,394,400]){
    box(0,-46,z,37.2,114,2.7,black);
    box(0,-46,z+1.55,36.8,111,.47,hi)
   }
   for(let j=0;j<17;j++){
    const y=-98+j*6.45;
    box(0,y,420.3+.064*Math.abs(y+47),29,2.1,3.4,black,rubber)
   }
   for(const z of [-285,-224,-154])box(0,-26.88,z,7,1,46,park);
   box(0,-27,-224,1.05,.64,195,groove,shell);
   box(0,17.85,287,12,1,130,park);
   for(const s of [-1,1]){
    side([[-109,-12],[-98,-2],[-28,-2],[-16,-7],[-14,-33],[-22,-41],[-84,-41],[-110,-29]],2.5,dull,s*19,.85,shell);
    side([[-339,-9],[-334,-5],[-112,-5],[-103,-9],[-111,-12],[-333,-12]],.82,groove,s*20.48,.27,shell);
    side([[-336,-10],[-334,-7],[-114,-7],[-109,-9],[-114,-10]],.52,dull,s*21.1,0,shell);
    box(21.2*s,-12.4,-224,.45,.69,210,edge,shell);
    side([[25,-49],[18,-31],[29,-18],[45,-18],[59,-31],[62,-45],[59,-67],[63,-84],[68,-103],[57,-117],[39,-116],[42,-91]],1.6,dull,19*s,.43,shell);
    for(let j=0;j<13;j++)box(20*s,-56-4.2*j,43+.45*j,1.2,1.65,23,groove,shell);
    side([[220,3],[232,8],[351,8],[360,0],[346,-8],[229,-8]],1.3,dull,19.3*s,.57,shell);
    side([[144,-6],[159,-10],[150,-13],[80,-12],[81,-7]],.9,groove,19.3*s,.28,shell);
    // Утопленная фурнитура и канавки на литье.
    side([[201,-23],[203,-17],[225,-13],[242,-28],[249,-56],[242,-71],[207,-67],[202,-59],[205,-49]],1.3,dull,s*19.6,.62,shell);
    cyl('x',s*20.6,-46,220,9.8,1.62,park);
    cyl('x',s*21.8,-46,220,7.55,1.25,lip);
    cyl('x',s*22.7,-46,220,5.97,1.15,voidC);
    for(let j=0;j<7;j++)box(s*20.59,-75.3,218+j*5,.69,6.7,1.42,groove,shell);
    side([[234,-12],[304,-11],[315,-19],[316,-75],[309,-83],[282,-82],[265,-73],[262,-45],[253,-30]],1.28,dull,s*19.44,.75,shell);
    side([[270,-36],[279,-27],[300,-27],[305,-36],[306,-67],[299,-74],[274,-72]],.72,od,s*20.48,.34,shell);
    screw(s*21.12,-47,288,5.7);
    box(s*21.23,-65,288,.69,1.2,17,groove,shell);
    side([[329,-22],[353,-46],[357,-78],[332,-85],[325,-67]],1.4,dull,19.59*s,.31,shell);
    for(const [z,y,x,r] of [[331,-11,19.5,4.3],[360,-71,19.6,3.6],[173,-9,19.5,4],[49,-33,20.5,3],[54,-115,20.2,3.5],[-34,-28,21.3,3.8],[-86,-26,21.3,3.8],[-153,-9,21.5,3.5],[-309,-9,21.5,3.5]])screw(s*x,y,z,r);
    cyl('x',s*19.9,-10,108,7.6,1.7,park);
    screw(s*21.2,-10,108,5.4);
    for(let j=0;j<3;j++)box(19.66*s,-39,379-j*3.6,1.1,93,1,groove,shell);
    box(s*19,-1,284,2.24,1.32,101,groove,shell);
    box(s*19.7,13.33,297,1.4,1.6,141,steel);
    for(let i=0;i<11;i++)box(s*19.85,16.5,233+i*12,1.6,3.1,6,black,rubber)
   }
  }
  // Стальная коробка и глубокое боковое окно. На правой стенке нет
  // заливки в середине — в просвет видна отдельно движущаяся деталь.
  cyl('z',0,18,-78,16.3,47,park);
  cyl('z',0,18,57,16.2,34,park);
  box(0,5,-8,31,8,154,black);
  box(0,31,-8,31,7.2,154,park);
  box(-13,18,-8,6,25,155,steel);
  box(14,18,-78,5,24,45,park);
  box(14,18,56,5,24,35,park);
  side([[-99,36],[-91,39],[68,39],[75,35],[75,30],[-99,30]],23,black);
  box(0,41,-7,17,6,168,steel);
  if(full){
   for(const s of [-1,1]){
    box(15.5*s,31,-8,2.6,3.9,154,steel);
    box(15*s,7,-8,3,3,154,park);
    box(15.7*s,29.08,-7,1.3,.53,137,hi);
    box(14.5*s,8.76,-5,1.6,.55,112,hi);
    for(const z of [-91,-64,47,62])screw(s*16.5,18,z,2.5);
    box(9.5*s,42,-7,2.3,3.4,170,park)
   }
   for(let j=0;j<17;j++)box(0,46,-87+j*10.1,20,4.6,5.5,park);
   box(-17,17,29,4,12,19,park);
   for(let j=0;j<8;j++)box(-19.1,17,22+j*2.05,1,7,.87,hi);
   box(-16.47,19,-25,1.12,9,65,black);
   for(let j=0;j<9;j++)box(-17.26,18.6,-49+j*3,.56,3.6,j%3?1.2:2.3,hi);
   // Задняя часть затвора получает фрезерованный кожух.
   for(const sign of [-1,1]){
    box(sign*16.4,18,57,.65,15.7,27,park);
    for(let j=0;j<7;j++)box(sign*16.84,18,47+j*3.1,.45,10,.86,hi)
   }
   const list=bins.get(metal),firstCover=list.length;
   turned(0,[[8,82],[12.5,82],[13.3,84],[13.3,94],[12.6,95],[12.6,100],[13.2,101],[13.2,107],[11,110],[8,110],[8,82]],park,24,0);
   cyl('z',0,0,115.65,4.4,.63,0x903e2e);
   for(let j=0;j<9;j++){
    const a=j*tau/9;
    cyl('z',Math.cos(a)*12.85,Math.sin(a)*12.85,89,.7,10,black,metal,6)
   }
   // Эти детали вращаются вместе с рукоятью, вокруг её локального нуля.
   const cover=T.mergeGeometries(list.splice(firstCover));
   cover.scale(.001,.001,.001);awp.bolt.add(new Mesh(cover,metal))
  }else{
   box(0,46,-8,17,4,166,park);
   cyl('z',0,18,17,11,174,hi);cyl('x',15,18,84,5,32,park);
   add(new CylinderGeometry(4,5,54,6).rotateZ(.813),45,0,84,steel);
   add(new T.SphereGeometry(10,8,5),64,-18,84,black);
   cyl('z',0,83,-18,13,200,park);
   cyl('z',0,83,-113,22,50,black);cyl('z',0,83,64,18,50,black);
   cyl('y',0,97,-5,12,22,steel);
   for(const z of [-58,47])box(0,61,z,18,35,16,park)
  }
  // Вырез спусковой скобы, рычажок и защёлка.
  side([[-24,-39],[-22,-68],[-16,-75],[-5,-77],[21,-77],[30,-70],[23,-41],[18,-41],[24,-67],[18,-72],[-12,-72],[-17,-67],[-19,-39]],13,park,0,.95);
  side([[-12,-39],[-8,-51],[-8,-58],[-14,-64],[-9,-63],[-3,-59],[-2,-44]],6,hi);
  side([[-29,-39],[-29,-53],[-24,-62],[-22,-61],[-24,-41]],21,black);
  // Ступенчатый контур с открытым дульным срезом и двумя просветами.
  turned(0,[[0,-497],[11.4,-497],[12.6,-494],[12.6,-456],[12.2,-448],[13.1,-353],[14.3,-148],[17,-144],[17,-112],[18,-108],[18,-94],[0,-94]],steel);
  for(const z of [-493,-526,-546])turned(z,[[5,-4],[16,-4],[17,-3],[17,3],[16,4],[5,4],[5,-4]],park,24);
  cyl('z',0,18,-542,6,1,voidC);
  if(full)for(let i=0;i<5;i++)cyl('z',0,18,-483+i*2.8,12.9,1.12,i%2?park:black);
  for(const s of [-1,1]){
   side([[-546,18+s*14],[-546,18+s*10],[-540,18+s*8],[-500,18+s*8],[-494,18+s*10],[-494,18+s*14]],17,park,0,1.4);
   // Сложенные сошки и рифлёные резиновые наконечники.
   box(s*16,-13,-336,14,14,25,steel);
   cyl('x',s*21,-15,-340,10,12,park);
   cyl('z',s*22,-16,-396,5.5,121,park);
   cyl('z',s*22,-16,-450,7.2,29,black,rubber);
   if(full){
    screw(s*27.24,-15,-340,5.4);
    box(s*22,-22.7,-394,3,3.1,83,park);
    for(let j=0;j<10;j++)cyl('z',s*22,-16,-351-j*3.5,6.5,1.48,hi,metal,12);
    for(let j=0;j<5;j++)cyl('z',s*22,-16,-439-j*5.65,7.54,1.66,park,rubber,12)
   }
  }
  if(full)flush(awp.root);
  // Отдельный короб с рельефными выштамповками, пяткой и губками.
  side([[-99,-11],[-97,-119],[-94,-123],[-24,-127],[-21,-124],[-20,-11]],24,0x333739,0,1.21);
  side([[-100,-117],[-100,-124],[-96,-125],[-21,-129],[-19,-128],[-19,-122]],27,black,0,.85);
  if(full){
   for(const s of [-1,1]){
    for(const z of [-90,-80,-40,-30]){
     side([[z-2,-111],[z-2,-40],[z,-37],[z+2,-40],[z+2,-111],[z,-113]],1.5,steel,13.7*s,.65);
     box(s*14.88,-78,z+.58,.28,58,1.12,hi)
    }
    for(let j=0;j<5;j++)cyl('x',13.3*s,-54-j*13.5,-57,1.66,.39,black,metal,12);
    box(11.6*s,-12,-42,3.64,8.6,41,park);
    box(10.1*s,-8,-42,4.4,2,41,hi)
   }
   box(0,-123,-60,25,2.8,69,park);
   flush(awp.mag);
   cyl('z',-3.6,-9,-52,5.8,48,0xaa7944);
   cyl('z',-3.6,-9,-79,5.8,6,0xbc9352,metal,20,4.3);
   cyl('z',-3.6,-9,-88,1.05,14,0xaa643a,metal,20,4);
   cyl('z',-3.6,-9,-27,5.9,1.3,0xc69a55);
   cyl('z',-3.6,-9,-26,2.5,1,lip);
   flush(awp.feed)
  }else flush(awp.world)
 }
}
