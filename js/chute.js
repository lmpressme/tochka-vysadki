/* ---------- ПАРАШЮТ ОТ ПЕРВОГО ЛИЦА: тёмные канаты с петлями-клевантами и стропы до купола ---------- */
const CH={z:0,vz:0,x:-.22,vx:0,yaw:0,on:false,rel:0,sw:[0,0],sv:[0,0]};
function buildChute(){
 // плетёная стропа: серо-синяя, с ёлочкой и прошитым краем
 const web=canvas(64,256,(g,w,h)=>{g.fillStyle='#3d444c';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=4){const v=((x>>2)+(y/5|0))%4;g.fillStyle=v<2?'rgba(150,164,178,.20)':'rgba(6,8,11,.30)';g.fillRect(x,y+(x%8?1:0),4,4)}for(let i=0;i<60;i++){g.fillStyle=`rgba(190,200,210,${rand(.05,.2)})`;g.fillRect(rand(w),rand(h),1,rand(3,14))}g.fillStyle='rgba(8,10,13,.75)';g.fillRect(0,0,6,h);g.fillRect(w-6,0,6,h);g.fillStyle='rgba(170,180,186,.6)';for(let y=0;y<h;y+=10){g.fillRect(9,y,2,6);g.fillRect(w-11,y,2,6)}});web.wrapS=web.wrapT=T.RepeatWrapping;
 const mt=(c,r,m=0,e=.9)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMap:ENV,envMapIntensity:e}),mS=mt(0xffffff,.86);mS.map=web;const mL=mt(0x2c3035,.8),mM=mt(0xaeb4b9,.26,.95,1.6),mK=mt(0x3a3e42,.36,.9,1.3);
 const g=CH.g=new T.Group();g.visible=false;rig.add(g);
 const bar=new T.CylinderGeometry(1,1,1,7,1,true),rope=new T.CylinderGeometry(1,1,1,12,1),sq=new T.SphereGeometry(1,10,8);
 CH.far=new T.InstancedMesh(new T.CylinderGeometry(2.6,1,1,6,1,true),mL,40);CH.far.frustumCulled=false;g.add(CH.far);
 // петля-клевант: лента, замкнутая каплей; верх капли в начале координат, низ на y=-1
 const N=44,W=.0125,H_=.0042,P_=[],U=[],I=[],pt=t=>{const a=t*2*Math.PI,w=Math.sin(a)*.40*Math.pow(Math.sin(a/2),.75);return[w,-(1-Math.cos(a))/2]};
 for(let i=0;i<=N;i++){const t=.004+i/N*.992,a=pt(t),b=pt(Math.min(1,t+.004)),c=pt(Math.max(0,t-.004)),l=Math.hypot(b[0]-c[0],b[1]-c[1])||1,nx=(b[1]-c[1])/l,ny=-(b[0]-c[0])/l;for(const[u,v,s]of[[-1,-1,0],[1,-1,1],[1,1,1],[-1,1,0]]){P_.push(a[0]+nx*v*H_/.13,a[1]+ny*v*H_/.13,u*W);U.push(s,i*.16)}}
 for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,b,a+4,b,b+4,a+4)}
 let lp=new T.BufferGeometry();lp.setAttribute('position',new T.Float32BufferAttribute(P_,3));lp.setAttribute('uv',new T.Float32BufferAttribute(U,2));lp.setIndex(I);lp=lp.toNonIndexed();lp.computeVertexNormals();
 CH.s=[-1,1].map(s=>{const m=(geo,mat,uv)=>{const q=new T.Mesh(geo,uv?mat.clone():mat);if(uv){q.material.map=web.clone();q.material.map.wrapS=q.material.map.wrapT=T.RepeatWrapping;q.material.side=T.DoubleSide}q.frustumCulled=false;g.add(q);return q};
  return{s,rope:[0,1,2].map(()=>m(rope,mS,1)),knot:m(sq,mS,1),tube:m(new T.CylinderGeometry(.0068,.0076,1,14),mM),col:[m(new T.CylinderGeometry(.0098,.0098,.008,14),mK),m(new T.CylinderGeometry(.0092,.0092,.012,6),mK)],cab:m(bar,mK),loop:m(lp,mS,1)}});
 G.chute.rotation.order='YXZ';CH.world=G.chute.children.find(o=>o.isLineSegments);
 CH.at=[-1,1].map(s=>{const F=[],B=[];for(let i=0;i<5;i++){const a=s*(.07+i/4*.98);F.push(V3(Math.sin(a)*4.55,Math.cos(a)*4.55-1.15,-.8));B.push(V3(Math.sin(a)*4.55,Math.cos(a)*4.55-1.15,.75))}return{F,B}})}
