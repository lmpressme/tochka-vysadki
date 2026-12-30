/* ===== ВИД ОТ ПЕРВОГО ЛИЦА: руки с пальцами, оружие, прицелы, анимации, камера ===== */
const rig=new T.Group(),gunG=new T.Group();vs.add(rig);const VMD={},ARM={},D2=Math.PI/180;
const _mA=new T.Matrix4(),_x=V3(),_y=V3(),_z=V3();
// ориентация кисти: f — куда смотрят пальцы, d — куда смотрит тыльная сторона
function qFD(f,d){_x.set(...f).normalize();_y.set(...d);_y.addScaledVector(_x,-_y.dot(_x)).normalize();_z.crossVectors(_x,_y);return new T.Quaternion().setFromRotationMatrix(_mA.makeBasis(_x,_y,_z))}
const FC={ // сгиб пальцев в градусах: большой, указательный, средний, безымянный, мизинец по три сустава
 trig:[-10,-24,-26,-22,-34,-20,-60,-74,-38,-64,-76,-40,-66,-76,-40],hold:[-4,-22,-24,-34,-48,-26,-36,-50,-28,-38,-52,-28,-42,-54,-28],fist:[-14,-34,-36,-62,-82,-45,-64,-84,-46,-66,-84,-46,-66,-84,-46],
 open:[2,-4,-4,-6,-12,-8,-4,-10,-8,-7,-12,-8,-10,-16,-10],relax:[-4,-14,-12,-20,-30,-16,-26,-36,-20,-30,-40,-22,-34,-42,-24],mag:[-8,-16,-20,-40,-46,-24,-44,-50,-26,-46,-52,-28,-48,-54,-28],
 sup:[0,-10,-14,-44,-58,-26,-48,-62,-28,-50,-64,-28,-52,-64,-28],flat:[-2,-6,-6,-14,-18,-10,-14,-18,-10,-14,-18,-10,-16,-20,-12],hook:[-6,-20,-20,-40,-70,-40,-44,-72,-40,-46,-72,-40,-50,-72,-40]};
for(const k in FC)FC[k].push(0,0); // ещё два угла: разворот основания большого пальца
const HQ=(p,q,c,e)=>({p:V3(...p),q:new T.Quaternion(...q).normalize(),c,e:e?V3(...e):null}); // поза, подогнанная к поверхности оружия
const HP=(p,f,d,c,e)=>({p:V3(...p),q:qFD(f,d),c:FC[c],e:e?V3(...e):null});
const ER=[.26,-.46,.20],EL=[-.30,-.46,.06];
// хваты в координатах оружия (ствол -Z, верх +Y)
const GP={
 smg:{R:HQ([.0174,-.0966,.1219],[.483,.4728,-.4852,.5548],[-6.2,-34.1,6,-22.9,-36.4,-7.3,-33.6,-71.5,-54,-60.4,-73.9,-38,-68.2,-73.5,-37.3,9.8,6],[.26,-.46,.20]),L:HQ([-.056,-.0393,-.1419],[.9469,.1203,-.2946,-.0451],[-22.7,-20.6,-17.4,-12.6,-56.1,-30.6,-36.1,-66.8,-38,-32.9,-75.1,-36.3,-47.4,-80.5,-33.9,-1,5.6],[-.30,-.46,.06]),
  mag:HQ([-.0397,-.1441,.0198],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.32,-.55,.10]),out:HQ([-.054,-.294,.045],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.34,-.70,.12]),off:HP([-.20,-.52,.10],[.3,.1,-1],[-1,-.2,-.1],'relax',[-.36,-.8,.2]),
  under:HQ([-.052,-.230,.036],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.33,-.62,.10]),
  bolt:HP([-.094,.052,-.020],[.44,-.12,-.88],[-.55,.80,-.30],'hook',[-.36,-.34,.16]),back:HP([-.096,.054,.034],[.44,-.12,-.88],[-.55,.80,-.30],'hook',[-.36,-.34,.20])},
 pistol:{R:HQ([.0239,-.0451,.1419],[.4135,.4183,-.5511,.5919],[-32.4,-33.6,-20.1,-19.9,-70.7,-35.4,-49.8,-75.5,-41.5,-60.8,-72.2,-39.4,-61,-73.4,-40.1,-10.1,-9.6],[.26,-.46,.20]),L:HQ([-.0533,-.071,.0826],[-.8287,.2488,.1606,.475],[2.2,-10.1,-14.1,-52.4,-57,-6.9,-48.4,-62,0,-45.5,-67.7,2.3,-48.4,-73.7,-9.5,-27.1,5.9],EL),
  mag:HQ([-.0219,-.1508,.136],[-.3103,.2179,.6775,.6303],[-24.6,-50.3,-12.7,-64.1,-94.2,-41.2,-57.4,-85.6,-37.8,-74.1,-91.1,-40.6,-95.5,-95.2,-44.3,6.8,12.8],[-.32,-.58,.12]),off:HP([-.20,-.50,.14],[.3,.3,-1],[-1,-.2,-.1],'relax',[-.36,-.8,.2]),under:HQ([-.030,-.231,.166],[-.3103,.2179,.6775,.6303],[-24.6,-50.3,-12.7,-64.1,-94.2,-41.2,-57.4,-85.6,-37.8,-74.1,-91.1,-40.6,-95.5,-95.2,-44.3,6.8,12.8],[-.33,-.66,.12]),out:null,
  bolt:HP([-.050,.052,.110],[.80,-.10,-.50],[-.25,.96,.0],'hook',[-.36,-.24,.20]),back:HP([-.050,.052,.150],[.80,-.10,-.50],[-.25,.96,.0],'hook',[-.36,-.24,.24])},
 knife:{R:HP([.030,-.030,.10],[-.10,.0,-1],[1,.15,0],'fist',ER)}};
