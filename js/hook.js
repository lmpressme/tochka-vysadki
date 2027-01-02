/* ===== КОШКА: пусковая в левой руке, крюк на тросе, подтягивание к зданию и выход на крышу ===== */
const HOOK_CAPACITY=3,HOOK_RELOAD=15;
const HKR=46,HKV=92,HK={shots:HOOK_CAPACITY,reload:0,st:0,t:0,cd:0,s:0,d:0,k:0,rk:0,out:0,a:V3(),n:V3(),T:V3(),land:null,rope:null,head:null,vib:0,hint:0,bad:0},HKP=[],HNET=new Map();
// крюк: шток, кольцо под трос и четыре лапы с заточенными концами; смотрит вдоль -Z
function mkGrapnel(s=1){const g=new T.Group(),m=M.hkm||(M.hkm=std({color:0x8d9196,roughness:.34,metalness:.85})),d=M.hkd||(M.hkd=std({color:0x1c1f22,roughness:.55,metalness:.5})),add=(ge,q)=>{const x=new T.Mesh(ge,q);x.castShadow=true;g.add(x);return x};
 add(new T.LatheGeometry([[0,-.062],[.0035,-.056],[.0075,-.040],[.0085,-.028],[.0060,-.020],[.0060,.030],[.0085,.034],[.0085,.044],[.0050,.048],[0,.048]].map(a=>new T.Vector2(...a)),18).rotateX(Math.PI/2),m);add(new T.TorusGeometry(.0085,.0022,8,18).translate(0,0,.056).rotateY(0),m);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,c=Math.cos(a),q=Math.sin(a),P3=(r,z)=>V3(c*r,q*r,z),cv=new T.CatmullRomCurve3([P3(.004,-.030),P3(.020,-.046),P3(.040,-.040),P3(.051,-.018),P3(.054,.004)]);add(new T.TubeGeometry(cv,14,.0036,7),m);const t=new T.ConeGeometry(.0042,.020,7);t.rotateX(Math.PI/2);t.translate(c*.0545,q*.0545,.013);add(t,m)}
 const w=new T.TorusGeometry(.0088,.0020,6,16);for(const z of[.018,.022,.026])add(w.clone().translate(0,0,z),d);g.scale.setScalar(s);return g}
