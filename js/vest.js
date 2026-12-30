// Shared profile of the padded straps in the chest's bind frame. Distances in mm.
// The broad front meets the plate and the rear tail tucks under the pack.
function strapRadius(angle){
 return 188+31*(1-sm((angle-8)/42))+12*sm((angle-98)/30)-24*sm((angle-132)/17)
}

// Tailor only the raised sleeve caps where they press against the padded sling.
// This runs after gripping a weapon, once per change, on a fresh lobby copy.
function fitSleeveCaps(s){
 const {position:p,skinIndex:si,skinWeight:sw}=s.mesh.geometry.attributes;
 const arms=SOL.bones.map(name=>name==='uaL'||name==='uaR');
 const frames=s.mesh.skeleton.bones.map((b,i)=>{
  b.updateMatrix();return b.matrix.clone().multiply(SINV[i])
 });
 const inv=frames[SOL.bones.indexOf('chs')].clone().invert();
 for(const frame of frames)frame.premultiply(inv);
 const v=V3(),m=new T.Matrix4(),a=m.elements;
 for(let i=0;i<p.count;i++){
  if(p.getY(i)<1.21||Math.abs(p.getX(i))>.40)continue;
  let under=false;
  for(let k=0;k<4;k++)if(arms[si.getComponent(i,k)]&&sw.getComponent(i,k)>.001)under=true;
  if(!under)continue;
  // Blend the same four bone transforms as the skin shader, including scale.
  a.fill(0);
  for(let k=0;k<4;k++){
   const weight=sw.getComponent(i,k);if(!weight)continue;
   const tr=frames[si.getComponent(i,k)].elements;
   for(let j=0;j<16;j++)a[j]+=tr[j]*weight
  }
  v.fromBufferAttribute(p,i).applyMatrix4(m).multiplyScalar(1000);
  const x=Math.abs(v.x),y=v.y-1370,d=-v.z-10;
  if(x>253||y<0)continue;
  const angle=Math.atan2(y,d)*180/Math.PI,r=Math.hypot(y,d);
  const f=sm(y/58)*sm((127-angle)/21)*sm((253-x)/76);
  if(!f)continue;
  const bound=strapRadius(angle)-12;
  // Let the loose material roll out to the side at the front of each shoulder.
  const move=f*sm((r-187)/53)*sm((54-angle)/31);
  v.x+=Math.sign(v.x)*move*41;
  const radius=r-f*Math.min(Math.max(0,r-bound),35);
  v.y=1370+y*radius/r;v.z=-10-d*radius/r;
  if(Math.abs(m.determinant())<.001)continue;
  v.multiplyScalar(.001).applyMatrix4(m.invert());
  p.setXYZ(i,v.x,v.y,v.z)
 }
 p.needsUpdate=true
}