GP.pistol.out=GP.pistol.under;
// дорожки перезарядки: доля времени и поза; магазин едет вместе с кистью
const RT={
 smg:{n:{h:[[0,'L'],[.10,'mag'],[.16,'mag'],[.25,'out'],[.33,'off'],[.43,'off'],[.545,'under'],[.605,'mag'],[.68,'mag'],[.83,'L'],[1,'L']],take:.16,gone:.31,back:.43,put:.60},
  e:{h:[[0,'L'],[.12,'off'],[.26,'off'],[.41,'under'],[.475,'mag'],[.54,'mag'],[.655,'bolt'],[.69,'bolt'],[.745,'back'],[.775,'back'],[.90,'L'],[1,'L']],take:9,gone:.03,back:.26,put:.47,bolt:[.69,.745]},
  g:[[0,0,0,0,0,0,0],[.10,.030,.040,.010,.34,.26,-.40],[.17,.034,.036,.012,.38,.30,-.48],[.21,.036,.052,.008,.44,.30,-.52],[.30,.036,.048,.010,.42,.30,-.52],[.54,.036,.050,.010,.44,.30,-.50],[.60,.036,.074,.004,.52,.28,-.46],[.66,.030,.046,.010,.40,.22,-.34],[.80,.004,-.004,.006,.06,.03,-.04],[.90,0,.003,0,-.02,0,0],[1,0,0,0,0,0,0]],
  ge:[[0,0,0,0,0,0,0],[.08,.026,.046,.010,.38,.30,-.30],[.16,.036,.050,.012,.44,.32,-.54],[.41,.036,.052,.010,.46,.30,-.52],[.47,.036,.078,.004,.54,.28,-.48],[.54,.026,.046,.012,.40,.18,-.30],[.66,-.012,.022,.004,.20,-.02,-.10],[.70,-.014,.022,.004,.20,-.02,-.12],[.745,-.016,.018,.034,.25,-.04,-.16],[.80,-.008,.012,-.014,.10,-.01,-.06],[.90,0,.003,0,-.02,0,0],[1,0,0,0,0,0,0]]},
 pistol:{n:{h:[[0,'L'],[.16,'off'],[.38,'off'],[.54,'under'],[.62,'mag'],[.70,'mag'],[.86,'L'],[1,'L']],take:9,gone:.12,back:.38,put:.615},
  e:{h:[[0,'L'],[.13,'off'],[.30,'off'],[.44,'under'],[.51,'mag'],[.57,'mag'],[.69,'bolt'],[.72,'bolt'],[.775,'back'],[.80,'back'],[.91,'L'],[1,'L']],take:9,gone:.08,back:.30,put:.505,bolt:[.72,.775]},
  g:[[0,0,0,0,0,0,0],[.14,.01,.050,.03,.34,.26,-.36],[.54,.01,.055,.03,.34,.24,-.34],[.62,.01,.080,.02,.42,.22,-.30],[.70,.004,.045,.02,.24,.10,-.12],[.86,0,0,0,.02,0,0],[1,0,0,0,0,0,0]]}};
RT.pistol.ge=RT.pistol.g;
// позы кистей в координатах камеры: полёт, парашют, бег, лазание
const VP={fallL:HP([-.33,-.04,-.44],[-.42,.86,-.28],[.18,.28,.94],'open',[-.56,-.40,-.10]),fallR:HP([.33,-.04,-.44],[.42,.86,-.28],[-.18,.28,.94],'open',[.56,-.40,-.10]),
 chuteL:HP([-.222,-.060,-.40],[.30,.90,-.30],[-.66,.22,.72],'fist',[-.40,-.42,-.12]),chuteR:HP([.222,-.060,-.40],[-.30,.90,-.30],[.66,.22,.72],'fist',[.40,-.42,-.12]),
 offL:HP([-.32,.34,-.30],[.10,.95,-.30],[-.62,.24,.75],'open',[-.52,-.10,-.02]),offR:HP([.32,.34,-.30],[-.10,.95,-.30],[.62,.24,.75],'open',[.52,-.10,-.02]),
 relL:HP([-.200,-.095,-.40],[.66,.10,-.74],[-.26,.90,.30],'open',[-.44,-.36,-.06]),relR:HP([.215,-.135,-.41],[-.52,.16,-.84],[.24,.92,.30],'open',[.44,-.40,-.06]),
 slideL:HP([-.215,-.190,-.36],[.30,-.20,-.93],[-.30,.94,-.12],'open',[-.44,-.36,.02]),
 bashL:HP([-.075,-.030,-.36],[.90,.16,-.40],[-.20,.55,.82],'fist',[-.34,-.16,-.16]),
 pullL:HP([-.20,-.06,-.34],[.40,.40,-.82],[-.80,.55,-.1],'fist',[-.42,-.34,.0]),pullR:HP([.10,-.18,-.30],[-.72,.10,-.60],[.35,.92,-.2],'fist',[.40,-.34,.0]),
 manL:HP([-.17,-.13,-.42],[.10,.10,-1],[-.12,1,.10],'flat',[-.30,-.50,-.06]),manR:HP([.17,-.13,-.42],[-.10,.10,-1],[.12,1,.10],'flat',[.30,-.50,-.06]),
 lowL:HP([-.22,-.52,-.12],[.1,.1,-1],[-1,.2,0],'relax',[-.32,-.8,.2]),lowR:HP([.24,-.55,-.10],[-.1,.1,-1],[1,.2,0],'relax',[.32,-.8,.2])};