function mkLauncher(){const g=new T.Group(),pl=M.hkp||(M.hkp=std({color:0x24272b,roughness:.72,metalness:.05})),st=M.hks||(M.hks=std({color:0x3a3e43,roughness:.36,metalness:.75})),or=M.hko||(M.hko=std({color:0xd9661a,roughness:.55,metalness:.1})),rp=M.hkr||(M.hkr=std({color:0x8b7a4e,roughness:.95})),add=(ge,m)=>{const x=new T.Mesh(ge,m);x.castShadow=x.receiveShadow=true;g.add(x);return x},
  ex=(pts,w,m,b=.0025)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p))),e=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,steps:1,curveSegments:6});e.translate(0,0,-(w-2*b)/2);e.rotateY(-Math.PI/2);return add(e,m)}; // профиль (z,y), толщина по X
 ex([[-.052,-.012],[.100,-.012],[.108,-.004],[.104,.014],[.074,.030],[.060,.036],[-.052,.036]],.030,pl,.005);ex([[-.040,-.004],[.040,-.004],[.052,.008],[.040,.024],[-.040,.024]],.0345,st,.0012);for(let i=0;i<4;i++)ex([[.1085-i*.0012,-.002+i*.0042],[.1105-i*.0012,-.002+i*.0042],[.1100-i*.0012,.0002+i*.0042],[.1080-i*.0012,.0002+i*.0042]],.022,st,.0005);
 for(const[z,y]of[[-.033,.010],[.036,.010],[.070,.004],[.088,-.002]]){const c=new T.CylinderGeometry(.0030,.0030,.036,6);c.rotateZ(Math.PI/2);c.translate(0,y,z);add(c,st)}
 {const tx=canvas(256,96,(c,w,h)=>{c.fillStyle='#d9661a';c.fillRect(0,0,w,h);c.fillStyle='#14161a';for(let i=-2;i<12;i++){c.beginPath();c.moveTo(i*26,h);c.lineTo(i*26+13,h);c.lineTo(i*26+31,h-22);c.lineTo(i*26+18,h-22);c.fill()}c.font='800 40px Arial';c.fillText('GRAPNEL',12,42);c.font='700 20px Arial';c.fillText('46 M   PULL 190 KG',12,66)});const lm=std({map:tx,roughness:.6});for(const s of[-1,1]){const q=new T.PlaneGeometry(.056,.021);q.rotateY(s*Math.PI/2);q.translate(s*.0176,.0105,.0);add(q,lm)}}
 ex([[.044,-.006],[.052,-.052],[.058,-.112],[.064,-.120],[.104,-.120],[.109,-.112],[.102,-.056],[.099,-.006]],.029,pl,.005);
 ex([[.040,-.012],[-.006,-.012],[-.012,-.042],[.052,-.048],[.051,-.043],[-.006,-.037],[-.001,-.016],[.040,-.016]],.010,pl,.0015);ex([[.022,-.014],[.030,-.014],[.029,-.027],[.022,-.036],[.018,-.035],[.023,-.026]],.007,st,.001);
 for(let i=0;i<6;i++)ex([[.0605+i*.0012,-.060-i*.009],[.100+i*.0010,-.062-i*.009],[.100+i*.0010,-.0645-i*.009],[.0605+i*.0012,-.0625-i*.009]],.0305,st,.0005);
 // ствол с кольцами, баллон и катушка с тросом
 const tb=(r,z0,z1,y,m,n=28,r1=r)=>{const c=new T.CylinderGeometry(r1,r,z1-z0,n);c.rotateX(Math.PI/2);c.translate(0,y,(z0+z1)/2);return add(c,m)};
 const L=new T.LatheGeometry([[.0135,.20],[.0135,0],[.0195,0],[.0205,.004],[.0205,.020],[.0180,.024],[.0180,.085],[.0205,.088],[.0205,.102],[.0180,.105],[.0180,.20]].map(a=>new T.Vector2(...a)),30);L.rotateX(Math.PI/2);L.translate(0,.018,-.205);add(L,st);tb(.0207,-.175,-.168,.018,or);tb(.0110,-.060,.075,.050,st,20);tb(.0114,-.020,.030,.050,or,20);tb(.0070,.075,.092,.050,st,14);
 const dr=(x0,x1,r,m,n=26)=>{const c=new T.CylinderGeometry(r,r,x1-x0,n);c.rotateZ(Math.PI/2);c.translate((x0+x1)/2,-.030,-.078);return add(c,m)};dr(-.021,-.017,.033,st);dr(.017,.021,.033,st);dr(-.017,.017,.022,rp);for(let i=0;i<8;i++){const t=new T.TorusGeometry(.0245+(i%2)*.0012,.0024,6,26);t.rotateY(Math.PI/2);t.translate(-.0148+i*.0042,-.030,-.078);add(t,rp)}dr(-.027,.027,.008,or,14);
 ex([[-.110,-.010],[-.046,-.010],[-.046,.004],[-.110,.004]],.046,pl,.002);ex([[-.046,.0405],[.080,.0405],[.080,.0425],[-.046,.0425]],.010,st,.0006);
 const h=g.head=mkGrapnel();h.position.set(0,.018,-.200);g.add(h);return g}