const chM=new T.Matrix4(),chX=V3(),chY=V3(),chZ=V3(),chC=V3();
const chBasis=(a,b,z)=>{chY.subVectors(b,a);const l=chY.length()||1e-4;chY.divideScalar(l);chZ.copy(z);chZ.addScaledVector(chY,-chZ.dot(chY)).normalize();chX.crossVectors(chY,chZ);chC.addVectors(a,b).multiplyScalar(.5);return l};
function chSeg(i,a,b,r,M){chSet(null,a,b,r,r,V3(.3,.1,1));M.setMatrixAt(i,chM)}
function chSet(m,a,b,w,d,z=V3(0,0,1)){const l=chBasis(a,b,z);chM.makeBasis(chX.multiplyScalar(w),chY.multiplyScalar(l),chZ.multiplyScalar(d));chM.setPosition(chC);if(m){m.matrixAutoUpdate=false;m.matrix.copy(chM);if(m.material.map)m.material.map.repeat.set(2,l/.07)}}
function updChute(dt){const md=P.mode,ch=md==='chute',rl=md==='drop'&&P.dropT<.75&&CH.on,on=ch||rl;CH.g.visible=on;if(CH.world)CH.world.visible=!ch;if(!on){CH.on=false;return}
 const ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),iz=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);
 if(!CH.on){CH.on=true;CH.yaw=P.yaw;CH.z=rand(-.35,.35);CH.x=.95;CH.vx=-2;CH.vz=rand(-1.5,1.5);CH.sw=[0,0];CH.sv=[0,0];CH.rel=0}
 // купол тянется за телом с запаздыванием и раскачивается, как маятник
 const n=dt>.02?2:1,h=dt/n;for(let i=0;i<n;i++){CH.vz+=((-ix*.36-CH.z)*15-CH.vz*3.1)*h;CH.z+=CH.vz*h;CH.vx+=((-.24-iz*.12-CH.x)*17-CH.vx*3.3)*h;CH.x+=CH.vx*h}
 let dy=P.yaw-CH.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(Math.abs(dy)>.95)CH.yaw=P.yaw-Math.sign(dy)*.95;else CH.yaw+=dy*(1-Math.exp(-2.6*dt));
 const c=G.chute,t=G.t;if(ch){c.position.copy(cam.position);c.rotation.set(CH.x+Math.sin(P.sway*1.7)*.035,CH.yaw,CH.z+Math.sin(P.sway*1.1+.6)*.05);c.updateMatrixWorld()}
 // мир -> камера оружия: у неё другой угол обзора, поэтому стропы сходятся ровно на нарисованном куполе
 const kf=Math.tan(vcam.fov*Math.PI/360)/Math.tan(cam.fov*Math.PI/360);cam.updateMatrixWorld();const inv=cam.matrixWorldInverse.copy(cam.matrixWorld).invert(),vm=p=>{const q=c.localToWorld(p.clone()).applyMatrix4(inv);q.x*=kf;q.y*=kf;return q};
 const top=vm(V3(0,3.4,0)),u0=ch?top.clone().normalize().lerp(V3(0,1,-.12),.45).normalize():V3(0,1,-.10),shk=clamp(1.1-(P.chT||0),0,1)*.010+.0010;let f=0;const up=rl?P.dropT:0;
 for(const S of CH.s){const s=S.s,q=s<0?0:1,A=ARM[s<0?'L':'R'],at=CH.at[q],j=k=>Math.sin(t*(39+k*7)+s*2+k)*shk;
  // отпущенная петля качается на канате
  CH.sv[q]+=((-CH.sw[q])*46-CH.sv[q]*2.4+swx*s*1.1)*dt;CH.sw[q]+=CH.sv[q]*dt;
  const u=u0.clone().add(V3(s*.10+CH.sw[q]*.5,0,0)).normalize();let c0;
  if(rl){if(!CH.rel){CH.sv[0]=2.6;CH.sv[1]=-3.1;S.c0=S.c0||V3(s*.2,0,-.4)}if(q)CH.rel=1;c0=S.c0.clone().add(V3(s*.012,.030+up*up*1.5+up*.05,-up*.10))}else{c0=V3(.080,-.020,-.002).applyQuaternion(A.q).add(A.p);c0.x-=s*.013;c0.z-=.003;S.c0=c0.clone()}
  const at_=(d,o=0)=>c0.clone().addScaledVector(u,d).add(V3(o*d*d*2,0,0)),bow=j(1)*1.5+CH.sw[q]*.4,back=V3(s*.35,.15,1);
  const a0=at_(rl?.075:-.045),a1=at_(.085,bow),a2=at_(.150,bow),a3=at_(.205,bow),a4=at_(.262,bow),e=at_(.95,bow*.4);
  chSet(S.rope[0],a0,a1,.0105,.0052,back);chSet(S.rope[1],a1,a2,.0112,.0056,back);chSet(S.rope[2],a2,a3,.0105,.0056,back);S.rope[0].visible=!rl;
  chSet(S.tube,a3,a4,1,1,back);S.tube.matrix.scale(chX.set(1,1,1));S.col[0].position.copy(a3);S.col[1].position.copy(a4);for(const k of S.col)k.quaternion.setFromUnitVectors(V3(0,1,0),u);
  S.knot.position.copy(a1);S.knot.scale.set(.0135,.012,.0095);S.knot.quaternion.setFromUnitVectors(V3(0,1,0),u);chSet(S.cab,a4,e,.0024,.0024,back);
  // петля: в кулаке обнимает кисть, отпущенная висит каплей
  const L=S.loop,ln=rl?.150:.128,wd=rl?.150:.100;L.position.copy(a1);const ld=rl?V3(CH.sw[q]*.9,-1,.05).normalize():V3(s*.42,-.86,.22).normalize(),sd=rl?V3(.80,CH.sw[q]*.5,s*.55):V3(.72,s*.30,.55);chY.copy(ld).negate();chX.copy(sd).addScaledVector(chY,-sd.dot(chY)).normalize();chZ.crossVectors(chX,chY);L.quaternion.setFromRotationMatrix(chM.makeBasis(chX,chY,chZ));L.scale.set(wd,ln,1);
  if(ch)for(let k=0;k<5;k++){chSeg(f++,e,vm(at.F[k]).add(V3(j(k)*2,0,0)),.0013,CH.far);chSeg(f++,e,vm(at.B[k]),.0013,CH.far)}}
 CH.far.count=f;CH.far.instanceMatrix.needsUpdate=true}