/* --- прицелы --- */
const OPTS={iron:{n:'IRON SIGHTS',t:'IRON',y:.082,z:-.205,f:.80},holo:{n:'HX-2 HOLO',t:'HOLO',y:.0845,z:-.150,f:.80},dot:{n:'R-LINE DOT',t:'DOT',y:.0805,z:-.140,f:.82},px:{n:'PX-25 2.5x',t:'2.5x',y:.086,z:-.170,f:.80}};
const RETV='varying vec3 vP,vR,vU,vF;varying vec2 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;q=position.xy;vR=normalize((modelViewMatrix*vec4(1,0,0,0)).xyz);vU=normalize((modelViewMatrix*vec4(0,1,0,0)).xyz);vF=-normalize((modelViewMatrix*vec4(0,0,1,0)).xyz);gl_Position=projectionMatrix*p;}';
const RETF='varying vec3 vP,vR,vU,vF;varying vec2 q;uniform float k;vec2 ang(){vec3 v=normalize(vP);return vec2(dot(v,vR),dot(v,vU))/dot(v,vF)*1000.;}float ln(float d,float w){float e=fwidth(d)*.8+.05;return 1.-smoothstep(w-e,w+e,abs(d));}\n';
const reticle=(w,h,f)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:RETV,fragmentShader:RETF+f}));
const scopeRT=new T.WebGLRenderTarget(720,720,{type:T.HalfFloatType,samples:4}),scam=new T.PerspectiveCamera(14,1,.3,900);let scopeOn=false;
function buildSights(){
 const S=VMD.smg,opt=VMD.opt={iron:G3.smg_iron.clone(),holo:G3.opt_holo.clone(),dot:G3.opt_dot.clone(),px:G3.opt_px.clone()};for(const k in opt){const g=new T.Group(),o=opt[k];o.position.set(0,0,0);g.add(o);opt[k]=g;S.add(g)}
 const lens=(w,h,y,z,c,op)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({color:c,envMap:ENV,roughness:.04,metalness:.25,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide}));m.position.set(0,y,z);m.castShadow=false;return m};
 const h=reticle(.0344,.0304,'void main(){vec2 a=ang();float r=length(a),m=(1.-smoothstep(1.1,2.2,r))+ln(r-21.,.75);vec2 b=abs(a);m+=(1.-smoothstep(.6,1.1,min(b.x,b.y)))*step(21.,max(b.x,b.y))*step(max(b.x,b.y),27.)*step(min(b.x,b.y),1.2);m+=exp(-abs(r-21.)*.5)*.10+exp(-r*.35)*.22;gl_FragColor=vec4(vec3(5.2,.42,.22)*m*k,1.);}');h.position.set(0,.0845,-.022);opt.holo.add(lens(.0344,.0304,.0845,-.024,0x9fb8c8,.10),h);
 const d=reticle(.0276,.0270,'void main(){float r=length(ang());float m=(1.-smoothstep(1.7,2.9,r))*1.2+exp(-r*.28)*.30;gl_FragColor=vec4(vec3(6.,.32,.16)*m*k,1.);}');d.position.set(0,.0805,-.0225);opt.dot.add(lens(.0276,.0270,.0805,-.0230,0xb98a5a,.12),d);
 const e=VMD.scope=new T.Mesh(new T.CircleGeometry(.0148,48),new T.ShaderMaterial({uniforms:{k:{value:0},t:{value:scopeRT.texture}},vertexShader:RETV,fragmentShader:RETF+`uniform sampler2D t;void main(){vec2 u=q/.0148;float r=length(u);vec2 a=ang()*vec2(1.);vec2 off=a/148.-u;float eye=length(off);
  vec2 s=.5+u*.5*(1.-.05*r*r);vec3 c;c.r=texture2D(t,s+u*.0022*r).r;c.g=texture2D(t,s).g;c.b=texture2D(t,s-u*.0022*r).b;
  float sh=smoothstep(1.02,.80,length(u+(u-a/148.)*1.6));c*=sh*smoothstep(1.,.93,r);
  vec2 b=abs(u);float L=(1.-smoothstep(.0035,.0075,min(b.x,b.y)))*step(.05,max(b.x,b.y));L=max(L,(1.-smoothstep(.013,.019,min(b.x,b.y)))*step(.52,max(b.x,b.y))*step(.0,u.y<.0||b.x>b.y?1.:0.));for(int i=1;i<5;i++){float y=-.085*float(i);L=max(L,(1.-smoothstep(.003,.007,abs(u.y-y)))*step(b.x,.06-.009*float(i)));}
  c=mix(c,vec3(.004),L*.92);float ch=1.-smoothstep(.010,.017,r);c=mix(c,vec3(7.,.35,.18),ch);c+=vec3(1.6,.05,.02)*exp(-r*38.)*.5;
  vec3 dk=mix(vec3(.012,.016,.022),vec3(.05,.07,.10),smoothstep(-.6,.9,u.y+u.x*.4));gl_FragColor=vec4(mix(dk,c,k),1.);}`}));e.position.set(0,.086,.0585);opt.px.add(e);
 const ob=new T.Mesh(new T.CircleGeometry(.0148,32),new T.MeshStandardMaterial({color:0x1a2c46,envMap:ENV,roughness:.05,metalness:.8}));ob.position.set(0,.086,-.054);ob.rotation.y=Math.PI;opt.px.add(ob)}