/* трос: тонкая трубка с витым рисунком, в полёте вьётся, под нагрузкой звенит */
function mkRope(){const N=56,Q=5,p=new Float32Array((N+1)*(Q+1)*3),n=new Float32Array(p.length),u=new Float32Array((N+1)*(Q+1)*2),I=[];for(let i=0;i<N;i++)for(let j=0;j<Q;j++){const a=i*(Q+1)+j,b=a+Q+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(I);
 const tx=M.hkt||(M.hkt=canvas(32,32,(c,w,h)=>{c.fillStyle='#7d6d45';c.fillRect(0,0,w,h);c.lineWidth=7;for(let i=-2;i<4;i++){c.strokeStyle=i%2?'#a8956a':'#4d4228';c.beginPath();c.moveTo(i*16,h);c.lineTo(i*16+32,0);c.stroke()}}));tx.wrapS=tx.wrapT=T.RepeatWrapping;const m=new T.Mesh(g,std({map:tx,roughness:.9}));m.frustumCulled=false;m.castShadow=true;m.visible=false;scene.add(m);
 const P_=Array.from({length:N+1},V3),d=V3(),r=V3(),s=V3(),t=V3();m.upd=(a,b,am,tm,w=.0062,sag=0)=>{d.subVectors(b,a);const l=d.length()||1;d.divideScalar(l);r.crossVectors(d,Math.abs(d.y)<.95?V3(0,1,0):V3(1,0,0)).normalize();s.crossVectors(r,d);for(let i=0;i<=N;i++){const k=i/N,e=Math.sin(Math.PI*k),f=k*l*1.15-tm*26;P_[i].lerpVectors(a,b,k).addScaledVector(r,Math.sin(f)*am*e).addScaledVector(s,Math.cos(f*.83)*am*e);P_[i].y-=sag*e}
  for(let i=0;i<=N;i++){t.subVectors(P_[Math.min(N,i+1)],P_[Math.max(0,i-1)]).normalize();r.crossVectors(t,Math.abs(t.y)<.95?V3(0,1,0):V3(1,0,0)).normalize();s.crossVectors(r,t);const wd=w*(1+P_[i].distanceTo(cam.position)*.055);for(let j=0;j<=Q;j++){const q=j/Q*6.2832,c=Math.cos(q),z=Math.sin(q),o=(i*(Q+1)+j)*3,x=r.x*c+s.x*z,y=r.y*c+s.y*z,zz=r.z*c+s.z*z;p[o]=P_[i].x+x*wd;p[o+1]=P_[i].y+y*wd;p[o+2]=P_[i].z+zz*wd;n[o]=x;n[o+1]=y;n[o+2]=zz;const v=(i*(Q+1)+j)*2;u[v]=j/Q*2;u[v+1]=i/N*l*14}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.attributes.uv.needsUpdate=true};return m}
/* --- сборка: модель в руку, находки на карте возле ящиков и флагов --- */
function buildHook(){const L=VMD.hook=mkLauncher();L.visible=false;rig.add(L);HK.rope=mkRope();HK.head=mkGrapnel(1.7);HK.head.visible=false;scene.add(HK.head);
 {const q=GP.pistol.R,f=V3(1,0,0).applyQuaternion(q.q),d=V3(0,1,0).applyQuaternion(q.q);HK.gp={p:V3(-q.p.x,q.p.y,q.p.z),q:qFD([-f.x,f.y,f.z],[-d.x,d.y,d.z]),c:q.c}}
 const spot=(p,f,mine)=>{for(const[a,b]of[[1.52,.41],[-1.52,.41],[.85,.35],[-.85,.35],[0,.95],[1.1,-.2],[-1.1,-.2],[0,1.4]]){const x=p.x+f.x*b+f.z*a,z=p.z+f.z*b-f.x*a,y=floorY(x,z,p.y+.5),o=V3(x,y+.02,z);if(hits(o,.24,.5)||HKP.some(h=>h!==mine&&!h.none&&h.p.distanceTo(o)<14)||BOX.some(c=>!c.o&&c.p.distanceToSquared(o)<.55))continue;return V3(x,y,z)}return null};
 const put=(p,f)=>{const q=spot(p,f);{const x=q?q.x:0,y=q?q.y:-50,z=q?q.z:0;const g=new T.Group(),m=mkLauncher();m.rotation.set(0,0,Math.PI/2-.04);m.position.y=.022;g.add(m);g.position.set(x,y,z);g.rotation.y=rand(6.28);g.scale.setScalar(1.35);g.traverse(q=>{if(q.isMesh){q.material=q.material.clone();q.material.envMapIntensity=lerp(.3,.95,sky(V3(x,y+.5,z)))}});scene.add(g);const gl=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:new T.Color(1.35,.62,.16),map:G.glTex,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));gl.position.set(x,y+.10,z);scene.add(gl);HKP.push({g,gl,p:V3(x,y+.10,z),t:0,none:!q})}};
 for(const t of[1,2])put(V3(FL[t].home.x,FL[t].home.y+.1,FL[t].home.z).add(V3(0,0,1.2)),V3(0,0,1));const own=HKP.length;BOX.forEach((b,i)=>{if(i%2===0)put(b.p,b.f)});
 HK.scatter=()=>{for(let i=own;i<HKP.length;i++)HKP[i].none=true;for(let i=own;i<HKP.length;i++){const h=HKP[i],b=BOX[(i-own)*2],q=b&&spot(b.p,b.f,h);h.none=!q;h.t=+!q;h.g.visible=!!q;h.gl.visible=false;if(!q)continue;h.p.set(q.x,q.y+.10,q.z);h.g.position.copy(q);h.gl.position.copy(h.p);const k=lerp(.3,.95,sky(V3(q.x,q.y+.5,q.z)));h.g.traverse(m=>{if(m.isMesh)m.material.envMapIntensity=k})}}}
