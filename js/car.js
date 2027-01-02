/* ===== БАГГИ: езда, занос, подвеска, вид сзади, панель подсказок, сеть ===== */
const CARN='DUNE RAIDER A1',CWX=.755,CWF=1.30,CWR=1.32,CWB=CWF+CWR,CR=.434,CZ=[-1.40,-.47,.47,1.40],CRAD=.86;let DRV=null,CMAT=null,carHud=null;
/* --- сборка --- */
function buildCars(){const q=G3.buggy;if(!q)return;const C={tan:[0xc98f56,.60,.05],dark:[0x23252a,.55,.35],seat:[0x3a3a32,.95,0],strap:[0x14161a,.8,0],can:[0x6b6a42,.7,.05],steel:[0x8b8f94,.32,.85],lamp:[0xf4f2e6,.12,.1],redl:[0xa01510,.25,.1],rub:[0x1c1c1e,.92,0],rim:[0x6f6a5e,.5,.45]};CMAT={};
 for(const k in C){const[c,r,m]=C[k],t=CMAT[k]=std({color:c,roughness:r,metalness:m,vertexColors:true,envMapIntensity:.92});t.name='car_'+k;if(k==='lamp'||k==='redl'||k==='strap')continue;const D=k==='tan'?.62:k==='rub'||k==='rim'?.55:.42;
  t.onBeforeCompile=s=>{s.uniforms.dT={value:TX.concrete};s.uniforms.dK={value:D};s.vertexShader='varying vec3 oP,oN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;oN=normal;');s.fragmentShader='varying vec3 oP,oN;uniform sampler2D dT;uniform float dK;\n'+s.fragmentShader.replace('#include <color_fragment>',`{float ao=pow(clamp(vColor.r*1.15,0.,1.),.72);vec3 an=abs(oN);vec2 u=an.x>.6?oP.zy:an.y>.6?oP.xz:oP.xy;float a=texture2D(dT,u*.45).g,b=texture2D(dT,u*1.9+.3).r;float d=smoothstep(1.02,.30,oP.y+(a-.45)*.9);diffuseColor.rgb*=ao*(.80+.42*b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.215,.13)*(.6+.8*a)*ao,d*dK);}`)}}
 CMAT.lamp.vertexColors=CMAT.redl.vertexColors=CMAT.strap.vertexColors=false;
 const part=n=>{const o=q.getObjectByName(n);o.traverse(x=>{if(x.isMesh){x.material=CMAT[x.material.name.replace(/[_.]?\d*$/,'')]||CMAT.dark;x.castShadow=x.receiveShadow=true}});return o};const B=part('bug_body'),W=part('bug_wheel'),S=part('bug_steer');for(const o of[B,W,S]){o.position.set(0,0,0);o.rotation.set(0,0,0)}
 const spots=PORT?[[-26,-32.6,1.57],[57.5,4,0],[-57.5,-8,Math.PI]]:[[-10,1e9,-Math.PI/2],[1e9,-6,Math.PI],[22,-21.5,1.57]];
 spots.forEach(([x,z,y],i)=>{if(z>1e8)z=24.5+3*Math.sin(x*.045);if(x>1e8)x=-40-4*Math.sin(z*.05);const c={i,g:new T.Group(),w:[],p:V3(),v:V3(),yaw:0,w_:0,st:0,vf:0,tp:0,tr:0,hv:0,hvV:0,pi:0,piV:0,ro:0,roV:0,sp:0,air:0,gy:0,home:carSpot(x,z,y),drv:null,buf:[],rem:null,hit:{},rpm:0,thr:0,gr:0,slip:0};
  c.g.rotation.order='YXZ';c.g.add(B.clone());const s=new T.Group();s.position.set(-.36,1.05,-.27);s.rotation.x=1.02;const s2=c.wheel=new T.Group();s2.add(S.clone());s.add(s2);c.g.add(s);
  for(const[X,Z,f]of[[-CWX,-CWF,1],[CWX,-CWF,1],[-CWX,CWR,0],[CWX,CWR,0]]){const p=new T.Group(),q=new T.Group(),m=W.clone();if(X<0)m.rotation.y=Math.PI;q.add(m);p.add(q);p.position.set(X,CR,Z);c.g.add(p);c.w.push({p,q,X,Z,f,h:0,y:CR})}
  scene.add(c.g);CARS.push(c);carHome(c)});
 const e=mkEnemy();EN.pop();DRV=e;e.on=true;e.st='hunt';e.name='me';e.gunOn=false;e.p=V3();e.yaw=0;carUi()}
