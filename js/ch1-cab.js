// «Тишина» • Салон. Оси кузова: -Z вперёд, +X вправо. Метры, время от начала S01.
function buildStoryCab(parent){
 const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,tau=2*pi;
 const eyes=[V(-.415,1.53,.142),V(.415,1.53,.142)],grips=[V(),V()],waferGrip=V(),mugCenter=V(),mugQ=new T.Quaternion();
 function group(p,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.set(rx,ry,rz,'YXZ');p.add(g);return g
 }
 const cabin=group(parent);
 cabin.name='S01_cabin';
 let seed=2841;
 const rn=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const grain=canvas(256,256,(c,w,h)=>{
  const d=c.createImageData(w,h);
  for(let i=0;i<d.data.length;i+=4){
   const b=196+42*(rn()+rn()+rn()-1.5);
   d.data[i]=b;d.data[i+1]=b;d.data[i+2]=b;d.data[i+3]=255
  }
  c.putImageData(d,0,0)
 });
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
 const material=(r,m,e,opts={})=>new T.MeshStandardMaterial({vertexColors:true,envMap:ENV,envMapIntensity:e,roughness:r,metalness:m,...opts});
 const resin=material(.76,.04,.34,{map:grain,bumpMap:grain,bumpScale:.000115}),
  alloy=material(.38,.52,.46),fabric=material(.91,.01,.32,{map:grain,bumpMap:grain,bumpScale:.00035}),
  paint=material(.49,.16,.18,{roughnessMap:grain}),satin=material(.5,.14,.38);
 const {dash,brushed,seat,hide,vinyl=dash,stitch=hide}=ChapterFinish.pieces;
 const leather=material(.54,.016,.25,{map:hide,bumpMap:hide,bumpScale:.00022});
 const skin=material(.65,.025,.33,{map:vinyl,bumpMap:vinyl,bumpScale:.00021});
 for(const [m,s,b] of [[resin,dash,.00015],[fabric,seat,.00043],[alloy,brushed,.00007]]){
  m.map=m.bumpMap=s;m.bumpScale=b
 }
 const voidC=0x0d1011,rim=0x181a1b,trim=0x25282a,coal=0x353739,gray=0x535555,metal=0x838781,khaki=0x555849,body=0x49523e,olive=0x363d32;
 // Объединяем неподвижные детали в системе координат соответствующего узла.
 const bins=new Map(),tmp=new T.Matrix4(),C=new T.Color();
 function bake(p,geo,color,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo;
  const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
  g.applyMatrix4(tmp.makeRotationFromQuaternion(q).setPosition(x,y,z));
  const count=g.attributes.position.count,N=g.attributes.normal,U=g.attributes.uv,K=new Float32Array(3*count);
  C.set(color);
  const pos=g.attributes.position;
  for(let i=0;i<count;i++){
   const nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i);
   const edge=1-Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz));
   const a=(.87+.13*ny)+.38*edge;
   K[i*3]=C.r*a;K[i*3+1]=C.g*a;K[i*3+2]=C.b*a;
   const freq=m===fabric?9:m===resin?5:m===leather?7:m===skin?7.2:4;
   const top=Math.abs(ny)>.72,side=Math.abs(nx)>.72;
   U.setXY(i,(side?pos.getZ(i):pos.getX(i))*freq,(top?pos.getZ(i):pos.getY(i))*freq)
  }
  g.setAttribute('color',new T.BufferAttribute(K,3));g.clearGroups();
  if(!bins.has(p))bins.set(p,new Map());
  const table=bins.get(p);
  if(!table.has(m))table.set(m,[]);
  table.get(m).push(g)
 }
 function attach(p,g,m,x,y,z,rx=0,ry=0,rz=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');p.add(o);return o
 }
 function shape(w,h,r){
  const x=w/2,y=h/2,k=Math.min(r,x*.95,y*.95),s=new T.Shape();
  s.moveTo(k-x,-y);s.lineTo(x-k,-y);s.quadraticCurveTo(x,-y,x,k-y);s.lineTo(x,y-k);s.quadraticCurveTo(x,y,x-k,y);
  s.lineTo(k-x,y);s.quadraticCurveTo(-x,y,-x,y-k);s.lineTo(-x,k-y);s.quadraticCurveTo(-x,-y,k-x,-y);
  return s
 }
 function box(p,c,x,y,z,w,h,l,r=0,m=resin,rx=0,ry=0,rz=0){
  let g;
  if(r>0){
   const b=Math.min(r*.46,l*.38,w*.21,h*.21);
   g=new T.ExtrudeGeometry(shape(w-2*b,h-2*b,r-b),{depth:l-2*b,curveSegments:3,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2});
   g.translate(0,0,b-l/2)
  }else g=new T.BoxGeometry(w,h,l);
  bake(p,g,c,m,x,y,z,rx,ry,rz)
 }
 function rod(p,c,a,b,r,m=alloy,n=8,r1=r){
  const d=V().subVectors(b,a),mid=V().addVectors(a,b).multiplyScalar(.5),g=new T.CylinderGeometry(r1,r,d.length(),n);
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());
  bake(p,g,c,m,mid.x,mid.y,mid.z,q)
 }
 function knob(p,c,x,y,z,r,l,m=alloy,n=20){rod(p,c,V(x,y,z-l/2),V(x,y,z+l/2),r,m,n)}
 function ring(p,c,x,y,z,r,w,m=alloy,n=40,rx=0){
  bake(p,new T.TorusGeometry(r,w,8,n),c,m,x,y,z,rx)
 }
 function plane(p,m,x,y,z,w,h,rx=0,ry=0,rz=0){return attach(p,new T.PlaneGeometry(w,h),m,x,y,z,rx,ry,rz)}
 function disc(p,m,x,y,z,r){return attach(p,new T.CircleGeometry(r,42),m,x,y,z)}
 // Штамповка Патриота совпадает с припаркованной машиной (ch1-bus),
 // только в координатах салона передняя кромка находится со стороны -Z.
 function loft(w,h,point,c,m){
  const g=new T.PlaneGeometry(1,1,w,h),{position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...point(uv.getX(i),uv.getY(i)));
  g.computeVertexNormals();bake(cabin,g,c,m)
 }
 function sweep(points,r,c,m=resin,n=16){
  const path=new T.CatmullRomCurve3(points);
  bake(cabin,new T.TubeGeometry(path,n,r,8,false),c,m)
 }
 function hood(x,t){
  const ease=x=>{const k=Math.min(1,Math.max(0,x));return k*k*(3-2*k)};
  const q=Math.abs(x),z=1.008+(1.286-.062*q*q-.076*ease((q-.81)/.19))*t;
  const y=1.347-.022*(1-t)**3-.052*t-.064*t**5-.021*q*q-.012*ease((q-.65)/.09)+.013*ease((q-.75)/.08)-.049*ease((q-.91)/.09);
  return V((.91-.052*t+.018*Math.sin(t*pi))*x,y,-z)
 }
 const enamel=material(.354,.21,.095,{map:grain,roughnessMap:grain});
 loft(48,20,(u,v)=>hood(2*u-1,v),body,enamel);
 for(const s of [-1,1]){
  sweep([0,.22,.5,.77,.931,1].map(t=>hood(.853*s,t)),.0036,rim);
  const p=hood(.565*s,.149);
  box(cabin,rim,p.x,p.y+.004,p.z,.03,.014,.029,.006,resin,-.05);
  for(let i=0;i<16;i++){
   const q=hood((.094+i*.023)*s,.158);
   box(cabin,voidC,q.x,q.y+.002,q.z,.012,.005,.046,0,resin,-.043)
  }
 }
 box(cabin,voidC,0,.477,.39,1.86,.09,2.67);
 box(cabin,coal,0,1.879,.65,1.539,.117,2.55,.052,fabric);
 box(cabin,trim,0,1.287,1.887,1.83,1.15,.13);
 // Обшивка и загиб рамки к передним стойкам.
 box(cabin,rim,0,1.826,-.601,1.524,.103,.162,.034,resin,.36);
 box(cabin,0x72716a,0,1.829,-.558,1.498,.099,.154,.036,fabric,.35);
 box(cabin,voidC,0,1.788,-.66,1.484,.04,.116,.014,resin,.61);
 box(cabin,0x65655d,0,1.786,-.627,1.462,.018,.047,.008,skin,.56);
 box(cabin,trim,0,.805,1.36,1.61,.19,.492,.071,fabric);
 box(cabin,trim,0,1.127,1.616,1.61,.657,.139,.033,fabric,-.11);
 for(const s of [-1,1]){
  const x=s*.415;
  box(cabin,voidC,s*.881,.918,.368,.134,.824,2.746,.054);
  box(cabin,trim,s*.849,1.095,-.052,.101,.433,1.478,.054,skin);
  box(cabin,coal,s*.839,1.281,-.161,.137,.109,1.682,.044,skin);
  box(cabin,rim,s*.871,1.331,-.417,.041,.029,1.25,.012);
  box(cabin,trim,s*.8,.961,.097,.172,.074,.431,.028);
  box(cabin,rim,s*.744,.985,.079,.083,.035,.244,.014);
  box(cabin,metal,s*.768,1.137,-.252,.034,.026,.135,.01,alloy,.09);
  box(cabin,rim,s*.783,1.135,-.23,.048,.076,.237,.018);
  function pillar(x,y,z,a,b,d,w,r,c,m=resin){
   const from=V(x*s,y,z),to=V(a*s,b,d),mid=from.clone().lerp(to,.5);
   const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),to.sub(from).normalize());
   box(cabin,c,mid.x,mid.y,mid.z,w,mid.distanceTo(from)*2,r,.042,m,q)
  }
  pillar(.854,1.252,-1.137,.709,1.87,-.54,.159,.108,voidC);
  pillar(.832,1.277,-1.071,.705,1.859,-.489,.131,.094,coal,skin);
  pillar(.845,1.303,-1.028,.715,1.831,-.452,.073,.065,trim);
  const rail=(t,z=0)=>V(s*(.804-.119*t),1.308+.532*t,-.93+.537*t+z);
  sweep([rail(.23),rail(.27,.045),rail(.32,.065),rail(.7,.065),rail(.75,.045),rail(.79)],.016,gray,skin);
  for(const t of [.23,.79])rod(cabin,rim,rail(t,-.084),rail(t,.007),.026,resin,12,.021);
  pillar(.888,1.287,.173,.751,1.873,.228,.131,.143,rim);
  box(cabin,rim,s*.763,1.821,.591,.133,.122,2.38,.041);
  box(cabin,trim,s*.816,1.565,1.08,.156,.635,.134,.041);
  box(cabin,trim,s*.816,1.565,1.715,.156,.635,.237,.041);
  // Козырьки и прошитые боковины сидений.
  const visor=group(cabin,x,1.822,-.478,-.52);
  box(visor,0x494945,0,0,0,.519,.042,.19,.019,skin);
  box(visor,0x6d6a5f,0,-.012,.001,.506,.029,.178,.014,fabric);
  box(visor,0x817b68,0,-.026,-.079,.471,.003,.003,0,skin);
  rod(visor,gray,V(-.275,.004,-.076),V(.275,.004,-.076),.007,alloy,12);
  for(const j of [-1,1]){
   box(visor,rim,j*.26,.009,-.077,.036,.037,.044,.009);
   rod(visor,trim,V(j*.26,.009,-.077),V(j*.26,.047,-.128),.009,resin,9);
  }
  box(visor,trim,s*.133,-.028,.001,.037,.006,.177,.002,fabric);
  box(visor,gray,s*.133,-.033,.058,.043,.007,.026,.004,alloy);
  box(cabin,coal,x,.693,.089,.536,.166,.529,.055,fabric);
  box(cabin,coal,x,1.139,.365,.535,.807,.162,.061,fabric,-.127);
  box(cabin,rim,x,1.621,.451,.308,.218,.167,.061,fabric,-.05);
  for(const q of [-1,1]){
   rod(cabin,metal,V(x+q*.086,1.467,.432),V(x+q*.086,1.581,.432),.009);
   box(cabin,trim,x+q*.232,1.114,.296,.112,.709,.194,.042,fabric,-.129);
   rod(cabin,gray,V(x+q*.207,.843,.156),V(x+q*.207,1.399,.23),.002,fabric,6);
  }
 }
 // Приборная панель. Мягкая поверхность отдельна от несущей балки.
 box(cabin,rim,0,.913,-.878,1.79,.502,.33,.038);
 box(cabin,0x4b4f50,0,1.142,-.837,1.807,.172,.447,.038,skin,-.044);
 box(cabin,0x555a5b,0,1.207,-.861,1.767,.049,.397,.019,skin,-.056);
 box(cabin,rim,0,1.184,-.613,1.678,.004,.006,.001,resin);
 box(cabin,voidC,0,1.13,-.615,1.69,.016,.004);
 box(cabin,gray,0,1.138,-.613,1.68,.006,.008,0,alloy);
 // Мягкий валик под лобовым стеклом, решётка обдува и уплотнение.
 const cowl=(x,t)=>V(.877*x,1.225+.088*t-.01*x*x+.008*Math.sin(pi*t),-.867-(.294-.047*x*x)*t);
 loft(26,8,(u,t)=>cowl(u*2-1,t),0x484a49,skin);
 sweep([-.99,-.75,-.5,-.25,0,.25,.5,.75,.99].map(x=>cowl(x,1)),.012,rim);
 for(const s of [-1,1]){
  for(let i=0;i<24;i++){
   const q=cowl(s*(.237+i*.018),.51);
   box(cabin,rim,q.x,q.y,q.z,.009,.006,.062,.002,resin,-.36)
  }
  for(let i=0;i<73;i++)box(cabin,0x716555,s*(.009+i*.011),1.19,-.613,.006,.0014,.0014,0,fabric)
 }
 function vent(x,y,w,h,z){
  box(cabin,metal,x,y,z,w+.012,h+.012,.025,.012,alloy);
  box(cabin,voidC,x,y,z+.009,w,h,.029,.012);
  for(let i=1;i<6;i++)box(cabin,coal,x,y-h*.48+i*h*.16,z+.028,w-.009,.005,.027,0,resin,-.28);
  box(cabin,gray,x,y,z+.043,.026,.009,.014,.003,alloy)
 }
 for(const s of [-1,1]){vent(s*.757,1.102,.118,.131,-.611);vent(s*.082,1.161,.139,.077,-.602)}
 // Ниша приборов и два подвижных прибора.
 box(cabin,rim,-.415,1.215,-.729,.445,.223,.318,.067,resin,-.076);
 function cluster(u,t){
  const x=u*2-1;
  return V(-.415+x*(.236-.026*t),1.35-.083*t*t-.042*x**4,-.54-.36*t-.03*x*x)
 }
 loft(24,9,cluster,0x3e4143,skin);
 loft(24,5,(u,v)=>cluster(u,0).add(V(0,-.022*(1-v),-.012*(1-v)**2)),rim,resin);
 sweep(Array.from({length:19},(_,i)=>cluster(i/18,.01)),.0026,coal,skin,24);
 // Наклонный щиток, ободки и стёкла считаются от одной плоскости.
 const binnacle=group(cabin,-.415,1.236,-.556,-.335);
 box(binnacle,voidC,0,0,-.019,.432,.203,.046,.045);
 box(binnacle,rim,0,.098,.008,.399,.016,.056,.007,resin);
 box(binnacle,0x484949,0,.105,.006,.379,.015,.054,.007,skin);
 for(const s of [-1,1]){
  box(binnacle,rim,s*.197,.045,.007,.021,.118,.056,.009,resin,0,0,-s*.24);
  knob(binnacle,gray,s*.182,-.071,.006,.004,.005,alloy,8);
 }
 const dialGlass=new T.MeshStandardMaterial({envMap:ENV,envMapIntensity:.29,metalness:.64,roughness:.16,
  transparent:true,opacity:.136,depthWrite:false,color:0xa0bdc8});
 const handPaint=material(.41,.1,.16,{emissive:0xdf3810,emissiveIntensity:.63});
 const gauges=[];
 function dial(x,max,unit,red){
  x+=.415;
  const y=0,z=.01;
  knob(binnacle,trim,x,y,z,.087,.022,resin,64);
  ring(binnacle,0x88847c,x,y,z+.016,.082,.0033,alloy,64);
  ring(binnacle,rim,x,y,z+.017,.0787,.002,leather,64);
  const face=canvas(384,384,(c,w)=>{
   c.translate(192,192);c.fillStyle='#0c0f12';c.fillRect(-192,-192,w,w);c.textAlign='center';c.textBaseline='middle';
   c.lineWidth=3;c.strokeStyle='#a9a38a';c.beginPath();c.arc(0,0,181,-3.905,.764);c.stroke();
   const ticks=max>20?80:40;
   for(let i=0;i<=ticks;i++){
    const a=(i/ticks-.5)*4.67,big=!(i%(ticks/8));
    c.save();c.rotate(a);c.fillStyle=max*i/ticks>=red?'#ff6528':'#f8efd9';c.fillRect(big?-3:-1.4,-177,big?6:2.8,big?25:11);c.restore();
    if(big){c.font='bold 26px Arial';c.fillStyle='#fff5df';c.fillText(''+Math.round(max*i/ticks),123*Math.sin(a),-123*Math.cos(a))}
   }
   c.fillStyle='#a89576';c.font='19px Arial';c.fillText(unit,0,-56);
   c.fillStyle='#321d0d';c.fillRect(-63,68,126,31);c.fillStyle='#ffa264';c.font='22px monospace';c.fillText(max>20?'218790':'05:47',0,84)
  });
  face.anisotropy=8;
  disc(binnacle,new T.MeshBasicMaterial({map:face,color:0xf6edd9}),x,y,z+.012,.078);
  const needle=group(binnacle,x,y,z+.015);
  box(needle,0xe65727,0,.026,0,.0039,.082,.0018,0,handPaint);
  knob(binnacle,gray,x,y,z+.016,.009,.0045);
  knob(binnacle,rim,x,y,z+.018,.006,.002);
  disc(binnacle,dialGlass,x,y,z+.02,.076).renderOrder=3;
  gauges.push(needle)
 }
 dial(-.506,8,'×1000',5.5);dial(-.324,160,'км/ч',125);
 for(const s of [-1,1]){
  rod(cabin,trim,V(-.415+s*.072,1.14,-.51),V(-.415+s*.216,1.193,-.49),.008);
  rod(cabin,rim,V(-.415+s*.183,1.182,-.496),V(-.415+s*.232,1.199,-.489),.015,resin,12)
 }
 // Вал и вращающийся обод. grips вычисляются в той же системе, что и глаза.
 rod(cabin,rim,V(-.415,1.121,-.615),V(-.415,1.213,-.442),.069,resin,22,.045);
 const base=group(cabin,-.415,1.215,-.433,-19*pi/180),wheel=group(base);
 // Сохраняем сечение руля и радиус хвата. У шва свои UV по дуге обода.
 const cover=new T.TorusGeometry(.186,.019,24,120);
 const {position:pos,normal:nrm,uv:uvRim}=cover.attributes;
 for(let i=0;i<pos.count;i++){
  const u=uvRim.getX(i),v=uvRim.getY(i),a=u*tau,b=(v-.13)*tau;
  const x=Math.cos(a),y=Math.sin(a),c=Math.cos(b),d=Math.sin(b);
  nrm.setXYZ(i,c*x,c*y,d);pos.setXYZ(i,x*(.186+.019*c),y*(.186+.019*c),.019*d);
  uvRim.setXY(i,u*22,v)
 }
 const wrap=new T.MeshStandardMaterial({map:stitch,bumpMap:stitch,bumpScale:.00026,color:0x636461,
  roughness:.55,metalness:.025,envMap:ENV,envMapIntensity:.28});
 attach(wheel,cover,wrap,0,0,0);
 for(const s of [-1,1]){
  box(wheel,trim,.114*s,-.004,-.001,.142,.055,.035,.014,resin,0,.04*s,-.074*s);
  box(wheel,gray,.108*s,-.028,.014,.091,.007,.006,.002,alloy,0,0,-.074*s);
  for(let i=0;i<3;i++)box(wheel,rim,s*(.088+.019*i),-.002,.018,.016,.023,.007,.003);
  box(wheel,trim,.051*s,-.111,0,.029,.148,.029,.008,resin,0,0,-.13*s)
 }
 box(wheel,rim,0,-.008,.005,.162,.14,.064,.041,leather);
 box(wheel,coal,0,-.006,.03,.144,.116,.027,.035);
 // Матовый медальон с тем же крылатым знаком, что на решётке и запаске.
 {
  const chromium=0xbec3be,light=0xacaea4;
  knob(wheel,voidC,0,-.002,.044,.02,.002,resin,36);
  knob(wheel,0x28322f,0,-.002,.045,.017,.002,alloy,36);
  ring(wheel,chromium,0,-.002,.046,.0157,.00125,alloy,44);
  for(const s of [-1,1]){
   const x=s*.038;
   const wing=new T.Shape();
   wing.moveTo(0,-.008);wing.lineTo(x,.005);wing.lineTo(s*.015,.003);wing.lineTo(0,-.003);
   wing.closePath();
   const face=new T.ExtrudeGeometry(wing,{depth:.0008,bevelThickness:.0003,bevelSize:.00025,bevelSegments:1});
   bake(wheel,face,0xc1c8c3,alloy,0,0,.047);
   // Низ спицы не попадает в область хвата. Мелкие знаки утоплены в кнопки.
   box(wheel,metal,.051*s,-.103,.0154,.006,.082,.002,.0009,alloy,0,0,-.13*s);
   for(let i=0;i<3;i++){
    const u=s*(.088+.019*i),y=-.002,z=.0218;
    if(s<0){
     box(wheel,light,u,y,z,.007,.001,.0005,0,fabric);
     if(!i)box(wheel,light,u,y,z,.001,.007,.0005,0,fabric);
     if(i===1)for(const a of [-1,1])box(wheel,light,u+.001,y+a*.0023,z,.005,.0008,.0005,0,fabric)
    }else if(i!==1){
     for(const a of [-1,1])box(wheel,light,u,y+a*.0016,z,.0045,.001,.0005,0,fabric,0,0,(i?-1:1)*a*.78)
    }else ring(wheel,light,u,y,z,.0028,.00058,fabric,14)
   }
  }
 }


 // УКВ-блок на верхней полке. Меняем только маленький дисплей, не чаще десяти раз в секунду.
 const receiver=group(cabin,0,1.258,-.715,-.21);
 box(receiver,rim,0,0,0,.298,.102,.186,.009);
 box(receiver,coal,0,0,.09,.295,.097,.018,.008);
 box(receiver,voidC,-.005,.006,.102,.199,.061,.012,.005);
 for(const s of [-1,1]){
  knob(receiver,voidC,s*.122,0,.108,.023,.025);
  knob(receiver,gray,s*.122,0,.119,.018,.017);
  for(let i=0;i<20;i++)box(receiver,rim,s*.122+.018*Math.cos(i*tau/20),.018*Math.sin(i*tau/20),.118,.003,.003,.018);
  box(receiver,0xd3c7a0,s*.122+.006,.01,.129,.003,.01,.001,0,fabric,0,0,-.55);
  for(const j of [-1,1])knob(receiver,metal,s*.135,.037*j,.104,.0024,.003,alloy,6)
 }
 for(let i=0;i<6;i++)box(receiver,rim,-.083+i*.031,-.033,.103,.025,.009,.012,.002);
 for(let i=0;i<11;i++)box(receiver,voidC,-.068+i*.014,.052,-.012,.006,.002,.064);
 const display=canvas(384,92,(c,w,h)=>{c.fillStyle='#100e0b';c.fillRect(0,0,w,h)});
 const screen=plane(receiver,new T.MeshBasicMaterial({map:display}),-.005,.006,.11,.185,.047);
 const ctx=display.image.getContext('2d');
 let oldScreen='';
 function radio(t,manual){
  const rec=!manual&&t>=62.27&&t<76.67,alive=manual||t<94.75,run=t-62.27,clock=Math.floor(t+5*3600+47*60),pad=v=>String(v).padStart(2,'0');
  const key=manual?'m'+Math.floor(clock/60):alive?(rec?'r'+Math.floor(run*10):Math.floor(t)):'off';
  if(oldScreen===key)return;
  oldScreen=key;
  ctx.fillStyle=alive?'#261708':'#0d0c0c';ctx.fillRect(0,0,384,92);
  if(alive){
   const col=rec?'#ffc58b':'#ffc579';
   ctx.fillStyle=col;ctx.font='bold 47px monospace';
   ctx.fillText(rec?('00:'+pad(Math.floor(run))):(pad(clock/3600%24|0)+':'+pad(clock/60%60|0)),12,56);
   ctx.fillStyle=rec?'#ff7644':col;ctx.font='bold 24px sans-serif';
   ctx.fillText(rec?'ЗАПИСЬ':!manual&&t>47.3?'ПРИЁМ':'КАНАЛ 02',182,34);
   ctx.fillStyle=col;ctx.font='19px monospace';ctx.fillText(rec?'01 / 14':'   47.675',176,60);
   const pulse=rec&&(run<4||[10,11,14].some(a=>Math.abs(run-a)<.15));
   for(let i=0;i<23;i++){
    ctx.fillStyle=i<(pulse?14+6*Math.cos(t*35):rec?2:5)?col:'#4a3014';
    ctx.fillRect(12+i*12,72,9,8)
   }
   ctx.fillStyle=col;
   for(let i=0;i<4;i++)ctx.fillRect(305+15*i,55-i*12,9,19+i*12)
  }
  display.needsUpdate=true
 }
 // Центральная консоль, вентиляция, рычаг коробки и кожаный чехол.
 box(cabin,trim,0,.867,-.613,.348,.492,.202,.025,resin,-.28);
 const controls=group(cabin,0,.967,-.523,-.28);
 box(controls,rim,0,0,0,.316,.116,.042,.011);
 for(const i of [-1,0,1]){
  const x=i*.1;
  knob(controls,metal,x,0,.024,.041,.012,alloy,32);knob(controls,trim,x,0,.042,.035,.03,resin,24);
  for(let j=0;j<18;j++)knob(controls,coal,x+.035*Math.cos(j*tau/18),.035*Math.sin(j*tau/18),.044,.002,.026,resin,6);
  box(controls,0xd2b68b,x,.023,.059,.004,.017,.001)
 }
 box(cabin,trim,0,.663,.041,.316,.221,1.041,.026);
 box(cabin,rim,0,.79,.189,.236,.138,.413,.048,fabric);
 ring(cabin,gray,0,.78,-.31,.083,.008,alloy,38,pi/2);
 for(let i=0;i<4;i++)rod(cabin,rim,V(0,.783+.009*i,-.31),V(0,.797+.009*i,-.31),.081-.015*i,resin,15,.052-.013*i);
 rod(cabin,metal,V(0,.81,-.31),V(.023,.992,-.257),.012,alloy,16);
 box(cabin,coal,.023,.99,-.256,.07,.08,.076,.035,resin,-.42);
 box(cabin,metal,.023,1.02,-.239,.05,.015,.043,.006,alloy,-.42);
 // Вещевой ящик пассажира, карта на зажиме.
 box(cabin,voidC,.429,.973,-.693,.467,.235,.081,.015);
 box(cabin,trim,.429,.862,-.634,.467,.019,.09,.007);
 const lid=group(cabin,.429,.87,-.595);
 box(lid,coal,0,.116,.008,.487,.238,.041,.019);
 box(lid,rim,0,.187,.032,.114,.048,.009,.005);
 box(lid,gray,0,.19,.038,.101,.022,.009,.005);
 const clip=group(cabin,.377,1.231,-.798,-1.43,-.16,-.12);
 box(clip,olive,0,0,0,.24,.163,.009,.009);
 const cardMap=new T.TextureLoader().load(STORY.images.card);
 cardMap.colorSpace=T.SRGBColorSpace;cardMap.anisotropy=4;
 plane(clip,new T.MeshStandardMaterial({map:cardMap,envMap:ENV,envMapIntensity:.3,roughness:.8,alphaTest:.42}),0,0,.006,.218,.137);
 box(clip,gray,.005,.071,.008,.075,.036,.006,.002,alloy);
 rod(clip,metal,V(-.035,.056,.014),V(.045,.056,.014),.003);
 for(const s of [-1,1])knob(clip,voidC,.005+.021*s,.081,.012,.003,.003,alloy,8);
 // Открытая пачка с мятой фольгой. Верхний край уходит к левой ладони.
 const packet=group(cabin);
 const packetW=.098,packetH=.154;
 const paper=new T.MeshStandardMaterial({vertexColors:true,envMap:ENV,roughness:.48,metalness:.16,envMapIntensity:.48,side:T.DoubleSide});
 const rows=26,cols=36,pv=[],pc=[],ix=[];
 for(let j=0;j<=rows;j++){
  const f=j/rows;
  for(let k=0;k<=cols;k++){
   const a=k/cols*tau,c=Math.cos(a),s=Math.sin(a);
   const fold=.91+.05*Math.sin(a*5+f*2.3)+.07*Math.sin(a*8-f*1.4)+rn()*.035;
   const y=(f-.5)*packetH+.005*Math.sin(a*3+f)*f+.005*rn()*(f>.98?1:.24);
   pv.push(Math.sign(c)*Math.pow(Math.abs(c),.58)*packetW*.5*fold,y,Math.sign(s)*Math.pow(Math.abs(s),.5)*.016*fold*(.56+f*.3));
   C.set(f<.033||f>.97?0xb2a98d:f>.94||f<.12?0x853120:f<.18||f>.86||Math.abs(f-.61-.082*c)<.08?0xe6bb68:0x344747);
   pc.push(C.r,C.g,C.b);
   if(j&&k){const a=j*(cols+1)+k;ix.push(a,a-1,a-cols-1,a-1,a-cols-2,a-cols-1)}
  }
 }
 const wrapper=new T.BufferGeometry();
 wrapper.setAttribute('position',new T.Float32BufferAttribute(pv,3));wrapper.setAttribute('color',new T.Float32BufferAttribute(pc,3));wrapper.setIndex(ix);wrapper.computeVertexNormals();
 attach(packet,wrapper,paper,0,0,0);
 for(let i=0;i<15;i++)box(packet,0xa54727,-.045+i*.006,-.07,0,.004,.016,.008);
 const crumbs=group(cabin);
 for(let i=0;i<14;i++)box(crumbs,0xe3b369,rn()*.038-.019,rn()*.02,rn()*.036-.018,.004,.003,.002,0,fabric,rn(),rn(),rn());
 // Зеркала. Общий рендер с обратного направления запрашивается снаружи.
 const mirrors=[];
 function mirror(g,x,y,z,w,h){
  box(g,rim,x,y,z,w+.028,h+.022,.05,.021);
  box(g,voidC,x,y,z+.022,w+.012,h+.01,.016,.009,alloy);
  const geo=new T.ShapeGeometry(shape(w,h,h>.1?.027:.012));
  const uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)uv.setXY(i,.5-pos.getX(i)/w,.5+pos.getY(i)/h);
  const m=new T.MeshStandardMaterial({envMap:ENV,color:0x909ba1,envMapIntensity:.51,metalness:.88,roughness:.23});
  mirrors.push(attach(g,geo,m,x,y,z+.032))
 }
 const rear=group(cabin,0,1.786,-.513,-.16,-.22);
 rod(cabin,trim,V(0,1.824,-.626),V(0,1.786,-.54),.016);
 mirror(rear,0,0,0,.245,.068);
 for(const s of [-1,1]){
  const side=group(cabin,s*1.041,1.432,-.819,.024,-s*.27);
  box(cabin,rim,.88*s,1.314,-.854,.076,.1,.229,.041,resin,.125);
  rod(cabin,rim,V(.868*s,1.307,-.844),V(1.018*s,1.369,-.802),.03,resin,16);
  box(side,body,0,0,-.036,.226,.176,.084,.042,enamel);
  mirror(side,0,0,.006,.202,.152)
 }
 // Эмалированная кружка на шнурке. Под собственным весом отклоняется от точки подвеса.
 const hanger=group(cabin,.043,1.794,-.506);
 const mug=group(hanger,-.004,-.121,.007,.03,.15,-.16);
 for(const x of [-.010,.010])rod(hanger,0x957955,V(0,.021,-.006),V(x,-.071,.013),.0016,fabric,6);
 ring(hanger,metal,0,-.074,.014,.009,.0017,alloy,16);
 rod(mug,0xd1c7a8,V(0,-.039,0),V(0,.039,0),.038,paint,36,.042);
 rod(mug,0x2a2721,V(0,.038,0),V(0,.04,0),.038,satin,32);
 for(const y of [.04,.025,-.031])ring(mug,0x43534f,0,y,0,y>.038?.041:y>0?.0415:.0385,y>.038?.0027:.0014,alloy,36,pi/2);
 ring(mug,0x354444,.047,0,0,.026,.005,satin,31);
 for(let i=0;i<7;i++)knob(mug,0x5a5140,(rn()-.5)*.026,(rn()-.5)*.031,.0393,.0008+rn()*.002,.0018,satin,5);

 // Дождь закреплён на стекле. Для каждой точки вычисляем момент
 // последнего прохода кромки дворника на её расстоянии от оси.
 const rainUniforms={clock:{value:0},age:{value:5}};
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainUniforms,side:T.DoubleSide,
  vertexShader:`
   varying vec3 pane;
   void main(){pane=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec3 pane;
   uniform float clock,age;
   vec3 hash32(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yxz+19.19);
    return fract((q.xxy+q.yzz)*q.zyx);
   }
   float arcWetness(vec2 p,float pivot){
    vec2 q=p-vec2(pivot,.061);
    float r=length(q);
    float a=atan(q.y,-q.x)-.032/max(r,.095);
    float inside=smoothstep(.113,.118,r)*(1.-smoothstep(.7,.705,r))
               *smoothstep(-.01,.005,a)*(1.-smoothstep(1.515,1.53,a));
    float passTime=.398*acos(clamp(1.-2.*a/1.526,-1.,1.))*.31831;
    float since=age<passTime?3.5:(age<.796-passTime?age-passTime:age-.796+passTime);
    return mix(1.,(.06+.28*smoothstep(.09,1.6,since)+.4*smoothstep(1.6,3.3,since))
                    +.06*sin(1116.*r)*exp(-since*3.),inside);
   }
   vec2 beads(vec2 p,float freq,float drift,float wet){
    vec2 st=p*freq;
    float col=hash32(vec2(floor(st.x),.127)).x;
    st.y+=col*133.+drift*(.016+.024*col*col)*clock*freq;
    vec3 h=hash32(floor(st));
    vec2 q=fract(st)-.23-.54*h.xy;
    q.y*=1.-.38*drift;
    float d=length(q),r=.045+.16*h.y*h.y+.018*drift;
    float eps=clamp(freq*.00058,.018,.12);
    float cap=(1.-smoothstep(r-eps,r+eps,d))*(1.-smoothstep(.21*wet,.31*wet+.0005,h.z));
    // В выпуклой капле небо оказывается внизу, тёмная земля сверху.
    float lit=1.-smoothstep(-.75,.65,(q.y-.32*q.x)/r);
    float spark=1.-smoothstep(.06,.42,length(q/r-vec2(-.24,.5)));
    return vec2(cap,cap*(lit*.66+.85*spark));
   }
   void main(){
    vec2 p=pane.xy;
    float wet=1.,edge=0.,tint=0.;
    bool side=pane.z>.003;
    if(!side){
     float d=min(min(.804-p.y,p.y-.056),.805-abs(p.x)-.159*p.y);
     if(d<-.012)discard;
     float dotgrid=1.-smoothstep(.12,.38,length(fract(p*175.)-.5));
     edge=1.-smoothstep(0.,.021,d)+dotgrid*(1.-smoothstep(.017,.04,d))*.61;
     wet=min(arcWetness(p,-.058),arcWetness(p,.663));
     tint=smoothstep(.55,.78,p.y)*.119+.016+.032*(1.-smoothstep(.0,.18,p.y));
    }else{
     float d=min(min(.535-p.y,p.y),1.003-abs(p.x));
     edge=1.-smoothstep(0.,.017,d);
     tint=.057;
    }
    vec2 drops=beads(p,70.,1.,wet)+beads(p+vec2(3.3,2.7),163.,0.,wet)*.46;
    float a=clamp(tint+wet*.009+drops.x*.72,0.,.92);
    vec3 rgb=mix(vec3(.13,.167,.18),vec3(.008,.017,.026)+vec3(.77,.86,.88)*drops.y/max(.001,drops.x),clamp(drops.x*3.,0.,1.));
    gl_FragColor=vec4(mix(rgb,vec3(.008,.01,.012),min(1.,edge)),max(a,min(1.,edge)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `});
 glass.forceSinglePass=true;
 const wind=group(cabin,0,1.245,-1.216,.768);
 const windGeo=new T.PlaneGeometry(1.696,.839);windGeo.translate(0,.418,0);
 attach(wind,windGeo,glass,0,0,0).renderOrder=7;
 for(const s of [-1,1]){
  const pane=new T.PlaneGeometry(1,.55,1,6),p=pane.attributes.position;
  for(let i=0;i<p.count;i++){
   const t=pane.attributes.uv.getY(i);
   p.setXYZ(i,p.getX(i)*s<0?(-1.052+.557*t)*s:.536*s,t*.55,.006+.082*t+.047*t*t)
  }
  attach(cabin,pane,glass,s*.893,1.309,0,0,-s*pi/2).renderOrder=7;
 }
 const arms=[];
 for(const x of [-.058,.663]){
  knob(wind,trim,x,.061,-.027,.023,.034,resin);
  knob(wind,gray,x,.061,-.047,.012,.014,alloy,6);
  const arm=group(wind,x,.061,-.044);
  rod(arm,rim,V(0,0,0),V(-.141,-.012,.003),.011,resin,8,.008);
  rod(arm,trim,V(-.13,-.012,.003),V(-.418,.027,.009),.007,resin,8,.005);
  box(arm,rim,-.415,.03,.012,.061,.019,.014,.005,alloy);
  for(let i=0;i<6;i++){
   const u=i/6,v=(i+1)/6;
   rod(arm,coal,V(-.117-.584*u,.032,.031-.014*Math.sin(pi*u)),V(-.117-.584*v,.032,.031-.014*Math.sin(pi*v)),.004,alloy,5)
  }
  box(arm,voidC,-.409,.032,.037,.588,.006,.011,0,resin);
  arms.push(arm)
 }
 // Шильдики и шкалы остаются читаемыми при близком осмотре, без запечённых стрелок.
 function decal(p,x,y,z,w,h,W,H,draw,rx=0){
  const tex=canvas(W,H,draw);const m=new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.73});
  const o=plane(p,m,x,y,z,w,h,rx);o.renderOrder=2
 }
 decal(controls,0,0,.022,.307,.11,1024,360,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';c.font='bold 24px Arial';
  for(let j=-1;j<=1;j++){
   c.save();c.translate(w/2+j*w/3.07,h/2);c.fillStyle='#d9d6cd';
   for(let i=0;i<=24;i++){
    const a=(i/24-.5)*4.29;c.save();c.rotate(a);
    c.fillStyle=j===1?(i<10?'#719bb8':i>14?'#d37b58':'#eeece1'):'#eeece1';
    c.fillRect(-3,-161,5,i%6?10:20);c.restore()
   }
   c.fillStyle='#ebe6d7';c.fillText(['0    1    2    3    4','ОБДУВ','°C'][j+1],0,150);
   c.restore()
  }
 });
 const switches=group(cabin,0,1.066,-.555,-.22);
 box(switches,voidC,0,0,0,.306,.05,.03,.008);
 for(let j=0;j<5;j++){
  const x=(j-2)*.057;
  box(switches,j===2?0x933a2d:trim,x,0,.014,.051,.037,.022,.006);
  box(switches,j===4?0xdaa159:gray,x,-.012,.026,.011,.002,.002,0,satin)
 }
 decal(switches,0,.002,.026,.285,.024,950,80,c=>{
  c.lineWidth=4;c.strokeStyle='#e4dec9';c.fillStyle='#e4dec9';c.font='bold 42px Arial';c.textAlign='center';
  ['12 V','4×4','△','A/C','REAR'].forEach((v,i)=>c.fillText(v,95+190*i,54))
 });
 decal(lid,-.128,.075,.0295,.173,.072,720,300,c=>{
  c.fillStyle='#1b1e20';c.fillRect(0,0,720,300);c.fillStyle='#b89b60';c.fillRect(8,8,704,58);
  c.fillStyle='#171615';c.font='bold 36px Arial';c.fillText('ДАВЛЕНИЕ В ШИНАХ',22,51);
  c.fillStyle='#e4d9bf';c.font='32px monospace';
  for(const [i,s] of ['235/85 R16      ПЕРЕД    ЗАД','ДОРОГА          2,2      2,5','ГРУНТ           1,8      2,0'].entries())c.fillText(s,24,128+i*65);
  c.strokeStyle='#aea282';c.lineWidth=3;c.strokeRect(4,4,712,292)
 });
 decal(cabin,.023,1.029,-.231,.044,.038,200,180,c=>{
  c.fillStyle='#242728';c.fillRect(0,0,200,180);c.fillStyle='#eeeae0';c.font='bold 35px Arial';
  c.fillText('1    3    5',19,40);c.fillText('2    4    R',19,167);c.fillRect(29,84,136,5);for(const x of [29,96,162])c.fillRect(x,52,5,72)
 },-1.15);
 // Спираль тангенты и держатель микрофона.
 const tangent=group(cabin,.194,1.102,-.517,-.22,.16,-.12);
 box(tangent,voidC,0,0,0,.067,.112,.049,.024,leather);
 for(let i=0;i<7;i++)box(tangent,coal,0,.032-i*.008,.026,.047,.003,.004);
 box(tangent,gray,-.032,.014,.001,.009,.045,.023,.004);
 const cord=[];
 for(let i=0;i<=220;i++){
  const k=i/220,a=k*18*tau;
  cord.push(V(.195-.126*k+.0075*Math.cos(a),1.05-.287*k-.081*Math.sin(k*pi),-.509+.145*k+.0075*Math.sin(a)))
 }
 bake(cabin,new T.TubeGeometry(new T.CatmullRomCurve3(cord),272,.0026,5,false),rim,resin);

 for(const [node,batch] of bins)for(const [m,parts] of batch){
  const g=T.mergeGeometries(parts);
  attach(node,g,m,0,0,0)
 }
 bins.clear();

 const sat=x=>Math.min(1,Math.max(0,x)),sm=x=>sat(x)**2*(3-2*sat(x));
 function update(t,steer=0,seat=0,speed=0,manual=false){
  t=Math.max(0,t);steer=Math.max(-1,Math.min(1,steer));speed=manual?Math.abs(speed):Math.max(0,speed);
  // На свободной поездке t — только время движения. Сценарные жесты,
  // запись на дисплее и выключение зажигания от него не зависят.
  const cue=manual?0:t;
  // Показывая крышу, водитель слегка подаётся к стеклу. Иначе после
  // смещения кресла его указательный палец проецируется на зеркало.
  const look=sm((cue-14.3)/1.85)*sm((22.5-cue)/1.75);
  eyes[0].set(-.415+.185*look,1.53+.024*look,.142-.105*look);
  const reach=sm((cue-72.91)/.7)*sm((77.5-cue)/.75);
  eyes[1].set(.415-.028*reach,1.53-.008*reach,.142-.073*reach);
  wheel.rotation.z=-steer*.79;
  for(let k=0;k<2;k++){
   const a=(k ? .246 : pi-.246)+wheel.rotation.z;
   grips[k].set(.186*Math.cos(a),.186*Math.sin(a),0).applyQuaternion(base.quaternion).add(base.position)
  }
  const on=1-sm((cue-94.75)/.64);
  gauges[0].rotation.z=2.335-sat((823+speed*155+42*Math.sin(t*14))*on/8000)*4.67;
  gauges[1].rotation.z=2.335-sat(speed*3.6/160)*4.67;
  radio(t,manual);
  const phase=manual?(t+1.2)%3.65:t<.8?4:t<1.7?t-.8:t<5.1?t-1.7:t<94.75?(t-5.1)%3.65:4;
  const wipe=phase<.796?.763*(1-Math.cos(tau*phase/.796)):0;
  for(const arm of arms)arm.rotation.z=-wipe;
  rainUniforms.clock.value=t;rainUniforms.age.value=phase;
  const hold=sm((cue-73.52)/.24)*(1-sm((cue-76.58)/.39));
  const move=manual?.075+.925*sm(speed/9):1-hold*.965;
  hanger.rotation.z=(.106*Math.sin(t*6.41)+.061*Math.sin(t*8.19)+.195*steer+Math.sin(t*4.08)*.038)*move*on;
  hanger.rotation.x=(.087*Math.sin(t*6.19)+.02*Math.sin(t*11.5))*move*on+.22*Math.sin((cue-94.75)*8)*Math.exp(-Math.max(0,cue-94.75)*2)*sm((cue-94.7)/.09);
  mugCenter.copy(mug.position).applyQuaternion(hanger.quaternion).add(hanger.position);
  mugQ.multiplyQuaternions(hanger.quaternion,mug.quaternion);
  if(manual){
   lid.rotation.x=0;
   packet.visible=crumbs.visible=false;
   return
  }
  const open=sm((t-2.44)/.56)*(1-sm((t-12.5)/.41));
  const out=sm((t-3.13)/.55)*(1-sm((t-11.97)/.48));
  const tip=sm((t-10.91)/.48)*(1-sm((t-11.66)/.29));
  lid.rotation.x=open*1.03;
  packet.visible=open>.85;
  packet.position.set(.487-.05*tip,.966+.319*out+.008*Math.sin(t*9)*out,-.591+.19*out);
  packet.rotation.set(-.09-.28*out,.18*Math.sin(t*5.3),.24+.19*out+1.69*tip+.133*Math.sin(29*t)*tip);
  waferGrip.set(.034,-.031,.012).applyQuaternion(packet.quaternion).add(packet.position);
  const fall=sat((t-11.29)/.29);
  crumbs.visible=t>=11.29&&t<11.97;
  crumbs.position.set(.374,1.235-.085*fall*fall,-.387)
 }
 // Один буфер и один проход на все три зеркала, не чаще шести кадров за секунду.
 let target=null,last=-1,reflection=null;
 function reflect(renderer,world,t){
  if(!renderer||!world||t>=last&&t-last<.18)return;
  if(!target){
   target=new T.WebGLRenderTarget(336,144,{type:T.HalfFloatType});
   reflection=new T.PerspectiveCamera(47,336/144,.12,480);
   mirrors.forEach((o,i)=>{
    const g=o.geometry,u=g.attributes.uv;
    for(let k=0;k<u.count;k++)u.setX(k,(i===0?.23:i===1?.55:.02)+u.getX(k)*(i===0?.54:.43));
    u.needsUpdate=true;
    o.material.dispose();
    o.material=new T.MeshBasicMaterial({map:target.texture,color:0xa9b6c1})
   })
  }
  last=t;parent.updateWorldMatrix(true,false);
  reflection.position.set(0,1.612,2.29).applyMatrix4(parent.matrixWorld);
  reflection.up.set(0,1,0).transformDirection(parent.matrixWorld);
  reflection.lookAt(V(0,1.016,11).applyMatrix4(parent.matrixWorld));
  const saved=renderer.getRenderTarget(),a=renderer.shadowMap.autoUpdate,vis=parent.visible;
  try{
   parent.visible=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.clear();renderer.render(world,reflection)
  }finally{renderer.setRenderTarget(saved);renderer.shadowMap.autoUpdate=a;parent.visible=vis}
 }
 update(0,0,0,0);
 return {eyes,grips,waferGrip,mugCenter,mugQ,wheel,update,reflect,dispose(){target?.dispose()}}
}