function hookActs(tryA){for(const h of HKP)if(!h.t)tryA(h.p,2.6,'TAKE',P.hook?'YOU ALREADY HAVE ONE':'GRAPPLING HOOK',()=>{if(P.hook)return;h.t=1;h.g.visible=false;P.hook=1;play('pick',{v:.8});play('boltgo',{v:.4,r:.8});pickup('hook','GRAPPLING HOOK','#d9661a');msg(keyName('KeyZ')+': FIRE THE HOOK AT A WALL OR ROOF',4);say('loot',1,.5,.2)},.16)}
// Только фактический пуск тратит заряд. Последний трос можно отпустить
// в любой момент, даже если уже идёт перезарядка.
function refillHook(){
 if(HK.st)hookDrop(1);
 Object.assign(HK,{shots:HOOK_CAPACITY,reload:0,st:0,cd:0,k:0,out:0,t:0,rk:0,vib:0});
 if(HK.rope)HK.rope.visible=HK.head.visible=false
}
function hookReset(all){
 refillHook();
 for(const h of HNET.values())h.on=0;
 if(all){
  const equipped=MD===MODES.ctf;
  P.hook=+equipped;
  for(const h of HKP){h.t=+equipped;h.g.visible=h.gl.visible=!equipped}
 }
}
// Каждые 15 секунд возвращается один заряд, пока их не станет три.
function tickHookReload(dt){
 if(HK.shots>=HOOK_CAPACITY){HK.reload=0;return}
 if(HK.reload<=0)HK.reload=HOOK_RELOAD;
 HK.reload-=dt;
 if(HK.reload>1e-6)return;
 HK.shots++;HK.reload=HK.shots<HOOK_CAPACITY?HOOK_RELOAD:0;
 if(P.hook&&standing(P))play('boltgo',{v:.30,r:1.28,rv:0})
}
/* --- куда выйти: крыша над точкой зацепа и место перед свесом, откуда туда подняться --- */
const colTop=(x,z,lo,hi)=>{let m=-99;for(const c of near(x-.02,x+.02,z-.02,z+.02))if(!c.off&&!c.nb&&!c.glass&&x>c.a.x&&x<c.b.x&&z>c.a.z&&z<c.b.z&&c.b.y>m&&c.b.y>=lo&&c.b.y<=hi)m=c.b.y;return m};
function hookPlan(p,n,from){const h=Math.abs(n.y)<.5?V3(n.x,0,n.z).normalize():V3(from.x-p.x,0,from.z-p.z).normalize();if(!(h.lengthSq()>.5))h.set(0,0,1);let land=null,top=0;for(const d of n.y>.5?[0,.3,.6,-.3,-.6]:[.38,.65,.95,1.3]){const x=p.x-h.x*d,z=p.z-h.z*d;let y=colTop(x,z,p.y-.35,p.y+(n.y>.5?.6:4.6));if(y<-9)continue;let q=V3(x,y+.012,z);for(let i=0;i<4;i++){const b=hits(q,PR_*.9,1.2);if(!b)break;if(b.b.y-q.y<.5)q.y=b.b.y+.012;else{q=null;break}}if(q){land=q;top=q.y;break}}
 let o=0;if(land)for(let d=0;d<1.7;d+=.1){const x=land.x+h.x*d,z=land.z+h.z*d;let c_=0;for(const c of near(x-.3,x+.3,z-.3,z+.3))if(!c.off&&c.b.y>land.y-1.6&&c.a.y<land.y+.2&&x+.3>c.a.x&&x-.3<c.b.x&&z+.3>c.a.z&&z-.3<c.b.z){c_=1;break}if(c_)o=d+.12}if(o>1.7&&n.y<.5)land=null; // над точкой перекрытие без края: это стена внутри дома
 const e=land&&o<=1.7?V3(land.x+h.x*o,0,land.z+h.z*o):null;const T_=land?!e||n.y>.5&&from.y>land.y+.4?V3(land.x,land.y+1.3,land.z):V3(e.x,land.y-.55,e.z):p.clone().addScaledVector(h,.62).add(V3(0,n.y<-.5?-1.2:n.y>.5?1.3:-.15,0));return{land,edge:e,h,T:T_}}