function carFree(x,z,y){const s=Math.sin(y),c=Math.cos(y),h=gY(x,z);for(const k of CZ){const X=x+s*k,Z=z+c*k,g=gY(X,Z);if(Math.abs(g-h)>.7||PORT&&g<-.4)return false;for(const q of near(X-1.05,X+1.05,Z-1.05,Z+1.05))if(!q.off&&q.b.y>g+.2&&q.a.y<g+2&&X+1.05>q.a.x&&X-1.05<q.b.x&&Z+1.05>q.a.z&&Z-1.05<q.b.z)return false}return true}
function carSpot(x,z,y){for(let r=0;r<16;r+=.8)for(let a=0;a<6.28;a+=r?Math.max(.4,1.2/r):9){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(carFree(X,Z,y))return[X,Z,y]}return[x,z,y]}
function carHome(c){resetCarInput(c);c.acc=c.slip=0;c.p.set(c.home[0],0,c.home[1]);c.p.y=gY(c.p.x,c.p.z);c.v.set(0,0,0);c.yaw=c.home[2];Object.assign(c,{w_:0,st:0,vf:0,sp:0,air:0,hv:0,hvV:0,pi:0,piV:0,ro:0,roV:0,drv:null,rem:null,buf:[],hit:{},rpm:0,thr:0,horn:0,zz:0});carGround(c,0);c.p.y=c.gy;c.tp=c.tpT;c.tr=c.trT;carPlace(c,0)}
function carsReset(){P.car=null;for(const c of CARS)carHome(c);if(carHud)carHud.style.opacity=0;if(DRV)DRV.g.visible=false}
/* --- земля под колёсами --- */
const carL=(c,x,z,o=V3())=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw);return o.set(c.p.x+x*k+z*s,c.p.y,c.p.z-x*s+z*k)};
function carGround(c,dt){const q=V3();for(const w of c.w){carL(c,w.X,w.Z,q);const h=floorY(q.x,q.z,c.p.y+.5);w.h=dt?damp(w.h,h,26,dt):h}const[a,b,d,e]=c.w.map(w=>w.h);c.gy=(a+b+d+e)/4;c.tpT=Math.atan(((a+b)-(d+e))/2/CWB);c.trT=Math.atan(((b+e)-(a+d))/2/(CWX*2))}
/* --- езда --- */
// Одна модель разгона, торможения и сцепления для боевой карты и сюжетной поездки.
function carTraction(c,dt,I,wet,wheelBase=CWB){
 const s=Math.sin(c.yaw),k=Math.cos(c.yaw),v=c.v;
 let vf=-v.x*s-v.z*k,vl=v.x*k-v.z*s;
 const speed=Math.abs(vf),ground=!c.air,hand=!!I.hb,th=hand?0:I.th;
 // Газ и тормоз на клавиатуре. При смене направления сначала останавливаемся.
 // Удержание S после короткой остановки включает задний ход.
 if(!th||c.intent!==th)c.shiftWait=0;
 c.intent=th;
 const opposing=th*vf<-.06;
 if(opposing)c.shiftWait=.17;
 const braking=opposing||c.shiftWait>0;
 if(!opposing)c.shiftWait=Math.max(0,(c.shiftWait||0)-dt);
 const demand=braking?0:th;
 c.pedal=demand?damp((c.pedal||0)*demand>0?c.pedal:0,demand,11,dt):0;
 let a=0;
 if(ground){
  const grade=7.35*Math.sin(c.tp);
  if(hand||braking||!th){
   const friction=hand?11.6:braking?15.2:c.drv?1.65:4.2;
   // Не пересекаем ноль от тормоза и не скатываемся с затянутым ручником.
   const roll=hand||braking||speed<.25?vf:vf-grade*dt;
   const drag=friction+speed*speed*.0035+(wet?speed*1.4:0);
   const next=roll-clamp(roll,-drag*dt,drag*dt);
   a=dt>0?(next-vf)/dt:0;vf=next
  }else{
   const top=(th>0?24.1:8.5)*(wet?.35:1);
   const pull=th>0?8.4*Math.max(0,1-(speed/top)**2.1):6.8*Math.max(0,1-speed/top);
   a=c.pedal*pull*(th>0?1-.6*Math.abs(c.steerAxis||0)*clamp((speed-5)/6,0,1):1)-vf*(speed*.0035+(wet?1.4:0))-grade;
   vf+=a*dt
  }
 }
 // Плавный набор угла на A/D. При отпускании или перекладке руль
 // возвращается быстрее, чем набирает угол. Ось безразмерна, st в радианах.
 const fast=clamp((speed-3)/14,0,1),axis=c.steerAxis||0;
 const rate=!I.x?18:axis*I.x<0?20:lerp(8,6.5,fast);
 const u=c.steerAxis=axis+clamp(I.x-axis,-rate*dt,rate*dt);
 const linear=lerp(.85,.75,fast),turn=u*(linear+(1-linear)*Math.abs(u));
 // Парковочный угол ~35°. На скорости ограничиваем поперечное ускорение
 // всей кривой, чтобы лёгкое касание клавиши не упиралось в полный поворот.
 const lock=.70,bend=hand?14.5:13,ratio=speed*speed*lock/(wheelBase*bend);
 c.st=Math.atan(turn*lock/Math.sqrt(1+ratio*ratio));
 if(ground){
  const target=-vf*Math.tan(c.st)/wheelBase*(hand&&speed>4?1.42:1);
  const release=!I.x||target*c.w_<0||Math.abs(target)<Math.abs(c.w_);
  c.w_=damp(c.w_,target,hand&&speed>3?4.2:release?40:30,dt);
  if(!u&&Math.abs(c.w_)<.0002)c.w_=0;
  // Отдельный режим ручника сохраняет занос. При обычной езде шины
  // быстро гасят поперечное скольжение, особенно на выходе из поворота.
  const grip=hand&&speed>2?1.8:lerp(20,17,fast)+(!I.x?4:0);
  vl*=Math.exp(-grip*dt)
 }
 c.slip=Math.abs(vl);c.vf=vf;c.acc=damp(c.acc||0,a,10,dt);
 v.x=-s*vf+k*vl;v.z=-k*vf-s*vl
}
function carControls(){
 const gas=!!(K.KeyW||K.ArrowUp),brake=!!(K.KeyS||K.ArrowDown);
 return {th:+gas-+brake,x:+!!(K.KeyD||K.ArrowRight)-!!(K.KeyA||K.ArrowLeft),hb:+!!K.Space}
}
function resetCarInput(c){
 c.steerAxis=c.st=c.pedal=c.intent=c.shiftWait=0
}
function carSim(c,dt,I){
 const v=c.v;
 carTraction(c,dt,I,PORT&&gY(c.p.x,c.p.z)<SEA-.35);
 const vf=c.vf;
 c.yaw+=c.w_*dt;const ox=c.p.x,oz=c.p.z;c.p.x+=v.x*dt;c.p.z+=v.z*dt;carHit(c);
 const o=Math.hypot(c.p.x/1.25,c.p.z);if(o>OUT+6){const nx=c.p.x/o,nz=c.p.z/o,q=v.x*nx+v.z*nz;if(q>0){v.x-=nx*q*1.2;v.z-=nz*q*1.2}c.p.x=ox;c.p.z=oz;if(P.car===c)msg('RETURN TO THE COMBAT AREA',.8)}if(PORT&&gY(c.p.x,c.p.z)<-2.1&&gY(c.p.x,c.p.z)<gY(ox,oz)){c.p.x=ox;c.p.z=oz;v.multiplyScalar(.2)}
 // отрыв от земли и посадка
 const y0=c.gy;carGround(c,dt);const vg=(c.gy-y0)/Math.max(dt,1e-3);if(!c.air){if(c.gy<c.p.y+v.y*dt-.05&&v.y>-1&&Math.abs(vf)>5){c.air=1e-3}else{const d=clamp(vg,-9,9)-v.y;c.hvV-=d*.34;v.y=damp(v.y,clamp(vg,-9,9),16,dt);c.p.y=c.gy}}
 if(c.air){c.air+=dt;v.y-=17*dt;c.p.y+=v.y*dt;if(c.p.y<=c.gy){const I_=vg-v.y;c.p.y=c.gy;c.hvV-=I_*.8;if(I_>3){play('thud',{v:Math.min(1,I_*.10),r:.6,pos:P.car===c?null:c.p});play('step_dirt',{v:.8,r:.6,pos:P.car===c?null:c.p});if(P.car===c)P.trauma=Math.min(1,P.trauma+I_*.05);for(let i=0;i<14;i++)carDust(c,i&3,1.4)}v.y=Math.max(0,vg);c.air=0}}
 const n=Math.hypot(v.x,v.z);if(!c.air&&!I.th&&n<.25){v.x*=.8;v.z*=.8;if(n<.03&&Math.abs(c.w_)<.02)c.zz+=dt;else c.zz=0}else c.zz=0}