function setOptic(k){P.opt=k;const o=OPTS[k];GUNS.smg.ads=[0,-o.y,o.z];GUNS.smg.sight=o.y;for(const n in VMD.opt)VMD.opt[n].visible=n===k}
/* --- сборка --- */
let LEG=null;
function buildVM(){const g=(...n)=>{const x=new T.Group();for(const k of n){const o=G3[k].clone();o.position.set(0,0,0);x.add(o);x[k]=o}return x};
 VMD.smg=g('smg','smg_mag');VMD.pistol=g('pistol_frame','pistol_slide','pistol_mag','pistol_hammer','pistol_trigger');VMD.knife=g('knife');for(const k of['pistol_hammer','pistol_trigger'])VMD.pistol[k].position.copy(G3[k].position);rig.add(gunG);for(const k of['smg','pistol','knife'])gunG.add(VMD[k]);buildSights();
 rig.add(G3.arms);for(const s of'RL'){const q=n=>G3.arms.getObjectByName(n+s),A=ARM[s]={grp:q('arm'),hand:q('hand'),fore:q('fore'),f:[],p:V3(0,-.6,0),q:new T.Quaternion(),c:FC.relax.slice(),e:V3(0,-.8,.2),fp:V3(),fq:new T.Quaternion(),fc:FC.relax.slice(),fe:V3(),k:1,key:'',bt:.16};A.qh=A.hand.quaternion.clone();A.qf=A.fore.quaternion.clone();for(const n of['thumb','index','middle','ring','pinky'])for(let i=1;i<=3;i++){const b=q(n+i);A.f.push({b,q:b.quaternion.clone()})}}
 // бронепластина: чехол с надписью
 {const s=new T.Shape([[-.085,-.145],[.085,-.145],[.125,-.10],[.125,.085],[.075,.145],[-.075,.145],[-.125,.085],[-.125,-.10]].map(a=>new T.Vector2(...a))),ge=new T.ExtrudeGeometry(s,{depth:.016,bevelEnabled:true,bevelSize:.007,bevelThickness:.007,bevelSegments:3,steps:1,curveSegments:4});{const a=ge.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)-a.getX(i)**2*1.5-.011)}ge.computeVertexNormals();
  const f=(txt)=>canvas(512,600,(c,w,h)=>{c.fillStyle='#272c33';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=3)for(let x=(y/3%2)*2;x<w;x+=4){c.fillStyle=`rgba(${rand()>.5?'255,255,255':'0,0,0'},${rand(.09)})`;c.fillRect(x,y,2,2)}c.strokeStyle='rgba(0,0,0,.65)';c.lineWidth=5;const L=(...p)=>{c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0]*w,q[1]*h));c.stroke();c.save();c.translate(2,3);c.strokeStyle='rgba(140,150,160,.22)';c.lineWidth=1.5;c.setLineDash([7,5]);c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0]*w,q[1]*h));c.stroke();c.restore()};L([.5,0],[.5,.32],[.27,.46],[0,.40]);L([.5,.32],[.73,.46],[1,.40]);L([.27,.46],[.27,.72],[.5,.86],[.73,.72],[.73,.46]);L([.27,.72],[0,.84]);L([.73,.72],[1,.84]);L([.5,.86],[.5,1]);c.fillStyle='rgba(176,182,186,.62)';c.font='700 74px Arial';c.textAlign='center';if(txt){c.fillText('TOP',w*.74,h*.17);c.font='700 92px Arial';c.fillText('B 4',w*.5,h*.64);c.fillStyle='#8f8672';c.fillRect(w*.09,h*.70,w*.16,h*.20);c.fillStyle='rgba(20,20,20,.7)';for(let i=0;i<7;i++)c.fillRect(w*.105,h*(.72+i*.024),w*(.05+rand(.075)),3)}});
  const u=ge.attributes.uv,a=ge.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,a.getX(i)/.264+.5,1-(a.getY(i)/.304+.5));const m=new T.Mesh(ge,std({map:f(1),roughness:.88}));m.material.map.flipY=false;VMD.plate=m;rig.add(m)}
 const fr=VMD.frag=G3.frag.clone();rig.add(fr);
 // купол парашюта: крыло из секций
 const wing=canvas(1024,128,(g,w,h)=>{for(let i=0;i<14;i++){g.fillStyle=i%2?'#59663f':'#3f4c33';g.fillRect(i*w/14,0,w/14+1,h);const q=g.createLinearGradient(i*w/14,0,(i+1)*w/14,0);q.addColorStop(0,'rgba(0,0,0,.45)');q.addColorStop(.2,'rgba(255,255,255,.08)');q.addColorStop(.8,'rgba(255,255,255,.05)');q.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=q;g.fillRect(i*w/14,0,w/14+1,h)}});
 const mkChute=()=>{const P_=[],U=[],I=[],N=14*4,Mz=6;for(let i=0;i<=N;i++)for(let j=0;j<=Mz;j++)for(const k of[0,1]){const a=(i/N-.5)*2.1,cell=Math.abs(Math.sin(i/4*Math.PI)),z=j/Mz,pr=Math.sin(Math.pow(z,.55)*Math.PI)*.34;P_.push(Math.sin(a)*4.6,Math.cos(a)*4.6-1.1+(k?pr*(.6+.4*cell):-pr*.18*cell),(z-.38)*2.5);U.push(i/N,z)}const W_=(Mz+1)*2;for(let i=0;i<N;i++)for(let j=0;j<Mz;j++)for(const k of[0,1]){const a=i*W_+j*2+k,b=a+W_,c=b+2,d=a+2;k?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P_,3));ge.setAttribute('uv',new T.Float32BufferAttribute(U,2));ge.setIndex(I);ge.computeVertexNormals();const m=new T.Mesh(ge,new T.MeshLambertMaterial({map:wing,side:T.DoubleSide,emissive:0xffffff,emissiveMap:wing,emissiveIntensity:.42}));m.castShadow=true;const g=new T.Group();g.add(m);const L=[];for(let i=0;i<=8;i++)for(const z of[-.8,.1,1.1]){const a=(i/8-.5)*2.1;L.push(V3(Math.sin(a)*4.55,Math.cos(a)*4.55-1.15,z),V3(Math.sign(a||.1)*.26,.35,-.05))}g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(L),new T.LineBasicMaterial({color:0x2a2c28})));return g};G.mkChute=mkChute;G.chute=mkChute();G.chute.visible=false;scene.add(G.chute);
 G.plane=G3.plane.clone();G.plane.traverse(o=>{o.castShadow=false});G.plane.position.set(-30,250,30);G.plane.rotation.y=-.9;scene.add(G.plane);
 LEG=mkSoldierMesh(true);LEG.mesh.visible=false;vs.add(LEG.mesh);LEG.mesh.castShadow=LEG.mesh.receiveShadow=true;setOptic('iron')}