// The lobby keeps its own sewn webbing. Coordinates follow the rest pose in millimetres.
function fitLobbyVest(s,kit){
 const anchor=s.B.chs;
 let layer=anchor.getObjectByName('vestTrim');
 const sw=kit==='swat';
 if(layer){layer.material.color.setHex(sw?0x667787:0xa89872);return}
 const texture=canvas(512,512,(ctx,w,h)=>{
  let seed=112;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const d=ctx.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=4*(j*w+i),t=(j%128)/128;
   const weave=(((i>>1)+(j>>1))%2?.93:1.02)*(j%4?1:.72);
   const fall=.57+.42*Math.min(1,12*Math.min(t,1-t));
   const n=(165+18*Math.sin(i*.11+j*.055)*Math.cos(j*.15)+8*Math.cos(j*.4)+51*rnd())*weave*fall;
   d.data[k]=d.data[k+1]=d.data[k+2]=n;d.data[k+3]=255
  }
  ctx.putImageData(d,0,0);
  for(let r=0;r<4;r++){
   const row=128*r;
   if(r===1||r===3)for(let i=0;i<512;i+=4){
    ctx.fillStyle=i%8?'#11111132':'#ffffff2a';ctx.fillRect(i,row,2,128)
   }
   for(const y of [11,116]){
    ctx.setLineDash([11,5]);ctx.lineWidth=4;ctx.strokeStyle='#151515bf';ctx.beginPath();ctx.moveTo(0,row+y);ctx.lineTo(w,row+y);ctx.stroke();
    ctx.lineWidth=2.6;ctx.strokeStyle='#f8f8f8bf';ctx.beginPath();ctx.moveTo(0,row+y-2);ctx.lineTo(w,row+y-2);ctx.stroke()
   }
   if(r===1)for(let x=0;x<512;x+=128){
    const sh=ctx.createLinearGradient(x-17,0,x+17,0);
    sh.addColorStop(0,'#11111100');sh.addColorStop(.5,'#111111ae');sh.addColorStop(1,'#11111100');ctx.fillStyle=sh;ctx.fillRect(x-17,row,34,128);
    for(let j=0;j<25;j++){ctx.fillStyle=j%2?'#222222':'#d2d2d2';ctx.fillRect(x-5,row+12+j*4,10,2)}
   }
  }
 });
 texture.wrapS=T.RepeatWrapping;
 const p=[],uv=[],idx=[],col=[];
 const point=(x,y,d)=>V3(x*.001,y*.001,-d*.001);
 function cloth(nx,ny,row,brightness,fn,repeats=1,lengthwise=false){
  const offset=p.length/3;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const a=i/nx,b=j/ny,r=fn(a,b);
   const c=brightness*(r[3]??1),n=p.length/3;
   p.push(.001*r[0],.001*r[1],-.001*r[2]);col.push(c,c,c);
   const s=lengthwise?b:a,t=lengthwise?a:b;
   uv.push(s*repeats,1-(row+.012+.976*t)/4);
   if(j&&i)idx.push(n-nx-2,n,n-nx-1,n-nx-2,n-1,n)
  }
 }
 function tube(list,r,c){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(list.map(a=>point(...a))),Math.max(12,list.length*3),r*.001,7),k=p.length/3;
  p.push(...g.attributes.position.array);
  for(let i=0;i<g.attributes.position.count;i++){col.push(c,c,c);uv.push(.49,.89)}
  for(const i of g.index.array)idx.push(k+i);
  g.dispose()
 }
 const sin=a=>Math.sin(a*Math.PI);
 // Soft magazine pockets, elastic keepers, stitched PALS loops and pull cords.
 for(let n=-1;n<=1;n++){
  const x=n*107,d=n===0?307:n>0?283:285;
  cloth(20,14,0,.84,(u,v)=>{
   const a=2*u-1,y=1097+123*v;
   return [x+46*a,y+1.8*sin(2*u+n/2),d+1.3+1.7*sin(2*v+u)-8*a**8-6*(2*v-1)**10,
    (.64+.36*sin(u))*(.72+.22*sin(v)+.09*sin(v*5+u))]
  });
  for(const sign of [-1,1]){
   tube([[x+sign*38,1099,d-4],[x+sign*44,1108,d-1],[x+sign*45,1172,d-1],[x+sign*43,1214,d-2],[x+sign*36,1219,d-4]],1.8,.36)
  }
  for(const [y,f] of [[1123,.96],[1152,1.12],[1183,.98]]){
   cloth(26,6,1,f,(u,v)=>{
    const a=2*u-1,h=sin(u*2)**2;
    return [x+48*a,y+24*(v-.5)+1.2*sin(2*u+n),d+4.1-10*a**10+3*h-1.3*(2*v-1)**4,.75+.2*h+.29*v]
   },.5);
  }
  for(const y of [1123,1152,1183]){
   for(const a of [-1,1])cloth(4,6,3,.45,(u,v)=>[x+a*(48-u*4),y+24*(v-.5),d-5-12*u]);
   for(let i=0;i<13;i++)cloth(1,2,0,1.57,(u,v)=>{
    const a=(i-6+v*.59)*.146;
    return [x+48*a,y+8+u*1.45+sin(a+1+n),d+5.2-9*a**10+3*sin(a+1)**2]
   })
  }
  const cap=n?269:293;
  for(const a of [-1,1])tube([[x+29*a,1240,cap-7],[x+23*a,1252,cap+1],[x+10*a,1237,d-3],[x+6*a,1213,d+5],[x,1202,d+3]],2.2,.39);
  cloth(10,8,2,1.3,(u,v)=>[x+23*(u-.5),1198+35*v,d+6-5*v+2*sin(u)-2*(2*v-1)**4,.74+.2*sin(u)]);
  tube([[x-13,1203,d+4],[x-13,1216,d+7],[x+13,1216,d+7],[x+13,1203,d+4]],1.65,.12)
 }
 // Shoulder pads continue over the collar. Their flat centre catches the key light.
 for(const sign of [-1,1]){
  const pad=(a,t,extra=0)=>{
   const angle=5+t*(6.5+.43*t),theta=angle*Math.PI/180;
   const radius=strapRadius(angle)+extra-4*a**4;
   return [sign*(137-3*sin(t/12)+a*33),1370+radius*Math.sin(theta),10+radius*Math.cos(theta),1-.35*a**4]
  };
  // The lining closes the space between the curved webbing and the trapezius.
  // It stays on the chest when the arm lifts and the sleeve moves underneath.
  cloth(22,28,0,.54,(u,v)=>{
   const a=2*u-1,t=1+11*v;
   const [x,y,d]=pad(a,t,-17-22*a*a);
   return [x+sign*(5+30*a),y,d,.7+.19*sin(u)]
  },1.9,true);
  for(const side of [-1,1])cloth(7,28,0,.39,(u,v)=>{
   const [x,y,d]=pad(side,1+11*v,-39-49*u);
   return [x+sign*(5+30*side)*(1-u),y,d]
  });
  cloth(16,48,0,.73,(u,v)=>pad(2*u-1,12*v),2,true);
  // Sew the open front into the plate bag beneath the adjustment buckle.
  cloth(16,8,0,.58,(u,v)=>pad(2*u-1,-.7*(1-v),-21*(1-v)**2),.08,true);
  for(const a of [-.93,.93])tube(Array.from({length:25},(_,k)=>pad(a,k/2,1.4)),2.5,.33);
  const loops=[2.65,4.18,5.72,7.25,9.67,10.42];
  for(const start of loops){
   const len=start>9?.55:.86;
   const tone=(start===4.18||start===10.42) ? .39 : .81;
   cloth(16,5,3,tone,(u,v)=>pad(2*u-1,start+v*len,3+1.7*sin(v)),.65);
   for(const side of [-1,1])cloth(4,4,0,.47,(u,v)=>pad(side*(1-.08*u),start+v*len,3-10*u))
  }
  for(const a of [-1,1]){
   // Turn the edges into the shirt and bind both sides with a raised seam.
   cloth(5,48,0,.39,(u,v)=>pad(a*(.985-.16*u),12*v,-31*u),2,true);
   for(let i=0;i<50;i++)cloth(1,1,0,1.32,(u,v)=>pad(a*(.76+.042*u),.45+(i+v*.57)*.22,1.1))
  }
  for(const t of [1.35,2.42])tube([-.82,-.76,0,.76,.82].map(a=>pad(a,t,5)),2.9,.1);
  for(const a of [-.8,.8])tube([1.25,1.4,2.28,2.52].map(t=>pad(a,t,5)),3,.12);
  cloth(12,5,3,.46,(u,v)=>pad(1.3*u-.65,1.36+1.03*v,4.4),.54);
 }
 // Inner shoulder yoke. When the elbow comes forward with a long rifle the
 // back of the original open sleeve separates from the carrier at the seam.
 cloth(26,16,2,.43,(u,v)=>{
  const a=2*Math.PI*u,b=sin(v);
  return [225+57*b*Math.cos(a),1445+73*Math.cos(v*Math.PI),-15+41*b*Math.sin(a),.86+.09*sin(4*v+u)]
 });
 // The gusset spans the opening between the neck gaiter and the back panel.
 cloth(32,16,0,.44,(u,v)=>{
  const a=2*u-1;
  return [158*a,1503+22*sin(v)-31*a*a-34*v,-18-155*v,.71+.15*sin(u)]
 });
 // Piping and zip teeth follow the curved utility pocket above the magazines.
 cloth(30,10,0,.95,(u,v)=>[74+67*(2*u-1),1294+57*v,287-5*(2*u-1)**4-4*(2*v-1)**4+.9*sin(3*u+v),.64+.42*sin(v)]);
 cloth(32,4,3,.25,(u,v)=>[9+132*u,1334+10*v,289-4*(2*u-1)**4],1.4);
 tube([[10,1337,286],[27,1339,289],[77,1340,290],[123,1339,289],[138,1337,286]],1.2,1.74);
 tube([[120,1339,290],[125,1336,292],[124,1327,294],[119,1326,294],[119,1335,291],[120,1339,290]],1.5,.39);
 tube([[122,1329,294],[120,1312,296],[118,1302,295],[112,1306,293],[119,1328,294]],1.7,.35);
 const geo=new T.BufferGeometry();
 for(const [k,arr,len] of [['position',p,3],['color',col,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(arr,len));
 geo.setIndex(idx);geo.applyMatrix4(SINV[SOL.bones.indexOf('chs')]);geo.computeVertexNormals();
 layer=new T.Mesh(geo,new T.MeshStandardMaterial({color:sw?0x667787:0xa89872,vertexColors:true,map:texture,bumpMap:texture,bumpScale:.00028,roughness:.85,side:T.DoubleSide}));
 layer.material.emissive.setHex(0x343638);layer.material.emissiveMap=texture;layer.material.emissiveIntensity=.54;
 layer.name='vestTrim';layer.receiveShadow=layer.castShadow=true;anchor.add(layer)
}