/* столкновения: четыре круга вдоль кузова, толчок в точке касания разворачивает машину */
function carHit(c){const v=c.v,q=V3();for(let it=0;it<2;it++)for(const z of CZ){carL(c,0,z,q);let bx=0,bz=0,bd=0,bc=null;for(const k of near(q.x-CRAD,q.x+CRAD,q.z-CRAD,q.z+CRAD)){if(k.off||k.b.y<c.p.y+.5||k.a.y>c.p.y+1.7)continue;const x=clamp(q.x,k.a.x,k.b.x),y=clamp(q.z,k.a.z,k.b.z);let dx=q.x-x,dz=q.z-y,d=Math.hypot(dx,dz);if(d>=CRAD)continue;let pen;if(d<1e-4){const l=[q.x-k.a.x,k.b.x-q.x,q.z-k.a.z,k.b.z-q.z],m=l.indexOf(Math.min(...l));dx=m===0?-1:m===1?1:0;dz=m===2?-1:m===3?1:0;pen=l[m]+CRAD}else{dx/=d;dz/=d;pen=CRAD-d}if(k.glass){if(Math.hypot(v.x,v.z)>2)breakGlass(k,V3(v.x*.4,0,v.z*.4));continue}if(pen>bd){bd=pen;bx=dx;bz=dz;bc=k}}
  if(!bc)continue;c.p.x+=bx*bd;c.p.z+=bz*bd;carKick(c,q.x-bx*CRAD-c.p.x,q.z-bz*CRAD-c.p.z,bx,bz,.22,bc)}
 for(const d of CARS){if(d===c)continue;if(Math.hypot(d.p.x-c.p.x,d.p.z-c.p.z)>4.6||Math.abs(d.p.y-c.p.y)>1.4)continue;const a=V3(),b=V3();for(const y of CZ)for(const z of CZ){carL(c,0,y,a);carL(d,0,z,b);const x=a.x-b.x,w=a.z-b.z,l=Math.hypot(x,w)||1,pen=CRAD*2-l;if(pen<=0)continue;const nx=x/l,nz=w/l;c.p.x+=nx*pen*.6;c.p.z+=nz*pen*.6;if(!d.rem){d.p.x-=nx*pen*.4;d.p.z-=nz*pen*.4;d.zz=0;const r=(c.v.x-d.v.x)*nx+(c.v.z-d.v.z)*nz;if(r<0){d.v.x+=nx*r*.55;d.v.z+=nz*r*.55;d.w_+=rand(-.3,.3)*Math.min(3,-r)}}carKick(c,a.x-nx*CRAD-c.p.x,a.z-nz*CRAD-c.p.z,nx,nz,.15,null,d)}}}