/* --- пружины --- */
const mkS=()=>({p:V3(),pv:V3(),r:V3(),rv:V3()});const spr=mkS(),csp=mkS();let camR=V3(),camRv=V3(),swx=0,swy=0,bobA=0,poseS=0,poseT=0,pumpK=0,lowK=0;
const spStep=(s,dt,k,c)=>{for(const[a,b]of[[s.p,s.pv],[s.r,s.rv]]){b.addScaledVector(a,-k*dt).multiplyScalar(Math.exp(-c*dt));a.addScaledVector(b,dt)}};
const jolt=(p,r)=>{csp.pv.x+=p[0];csp.pv.y+=p[1];csp.pv.z+=p[2];csp.rv.x+=r[0];csp.rv.y+=r[1];csp.rv.z+=r[2]};
const gunJolt=(p,r)=>{spr.pv.x+=p[0];spr.pv.y+=p[1];spr.pv.z+=p[2];spr.rv.x+=r[0];spr.rv.y+=r[1];spr.rv.z+=r[2]};
const key=(K_,t)=>{if(t<=K_[0][0])return K_[0].slice(1);for(let i=1;i<K_.length;i++)if(t<K_[i][0]){const a=K_[i-1],b=K_[i],k=sm((t-a[0])/(b[0]-a[0]));return a.slice(1).map((x,j)=>lerp(x,b[j+1],k))}return K_[K_.length-1].slice(1)};
const cp_=o=>({p:o.p.clone(),q:o.q.clone(),c:o.c.slice(),e:(o.e||V3(0,-.6,.1)).clone()});
const mixP=(a,b,k)=>({p:a.p.clone().lerp(b.p,k),q:a.q.clone().slerp(b.q,k),c:a.c.map((x,i)=>lerp(x,b.c[i],k)),e:(a.e||b.e).clone().lerp(b.e||a.e,k)});
const track=(H,g,t)=>{if(t<=H[0][0])return g[H[0][1]];for(let i=1;i<H.length;i++)if(t<H[i][0]){const a=H[i-1],b=H[i];return a[1]===b[1]?g[a[1]]:mixP(g[a[1]],g[b[1]],sm((t-a[0])/(b[0]-a[0])))}return g[H[H.length-1][1]]};
const inGun=o=>({p:o.p.clone().applyQuaternion(gunG.quaternion).add(gunG.position),q:gunG.quaternion.clone().multiply(o.q),c:o.c,e:o.e});
const nud=(o,x,y,z)=>{const r=cp_(o);r.p.x+=x;r.p.y+=y;r.p.z+=z;return r};
const _eu=new T.Euler(),_qx=new T.Quaternion(),_ax=V3(1,0,0);
function setArm(s,k,o,dt,bt=.16){const A=ARM[s];if(A.key!==k){A.fp.copy(A.p);A.fq.copy(A.q);A.fc=A.c.slice();A.fe.copy(A.e);A.k=0;A.key=k;A.bt=bt}A.k=Math.min(1,A.k+dt/A.bt);const e=o.e||A.e;if(A.k<1){const q=sm(A.k);A.p.lerpVectors(A.fp,o.p,q);A.q.slerpQuaternions(A.fq,o.q,q);A.c=A.fc.map((x,i)=>lerp(x,o.c[i],q));A.e.lerpVectors(A.fe,e,q)}else{A.p.copy(o.p);A.q.copy(o.q);A.c=o.c;A.e.copy(e)}
 A.hand.position.copy(A.p);A.hand.quaternion.copy(A.q).multiply(A.qh);A.fore.position.copy(A.p);_x.subVectors(A.p,A.e).normalize();_y.set(0,1,0).applyQuaternion(A.q);_y.addScaledVector(_x,-_y.dot(_x)).normalize();_z.crossVectors(_x,_y);A.fore.quaternion.setFromRotationMatrix(_mA.makeBasis(_x,_y,_z)).multiply(A.qf);for(let i=0;i<15;i++){const b=A.f[i].b.quaternion.copy(A.f[i].q);if(!i&&(A.c[15]||A.c[16]))b.multiply(_qx.setFromEuler(_eu.set(0,A.c[15]*D2,A.c[16]*D2)));b.multiply(_qx.setFromAxisAngle(_ax,A.c[i]*D2))}A.grp.visible=A.p.y>-.60||A.p.z>-.1}
