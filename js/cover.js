/* Cloth helmet cover on the head bone. Dimensions in rest-pose metres.
   A contoured edge dips at the brow and occiput, rising over the headset. */
const fitCover=(()=>{
 let weave;
 function cloth(){
  if(weave)return weave;
  let seed=5101;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  weave=canvas(768,384,(c,w,h)=>{
   c.fillStyle='#c7c3b5';c.fillRect(0,0,w,h);
   for(let k=0;k<6000;k++){
    c.fillStyle=rnd()<.52?'#776d5070':'#f2efd333';
    c.fillRect(rnd()*w,rnd()*h,2+rnd()*15,1+rnd()*8)
   }
   const tex=c.getImageData(0,0,w,h),a=tex.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const rib=Math.cos(2.0944*(i+j%2))*.09+Math.sin(j*2.0944)*.083;
    const k=.97+rib+.37*(rnd()-.5)+.06*Math.sin(13*i/w+7*j/h);
    for(let n=4*(j*w+i);n<4*(j*w+i)+3;n++)a[n]*=k
   }
   c.putImageData(tex,0,0)
  });
  weave.wrapS=weave.wrapT=T.RepeatWrapping;return weave
 }
 function build(){
  const g=new T.Group(),base=new T.Group();
  base.matrix.copy(SINV[SOL.bones.indexOf('head')]);base.matrixAutoUpdate=false;
  base.add(g);
  const make=(color,roughness=.78,metalness=.04,map=null)=>new T.MeshStandardMaterial({color,map,envMap:ENV,side:T.DoubleSide,roughness,metalness,envMapIntensity:.23});
  const shell=make(0xb1ae95,.98,.01,cloth()),band=make(0x767466,.99,.02,cloth()),trim=make(0x55554b),ol=make(0x3a3a32),rubber=make(0x20221e),hardware=make(0x5c5b50,.51,.25),stitch=make(0x99917c),pad=make(0x676651,.96,.04,cloth());
  const put=(geo,mat)=>{const obj=new T.Mesh(geo,mat);obj.castShadow=true;obj.receiveShadow=true;g.add(obj);return obj};
  function shellAt(a,v,extra=0){
   const c=Math.cos(a),d=Math.sin(a),ear=Math.abs(d),front=Math.max(0,c),back=Math.max(0,-c);
   // A single domed section with a continuous tangent across the ear.
   // A high-cut side clears the communication cup, flowing down toward the
   // neck. The occipital radius is largest above the lower edge.
   const nape=sm((back-.015)/1.13);
   const lip=1.735-.018*front*front-.108*nape-.005*back**6
             -.010*Math.exp(-Math.pow((ear-.801)*6,2))*sm(front/.48);
   const center=1.705+.014*back*back;
   const height=1.855-center;
   const phi=Math.acos((lip-center)/height)*v, r=Math.sin(phi);
   // An ellipse rather than a standing rim: the cloth turns under the shell
   // both at the brow and at the nape, and never projects into a bill.
   const width=.133-.012*back*back;
   const depth=.141+.017*c-.001*c*c-.003*front*v**6;
   return V3((width+extra)*d*r,center+(height+extra)*Math.cos(phi),-.033-(depth+extra)*c*r)
  }
  function panel(nx,ny,mat,fn,u=1,v=1){
   const pos=[],uv=[],ix=[];
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const p=fn(i/nx,j/ny);pos.push(p.x,p.y,p.z);uv.push(i/nx*u,j/ny*v);
    const a=j*(nx+1)+i;if(i&&j)ix.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1)
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(ix);geo.computeVertexNormals();put(geo,mat)
  }
  function line(points,r,m,n=24,cycle=false){put(new T.TubeGeometry(new T.CatmullRomCurve3(points,cycle),n,r,7,cycle),m)}
  const arc=(v,extra)=>Array.from({length:80},(_,i)=>shellAt(Math.PI*i/40,v,extra));
  panel(100,25,shell,(x,y)=>shellAt((x-.5)*Math.PI*2,y),1.75,.82);
  panel(96,4,band,(x,y)=>shellAt((x-.5)*Math.PI*2,.872+.126*y,.002),1.5,.064);
  line(arc(.997,-.001),.0052,rubber,112,true);line(arc(.973,.0024),.0027,trim,112,true);
  line(arc(.873,.002),.00075,stitch,112,true);
  // Rolled underside closes the gap between the hard shell and the padding.
  panel(96,5,rubber,(x,y)=>{
   const q=shellAt((x-.5)*Math.PI*2,.997-.032*y,-.024*y);
   q.y-=.006*Math.sin(Math.PI*y);return q
  });
  for(const sign of [-1,1]){
   const curve=(u,v,dep)=>shellAt(sign*(.59+u*.74),.48+v*.26,dep);
   panel(16,6,pad,(x,y)=>curve(x,y,.003),.32,.15);
   for(const a of [.515,1.425,2.335]){
    const path=Array.from({length:16},(_,i)=>shellAt(sign*a,.078+.053*i,.001));line(path,.0018,band,19)
   }
   for(const v of [.49,.74])line(Array.from({length:20},(_,i)=>shellAt(sign*(.584+i*.04),v,.004)),.00092,trim);
   const side=(u,v,dep)=>shellAt(sign*(1.215+u*.887),.80+v*.147,dep);
   panel(24,5,ol,(x,y)=>side(x,y,.006));
   for(const v of [.04,.96])line(Array.from({length:15},(_,i)=>side(i/14,v,.007)),.003,hardware,18);
   for(let i=0;i<9;i++){
    const a=sign*(1.262+.0965*i),pt=side(.055+.108*i,.5,.0068);
    const geom=(i===0||i===8)?new T.CylinderGeometry(.004,.004,.005,10).rotateX(-Math.PI/2):new T.BoxGeometry(.007,.008,.004);
    put(geom.rotateY(-a).translate(...pt.toArray()),(i===0||i===8)?hardware:rubber)
   }
   for(const v of [.794,.814])line(Array.from({length:16},(_,i)=>shellAt(sign*(.105+i*.075),v,.0037)),.0015,ol);
   const clip=shellAt(sign*.44,.9,.006);
   put(new T.BoxGeometry(.013,.023,.005).rotateY(-sign*.42).translate(...clip.toArray()),trim);
   const strap=Array.from({length:11},(_,i)=>V3(sign*(.112-.0031*i),1.721-i*.009,-.106-.003*i+.00052*i*i));
   line(strap,.0045,ol,12)
  }
  // Occipital retention band and rear adjuster attached to the shell.
  const rear=(u,v,off)=>shellAt(Math.PI+(u-.5)*.84,.601+v*.166,off);
  panel(28,6,pad,(u,v)=>rear(u,v,.0025),.23,.125);
  for(const v of [.04,.96])line(Array.from({length:23},(_,i)=>rear(i/22,v,.004)),.0015,ol);
  for(const sign of [-1,1]){
   const a=.5+sign*.35;
   line([rear(a,.02,.005),rear(a,.5,.006),rear(a,.99,.005)],.003,trim,9)
  }
  const mount=rear(.5,.45,.005);
  put(new T.BoxGeometry(.051,.021,.006).translate(...mount.toArray()),rubber);
  for(let i=-3;i<=3;i++)put(new T.BoxGeometry(.003,.012,.003).translate(i*.006,mount.y,mount.z+.0035),trim);
  // Front plate and the recessed dovetail.
  for(const [w,h,d,y,z,m] of [[.054,.046,.010,1.763,-.193,trim],[.041,.033,.008,1.763,-.2,rubber],[.031,.015,.005,1.766,-.205,hardware],[.023,.008,.005,1.765,-.208,ol]]){
   put(new T.BoxGeometry(w,h,d).rotateX(.27).translate(0,y+.008,z+.004),m)
  }
  for(const x of [-.022,.022])for(const y of [-.017,.017])put(new T.CylinderGeometry(.0023,.0023,.003,8).rotateX(-1.3).translate(x,1.771+y,-.195+.28*y),hardware);
  // Batch the fittings by material, then share the buffers between players.
  const groups=new Map();
  for(const o of g.children){
   if(!groups.has(o.material))groups.set(o.material,[]);
   groups.get(o.material).push(o.geometry)
  }
  g.clear();
  for(const [material,list] of groups){
   put(list.length===1?list[0]:T.mergeGeometries(list),material);
   if(list.length>1)for(const geo of list)geo.dispose()
  }
  return{base,shell,band,pad}
 }
 // The original body has a rigid helmet and a solid block for its adjuster
 // beneath the fabric. Recess only those rear vertices on dressed bodies.
 // The face and scalp are separate meshes. Bots keep their original buffers.
 const liners=new WeakMap();
 function liner(source){
  if(liners.has(source))return liners.get(source);
  const geo=new T.BufferGeometry(),p=source.attributes.position.clone();
  const hd=SOL.bones.indexOf('head'),bones=source.attributes.skinIndex;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i);
   if(y<1.64||z<=0||bones.getX(i)!==hd)continue;
   const x=p.getX(i),t=sm(z/.065);
   const rail=sm((Math.abs(x)-.09)/.02)*sm((y-1.72)/.017)*sm(z/.014);
   p.setX(i,x*(1-.144*t-.118*rail));
   p.setZ(i,z*(1-.465*t))
  }
  for(const [name,attr] of Object.entries(source.attributes))geo.setAttribute(name,name==='position'?p:attr);
  geo.setIndex(source.index);liners.set(source,geo);liners.set(geo,geo);return geo
 }
 const covers=new WeakMap(),styles={};
 // Laid out by the packed character model, between the scalp and its old visor.
 // Reuse vertex attributes and the skeleton, dropping only whole headgear faces.
 const openHeads=new WeakMap();
 function uncovered(source,visor=false){
  if(openHeads.has(source))return openHeads.get(source);
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
  if(visor){
   g.setIndex(new T.BufferAttribute(source.index.array.subarray(0,source.userData.visorEnd),1));
  }else{
   const kept=[],idx=source.index.array;
   for(let i=0;i<idx.length;i+=3){
    if(idx[i]<26289||idx[i]>29749)kept.push(idx[i],idx[i+1],idx[i+2])
   }
   g.setIndex(kept)
  }
  openHeads.set(source,g);openHeads.set(g,g);return g
 }
 return(s,kit,helmet=true)=>{
  let cover=covers.get(s.mesh);
  if(!kit||!helmet){
   if(cover)cover.visible=false;
   if(kit){
    s.mesh.geometry=uncovered(s.mesh.geometry);
    const patch=s.mesh.userData.patch;
    patch.geometry=uncovered(patch.geometry,true);
   }
   return
  }
  s.mesh.geometry=liner(s.mesh.geometry);
  if(!styles[kit]){
   const {base,shell,band,pad}=build(),mc=kit==='mc';
   shell.color.setHex(mc?0xb4b393:0x63676a);band.color.setHex(mc?0xa09a79:0x4d545a);pad.color.setHex(mc?0x989773:0x535857);
   styles[kit]=base
  }
  if(!cover||cover.name!==kit){
   if(cover)s.B.head.remove(cover);
   cover=styles[kit].clone();cover.name=kit;s.B.head.add(cover);
   covers.set(s.mesh,cover)
  }
  cover.visible=true
 }
})();
