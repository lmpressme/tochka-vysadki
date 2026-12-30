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
 function cloth(nx,ny,row,brightness,fn,repeats=1){
  const offset=p.length/3;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const a=i/nx,b=j/ny,r=fn(a,b);
   const c=brightness*(r[3]??1),n=p.length/3;
   p.push(.001*r[0],.001*r[1],-.001*r[2]);col.push(c,c,c);uv.push(a*repeats,1-(row+.012+.976*b)/4);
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
  const path=[[1401,202],[1413,193],[1428,177],[1450,162],[1470,140],[1490,115],[1506,87],[1516,55],[1520,17],[1516,-22],[1501,-63],[1477,-105],[1442,-133]];
  const pad=(a,t,extra=0)=>{
   const k=Math.min(path.length-2,Math.floor(t)),u=t-k;
   const y=lerp(path[k][0],path[k+1][0],u),d=lerp(path[k][1],path[k+1][1],u);
   const depth=extra-8*a**4,angle=Math.atan2(path[k][1]-path[k+1][1],path[k+1][0]-path[k][0]);
   return [sign*(136-8*sin(t/12)+a*38),y+depth*Math.sin(angle)+39*sin(t/12)**2,d+depth*Math.cos(angle)+21*sin(t/12)*Math.cos(t/12*Math.PI),1-.46*a**4]
  };
  // The lining closes the space between the curved webbing and the trapezius.
  // It stays on the chest when the arm lifts and the sleeve moves underneath.
  cloth(22,28,0,.54,(u,v)=>{
   const a=2*u-1,t=5+7*v;
   const [x,y,d]=pad(a,t,-12);
   return [x+sign*(8+25*a),y-5-21*a*a,d-3,.7+.19*sin(u)]
  },.75);
  for(const side of [-1,1])cloth(7,28,0,.39,(u,v)=>{
   const [x,y,d]=pad(side,5+7*v,-12);
   return [x+sign*(8+25*side)*(1-u),y-26-41*u,d-3+7*u]
  });
  cloth(16,36,0,.61,(u,v)=>pad(2*u-1,12*v),.56);
  for(const a of [-.93,.93])tube(path.map((_,k)=>pad(a,k,1.4)),2.5,.33);
  for(let m=0;m<3;m++){
   const start=2.6+m*1.56;
   cloth(16,5,3,m===1?.39:.89,(u,v)=>pad(2*u-1,start+v*.86,4+1.7*sin(v)),.65)
  }
  for(const a of [-1,1]){
   // Turn the edges into the shirt and bind both sides with a raised seam.
   cloth(5,40,0,.39,(u,v)=>pad(a*(.985-.16*u),12*v,-31*u));
   for(let i=0;i<32;i++)cloth(1,1,0,1.85,(u,v)=>pad(a*(.82+.04*u),.45+(i+v*.56)*.34,1.2));
   for(let i=0;i<3;i++)cloth(4,3,0,.47,(u,v)=>pad(a*(1-.08*u),2.6+1.56*i+.86*v,4.2-10*u));
  }
  for(const t of [1.35,2.42])tube([-.82,-.76,0,.76,.82].map(a=>pad(a,t,5)),2.9,.1);
  for(const a of [-.8,.8])tube([1.25,1.4,2.28,2.52].map(t=>pad(a,t,5)),3,.12);
  cloth(12,5,3,.46,(u,v)=>pad(1.3*u-.65,1.36+1.03*v,4.4),.54);
 }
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
