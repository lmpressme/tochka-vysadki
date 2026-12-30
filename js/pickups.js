// World pickups share their geometry and use different UV islands for the lid, ends and edges.
function dressPickups(LM){
 let seed=53499;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const bank=[0,0,512,256],edge=[0,256,512,64],wrap=[0,320,128,320],
  lid=[512,0,512,320],front=[512,320,512,256],end=[512,576,320,240],
  tray=[512,816,512,128],brass=[0,704,128,128],primer=[128,704,128,128];
 const map=canvas(1024,1024,(c,w,h)=>{
  function rect(a,color){c.fillStyle=color;c.fillRect(...a)}
  const ink='#243e35',pale='#98aa83',ivory='#b1a580',dark='#172128',amber='#b46827';
  function label(text,x,y,size,color=ivory,font='Arial'){
   c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(text,x,y)
  }
  const frame=(color,x,y,w,h,l=2)=>{c.strokeStyle=color;c.lineWidth=l;c.strokeRect(x,y,w,h)};
  rect([0,0,w,h],dark);rect(bank,pale);
  for(let j=0;j<41;j++){
   c.strokeStyle=j%2?'#657955':'#80956f';c.lineWidth=1.1;c.beginPath();
   for(let i=0;i<=122;i++)c.lineTo(12+i*4,26+5*j+13*Math.sin(i*.36+j*.15)*Math.cos(i*.17));
   c.stroke()
  }
  frame(ink,13,13,486,230,8);frame('#526545',23,23,466,210,3);
  for(const x of [88,420]){
   for(let i=0;i<30;i++){
    c.beginPath();c.ellipse(x,128,28,63,i*Math.PI/30,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=1.4;c.stroke()
   }
   c.beginPath();c.arc(x,128,39,0,Math.PI*2);c.fillStyle=ink;c.fill();
   label('500',x-32,141,39,pale,'Georgia')
  }
  label('RESERVE',161,72,26,ink,'Georgia');label('500',137,167,99,ink,'Georgia');
  label('A  046 507 12',31,48,16,ink,'monospace');label('A  046 507 12',344,221,16,ink,'monospace');
  rect(edge,'#777964');
  for(let i=0;i<32;i++)rect([0,256+2*i,512,1],rnd()>.36?'#94957e':'#535f4f');
  rect([0,257,512,5],'#394433');rect([0,315,512,5],'#384037');
  rect(wrap,'#ac9260');rect([7,320,8,320],'#774228');rect([113,320,8,320],'#774228');
  c.save();c.translate(87,575);c.rotate(-Math.PI/2);label('500',0,0,81,'#74432b');c.restore();
  rect(lid,dark);rect(front,'#2d3636');rect(end,'#212729');
  for(const [x,y,W,H] of [lid,front]){
   rect([x,y+H-57,W,46],amber);rect([x,y+12,W,7],'#795638');
   label('9 × 19',x+33,y+H*.55,106,'#cbb998','Arial');
   label('FMJ    /    124 GR',x+36,y+H-77,28);
   label(freightMark,x+34,y+H-22,35,dark);label('PISTOL  •  BALL',x+292,y+H-24,23,dark);
   rect([x+370,y+44,115,95],amber);label('60',x+390,y+119,67,dark);label('ROUNDS',x+373,y+169,24);
   frame('#4a4a40',x+6,y+6,W-12,H-12,3)
  }
  label('9 MM   /   60',539,646,41);rect([537,665,270,98],ivory);
  for(let x=553;x<790;){const w=1+Math.floor(rnd()*6);rect([x,678,w,65],dark);x+=w+2+rnd()*4}
  label('LOT   07-31   •   124 GR',542,790,18);
  rect(tray,'#151819');rect(brass,'#aa8039');rect([0,720,128,12],'#65432a');
  rect(primer,'#986830');
  for(const [radius,color] of [[57,'#c29951'],[51,'#a87537'],[28,'#553624'],[23,'#c49f67']]){
   c.fillStyle=color;c.beginPath();c.arc(192,768,radius,0,Math.PI*2);c.fill()
  }
  for(let i=0;i<12500;i++){
   const x=rnd()*w,y=rnd()*h;
   rect([x,y,1+rnd()*4,.4+rnd()*1.3],rnd()<.5?'rgba(230,224,189,.15)':'rgba(10,9,5,.23)')
  }
 });
 const paper=std({map,color:0xb2b1a7,roughness:.85,envMapIntensity:.24});
 const metal=std({map,roughness:.37,metalness:.65,envMapIntensity:.55});
 // Preserve each face's native winding while insetting its UVs to avoid bleeding at mip transitions.
 function island(g,faces){
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++){
   const [x,y,w,h]=typeof faces==='function'?faces(i):faces[i>>2]||faces[0];
   uv.setXY(i,(x+5+(w-10)*uv.getX(i))/1024,1-(y+5+(h-10)*(1-uv.getY(i)))/1024)
  }
  g.clearGroups();return g
 }
 function box(w,h,d,x,y,z,faces,angle=0){
  return island(new T.BoxGeometry(w,h,d),faces).translate(x,y,z).rotateY(angle)
 }
 function merged(parts,mat){return new T.Mesh(T.mergeGeometries(parts),mat)}
 // A shadow follows the ground independently of the bouncing object's pitch and roll.
 // All instances can use the same opacity steps without modifying each other's material.
 const falloff=canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,63);
  g.addColorStop(0,'#000');g.addColorStop(.42,'rgba(0,0,0,.9)');
  g.addColorStop(.75,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 const shades=Array.from({length:13},(_,i)=>new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,opacity:i*.071}));
 const flat=new T.Euler(-Math.PI/2,0,0,'YXZ'),rot=new T.Quaternion();
 class Contact extends T.Mesh{
  ground(airborne,h){
   const fade=Math.round(12*Math.max(0,1-airborne*1.4)**2);
   this.visible=fade>0;if(!fade)return;
   this.material=shades[fade];this.quaternion.copy(this.parent.quaternion).invert();
   this.position.set(0,.0025-h-airborne*.25,0).applyQuaternion(this.quaternion);
   flat.y=this.parent.rotation.y;this.quaternion.multiply(rot.setFromEuler(flat));
   this.scale.setScalar(1+.7*airborne)
  }
 }
 function model(type,parts,half,w,d){
  const group=new T.Group();group.userData.h=half+.0025;
  for(const m of parts){m.castShadow=m.receiveShadow=true;group.add(m)}
  const sh=new Contact(new T.PlaneGeometry(w,d),shades[12]);sh.name='Contact';
  if(type==='plate')sh.position.z=-half;
  else{sh.position.y=-half;sh.rotation.x=-Math.PI/2}
  group.add(sh);LM[type]=group
 }
 const notes=[];
 for(let i=-1;i<=1;i++){
  const yaw=[-.042,.066,-.023][i+1],y=i*.017;
  notes.push(box(.178,.0168,.086,i*.002,y,0,[edge,edge,bank,bank,edge,edge],yaw),
   box(.033,.0172,.087,.026+i*.002,y,0,[wrap],yaw))
 }
 model('cash',[merged(notes,paper)],.0256,.32,.166);
 // Slightly open sleeve with two rows of rounds in a black insert.
 const pack=[box(.178,.071,.105,0,-.007,0,[end,end,tray,tray,front,front]),
  box(.137,.016,.106,-.021,.0365,0,[tray,tray,lid,lid,tray,tray]),
  box(.002,.009,.105,.088,.033,0,[tray])];
 const rounds=[],round=new T.CylinderGeometry(.0063,.006,.012,10);
 // Bake the primer and rim into the end cap. The underside is inside the tray.
 round.setIndex(Array.from(round.index.array.subarray(0,round.groups[2].start)));
 island(round,i=>round.attributes.normal.getY(i)>.5?primer:brass);
 for(const x of [.058,.076])for(let j=-3;j<=3;j++)
  rounds.push(round.clone().translate(x,.034,j*.014));
 model('ammo',[merged(pack,paper),merged(rounds,metal)],.0425,.3,.18);
 // Use the stitched cover and curved strike face without touching the first-person model.
 const vm=VMD.plate,geo=vm.geometry.clone().center();
 const cover=std({map:vm.material.map,bumpMap:vm.material.bumpMap,bumpScale:.0018,
  roughness:.92,envMapIntensity:.34,color:0xb0b5b8});
 geo.computeBoundingBox();
 model('plate',[new T.Mesh(geo,cover)],-geo.boundingBox.min.z,.45,.51)
}