function carKick(c,rx,rz,nx,nz,e,k){const v=c.v,vx=v.x+c.w_*rz,vz=v.z-c.w_*rx,vn=vx*nx+vz*nz;if(vn>=0)return;const t=rz*nx-rx*nz,K=1.9,j=-(1+e)*vn/(1+t*t/K);v.x+=nx*j;v.z+=nz*j;c.w_=clamp(c.w_+j*t/K*.55,-3.2,3.2);const tx=-nz,tz=nx,vt=v.x*tx+v.z*tz;v.x-=tx*vt*.05;v.z-=tz*vt*.05;const i=-vn;if(i>2.2&&G.t-(c.ct||-9)>.16){c.ct=G.t;const me=P.car===c,p=V3(c.p.x+rx,c.p.y+.7,c.p.z+rz),o={pos:me?null:p};play('thud',{v:Math.min(1.2,i*.12),r:.72,...o});play('im_'+(k&&k.m==='wood'?'wood':'metal'),{v:Math.min(1,.25+i*.07),r:.7,...o});if(i>7)play('bash',{v:Math.min(1,i*.06),r:.8,...o});c.piV+=(rx*-Math.sin(c.yaw)+rz*-Math.cos(c.yaw)>0?-1:1)*i*.10;c.hvV+=i*.04;if(k)puff(p,V3(nx,0,nz),k.m||'metal',1.6);for(let q=0;q<Math.min(22,i*2);q++)PA.add(p,V3(nx*rand(.5,4)+rand(-2,2),rand(0,3),nz*rand(.5,4)+rand(-2,2)),{life:rand(.2,.5),s0:.02,s1:.004,c:[1,.65,.25],a:1.3,g:9,drag:.5});
  if(me){P.trauma=Math.min(1,P.trauma+i*.055);G.rb=Math.min(.7,i*.05);if(i>12)hurt((i-10)*5,null,null,'fall')}}}
/* --- кузов: крен, клевок, ход подвески --- */
function carPlace(c,dt){if(dt){const h=Math.min(dt,.03),sp=(x,V,k,d,t)=>{c[V]+=(-(c[x]-t)*k-c[V]*d)*h;c[x]+=c[V]*h};sp('hv','hvV',190,13,0);c.hv=clamp(c.hv,-.17,.13);const g=c.air?0:1;sp('pi','piV',120,11,clamp((c.acc||0)*.0042,-.075,.06)*g);sp('ro','roV',110,10,clamp(-c.vf*c.w_*-.0068,-.10,.10)*g);if(Math.abs(c.vf)>3&&g){const r=Math.min(1,Math.abs(c.vf)/18);c.hvV+=rand(-1,1)*r*1.1*Math.sqrt(dt*60);c.roV+=rand(-1,1)*r*.35;c.piV+=rand(-1,1)*r*.22}c.tp=damp(c.tp,c.air?clamp(c.v.y*.02,-.25,.2):c.tpT,c.air?2:13,dt);c.tr=damp(c.tr,c.air?c.tr:c.trT,13,dt)}
 c.g.position.copy(c.p);c.g.position.y+=c.hv;c.g.rotation.set(c.tp+c.pi,c.yaw,c.tr+c.ro);c.g.updateMatrixWorld();const m=c.g.matrixWorld.elements;for(const w of c.w){const y=m[1]*w.X+m[9]*w.Z+m[13],d=c.air?-.15:clamp(w.h-y,-.17,.17);w.y=dt?damp(w.y,CR+d,30,dt):CR+d;w.p.position.y=w.y;if(w.f)w.p.rotation.y=-c.st*(w.X*c.st>0?1.12:.95);const lock=c.hbk&&!w.f;if(!lock)w.q.rotation.x-=c.vf/CR*dt}c.wheel.rotation.y=-c.st*4.2;c.g.updateMatrixWorld()}