function hookRay(){const o=cam.position.clone(),d=V3(0,0,-1).applyQuaternion(cam.quaternion);let u=0,w=null,g=null;for(let i=0;i<4;i++){w=ray(o.clone().addScaledVector(d,u),d,HKR-u);if(w&&w.c.glass){g=g||[w.c,w.p,d];u+=w.t+.06;continue}break}const t=w?u+w.t:HKR,p=o.clone().addScaledVector(d,t),ok=!!w&&!w.c.ground&&!w.c.car&&!w.c.door&&t>2.2&&t<HKR;return{ok,p,n:w?w.n:V3(0,1,0),t,d,w,g}}
function hookFire(){
 if(!P.hook||HK.shots<=0)return;
 if(P.prone&&!changeStance(false,false))return;const w=W_;if(HK.st||HK.cd>0||P.mode!=='walk'||P.plate>0||w.gren>0||w.knife>0||w.next)return;w.rel=0;P.ads=0;endDive();HK.st=1;HK.t=0;play('foley',{v:.7})}
function hookGo(){
 HK.shots--;if(HK.reload<=0)HK.reload=HOOK_RELOAD;
 const r=hookRay();HK.ok=r.ok;HK.d=r.t;HK.a.copy(r.p);HK.n.copy(r.n);HK.w=r.w;HK.s=0;HK.st=2;HK.t=0;HK.rk=1;HK.vib=1;if(r.g)breakGlass(r.g[0],r.d.clone().multiplyScalar(1.3));play('hookf',{v:.9});jolt([.05,.12,.9],[.5,-.12,.25]);gunJolt([0,.1,.25],[.5,0,.3]);alertAll(P.p,22);netEv('hook',{s:1,a:rv3(HK.a)});PN.add(muzHook(.7),V3(r.d.x*3,r.d.y*3+.3,r.d.z*3),{life:.7,s0:.05,s1:.4,c:[.75,.75,.72],a:.25,drag:4})}