let baseFov=()=>SET.fov;
const vfovOf=h=>2*Math.atan(Math.tan(h*D2/2)/(16/9))/D2;
/* --- камера и оружие, каждый кадр --- */
const relM=new T.Matrix4(),hM=new T.Matrix4();
function updView(dt){const w=W_,g=GUNS[w.cur],md=P.mode,drop=md==='drop',air=md==='fall'||md==='chute'||drop&&P.dropT<.5,sp=Math.hypot(P.v.x,P.v.z),t=G.t,isS=w.cur==='smg',A=sm(P.ads);
 P.trauma=Math.max(0,P.trauma-dt*1.5);const tr=P.trauma*P.trauma;const ns=dt>.012?2:1;for(let i=0;i<ns;i++){const h=dt/ns;spStep(spr,h,330,25);spStep(csp,h,105,10.5);camRv.addScaledVector(camR,-260*h).multiplyScalar(Math.exp(-17*h));camR.addScaledVector(camRv,h)}
 // шаги
 const mv=P.ground&&P.slide<=0&&!air?clamp(sp/5,0,1.4):0;bobA=damp(bobA,mv*(1-A*.8),9,dt);const ph=P.gp,s1=Math.sin(ph),c2=Math.cos(ph*2),run=P.run,tac=P.tacK;
 cam.position.copy(P.p);cam.position.y+=P.eye-P.step+csp.p.y-c2*lerp(.009,.030,run)*bobA;const rx=right(),fx=fwd();cam.position.addScaledVector(rx,s1*lerp(.008,.018,run)*bobA+csp.p.x).addScaledVector(fx,csp.p.z);
 const fallR=md==='fall'?.045:md==='chute'?.03:0;P.sway=(P.sway||0)+dt;
 cam.rotation.set(P.pitch+camR.x*.012+csp.r.x+(Math.sin(t*31)+Math.sin(t*47))*.015*tr+c2*.0034*run*bobA+(md==='chute'?Math.sin(P.sway*1.7)*.014:0),P.yaw+csp.r.y+(Math.sin(t*37)+Math.sin(t*53))*.013*tr+s1*.0016*run*bobA,P.roll+camR.z*.010+csp.r.z+s1*lerp(.0016,.0062,run)*bobA+Math.sin(P.sway*(md==='fall'?1.3:1.1))*fallR);cam.updateMatrixWorld();
 const bf=vfovOf(SET.fov),o=isS?OPTS[P.opt]:null,adf=bf*(isS?o.f:.86);P.fk=damp(P.fk||0,(run*7+tac*8+(P.slide>0?7+13*sm(P.slide/(P.slideT||.88)*1.5-.5):0)+(HK.st===3?12:0)+(md==='fall'?14:md==='chute'?Math.max(0,1-P.chT*1.6)*22:drop?8:md==='mantle'?3:0))*(1-A),md==='fall'?3:P.slide>0?13:7,dt);cam.fov=lerp(bf+P.fk,adf,A);cam.updateProjectionMatrix();vcam.fov=lerp(54+P.fk*.35,isS&&P.opt==='px'?36:38,A);vcam.updateProjectionMatrix();
 vcam.quaternion.copy(cam.quaternion);vcam.updateMatrixWorld();rig.quaternion.copy(cam.quaternion);vsun.target.position.set(0,0,-.3).applyQuaternion(cam.quaternion);vsun.position.copy(vsun.target.position).addScaledVector(SUN,2);
 // инерция от поворота
 const wX=clamp((G.lx??P.yaw)-P.yaw,-.12,.12)/Math.max(dt,.004),wY=clamp((G.ly??P.pitch)-P.pitch,-.12,.12)/Math.max(dt,.004);G.lx=P.yaw;G.ly=P.pitch;swx=damp(swx,clamp(wX,-7,7),8,dt);swy=damp(swy,clamp(wY,-7,7),8,dt);
 const hands=w.rel<=0&&w.sw>.6&&!w.next&&P.plate<=0&&w.gren<=0&&w.knife<=0&&!(w.bash>0)&&!HK.st;
 poseS=damp(poseS,run>.45&&hands&&P.slide<=0&&w.fireT>.2&&(P.ground||P.air<.45)?1:0,run>.45?9:15,dt);poseT=damp(poseT,tac>.4&&hands&&P.slide<=0?1:0,9,dt);
 const h=g.hip,ad=g.ads||[0,0,0],pos=[0,1,2].map(i=>lerp(h[i],ad[i],A)),rot=[3,4,5].map(i=>h[i]*(1-A));const add=(p,k)=>{for(let i=0;i<3;i++){pos[i]+=p[i]*k;rot[i]+=p[i+3]*k}},to=(p,k)=>{for(let i=0;i<3;i++){pos[i]=lerp(pos[i],p[i],k);rot[i]=lerp(rot[i],p[i+3],k)}};
 const kn=w.cur==='knife';
 to(isS?[.092,-.150,-.250,.92,.34,.22]:kn?[.16,-.17,-.30,.5,.1,-.2]:[.082,-.145,-.270,.78,.30,.16],sm(poseS));to(isS?[.20,-.62,-.08,.70,.40,.55]:kn?[.16,-.17,-.30,.5,.1,-.2]:[.140,-.150,-.285,1.02,.14,-.06],sm(poseT)*sm(poseS));
 if(drop)to([.012,-.128,-.285,.10,.02,.0],1);
 {const k=poseS*bobA,sg=lerp(1,1.5,poseT);pos[0]+=s1*.026*k*sg;pos[1]+=(-c2*.016-Math.cos(ph)*.018*poseT)*k*sg;pos[2]+=Math.cos(ph)*.024*k*sg;rot[0]+=(c2*.06+Math.cos(ph)*.16*poseT)*k;rot[1]+=s1*.11*k;rot[2]+=s1*.13*k*sg}
 if(P.slide>0)add(isS?[.045,-.012,.02,.10,.10,-.30]:[.055,-.004,.01,.12,.16,-.26],1-A);else if(P.air>.15&&!drop)add([-.006,.016,.012,.05,.02,.06],(1-A)*clamp(P.air*4,0,1));
 const ds=sm(1-w.sw);add([.03,-.27,.07,-.85,.28,.35],ds);lowK=damp(lowK,md==='mantle'?1:P.plate>0?.95:w.gren>0?.55:0,md==='mantle'?16:12,dt);add([.05,-.30,.08,-.55,.30,.45],lowK);add([.030,-.030,.020,.10,-.12,-.24],sm(HK.k)*(1-A));
 const wb=bobA*(1-poseS)*(1-A*.88),idl=1-A*.86;pos[0]+=s1*.0072*wb+Math.sin(t*1.1)*.0014*idl-swx*.0050*(1-A*.72);pos[1]+=-c2*.0052*wb+Math.sin(t*1.7)*.0018*idl-clamp(P.v.y,-9,7)*.0026*(1-A*.8)*(drop?.3:1)+swy*.0040*(1-A*.7);rot[2]+=s1*.018*wb-swx*.016*(1-A*.55);rot[1]+=-swx*.022*(1-A*.82)+s1*.010*wb;rot[0]+=swy*.020*(1-A*.82)+c2*.007*wb;
 pos[2]+=csp.p.y*.30;rot[0]+=csp.r.x*-1.1*(1-A);pos[1]+=csp.p.y*.35;
 // перезарядка
 let hL=null,R_=null,q=w.rel;const D=VMD[w.cur],mag=isS?D.smg_mag:w.cur==='pistol'?D.pistol_mag:null;let bp=0;if(mag){mag.visible=true;mag.position.set(0,0,0);mag.quaternion.identity()}
 if(q>0){R_=RT[w.cur];const e=w.empty?R_.e:R_.n;add(key(w.empty?R_.ge:R_.g,q),1);hL=track(e.h,GP[w.cur],q);const mg_=GP[w.cur].mag;if(q>=e.gone&&q<e.back)mag.visible=false;else if(q>=e.take&&q<e.gone||q>=e.back&&q<e.put){hM.compose(mg_.p,mg_.q,_x.set(1,1,1)).invert();relM.compose(hL.p,hL.q,_x.set(1,1,1)).multiply(hM);relM.decompose(mag.position,mag.quaternion,_x)}if(e.bolt)bp=q<e.bolt[0]?0:sm((q-e.bolt[0])/(e.bolt[1]-e.bolt[0]))*(q>.782?Math.max(0,1-(q-.782)*30):1)}
 // удар: короткий замах, резкий выброс, остановка в цели и тяжёлый возврат
 if(w.knife>0){const k=1-w.knife/MEL,a=Math.pow(clamp(k/.19,0,1),.7),b=Math.pow(clamp((k-.19)/.075,0,1),.55),o_=sm((k-(w.mhit?.40:.46))/(w.mhit?.60:.54)),W1=a*(1-b)*(1-o_),W2=b*(1-o_);const wind=kn?[.09,.07,.10,.55,-.55,-.75]:isS?[.05,-.03,.10,-.35,-.40,-.30]:[.05,.13,.09,1.15,-.35,-.45],hit=kn?[-.17,.055,-.25,-.35,.75,1.25]:isS?[-.155,.085,-.200,1.95,.55,.55]:[-.165,.035,-.215,-.62,.95,1.05];add(wind,W1);add(hit,W2);G.elb=Math.max(W2,W1*.6)}else G.elb=0;
 // дверь с плеча: оружие уходит к груди, предплечье бьёт вперёд
 if(w.bash>0){const k=1-w.bash/.42,s=sm(k/.16)*(1-sm((k-.42)/.58));add([.055,-.055,.07,.35,.25,.30],s*(1-A))}
 gunG.position.set(pos[0]+spr.p.x*.35,pos[1]+spr.p.y*.35,pos[2]+spr.p.z*.42);gunG.rotation.set(rot[0]+spr.r.x*.30,rot[1]+spr.r.y*.3,rot[2]+spr.r.z*.35);gunG.updateMatrix();
 gunG.visible=!air;for(const k of['smg','pistol','knife'])VMD[k].visible=k===w.cur;const sl=VMD.pistol.pistol_slide;sl.position.set(0,0,Math.max(clamp(w.slide,0,1)*(bp>0?0:1),bp)*.030);VMD.pistol.pistol_hammer.rotation.x=-.5*clamp(w.slide,0,1);
 const fl=w.fl>0&&!!g.mag;if(fl&&!w.fd){w.fd=1;muzzleFlash(A);w.fli=rand(.6,1.15);vflash.position.set(0,.02,isS?-.44:-.14).applyMatrix4(gunG.matrix).applyQuaternion(cam.quaternion)}if(!fl)w.fd=0;vflash.intensity=fl?.8*w.fli*Math.min(1,w.fl/.03):0;
 G.flashHold=Math.max(0,(G.flashHold||0)-dt);if(!G.flashHold)flash.intensity=fl?flash.intensity*Math.exp(-30*dt):0;
 // руки
 VMD.plate.visible=VMD.frag.visible=false;if(HK.k<=.02||air||md==='mantle')VMD.hook.visible=false;const gp=GP[w.cur],jit=k=>rand(-k,k);
 const PF_=FC.relax.map((x,i)=>i<3||i>14?x:x*.95),pump=s=>{const a=Math.sin(ph+(s==='L'?0:Math.PI)),b=Math.cos(ph+(s==='L'?0:Math.PI)),m=s==='L'?-1:1,am=clamp(bobA,0,1.3),u=Math.max(0,a);return m<0?{p:V3(-.225+.085*u*am,-.325+.150*a*am,-.29-.13*a*am+.03*b),q:qFD([.45+.30*u,.34+.40*a,-.80],[-.80,.42,.20+.2*a]),c:PF_,e:V3(-.36,-.54-.06*a,.06+.18*a)}:{p:V3(.250-.070*u*am,-.330+.150*a*am,-.29-.12*a*am+.03*b),q:qFD([-.52-.22*u,.10+.26*a,-.82],[.42,.88,.10+.12*a]),c:FC.fist,e:V3(.38,-.52-.06*a,.08+.18*a)}};
 if(air){if(drop){const y=P.dropT;setArm('L','rel',nud(VP.relL,-y*.02,Math.sin(y*9)*.012-y*.05,y*.03),dt,.17);setArm('R','rel',nud(VP.relR,y*.02,-Math.sin(y*8)*.012-y*.07,y*.03),dt,.20)}else if(md==='chute'&&P.chT<.36){setArm('L','off',nud(VP.offL,0,-csp.p.y*.4,0),dt,.13);setArm('R','off',nud(VP.offR,0,-csp.p.y*.4,0),dt,.11)}else if(md==='fall'){const n=.0035,sw=Math.sin(t*2.3)*.022;const pk=P.pull||0;setArm('L','fall',nud(VP.fallL,jit(n),sw+jit(n),jit(n)),dt,.3);if(pk>0)setArm('R','pull',VP.pullR,dt,.12);else setArm('R','fall',nud(VP.fallR,jit(n),-sw+jit(n),jit(n)),dt,.3)}else{const a=(K.KeyA?1:0),d=(K.KeyD?1:0),b=Math.sin(P.sway*1.7)*.022;P.cl=damp(P.cl||0,a,6,dt);P.cr_=damp(P.cr_||0,d,6,dt);setArm('L','chute',nud(VP.chuteL,csp.p.x*-.3+P.cr_*-.03,b-P.cl*.13+P.cr_*.075-csp.p.y*.45,P.cl*.06),dt,.20);setArm('R','chute',nud(VP.chuteR,csp.p.x*-.3+P.cl*.03,.022-b-P.cr_*.13+P.cl*.075-csp.p.y*.45,P.cr_*.06),dt,.23)}}
 else{
  // правая
  if(P.plate>0){const k=P.plate,ky=[[0,.36,-.52,-.28,.3,-.3,-.95],[.17,.175,-.120,-.31,-.10,-.32,-.52],[.34,.155,-.105,-.31,-.10,-.26,-.44],[.50,.065,-.150,-.29,-.34,-.10,-.14],[.60,.020,-.205,-.27,-.50,0,0],[.68,.014,-.265,-.245,-.62,0,0],[.78,.010,-.380,-.215,-.75,0,0],[1,.010,-.62,-.18,-.9,0,0]],v=key(ky,k),pl=VMD.plate;pl.visible=k<.93;pl.position.set(v[0],v[1],v[2]);pl.rotation.set(v[3],v[4],v[5]);const pq=pl.quaternion,h2=sm((k-.36)/.16);const hp=V3(lerp(.165,.085,h2),lerp(-.02,.185,h2),lerp(.050,.055,h2)).applyQuaternion(pq).add(pl.position);const qh=pq.clone().multiply(qFD([-.94,.10,-.34],[.30,.10,.95]).slerp(qFD([-.80,-.42,-.42],[-.20,.82,.54]),h2));setArm('R','plate',{p:hp,q:qh,c:FC.mag,e:V3(.44,-.36-.16*h2,-.02)},dt,.10);const pat=k>.60&&k<.88;setArm('L',pat?'pat':'low',pat?{p:V3(-.085,-.27+Math.sin((k-.6)/.28*Math.PI)*.060,-.250),q:qFD([.72,.10,-.66],[-.2,.72,.62]),c:FC.flat,e:V3(-.36,-.55,.06)}:VP.lowL,dt,.12)}
  else if(md==='mantle'){const k=clamp(P.mant?.t||0,0,1),y=sm(k)*-.30;setArm('L','man',nud(VP.manL,0,y+.05,y*-.3),dt,.10);setArm('R','man',nud(VP.manR,0,y+.02,y*-.3),dt,.10)}
  else{const elb=o=>{if(G.elb>0){const q=V3(1,0,0).applyQuaternion(o.q);o.e=(o.e||V3(0,-.6,.1)).clone().lerp(o.p.clone().addScaledVector(q,-.40),Math.min(1,G.elb*1.4))}return o};const bare=isS&&poseT>.45&&poseS>.4;if(bare)gunG.visible=false;if(bare)setArm('R','pump',pump('R'),dt,.12);else setArm('R',w.cur,elb(inGun(gp.R)),dt,.10);const pk=poseS>.4&&poseT>.4||kn&&poseS>.3;
   if(HK.k>.02&&hookHands(dt));else if(w.gren>0){const k=1-w.gren/.75,th=k>.46;const o_=th?{p:V3(lerp(-.09,.02,sm((k-.46)/.18)),lerp(.06,-.42,sm((k-.52)/.42)),lerp(-.22,-.50,sm((k-.46)/.14))),q:qFD([.25,lerp(.95,-.5,sm((k-.46)/.22)),lerp(-.1,-.9,sm((k-.46)/.16))],[-.35,.25,.9]),c:FC.open,e:V3(-.34,-.40,.10)}:{p:V3(-.13,lerp(-.36,.05,sm(k/.32)),lerp(-.30,-.24,sm((k-.2)/.2))),q:qFD([.35,.90,-.15],[-.80,.20,.58]),c:FC.mag,e:V3(-.36,-.46,.06)};setArm('L',th?'thr':'fr',o_,dt,.07);VMD.frag.visible=!th;VMD.frag.position.set(.088,-.030,.0).applyQuaternion(ARM.L.q).add(ARM.L.p)}
   else if(w.bash>0&&!(A>.3)){const k=1-w.bash/.42,s=sm(k/.14)*(1-sm((k-.45)/.55));setArm('L','bash',nud(VP.bashL,0,-.10*(1-s),.10*(1-s)-.06*s),dt,.06)}
   else if(q>0)setArm('L','rel',inGun(hL),dt,.12);
   else if(P.slide>0&&!isS&&A<.2&&w.fireT>.25)setArm('L','slide',nud(VP.slideL,Math.sin(t*31)*.004,Math.sin(t*41)*.005,0),dt,.13);
   else if(pk)setArm('L','pump',pump('L'),dt,.16);
   else if(kn)setArm('L','kn',{p:V3(-.20+s1*.006,-.24-c2*.004,-.30),q:qFD([.45,.45,-.76],[-.75,.45,.15]),c:FC.relax,e:V3(-.36,-.55,.02)},dt,.2);
   else if(w.sw<.5||w.next)setArm('L','low',VP.lowL,dt,.14);
   else setArm('L','hold',elb(inGun(gp.L)),dt,.18)}}
 // нога в подкате
 const lk=G.legK=damp(G.legK||0,P.slide>0?1:0,P.slide>0?16:11,dt);LEG.mesh.visible=lk>.03;if(LEG.mesh.visible)slideLeg(lk,dt);
 // прицел с увеличением
 scopeOn=isS&&P.opt==='px'&&A>.05;VMD.scope.material.uniforms.k.value=sm((A-.35)/.5);if(scopeOn){const dist=Math.abs(o.z+.0585),fr=.0148/dist/Math.tan(vcam.fov*D2/2);scam.fov=2*Math.atan(fr*Math.tan(cam.fov*D2/2)/2.5)/D2;scam.position.copy(cam.position);scam.quaternion.copy(cam.quaternion);scam.updateProjectionMatrix();scam.updateMatrixWorld()}
 // общий свет для рук: небо, тень, помещение
 G.lt=(G.lt||0)-dt;if(G.lt<=0){G.lt=.12;const e=cam.position;P.tAmb=air?1:sky(e);P.tLit=sunlit(V3(e.x,e.y-.12,e.z))?1:0}P.amb=damp(P.amb,P.tAmb,5,dt);P.lit=damp(P.lit,P.tLit,11,dt);P.inn=damp(P.inn,P.tAmb<.45?1:0,3,dt);vsun.intensity=SUN_I*P.lit;const ai=lerp(.16,.95,P.amb);for(const m of VMM)m.envMapIntensity=ai;R.toneMappingExposure=lerp(.98,2.05,P.inn);if(rvInG){rvInG.gain.setTargetAtTime(P.inn*1.1,AC.currentTime,.1);rvOutG.gain.setTargetAtTime(.55*(1-P.inn*.8),AC.currentTime,.1)}}
const VMM=[];