function carDust(c,i,k=1){const w=c.w[i],q=carL(c,w.X,w.Z);if(PORT&&gY(q.x,q.z)<SEA){PN.add(V3(q.x,SEA+.05,q.z),V3(c.v.x*.3+rand(-1.5,1.5),rand(1.5,4),c.v.z*.3+rand(-1.5,1.5)),{life:.7,s0:.05,s1:.18,c:[.85,.95,1],a:.5,g:9});return}const f=PORT&&flat0(q.x,q.z),g=w.h+.06;PN.add(V3(q.x+rand(-.15,.15),g,q.z+rand(-.15,.15)),V3(c.v.x*rand(.05,.28)+rand(-.7,.7),rand(.4,1.7)*k,c.v.z*rand(.05,.28)+rand(-.7,.7)),{life:rand(.9,2.1),s0:.22,s1:rand(1.1,2.5)*k,c:f?[.55,.54,.52]:[.62,.47,.31],a:(f?.10:.20)*Math.min(1.3,k),drag:1.9,g:-.08});if(!f&&Math.random()<.35)PN.add(V3(q.x,g,q.z),V3(c.v.x*.1+rand(-1.6,1.6),rand(1.4,3.6),c.v.z*.1+rand(-1.6,1.6)),{life:.8,s0:rand(.012,.04),s1:.012,c:[.24,.17,.10],a:1.3,g:11,drag:.3,chip:1,floor:g-.04})}
/* --- люди: столкнуть, сбить, прокатить на крыше --- */
const cQ=V3();function carLoc(c,p){const x=p.x-c.p.x,z=p.z-c.p.z,s=Math.sin(c.yaw),k=Math.cos(c.yaw);return cQ.set(x*k-z*s,p.y-c.p.y,x*s+z*k)}
function carTop(x,z){return z<-.75&&z>-2.05&&Math.abs(x)<.72?1.02:Math.abs(x)<.72&&z>-.30&&z<.72?1.80:z>=.72&&z<2.1&&Math.abs(x)<.9?1.02:0}
function carPush(p,r,v){let on=null;for(const c of CARS){if(Math.abs(p.x-c.p.x)>3.2||Math.abs(p.z-c.p.z)>3.2||p.y>c.p.y+2.2||p.y<c.p.y-1.8)continue;const q=carLoc(c,p),t=carTop(q.x,q.z);if(t&&q.y>t-.42&&q.y<t+.06&&(!v||v.y<=.1)){p.y=c.p.y+t+c.hv;on=c;continue}const lx=.90+r,lz=2.10+r;if(q.y>(t||1.02)-.42||Math.abs(q.x)>=lx||Math.abs(q.z)>=lz)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),a=lx-Math.abs(q.x),b=lz-Math.abs(q.z);let X=0,Z=0;if(a<b)X=Math.sign(q.x||1)*a;else Z=Math.sign(q.z||1)*b;const ox=p.x,oz=p.z;p.x+=X*k+Z*s;p.z+=-X*s+Z*k;if(hits(p,r*.9,1.2)){p.x=ox;p.z=oz}else if(v){const nx=a<b?Math.sign(X)*k:Math.sign(Z)*s,nz=a<b?-Math.sign(X)*s:Math.sign(Z)*k,d=v.x*nx+v.z*nz;if(d<0){v.x-=nx*d;v.z-=nz*d}}}return on}
function carRide(dt){const p=P.p,c=carPush(p,PR_,P.v);if(c){if(c.sp>.05||Math.abs(c.w_)>.02){const x=p.x-c.p.x,z=p.z-c.p.z,a=c.w_*dt;p.x+=c.v.x*dt+(x*Math.cos(a)+z*Math.sin(a)-x);p.z+=c.v.z*dt+(z*Math.cos(a)-x*Math.sin(a)-z);P.yaw+=a}P.v.y=0;P.ground=true}}
function carRun(c){const sp=Math.hypot(c.v.x,c.v.z);if(sp<4.2)return;for(const e of EN){if(!e.on||e.st==='dead'||e.st==='chute'||e.car||(c.hit[e.id]||0)>G.t)continue;const q=carLoc(c,e.p);if(Math.abs(q.x)>1.12||Math.abs(q.z)>2.45||Math.abs(q.y)>1.2)continue;c.hit[e.id]=G.t+.8;if(!foe(P,e))continue;const d=c.v.clone().normalize();d.y=.35;e.kb=V3(c.v.x*.8,0,c.v.z*.8);e.stun=1;const p=e.j.chest.clone();play('thud',{v:1.2,r:.8});play('flesh',{v:.7});P.trauma=Math.min(1,P.trauma+.3);splat(p,d,1.4);damageEnemy(e,sp*26,'body',p,d,P);c.v.multiplyScalar(.9)}}
function carBlast(p,k=1){for(const c of CARS){const d=V3(c.p.x-p.x,0,c.p.z-p.z),l=Math.hypot(d.x,d.z,c.p.y-p.y);if(l>7.5||c.rem)continue;const f=(1-l/7.5)*9*k;d.normalize();c.v.addScaledVector(d,f);c.v.y=f*.62;c.air=1e-3;c.zz=0;c.w_+=rand(-1,1)*f*.22;c.roV+=rand(-1,1)*f*.3;c.piV+=rand(-1,1)*f*.2}}
/* --- посадка --- */
const seatT=(c,s)=>P.car===c&&P.seat===s||EN.some(e=>e.on&&e.st!=='dead'&&e.car===c&&e.seat===s);
function carEnter(c,s){if(seatT(c,s))s=1-s;if(seatT(c,s))return;stopPlate();resetStance();P.car=c;P.seat=s;P.mode='car';P.ads=0;P.cr=false;P.h=1.8;P.slide=0;P.mant=null;P.sprint=P.runOn=P.tacOn=false;P.camT=P.seat?0:1;if(!s)P.yaw=c.yaw;P.cin=0;P.pitch=clamp(P.pitch,-.45,.10);W_.rel=0;play('foley',{v:1});play('step_dirt',{v:.5});if(!s){resetCarInput(c);c.rem=null;c.zz=0;play('engstart',{v:.62,rv:0});c.eT=G.t}c.hit={};bindCar()}
function carExit(how){const c=P.car;if(!c)return;P.car=null;if(carHud)carHud.style.opacity=0;if(DRV)DRV.g.visible=false;if(!P.seat)netEv('car',{i:c.i,s:carPack(c)});if(P.mode!=='car')return;P.mode='walk';P.eye=1.5;P.step=0;P.roll=0;P.ground=true;P.air=0;P.h=1.8;const s=P.seat?1:-1,q=V3(),ok=(x,z)=>{carL(c,x,z,q);q.y=floorY(q.x,q.z,c.p.y+.8)+.01;return Math.abs(q.y-c.p.y)<1.3&&!hits(q,PR_,1.8)};
 if(how!=='roof'&&(ok(s*1.38,.1)||ok(-s*1.38,.1)||ok(s*1.38,1.4)||ok(0,2.7)||ok(0,-2.7))){P.p.copy(q);P.v.set(c.v.x*.55,0,c.v.z*.55);P.sp=Math.hypot(P.v.x,P.v.z)}else{carL(c,0,.2,q);P.p.set(q.x,c.p.y+1.82,q.z);P.v.set(0,0,0)}play('foley',{v:.9});footstep(.8);jolt([0,-.8,0],[.3,0,rand(-.3,.3)]);E.KeyF=E.KeyC=E.Space=0}