function hookBite(){HK.vib=1;if(!HK.ok){HK.st=4;HK.t=0;if(HK.w)puff(HK.a,HK.n,HK.w.c.m,1);if(HK.w)play('hookh',{v:.5,pos:HK.a,max:80,r:.8});msg('NOTHING TO HOOK ONTO',1.3);return}
 play('hookh',{v:1,pos:HK.a,max:90,rv:.2});puff(HK.a,HK.n,HK.w.c.m,1.6);const q=hookPlan(HK.a,HK.n,P.p);HK.land=q.land;HK.edge=q.edge;HK.h=q.h;HK.T.copy(q.T);HK.st=3;HK.t=0;HK.bad=0;HK.pl=1e9;HK.reel=play('hookr',{v:.55,rv:0});P.slide=0;P.cr=false;P.runOn=P.runOn&&!!K.KeyW;jolt([0,.5,-3.4],[-1.1,0,0]);gunJolt([0,-.3,.8],[1.2,0,-.6]);P.trauma=Math.max(P.trauma,.35);if(P.ground){P.v.y=Math.max(P.v.y,4.2);P.ground=false;P.air=.2;play('foley',{v:.9})}}
function hookDrop(q){if(!HK.st)return;if(HK.reel)hush(HK.reel);HK.reel=null;if(HK.st>1&&!q)play('hookd',{v:.6});netEv('hook',{s:0});HK.st=HK.st===3||HK.st===2?4:0;HK.t=0;HK.cd=.55;HK.vib=1}
// подъём на край: сначала наружу из-под свеса, потом вверх и внутрь
function hookClimb(){const L=HK.land;if(!L)return false;const up=L.y-P.p.y,dx=Math.hypot(L.x-P.p.x,L.z-P.p.z);if(up<.25||up>3.4||dx>2.9)return false;const f=V3(-HK.h.x,0,-HK.h.z),full=!hits(L,PR_,1.8);P.mant={t:0,d:.24+up*.12,a:P.p.clone(),b:L.clone(),o:HK.edge?V3(HK.edge.x,0,HK.edge.z):null,f,cr:!full};P.mode='mantle';P.v.set(0,0,0);play('foley',{v:1});play('step_metal',{v:.35});hookDrop(1);return true}
function hookPull(dt,want){const v=P.v,c=V3(P.p.x,P.p.y+1.1,P.p.z),u=V3().subVectors(HK.T,c),l=u.length();u.divideScalar(l||1);HK.t+=dt;const al=v.dot(u),sp=lerp(9,21.5,sm(HK.t/.55))*clamp(l/3.2,.42,1),lat=v.clone().addScaledVector(u,-al).multiplyScalar(Math.exp(-(l<5?5:1.7)*dt)),na=al<sp?Math.min(sp,al+(al<0?95:58)*dt):damp(al,sp,9,dt);v.copy(u).multiplyScalar(na).add(lat).addScaledVector(want,15*dt);v.y+=19.5*dt*.86;P.air=Math.max(P.air,.2);P.sp=Math.min(8,Math.hypot(v.x,v.z));
 if(E.Space){E.Space=0;const b=clamp(na/16,.3,1);hookDrop();v.y=Math.max(v.y+2.2,5.6*b+1.4);jolt([0,-.6,0],[.5,0,0]);play('foley',{v:.8});return}
 if(HK.land&&P.p.y>HK.land.y-.22&&Math.hypot(HK.land.x-P.p.x,HK.land.z-P.p.z)<3.2){hookDrop();v.multiplyScalar(.45);v.y=clamp(v.y,-2,2.4);v.x-=HK.h.x*2.2;v.z-=HK.h.z*2.2;return}
 HK.bad=HK.pl-l<2.2*dt?HK.bad+dt:Math.max(0,HK.bad-dt*2);HK.pl=l;if(l<1.05||HK.bad>.16&&HK.t>.25||HK.t>4){if(hookClimb())return;
  // на пути забор или уступ: перелезаем через него, трос продолжает тянуть
  const q=Math.hypot(u.x,u.z)||1,up=HK.bad>.05&&l>1.05&&!!hits(V3(P.p.x+u.x/q*.14,P.p.y,P.p.z+u.z/q*.14),PR_,P.h)&&!hits(V3(P.p.x,P.p.y+.3,P.p.z),PR_,P.h);if(up)v.y=Math.max(v.y,7.5);if(l<1.05||HK.bad>(up?1.1:P.ground?.14:.45)||HK.t>4){hookDrop();if(l<1.05){v.multiplyScalar(.35);v.y=Math.max(v.y,3)}}}}