function carActs(tryA){for(const c of CARS){if(Math.hypot(c.p.x-P.p.x,c.p.z-P.p.z)>4.2)continue;for(const s of[0,1])if(!seatT(c,s)&&(s===0||seatT(c,0)||carLoc(c,P.p).x>.6)){const p=carL(c,s?.62:-.62,.05).setY(c.p.y+1.0);tryA(p,3.0,'ENTER '+CARN,'',()=>carEnter(c,s?(seatT(c,0)?1:0):0),.14)}}}
/* --- кадр --- */
function updCars(dt){if(!CARS.length)return;if(P.car&&P.mode!=='car')carExit();const me=P.mode==='car'?P.car:null;
 if(me){P.camT+=dt;P.hurtT+=dt;if(P.hurtT>5&&P.hp<100)P.hp=Math.min(100,P.hp+34*dt);if(E.KeyF)carExit();else if(E.KeyC)carExit('roof');else if(E.KeyQ){if(!seatT(me,1-P.seat)){if(!P.seat)netEv('car',{i:me.i,s:carPack(me)});P.seat=1-P.seat;if(!P.seat){resetCarInput(me);me.rem=null;me.zz=0;play('engstart',{v:.62,rv:0});me.eT=G.t}play('foley',{v:.8});bindCar()}}}
 for(const c of CARS){const mine=P.car===c&&P.seat===0;c.drv=mine?P:EN.find(e=>e.on&&e.st!=='dead'&&e.car===c&&e.seat===0)||null;if(c.rem&&!mine&&(!c.drv||performance.now()-c.rem>1500))c.rem=null;
  const I=mine?carControls():{th:0,x:0,hb:c.drv?0:.6};if(mine)c.horn=K.M0?1:0;else if(!c.drv)c.horn=0;
  if(c.rem)carNet(c,dt);else if(mine||c.zz<1.2){if(mine)c.zz=0;const n=Math.max(1,Math.ceil(dt/.012));for(let i=0;i<n;i++)carSim(c,dt/n,I);c.thr=c.pedal>.05?1:c.pedal<-.05?-1:0;c.hbk=I.hb===1}else{c.vf=0;c.thr=0;c.slip=0}
  c.sp=Math.hypot(c.v.x,c.v.z);if(mine)carRun(c);const d=c.p.distanceTo(cam.position);c.g.visible=d<420;if(c.zz<1.6||c.rem)carPlace(c,dt);
  if(!c.air&&d<120){const k=clamp((c.sp-3)/14,0,1),sl=clamp((c.slip-1.4)/5,0,1),dig=c.thr>0&&c.sp<7?.6:0,r=(k*.55+sl*1.5+dig)*62*dt;for(let i=0;i<4;i++)if(Math.random()<r*(i>1?.62:.24))carDust(c,i,.55+k*.4+sl*.7)}
  carSnd(c,dt);if(c.sp>.4||c.drv)for(const q of PROPS){const b=q.b,x=b.position.x-c.p.x,z=b.position.z-c.p.z;if(x*x+z*z<7&&Math.abs(b.position.y-c.p.y-.5)<1.1){const l=carLoc(c,b.position);if(Math.abs(l.x)<1.05&&Math.abs(l.z)<2.3){b.wakeUp();b.velocity.set(c.v.x*1.15+x*.5,Math.max(b.velocity.y,1+c.sp*.12),c.v.z*1.15+z*.5)}}}}
 for(const e of EN)if(e.on&&!e.net&&!e.car&&e.st==='hunt'&&!(NET.on&&!NET.host))carPush(e.p,.3);
 if(me&&P.car===me){const c=me;carSeatP(c,P.seat,P.p);P.v.copy(c.v);P.ground=true;P.air=0;P.eye=1.02;P.step=0;P.run=0;P.tacK=0;P.roll=0;P.sp=c.sp;if(DRV){DRV.car=c;DRV.seat=P.seat;DRV.team=P.team;DRV.p.copy(P.p);DRV.yaw=P.yaw;DRV.aimP=P.pitch;DRV.g.visible=true;DRV.gunOn=false;DRV.st='hunt';sitPose(DRV);skin(DRV);DRV.sm.castShadow=true}drawCarHud(c)}}
const carSeatP=(c,s,o)=>o.set(s?.36:-.36,.45,.12).applyMatrix4(c.g.matrixWorld);
function sitPose(e){const c=e.car,M_=c.g.matrixWorld,s=e.seat?1:-1,sx=.36*s,J=e.j,S=SLEN,L=(x,y,z)=>V3(x,y,z).applyMatrix4(M_),D=(x,y,z)=>V3(x,y,z).transformDirection(M_),ln=clamp(-c.vf*c.w_*.004,-.08,.08),st=e.seat?0:c.st*2.1;e.pO={hands:{},feet:{},look:null};
 J.pelvis.copy(L(sx,.84,.17));J.chest.copy(L(sx+ln*.7,1.30,.27));J.head.copy(L(sx+ln*1.5,1.545,.225));const la=clamp(Math.atan2(Math.sin(e.yaw-c.yaw),Math.cos(e.yaw-c.yaw)),-1.1,1.1);e.pO.look=D(-Math.sin(la),clamp(e.aimP||0,-.4,.3)*.6,-Math.cos(la));
 for(const[h,q]of[['L',-1],['R',1]]){J['sh'+h].copy(L(sx+ln*.7+q*.215,1.27,.255));J['hip'+h].copy(L(sx+q*.105,.82,.14));J['ft'+h].copy(L(sx+q*.13+(e.seat?0:q*.02),.60,-.60-(h==='R'&&c.thr>0&&!e.seat?.03:0)));J['kn'+h]=ik(J['hip'+h],J['ft'+h],S.l1,S.l2,D(q*.16,1,-.2));e.pO.feet[h]={f:D(q*.12,.35,-1),u:D(0,1,.35)};
  if(e.seat){J['ha'+h].copy(L(sx+q*.17,1.02,-.20));J['el'+h]=ik(J['sh'+h],J['ha'+h],S.a1,S.a2,D(q*.8,-.6,.3));e.pO.hands[h]={q:qFD(D(-q*.25,-.15,-1).toArray(),D(0,1,-.1).toArray())}}
  else{const a=(q>0?.28:Math.PI-.28)-st,r=.172,y=Math.sin(a)*r,x=Math.cos(a)*r;J['ha'+h].copy(L(-.36+x+q*.012,1.075+y*.86,-.215-y*.5));J['el'+h]=ik(J['sh'+h],J['ha'+h],S.a1,S.a2,D(q*.75,-1,.1));e.pO.hands[h]={q:qFD(D(-q*.35,.45,-.85).toArray(),D(q*.75,.55,.25).toArray())}}}}
/* --- камера сзади --- */
const cT=V3();function carCam(dt){const c=P.car;if(!c)return;const v=c.sp;if(P.camT>.82&&v>1.2&&!P.seat||P.camT>2.2){let d=c.yaw-P.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));P.yaw+=d*(1-Math.exp(-dt*(v>1.2&&!P.seat?12:1.8)));P.pitch=damp(P.pitch,-.17,1.6,dt)}P.pitch=clamp(P.pitch,-1.15,.35);
 const t=cQ.set(c.p.x,c.p.y+1.62+c.hv*.3,c.p.z);P.cin=Math.min(1,(P.cin||0)+dt*2.1);if(P.cin<=dt*2.2||cT.distanceTo(t)>9)cT.copy(t);else{cT.x=damp(cT.x,t.x,22,dt);cT.z=damp(cT.z,t.z,22,dt);cT.y=damp(cT.y,t.y,8,dt)}
 const cp=Math.cos(P.pitch),f=V3(-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp),D=lerp(2.2,6.1+v*.045,sm(P.cin)),o=cT.clone(),b=f.clone().multiplyScalar(-D);b.y+=.55;const l=b.length();b.divideScalar(l);const h=ray(o,b,l+.25,{see:true});const k=h?Math.max(1.1,h.t-.3):l;P.cd=k<(P.cd||l)?k:damp(P.cd||k,k,5,dt);cam.position.copy(o).addScaledVector(b,Math.min(P.cd,l));const g=gY(cam.position.x,cam.position.z)+.45;if(cam.position.y<g)cam.position.y=g;
 const tr=P.trauma*P.trauma,n=v/23,q=G.t;cam.rotation.set(P.pitch+csp.r.x*.4+Math.sin(q*33)*.012*tr+Math.sin(q*27)*.0011*n,P.yaw+csp.r.y*.4+Math.sin(q*39)*.011*tr,clamp(c.w_*.018,-.03,.03)+Math.sin(q*31)*.0012*n);P.fk=damp(P.fk||0,clamp(v/23,0,1)*13,3,dt);cam.fov=vfovOf(SET.fov)*.90+P.fk;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
/* --- звук мотора из записи: обороты по передачам, гудок, шуршание грунта --- */
const GEARS=[0,6.2,11.5,17,40];function carSnd(c,dt){const on=!!c.drv,me=P.car===c,d=c.p.distanceTo(cam.position);let g=1;while(c.sp>GEARS[g]+(c.gr>g?-.9:0)&&g<4)g++;if(g>c.gr&&c.gr&&me)c.sh=.16;c.gr=g;c.sh=Math.max(0,(c.sh||0)-dt);const a=GEARS[g-1],b=Math.min(GEARS[g],24),k=clamp((c.sp-a)/(b-a),0,1.05);const rt=on?.60+(g>1?.24:.02)+k*(g>1?.46:.72)+(c.thr>0&&c.sp<3?.22:0)+c.slip*.018+(c.air?.25:0)-(c.sh>0?.25:0):.45;c.rpm=damp(c.rpm||.5,rt,c.sh>0?16:5.5,dt);
 if(!AC||!BUF.engine||!on&&!c.sn)return;if(d>150&&!c.sn)return;if(!c.sn){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),q=AC.createGain(),p=AC.createStereoPanner();s.buffer=BUF.engine[0];s.loop=true;f.type='lowpass';q.gain.value=0;s.connect(f).connect(q).connect(p).connect(master);s.start(0,c.i*.2);const w=AC.createBufferSource(),wf=AC.createBiquadFilter(),wg=AC.createGain();w.buffer=BUF.wind?BUF.wind[0]:BUF.engine[0];w.loop=true;w.playbackRate.value=1.9;wf.type='bandpass';wf.frequency.value=900;wf.Q.value=.5;wg.gain.value=0;w.connect(wf).connect(wg).connect(p);w.start();const h=AC.createGain(),hf=AC.createBiquadFilter();h.gain.value=0;hf.type='lowpass';hf.frequency.value=2600;for(const z of[392,494]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=z;o.connect(hf);o.start()}hf.connect(h).connect(p);c.sn={s,f,q,p,wg,h}}
 const n=c.sn,t=AC.currentTime,A=me?1:1/(1+d*.05+d*d*.0022),fade=on?clamp((G.t-(c.eT||-9))*1.1-.25,0,1):0;n.s.playbackRate.setTargetAtTime(c.rpm*G.ts,t,.03);n.f.frequency.setTargetAtTime((c.thr>0?5200:2300)*(me?1:clamp(1.1-d/110,.15,1)),t,.08);n.q.gain.setTargetAtTime((c.thr>0?.62:.40)*A*fade,t,.07);n.wg.gain.setTargetAtTime(c.air?0:(clamp(c.sp/22,0,1)*.10+clamp((c.slip-1.2)/5,0,1)*.42)*A,t,.06);n.h.gain.setTargetAtTime(c.horn?.16*A:0,t,.012);const e=cam.position;n.p.pan.setTargetAtTime(me?0:clamp(((c.p.x-e.x)*Math.cos(P.yaw)-(c.p.z-e.z)*Math.sin(P.yaw))/Math.max(2,d)*.8,-.8,.8),t,.05);if(!on&&(c.off=(c.off||0)+dt)>1.5&&c.sp<.3||d>190){n.s.stop();c.off=0;for(const z of['q','wg','h'])n[z].disconnect();c.sn=null}else if(on)c.off=0}