function updHook(dt){tickHookReload(dt);const alive=P.mode==='walk';HK.cd-=dt;HK.rk=damp(HK.rk,0,9,dt);HK.vib=damp(HK.vib,0,HK.st===2?1.2:6,dt);if(E.KeyZ){if(HK.st===3||HK.st===2)hookDrop();else if(P.hook&&P.mode!=='car')hookFire();else E.KeyQ=1}
 if(HK.st){E.KeyR=E.KeyG=E.KeyX=E.Digit4=E.KeyV=0;if(!alive&&P.mode!=='mantle')hookDrop(1)}
 if(HK.st===1){HK.t+=dt;if(HK.t>.17)hookGo()}else if(HK.st===2){HK.s+=HKV*dt;if(HK.s>=HK.d){HK.s=HK.d;hookBite()}}else if(HK.st===4){HK.t+=dt;if(HK.t>.30)HK.st=0}
 HK.k=damp(HK.k,HK.st&&P.mode==='walk'&&!(HK.st===4&&HK.t>.12)?1:0,HK.st===1?19:12,dt);for(const h of HKP){h.gl.visible=!h.t&&!P.hook;if(h.gl.visible){h.gl.quaternion.copy(cam.quaternion);h.gl.material.opacity=.26+.12*Math.sin(G.t*3.1)}}}
/* --- вид: пусковая смотрит на точку зацепа, трос идёт из её ствола --- */
const _hq=new T.Quaternion(),_hv=V3(),_hz=V3(0,0,-1);
function muzHook(dist=.6){VMD.hook.updateWorldMatrix(true,false);_hv.set(0,.018,-.215).applyMatrix4(VMD.hook.matrixWorld).project(vcam);_hv.z=.5;_hv.unproject(cam).sub(cam.position).normalize();return V3().copy(cam.position).addScaledVector(_hv,dist)}
function hookHands(dt){const L=VMD.hook,k=sm(HK.k);L.visible=k>.02;if(!L.visible)return false;const p=V3(-.150,-.128-(1-k)*.30,-.405+(1-k)*.14);let d=V3(.03,.03,-1);if(HK.st>=2){const q=HK.a.clone().sub(cam.position).applyQuaternion(cam.quaternion.clone().invert()),f=Math.tan(vcam.fov*D2/2)/Math.tan(cam.fov*D2/2);d.set(q.x*f,q.y*f,Math.min(q.z,-.25*q.length())).normalize().multiplyScalar(1.6).sub(p).normalize()}d.normalize();const ang=Math.acos(clamp(-d.z,-1,1));if(ang>.75){const s=Math.sin(.75)/Math.max(1e-4,Math.hypot(d.x,d.y));d.set(d.x*s,d.y*s,-Math.cos(.75))}
 _hq.setFromUnitVectors(_hz,d);if(!HK.qv)HK.qv=_hq.clone();HK.qv.slerp(_hq,1-Math.exp(-(HK.st===1?30:16)*dt));L.quaternion.copy(HK.qv).multiply(_qx.setFromEuler(_eu.set(HK.rk*.42-(1-k)*.9+(HK.st===3?rand(-.006,.006):0),0,.16)));const t=HK.st===3?1:0;p.z+=HK.rk*.055-t*.03;p.y+=HK.rk*.02;p.x+=t*rand(-.0009,.0009);L.position.copy(p);L.head.visible=HK.st<2;L.updateMatrix();const g=HK.gp;setArm('L','hook',{p:g.p.clone().applyQuaternion(L.quaternion).add(L.position),q:L.quaternion.clone().multiply(g.q),c:g.c,e:V3(-.34,-.50,.10)},dt,.09);return true}
function hookRope(dt){const on=HK.st>=2,R_=HK.rope;R_.visible=HK.head.visible=on;if(on){const m=P.mode==='walk'?muzHook(.62):V3(P.p.x,P.p.y+1.1,P.p.z);let e;if(HK.st===2){const d=V3().subVectors(HK.a,m);e=m.clone().addScaledVector(d,clamp(HK.s/HK.d,.03,1))}else if(HK.st===3)e=HK.a.clone();else{const k=sm(HK.t/.30);e=HK.a.clone().lerp(m,k)}const l=e.distanceTo(m);R_.upd(m,e,HK.st===2?.05+.20*Math.min(1,l/12):HK.st===3?.030*HK.vib:.16*(1-HK.t/.30),G.t,.0056,HK.st===4?.5*(1-HK.t/.3):0);const f=HK.st===3?HK.n.clone().multiplyScalar(-1):V3().subVectors(e,m).normalize();HK.head.position.copy(e).addScaledVector(f,HK.st===3?.02:0);HK.head.quaternion.setFromUnitVectors(_hz,f)}
 for(const h of HNET.values()){const q=h.q.e;if(!h.on||!q||!q.on||q.st==='dead'){h.on=0;h.rope.visible=h.head.visible=false;continue}h.s+=HKV*dt;h.t+=dt;const m=q.j.haL.clone(),d=h.a.distanceTo(m),k=clamp(h.s/d,.03,1);if(k>=1&&!h.b){h.b=1;play('hookh',{v:.8,pos:h.a,max:70});puff(h.a,V3().subVectors(m,h.a).normalize(),'concrete',1)}if(h.t>5)h.on=0;const e=m.clone().lerp(h.a,k);h.rope.visible=h.head.visible=true;h.rope.upd(m,e,k<1?.16:.012,G.t);h.head.position.copy(e);h.head.quaternion.setFromUnitVectors(_hz,V3().subVectors(h.a,m).normalize())}}
function hookNet(q,d){let h=HNET.get(q.id);if(!d.s){if(h)h.on=0;return}if(!h){h={q,rope:mkRope(),head:mkGrapnel(1.7),a:V3()};scene.add(h.head);HNET.set(q.id,h)}Object.assign(h,{q,on:1,s:0,t:0,b:0});h.a.set(...d.a);if(q.e)play('hookf',{v:.7,pos:q.e.p,max:60})}
/* --- интерфейс: значок у прицела, когда есть за что зацепиться --- */
function hookHud(){
 const e=$('hkT'),i=$('hkI');
 i.style.display=P.hook?'':'none';
 if(!P.hook){e.style.opacity=0;return}
 const loading=HK.shots<=0;
 i.classList.toggle('on',HK.st>0);
 i.classList.toggle('reloading',loading);
 i.style.opacity=HK.st||loading?1:HK.cd>0?.42:.96;
 tx('hkN',loading?Math.max(1,Math.ceil(HK.reload-1e-6))+'s':HK.shots);
 const pct=loading?1-HK.reload/HOOK_RELOAD:(HK.shots+(HK.reload>0?1-HK.reload/HOOK_RELOAD:0))/HOOK_CAPACITY;
 i.style.setProperty('--supply',pct);
 let s=0;
 if(!loading&&!HK.st&&P.mode==='walk'&&P.ads<.1&&HK.cd<=0){
  const r=hookRay();s=r.ok&&r.t>5?r.t:0
 }
 if(s)tx('hkD',Math.round(s)+'M');
 e.style.opacity=s?1:0
}