const carMute=()=>{for(const c of CARS)if(c.sn)for(const z of['q','wg','h'])c.sn[z].gain.setTargetAtTime(0,AC.currentTime,.05)};
/* --- панель --- */
function carUi(){const e=carHud=document.createElement('div');e.id='car';const r=(k,t)=>`<div><span>${t}</span><i class="key" data-c="${k}"></i></div>`;e.innerHTML=`<div class="cl">${r('KeyS','BRAKE/REVERSE')}${r('Space','HANDBRAKE')}${r('M0','HORN')}</div><svg viewBox="0 0 76 172"><path d="M31 12 L38 4 L45 12Z" fill="#fff" stroke="none"/><path d="M20 46 L23 32 L30 28 L33 24 H43 L46 28 L53 32 L56 46 Q59 84 63 122 L58 142 L49 150 L45 160 H31 L27 150 L18 142 L13 122 Q17 84 20 46Z" fill="#c9d2d650"/><rect x="3" y="24" width="11" height="33" rx="3"/><rect x="62" y="24" width="11" height="33" rx="3"/><rect x="3" y="118" width="11" height="33" rx="3"/><rect x="62" y="118" width="11" height="33" rx="3"/><circle cx="24" cy="76" r="9"/><circle cx="52" cy="76" r="9"/><text x="24" y="81.5"></text><text x="52" y="81.5"></text></svg><div class="cr">${r('KeyW','ACCELERATE')}${r('KeyQ','SWITCH SEATS')}${r('KeyC','CLIMB TO ROOF')}</div><div class="ce"><i class="key" data-c="KeyF"></i><span>EXIT</span></div>`;$('gC').append(e)}
function bindCar(){for(const i of carHud.querySelectorAll('[data-c]'))i.textContent=keyName(i.dataset.c)}
function drawCarHud(c){const h=carHud;h.style.opacity=1;const k=P.seat+(seatT(c,1-P.seat)?2:0);if(h._k!==k){h._k=k;const o=h.querySelectorAll('circle'),t=h.querySelectorAll('text');for(const s of[0,1]){const m=P.seat===s,b=!m&&k>1;o[s].setAttribute('class',m?'me':b?'oc':'');t[s].textContent=m?'1':b?'2':''}h.classList.toggle('pas',P.seat===1)}}
/* --- сеть: машиной управляет клиент водителя --- */
const carPack=c=>[+c.p.x.toFixed(2),+c.p.y.toFixed(2),+c.p.z.toFixed(2),+c.yaw.toFixed(3),+c.tp.toFixed(3),+c.tr.toFixed(3),+c.v.x.toFixed(2),+c.v.z.toFixed(2),+c.w_.toFixed(2),+c.st.toFixed(2),(c.thr>0?1:c.thr<0?2:0)|(c.horn?4:0)|(c.hbk?8:0)|(c.air?16:0),+c.slip.toFixed(1)];
function carRecv(c,a){c.rem=performance.now();c.buf.push({t:c.rem,a});if(c.buf.length>24)c.buf.shift()}
function carSet(c,a){resetCarInput(c);c.p.set(a[0],a[1],a[2]);c.yaw=a[3];c.tp=a[4];c.tr=a[5];c.v.set(a[6],0,a[7]);c.w_=a[8];c.st=a[9];c.air=0;c.zz=0;c.rem=null;c.buf=[];carGround(c,0)}
function carNet(c,dt){const L=c.buf,t=performance.now()-120;if(!L.length)return;while(L.length>2&&L[1].t<=t)L.shift();const A=L[0],B=L[1]||A,k=A===B?1:clamp((t-A.t)/(B.t-A.t),0,1.25),a=A.a,b=B.a,m=i=>lerp(a[i],b[i],k),g=i=>{let d=b[i]-a[i];d=Math.atan2(Math.sin(d),Math.cos(d));return a[i]+d*k};c.p.set(m(0),m(1),m(2));c.yaw=g(3);c.v.set(m(6),0,m(7));c.w_=m(8);c.st=m(9);const f=b[10];c.thr=f&1?1:f&2?-1:0;c.horn=f&4;c.hbk=!!(f&8);c.air=f&16?c.air+dt:0;c.slip=m(11);const v0=c.vf;c.vf=-c.v.x*Math.sin(c.yaw)-c.v.z*Math.cos(c.yaw);c.acc=damp(c.acc||0,clamp((c.vf-v0)/Math.max(dt,.001),-20,20),5,dt);carGround(c,dt)}
