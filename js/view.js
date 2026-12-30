/* ===== ВИД ОТ ПЕРВОГО ЛИЦА: руки с пальцами, оружие, прицелы, анимации, камера ===== */
const rig=new T.Group(),gunG=new T.Group();vs.add(rig);const VMD={},ARM={},D2=Math.PI/180;
const _mA=new T.Matrix4(),_x=V3(),_y=V3(),_z=V3();
// ориентация кисти: f — куда смотрят пальцы, d — куда смотрит тыльная сторона
function qFD(f,d){_x.set(...f).normalize();_y.set(...d);_y.addScaledVector(_x,-_y.dot(_x)).normalize();_z.crossVectors(_x,_y);return new T.Quaternion().setFromRotationMatrix(_mA.makeBasis(_x,_y,_z))}
const FC={
 line:[-16,-39,-41,-68,-90,-50,-72,-92,-54,-72,-92,-53,-74,-94,-56], // стропа
 // сгиб пальцев в градусах: большой, указательный, средний, безымянный, мизинец по три сустава
 trig:[-10,-24,-26,-22,-34,-20,-60,-74,-38,-64,-76,-40,-66,-76,-40],hold:[-4,-22,-24,-34,-48,-26,-36,-50,-28,-38,-52,-28,-42,-54,-28],fist:[-14,-34,-36,-62,-82,-45,-64,-84,-46,-66,-84,-46,-66,-84,-46],
 open:[2,-4,-4,-6,-12,-8,-4,-10,-8,-7,-12,-8,-10,-16,-10],relax:[-4,-14,-12,-20,-30,-16,-26,-36,-20,-30,-40,-22,-34,-42,-24],mag:[-8,-16,-20,-40,-46,-24,-44,-50,-26,-46,-52,-28,-48,-54,-28],
 sup:[0,-10,-14,-44,-58,-26,-48,-62,-28,-50,-64,-28,-52,-64,-28],flat:[-2,-6,-6,-14,-18,-10,-14,-18,-10,-14,-18,-10,-16,-20,-12],hook:[-6,-20,-20,-40,-70,-40,-44,-72,-40,-46,-72,-40,-50,-72,-40]};
for(const k in FC)FC[k].push(0,0); // ещё два угла: разворот основания большого пальца
const HQ=(p,q,c,e)=>({p:V3(...p),q:new T.Quaternion(...q).normalize(),c,e:e?V3(...e):null}); // поза, подогнанная к поверхности оружия
const HP=(p,f,d,c,e)=>({p:V3(...p),q:qFD(f,d),c:FC[c],e:e?V3(...e):null});
const ER=[.26,-.46,.20],EL=[-.30,-.46,.06];
// хваты в координатах оружия (ствол -Z, верх +Y)
const GP={
 smg:{R:HQ([.0166,-.0959,.1268],[.5118,.4595,-.4929,.5328],[-16.9,-20.5,2,-24,-59.8,-56.8,-33.6,-71.5,-54,-60.4,-73.9,-38,-68.2,-73.5,-37.3,14.6,-2.1],ER),
  L:HQ([-.0622,-.0356,-.1557],[.9497,.03,-.2923,-.1081],[-29.8,8.3,-19.1,-9.4,-56.1,-42.9,-32.5,-55.3,-36.5,-43.4,-49.9,-38.1,-57.4,-61,3,-3.7,-.4],[-.226,-.50,.025]),
  mag:HQ([-.0397,-.1861,.008],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.32,-.55,.10]),out:HQ([-.054,-.330,.034],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.34,-.70,.12]),off:HP([-.20,-.52,.10],[.3,.1,-1],[-1,-.2,-.1],'relax',[-.36,-.8,.2]),
  under:HQ([-.045,-.229,.014],[-.561,.346,.5565,.5059],[-7.7,-16.3,-15.7,-50.1,-53.1,-18.2,-59.6,-74.6,-35.7,-46.4,-85.3,-41.3,-44.1,-91.9,-48.3,-2.2,1.1],[-.33,-.62,.10]),
  bolt:HP([-.094,.052,-.020],[.44,-.12,-.88],[-.55,.80,-.30],'hook',[-.36,-.34,.16]),back:HP([-.096,.054,.034],[.44,-.12,-.88],[-.55,.80,-.30],'hook',[-.36,-.34,.20])},
 pistol:{R:HQ([0.0233,-0.0423,0.1489],[0.4701,0.4196,-0.5414,0.5566],[-32.6,-23.7,-30,-42.4,-68.5,-34.6,-47.9,-72.5,-41.1,-51.3,-72.7,-39.4,-50.2,-74.1,-40.6,-11,-10.4],[.125,-.48,.12]),L:HQ([-0.0507,-0.0593,0.1153],[-0.6192,0.4961,0.3487,0.4989],[3.5,-11.3,-9.6,-34.2,-74.4,-33.8,-51.6,-86.7,-63.1,-62.5,-79.5,-40.5,-68.5,-71.3,-30.1,10.6,18.5],[-.211,-.58,.032]),
  mag:HQ([-.0219,-.1508,.136],[-.3103,.2179,.6775,.6303],[-24.6,-50.3,-12.7,-64.1,-94.2,-41.2,-57.4,-85.6,-37.8,-74.1,-91.1,-40.6,-95.5,-95.2,-44.3,6.8,12.8],[-.32,-.58,.12]),off:HP([-.20,-.50,.14],[.3,.3,-1],[-1,-.2,-.1],'relax',[-.36,-.8,.2]),under:HQ([-.030,-.231,.166],[-.3103,.2179,.6775,.6303],[-24.6,-50.3,-12.7,-64.1,-94.2,-41.2,-57.4,-85.6,-37.8,-74.1,-91.1,-40.6,-95.5,-95.2,-44.3,6.8,12.8],[-.33,-.66,.12]),out:null,
  bolt:HP([-.050,.052,.110],[.80,-.10,-.50],[-.25,.96,.0],'hook',[-.36,-.24,.20]),back:HP([-.050,.052,.150],[.80,-.10,-.50],[-.25,.96,.0],'hook',[-.36,-.24,.24])},
 knife:{R:HP([-.022,.072,.048],[0,-1,0],[-1,0,0],'fist',[.42,-.175,-.096])}};
GP.pistol.out=GP.pistol.under;
// Запястья сходятся за рукоятью. Контакт пальцев сохраняется при повороте кисти.
for(const [g,x,y,z,rot,elbow] of [[GP.pistol.R,.0065,-.050,.153,-.18,[.104,-.36,.068]],
 [GP.pistol.L,-.043,-.062,.122,.077,[-.187,-.49,.022]]]){
 g.p.set(x,y,z);g.q.premultiply(new T.Quaternion().setFromAxisAngle(V3(0,1,0),rot));g.e.set(...elbow)
}
// дорожки перезарядки: доля времени и поза; магазин едет вместе с кистью
const RT={
 smg:{n:{h:[[0,'L'],[.10,'mag'],[.16,'mag'],[.25,'out'],[.33,'off'],[.43,'off'],[.545,'under'],[.605,'mag'],[.68,'mag'],[.83,'L'],[1,'L']],take:.16,gone:.31,back:.43,put:.60},
  e:{h:[[0,'L'],[.12,'off'],[.23,'off'],[.375,'under'],[.475,'mag'],[.54,'mag'],[.655,'bolt'],[.69,'bolt'],[.745,'back'],[.775,'back'],[.90,'L'],[1,'L']],take:9,gone:.03,back:.26,put:.47,bolt:[.69,.745]},
  g:[[0,0,0,0,0,0,0],[.10,.010,.043,.009,.41,.09,-.51],[.19,.012,.040,.010,.48,.08,-.60],[.29,-.012,.066,.022,.63,.08,-.72],[.46,.006,.053,.020,.66,.06,-.81],[.55,.008,.046,.015,.61,.08,-.75],[.60,.007,.082,.010,.67,.07,-.76],[.66,.005,.049,.018,.51,.09,-.51],[.80,-.005,-.006,.005,.06,.02,.04],[.90,0,.003,0,-.02,0,0],[1,0,0,0,0,0,0]],
  ge:[[0,0,0,0,0,0,0],[.09,.030,.049,.021,.40,.12,-.52],[.18,.019,.050,.016,.62,.11,-.80],[.31,.009,.047,.012,.61,.06,-.86],[.41,-.002,.048,.014,.69,.08,-.78],[.47,.001,.079,.012,.74,.07,-.77],[.54,.019,.044,.030,.45,.11,-.44],[.66,-.012,.024,.031,.26,-.06,-.10],[.70,-.014,.024,.033,.26,-.06,-.13],[.745,-.019,.013,.065,.34,-.09,-.22],[.80,-.009,.016,.001,.11,-.02,-.06],[.89,-.002,-.006,-.003,-.04,.01,.04],[1,0,0,0,0,0,0]]},
 pistol:{n:{h:[[0,'L'],[.16,'off'],[.38,'off'],[.54,'under'],[.62,'mag'],[.70,'mag'],[.86,'L'],[1,'L']],take:9,gone:.12,back:.38,put:.615},
  e:{h:[[0,'L'],[.13,'off'],[.30,'off'],[.44,'under'],[.51,'mag'],[.57,'mag'],[.69,'bolt'],[.72,'bolt'],[.775,'back'],[.80,'back'],[.91,'L'],[1,'L']],take:9,gone:.08,back:.30,put:.505,bolt:[.72,.775]},
  g:[[0,0,0,0,0,0,0],[.14,.01,.050,.03,.34,.26,-.36],[.54,.01,.055,.03,.34,.24,-.34],[.62,.01,.080,.02,.42,.22,-.30],[.70,.004,.045,.02,.24,.10,-.12],[.86,0,0,0,.02,0,0],[1,0,0,0,0,0,0]]}};
// Короткий поворот для выброса, подхват, досылание и возврат на линию взгляда.
RT.pistol.ge=[[0,0,0,0,0,0,0],[.074,.063,.035,-.026,.19,-.064,1.23],[.126,.075,.045,-.034,.31,-.124,1.49],
 [.216,.044,.037,.002,.37,.3,-.51],[.35,.031,.039,.002,.32,.275,-.53],[.445,.022,.039,.004,.29,.21,-.42],
 [.515,.021,.064,.006,.4,.195,-.38],[.584,.012,.037,.011,.27,.145,-.29],[.674,-.018,.016,.027,.115,.062,.18],
 [.72,-.024,.014,.03,.086,.018,.2],[.775,-.023,.005,.051,.039,.003,.13],[.813,.005,-.009,-.028,-.056,.04,-.05],
 [.906,.004,-.002,-.031,-.025,.045,-.028],[1,0,0,0,0,0,0]];
RT.pistol.g=[[0,0,0,0,0,0,0],[.1,.027,.018,.015,.18,.23,-.45],[.21,.036,.05,.024,.36,.32,-.54],
 [.44,.024,.044,.015,.33,.23,-.51],[.56,.019,.035,.005,.29,.22,-.41],[.62,.014,.077,.007,.461,.21,-.37],
 [.675,.012,.04,-.016,.214,.17,-.215],[.77,.004,-.01,-.018,-.07,.03,-.014],[.9,0,.004,0,.017,0,.01],[1,0,0,0,0,0,0]];
// позы кистей в координатах камеры: полёт, парашют, бег, лазание
const VP={fallL:HP([-.287,-.044,-.327],[.29,.94,-.14],[.18,.28,.94],'open',[-.56,-.40,-.10]),fallR:HP([.307,-.067,-.352],[-.36,.86,-.22],[-.18,.28,.94],'open',[.56,-.40,-.10]),
 chuteL:HP([-.266,-.058,-.337],[.30,.90,-.30],[-.66,.22,.72],'line',[-.40,-.42,-.12]),chuteR:HP([.266,-.058,-.337],[-.30,.90,-.30],[.66,.22,.72],'line',[.40,-.42,-.12]),
 offL:HP([-.32,.34,-.30],[.10,.95,-.30],[-.62,.24,.75],'open',[-.52,-.10,-.02]),offR:HP([.32,.34,-.30],[-.10,.95,-.30],[.62,.24,.75],'open',[.52,-.10,-.02]),
 relL:HP([-.200,-.095,-.40],[.66,.10,-.74],[-.26,.90,.30],'open',[-.44,-.36,-.06]),relR:HP([.215,-.135,-.41],[-.52,.16,-.84],[.24,.92,.30],'open',[.44,-.40,-.06]),
 slideL:HP([-.215,-.190,-.36],[.30,-.20,-.93],[-.30,.94,-.12],'open',[-.44,-.36,.02]),
 bashL:HP([-.075,-.030,-.36],[.90,.16,-.40],[-.20,.55,.82],'fist',[-.34,-.16,-.16]),
 pullL:HP([-.20,-.06,-.34],[.40,.40,-.82],[-.80,.55,-.1],'fist',[-.42,-.34,.0]),pullR:HP([.10,-.18,-.30],[-.72,.10,-.60],[.35,.92,-.2],'fist',[.40,-.34,.0]),
 manL:HP([-.17,-.13,-.42],[.10,.10,-1],[-.12,1,.10],'flat',[-.30,-.50,-.06]),manR:HP([.17,-.13,-.42],[-.10,.10,-1],[.12,1,.10],'flat',[.30,-.50,-.06]),
 lowL:HP([-.22,-.52,-.12],[.1,.1,-1],[-1,.2,0],'relax',[-.32,-.8,.2]),lowR:HP([.24,-.55,-.10],[-.1,.1,-1],[1,.2,0],'relax',[.32,-.8,.2])};
/* --- прицелы --- */
const OPTS={iron:{n:'IRON SIGHTS',t:'IRON',y:.082,z:-.205,f:.80},holo:{n:'HX-2 HOLO',t:'HOLO',y:.0845,z:-.150,f:.80},dot:{n:'R-LINE DOT',t:'DOT',y:.0805,z:-.140,f:.82},ring:{n:'PRISM 2×',t:'2×',y:.088,z:-.157,f:.84,zoom:2,radius:.0155,rear:.070},
 long:{n:'RANGE 6×',t:'6×',y:.083,z:-.1503,f:.72,zoom:6,radius:.0155,rear:.090},
 px:{zoom:2.5,radius:.0148,rear:.0585,n:'PX-25 2.5x',t:'2.5x',y:.086,z:-.170,f:.80}};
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
 const ob=new T.Mesh(new T.CircleGeometry(.0148,32),new T.MeshStandardMaterial({color:0x1a2c46,envMap:ENV,roughness:.05,metalness:.8}));ob.position.set(0,.086,-.054);ob.rotation.y=Math.PI;opt.px.add(ob);
 OPTS.px.lens=e;mountScopeMesh('long');mountScopeMesh('ring');
 for(const key of ['px','long','ring'])coatScope(OPTS[key]);
}
function setOptic(k){P.opt=k;const o=OPTS[k];GUNS.smg.ads=[0,-o.y,o.z];GUNS.smg.sight=o.y;for(const n in VMD.opt)VMD.opt[n].visible=n===k}
/* --- сборка --- */
let LEG=null;
function buildVM(){const g=(...n)=>{const x=new T.Group();for(const k of n){const o=G3[k].clone();o.position.set(0,0,0);x.add(o);x[k]=o}return x};
 VMD.smg=g('smg','smg_mag');VMD.pistol=g('pistol_frame','pistol_slide','pistol_mag','pistol_hammer','pistol_trigger');VMD.knife=g('knife');for(const k of['pistol_hammer','pistol_trigger'])VMD.pistol[k].position.copy(G3[k].position);rig.add(gunG);for(const k of['smg','pistol','knife'])gunG.add(VMD[k]);buildSights();fitPistolSight(VMD.pistol.pistol_slide);buildPrimaryModels();finishKnife();
 rig.add(G3.arms);for(const s of'RL'){const q=n=>G3.arms.getObjectByName(n+s),A=ARM[s]={grp:q('arm'),hand:q('hand'),fore:q('fore'),f:[],p:V3(0,-.6,0),q:new T.Quaternion(),c:FC.relax.slice(),e:V3(0,-.8,.2),fp:V3(),fq:new T.Quaternion(),fc:FC.relax.slice(),fe:V3(),k:1,key:'',bt:.16};A.qh=A.hand.quaternion.clone();A.qf=A.fore.quaternion.clone();for(const n of['thumb','index','middle','ring','pinky'])for(let i=1;i<=3;i++){const b=q(n+i);A.f.push({b,q:b.quaternion.clone()})}}
 buildOperatorDetails();
 // Чехол имеет закруглённые кромки и повторяет изгиб пластины.
 {
  const outline=[[-.086,-.142],[.086,-.142],[.122,-.099],[.122,.083],[.074,.142],[-.074,.142],[-.122,.083],[-.122,-.099]];
  const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
  const raw=new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.010,bevelThickness:.009,bevelSegments:5});
  // Разбиваем плоские грани перед изгибом, чтобы линия шва не ломалась на диагонали.
  let points=raw.attributes.position.array;
  for(let step=0;step<2;step++){
   const dst=new Float32Array(points.length*4);
   for(let i=0;i<points.length;i+=9){
    const a=V3().fromArray(points,i),b=V3().fromArray(points,i+3),c=V3().fromArray(points,i+6);
    const ab=a.clone().lerp(b,.5),ac=a.clone().lerp(c,.5),bc=b.clone().lerp(c,.5);
    [a,ab,ac,ab,b,bc,ac,bc,c,ab,bc,ac].forEach((pt,n)=>pt.toArray(dst,i*4+n*3))
   }
   points=dst
  }
  raw.dispose();
  const ge=new T.BufferGeometry(),attrs=new T.BufferAttribute(points,3),uv=new T.BufferAttribute(new Float32Array(attrs.count*2),2);
  for(let i=0;i<attrs.count;i++){
   const x=attrs.getX(i),y=attrs.getY(i);
   attrs.setZ(i,attrs.getZ(i)-x*x*1.18-.011);
   uv.setXY(i,x/.264+.5,.5-y/.304)
  }
  ge.setAttribute('position',attrs);ge.setAttribute('uv',uv);ge.computeVertexNormals();
  const liner=plateLiner();liner.color.setRGB(1.88,1.14,.77);liner.bumpScale=.0024;
  liner.emissiveMap=liner.map;liner.emissive.setRGB(.29,.13,.096);
  const plate=VMD.plate=new T.Mesh(ge,liner);rig.add(plate)
 }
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
// Положение запястья и всех фаланг относительно конкретного цевья.
const LEFT_GRIPS={
 awp:HQ([-0.0668,-0.0232,-0.1797],[0.98,0.0251,-0.1972,-0.0135],[-24.5,4.5,-30.9,-23.7,-77.7,-33.7,-41.6,-80.2,-23.8,-62.6,-72.3,-15.2,-65.8,-73.5,-19.3,-2.8,-1.4],[-.277,-.39,.042]),
 kar98:HQ([-0.0674,-0.021,-0.2157],[0.9738,-0.0238,-0.226,-0.0035],[-42.6,4.4,-20.4,-26.1,-61.6,-31.9,-47.4,-66.1,-30.6,-59.8,-65.1,-33.1,-71.8,-60.4,-28.8,-4.1,-2.1],[-.277,-.39,.042]),
 karst:HQ([-0.0695,-0.014,-0.172],[0.9803,-0.0039,-0.1959,-0.0252],[-23.9,-6.2,-17.6,-31.2,-62.5,-35.8,-46.8,-61.9,-32.3,-57.8,-66.1,-34.6,-66,-67.3,-33.5,-0.9,-1.2],[-.268,-.38,.01]),
 mp5:HQ([-0.0603,-0.0337,-0.1594],[0.9885,0.0602,-0.1386,-0.0029],[-17.1,-12.9,-32.9,-44.5,-64.2,-26.4,-60.9,-57.2,-35.3,-64.6,-57.4,-33.5,-66.2,-58.2,-19.1,-12.7,-11.3],[-.268,-.38,.01]),
 m4:HQ([-0.0693,-0.0259,-0.1784],[0.9649,0.0395,-0.254,-0.0544],[-26.4,-2.8,-22.6,-24.3,-54.1,-30.3,-38.3,-58.3,-34.2,-48.3,-56.5,-30.8,-60.2,-56.4,-29.1,1,2.2],[-.268,-.38,.01]),
};
const VM_HIP={awp:[.098,-.132,-.424,.075,.145,-.074],kar98:[.096,-.124,-.418,.079,.134,-.064],karst:[.077,-.099,-.303,.060,.137,-.078],mp5:[.070,-.102,-.279,.064,.113,-.042],m4:[.085,-.107,-.328,.049,.137,-.051],pistol:[.071,-.084,-.439,.031,.093,-.054],knife:[-.105,-.067,-.334,.745,-.69,-1.645]};
const VM_PISTOL_ADS=[0,-.0262,-.594];
function updView(dt){const w=W_,g=GUNS[w.cur],md=P.mode,drop=md==='drop',air=md==='fall'||md==='chute'||drop&&P.dropT<.5,sp=Math.hypot(P.v.x,P.v.z),t=G.t,isS=w.cur==='smg',A=sm(P.ads);
 P.trauma=Math.max(0,P.trauma-dt*1.5);const tr=P.trauma*P.trauma;const ns=dt>.012?2:1;for(let i=0;i<ns;i++){const h=dt/ns;spStep(spr,h,330,25);spStep(csp,h,105,10.5);camRv.addScaledVector(camR,-260*h).multiplyScalar(Math.exp(-17*h));camR.addScaledVector(camRv,h)}
 // шаги
 const mv=P.ground&&P.slide<=0&&!air?clamp(sp/5,0,1.4):0;bobA=damp(bobA,mv*(1-A*.8),9,dt);const ph=P.gp,s1=Math.sin(ph),c2=Math.cos(ph*2),run=P.run,tac=P.tacK;
 cam.position.copy(P.p);cam.position.y+=P.eye-P.step+csp.p.y-c2*lerp(.009,.030,run)*bobA;const rx=right(),fx=fwd();cam.position.addScaledVector(rx,s1*lerp(.008,.018,run)*bobA+csp.p.x).addScaledVector(fx,csp.p.z);
 const lowPose=P.proneK||0,crawl=lowPose*clamp(sp/1.32,0,1)*(1-A*.81),cp=P.crawlPhase||0;
 if(crawl){cam.position.addScaledVector(rx,Math.sin(cp)*.012*crawl);cam.position.y+=Math.sin(2*cp)*.006*crawl}
 const fallR=md==='fall'?.045:md==='chute'?.03:0;P.sway=(P.sway||0)+dt;
 cam.rotation.set(P.pitch+camR.x*.012+csp.r.x+(Math.sin(t*31)+Math.sin(t*47))*.015*tr+c2*.0034*run*bobA+(md==='chute'?Math.sin(P.sway*1.7)*.014:0),P.yaw+csp.r.y+(Math.sin(t*37)+Math.sin(t*53))*.013*tr+s1*.0016*run*bobA,P.roll+camR.z*.010+Math.sin(cp)*.012*crawl+csp.r.z+s1*lerp(.0016,.0062,run)*bobA+Math.sin(P.sway*(md==='fall'?1.3:1.1))*fallR);cam.updateMatrixWorld();
 const bf=vfovOf(SET.fov),o=isS?OPTS[P.opt]:null,adf=isS?bf*o.f:w.cur==='pistol'?2*Math.atan(Math.tan(bf*D2/2)/1.19)/D2:bf*.86;P.fk=damp(P.fk||0,(run*7+tac*8+(P.slide>0?6.6+10.8*sm(P.slide/(P.slideT||.88)*1.5-.5):0)+(HK.st===3?12:0)+(md==='fall'?14:md==='chute'?Math.max(0,1-P.chT*1.6)*22:drop?8:md==='mantle'?3:0))*(1-A),md==='fall'?3:P.slide>0?13:7,dt);cam.fov=lerp(bf+P.fk,adf,A);cam.updateProjectionMatrix();vcam.fov=lerp(54+P.fk*.35,isS&&o.zoom?36:38,A);vcam.updateProjectionMatrix();
 vcam.quaternion.copy(cam.quaternion);vcam.updateMatrixWorld();rig.quaternion.copy(cam.quaternion);vsun.target.position.set(0,0,-.3).applyQuaternion(cam.quaternion);vsun.position.copy(vsun.target.position).addScaledVector(SUN,2);
 // инерция от поворота
 const wX=clamp((G.lx??P.yaw)-P.yaw,-.12,.12)/Math.max(dt,.004),wY=clamp((G.ly??P.pitch)-P.pitch,-.12,.12)/Math.max(dt,.004);G.lx=P.yaw;G.ly=P.pitch;swx=damp(swx,clamp(wX,-7,7),8,dt);swy=damp(swy,clamp(wY,-7,7),8,dt);
 const hands=w.rel<=0&&w.sw>.6&&!w.next&&P.plate<=0&&w.gren<=0&&w.knife<=0&&!(w.bash>0)&&!HK.st;
 poseS=damp(poseS,run>.45&&hands&&P.slide<=0&&w.fireT>.2&&(P.ground||P.air<.45)?1:0,run>.45?9:15,dt);poseT=damp(poseT,tac>.4&&hands&&P.slide<=0?1:0,9,dt);
 const h=isS?VM_HIP[primaryLook]:VM_HIP[w.cur]||g.hip,ad=w.cur==='pistol'?VM_PISTOL_ADS:g.ads||[0,0,0],pos=[0,1,2].map(i=>lerp(h[i],ad[i],A)),rot=[3,4,5].map(i=>h[i]*(1-A));const add=(p,k)=>{for(let i=0;i<3;i++){pos[i]+=p[i]*k;rot[i]+=p[i+3]*k}},to=(p,k)=>{for(let i=0;i<3;i++){pos[i]=lerp(pos[i],p[i],k);rot[i]=lerp(rot[i],p[i+3],k)}};
 const kn=w.cur==='knife';
 to(isS?[.092,-.150,-.250,.92,.34,.22]:kn?[.034,-.163,-.308,.59,-.85,-1.14]:[.082,-.145,-.270,.78,.30,.16],sm(poseS));to(isS?[.145,-.16,-.224,1.08,.27,-.07]:kn?[.103,-.204,-.273,.23,-.93,-.83]:[.140,-.150,-.285,1.02,.14,-.06],sm(poseT)*sm(poseS));
 if(drop)to([.012,-.128,-.394,.10,.02,.0],1);
 if(kn){
  // В движении рука проходит поперёк груди. На максимальной скорости нож уходит за край экрана.
  const k=sm(poseS)*bobA,a=Math.cos(ph-.26);
  add([-.044*a,.074*a,-.041*a,.21*a,-.15*s1,-.20*a],k);
  add([.008,.004,.002,.015,.013,-.015],Math.sin(2*t)*(1-poseS));
  const pick=sm(1-w.sw)*sm(w.sw*3);add([-.105,.10,.028,.38,-.23,-.54],pick)
 }
 {const k=poseS*bobA,sg=lerp(1.07,1.52,poseT);pos[0]+=Math.sin(ph-.20)*.030*k*sg;pos[1]+=(-c2*.016-Math.cos(ph)*.018*poseT)*k*sg;pos[2]+=Math.cos(ph)*.024*k*sg;rot[0]+=(c2*.06+Math.cos(ph)*.16*poseT)*k;rot[1]+=Math.sin(ph-.25)*.121*k;rot[2]+=Math.sin(ph-.33)*.147*k*sg}
 if(P.slide>0)add(isS?[.045,-.012,.02,.10,.10,-.30]:[.055,-.004,.01,.12,.16,-.26],1-A);else if(P.air>.15&&!drop)add([-.006,.016,.012,.05,.02,.06],(1-A)*clamp(P.air*4,0,1));
 const ds=sm(1-w.sw);add([.03,-.27,.07,-.85,.28,.35],ds);lowK=damp(lowK,md==='mantle'?1:P.plate>0?.95:w.gren>0?.55:0,md==='mantle'?16:12,dt);add([.05,-.30,.08,-.55,.30,.45],lowK);add([.030,-.030,.020,.10,-.12,-.24],sm(HK.k)*(1-A));
 const wb=bobA*(1-poseS)*(1-A*.88),idl=1-A*.86;pos[0]+=s1*.0072*wb+Math.sin(t*1.1)*.0014*idl-swx*.0050*(1-A*.72);pos[1]+=-c2*.0052*wb+Math.sin(t*1.7)*.0018*idl-clamp(P.v.y,-9,7)*.0026*(1-A*.8)*(drop?.3:1)+swy*.0040*(1-A*.7);rot[2]+=s1*.018*wb-swx*.016*(1-A*.55);rot[1]+=-swx*.022*(1-A*.82)+s1*.010*wb;rot[0]+=swy*.020*(1-A*.82)+c2*.007*wb;
 pos[2]+=csp.p.y*.30;rot[0]+=csp.r.x*-1.1*(1-A);pos[1]+=csp.p.y*.35;
 // При опоре на локти приклад поднимается, при ползании плечи работают поочерёдно.
 if(lowPose){
  const reach=Math.sin(cp),sink=Math.cos(cp*2),m=lowPose*(1-A);
  add([-.018,.014,-.021,.028,-.018,.058],m);
  add([.025*reach,.011*sink,-.02*reach,.038*sink,.062*reach,-.076*reach],crawl*(1-A));
  add([.017,-.035,.016,-.07,.08,-.19],Math.sin(Math.PI*lowPose)*(1-A))
 }
 // У пистолета спуск, откат и возврат имеют разный темп. Вращение идёт вокруг запястья.
 const pistol=w.cur==='pistol',shotT=w.fireT;
 const piston=pistol&&shotT<.21&&!w.next&&w.sw>.9&&w.rel<.042;
 if(piston){
  const k=key([[0,0,0,0,0],[.014,.097,.006,.019,-.016],[.034,.153,.013,.031,-.024],
   [.057,.117,.011,.025,-.017],[.093,.047,.005,.010,.002],[.132,-.019,-.003,-.003,.005],[.18,.006,.001,.001,.001],[.21,0,0,0,0]],shotT);
  const a=1-.28*A;
  add([.018*k[3],k[1]+.101*k[0],k[2],k[0],k[3]*.24,k[3]],a)
 }
 // перезарядка
 let boltHand=null,hL=null,R_=null,q=w.rel;const D=VMD[w.cur],mag=isS?D.smg_mag:w.cur==='pistol'?D.pistol_mag:null;let bp=0;if(mag){mag.visible=true;mag.position.set(0,0,0);mag.quaternion.identity()}
 if(q>0&&isS&&primaryLook==='kar98'){
  // Встроенный магазин остаётся в ложе. Левая ладонь поддерживает винтовку.
  hL=GP.smg.L;
  add(key([[0,0,0,0,0,0,0],[.175,-.017,.041,-.042,.32,.074,.45],
   [.42,-.025,.071,-.033,.38,.053,.61],[.72,-.023,.068,-.034,.37,.06,.62],
   [.84,-.02,.039,-.02,.22,.057,.4],[1,0,0,0,0,0,0]],q),1)
 }else if(q>0){R_=RT[w.cur];const e=w.empty?R_.e:R_.n;add(key(w.empty?R_.ge:R_.g,q),1);hL=track(e.h,GP[w.cur],q);const mg_=GP[w.cur].mag;if(q>=e.gone&&q<e.back)mag.visible=false;else if(q>=e.take&&q<e.gone||q>=e.back&&q<e.put){hM.compose(mg_.p,mg_.q,_x.set(1,1,1)).invert();relM.compose(hL.p,hL.q,_x.set(1,1,1)).multiply(hM);relM.decompose(mag.position,mag.quaternion,_x)}if(e.bolt)bp=q<e.bolt[0]?0:sm((q-e.bolt[0])/(e.bolt[1]-e.bolt[0]))*(q>.782?Math.max(0,1-(q-.782)*30):1)}
 // Короткие усилия при смене магазина. Время в секундах от события, без покадровой случайности.
 if(q>0){
  const total=w.empty?g.relE:g.rel, clip=w.empty?RT[w.cur].e:RT[w.cur].n;
  const knock=(when,speed=1)=>{
   const elapsed=(q-when)*total*speed;
   if(elapsed<=0||elapsed>.23)return 0;
   return Math.sin(elapsed*56)*Math.exp(-elapsed*19)*(1-sm((elapsed-.15)/.08))
  };
  const pull=knock(Math.min(clip.take,clip.gone),1.08),lock=knock(clip.put),
    close=knock(g.id==='kar98'?.878:g.sniper?.87:clip.bolt?clip.bolt[1]+.03:.71,1.14),
    settle=knock(w.empty?.89:.815,.84);
  const m=pistol?1.06:g.sniper?.80:.94;
  add([.004*pull-.002*lock,.004*pull+.008*lock-.003*close,.005*pull-.009*close,
       -.021*pull+.031*lock-.024*close+.012*settle,
       .011*pull-.009*lock+.006*close,-.034*pull+.022*lock-.015*settle],m)
 }
 // Своя масса и направление движения основного оружия. Руки и магазин остаются в системе координат оружия.
 if(isS){
  const model=primaryModels[primaryLook],mp=primaryLook==='mp5',rifle=primaryLook==='m4';
  model.bolt.position.z=bp*(mp?.052:rifle?.045:.055);
  if(g.sniper){
   // Подъём рукоятки, ход затвора и досылание связаны с темпом стрельбы.
   const feeding=primaryLook==='kar98'&&q>0;
   const phase=feeding?(q<.28?1.5*q:q<.70?.42:.42+(q-.70)*1.94):q>0&&w.empty?clamp((q-.53)/.47,0,1):w.bolt&&q<=0?Math.min(1,w.fireT*g.rpm/60):1;
   const envelope=(start,a,b,end)=>sm((phase-start)/(a-start))*(1-sm((phase-b)/(end-b)));
   const reach=envelope(.075,.165,.81,.97),lift=envelope(.17,.285,.70,.82),slide=envelope(.28,.4,.54,.70);
   model.bolt.rotation.z=.80*lift;model.bolt.position.z=.080*slide;
   if(reach>0&&w.sw>.85&&!w.next){
    const dx=primaryLook==='awp'?.064:.057,dy=primaryLook==='awp'?-.036:-.030,a=lift*.8;
    const wrist=HP([dx*Math.cos(a)-dy*Math.sin(a)+.043,.018+dx*Math.sin(a)+dy*Math.cos(a)-.035,.131+.08*slide],[-.81,.56,-.42],[.59,.73,.07],'hook',[.34,-.35,.14]);
    boltHand={p:GP.smg.R.p.clone().lerp(wrist.p,reach),q:GP.smg.R.q.clone().slerp(wrist.q,reach),c:GP.smg.R.c.map((x,i)=>lerp(x,wrist.c[i],reach)),e:GP.smg.R.e.clone().lerp(wrist.e,reach)};
    add([-.012,-.025,.012,.057,-.038,.12],reach);
    if(q)hL=GP.smg.L;
    if(feeding){
     const load=sm((q-.255)/.095)*(1-sm((q-.605)/.102)),wave=Math.sin((q-.34)*Math.PI*29);
     const palm=HP([.091+.008*wave,.062+.018*wave,.031],[-.73,-.61,-.41],[.44,.35,-.88],'hook',[.285,-.28,.053]);
     boltHand=mixP(boltHand,palm,load)
    }
   }
  }
  if(q>0){
   const r=sm(q/.14)*(1-sm((q-.50)/.22));
   if(mp)add([-.007,.010,-.022,-.09,.042,.18],r);
   if(rifle)add([.008,.001,.012,.022,.011,-.056],r);
   if(!g.sniper&&w.empty&&q>.54&&q<.90){
    const f=sm((q-.54)/.115)*(1-sm((q-.775)/.125));
    const gpBolt=GP.smg.bolt.p,goal=rifle?[-.045,.024,.100]:mp?[-.065,.013,-.132]:[-.065,.012,-.087];
    hL=nud(hL,(goal[0]-gpBolt.x)*f,(goal[1]-gpBolt.y)*f,(goal[2]-gpBolt.z)*f)
   }
  }
  if(w.sw<1&&!w.next){
   const k=sm(w.sw)*Math.sin(Math.PI*w.sw);
   add([.025,.033,-.022,.24,.075,-.38],k)
  }
  if(w.fireT>=0&&w.fireT<.11&&!q&&w.sw>.9){
   const t0=w.fireT/.11,j=Math.sin(t0*5.1)*Math.exp(-2.4*t0)*(rifle?1.40:mp?.84:1);
   add([0,.001,.009,.015,.002,-.019],j*(1-.63*A))
  }
 }
 // удар: короткий замах, резкий выброс, остановка в цели и тяжёлый возврат
 if(w.knife>0){const k=1-w.knife/MEL,a=Math.pow(clamp(k/.19,0,1),.7),b=Math.pow(clamp((k-.19)/.075,0,1),.55),o_=sm((k-(w.mhit?.40:.46))/(w.mhit?.60:.54)),W1=a*(1-b)*(1-o_),W2=b*(1-o_);const wind=kn?[.17,.021,.018,.33,-.35,-.39]:isS?[.05,-.03,.10,-.35,-.40,-.30]:[.05,.13,.09,1.15,-.35,-.45],hit=kn?[.028,.06,-.28,-.40,1.16,.28]:isS?[-.155,.085,-.200,1.95,.55,.55]:[-.165,.035,-.215,-.62,.95,1.05];add(wind,W1);add(hit,W2);G.elb=Math.max(W2,W1*.6)}else G.elb=0;
 // дверь с плеча: оружие уходит к груди, предплечье бьёт вперёд
 if(w.bash>0){const k=1-w.bash/.42,s=sm(k/.16)*(1-sm((k-.42)/.58));add([.055,-.055,.07,.35,.25,.30],s*(1-A))}
 // На первом этапе падения руки раскрыты. Затем герой ненадолго поднимает пистолет.
 // Состояние оружия и доступность стрельбы не меняются.
 const diving=md==='fall'&&w.cur==='pistol'&&!P.pull&&P.alt>61&&P.alt<174;
 if(diving){
  const reach=sm((174-P.alt)/24)*sm((P.alt-61)/18);
  to([.029+.013*Math.sin(t*4.6),-.124-.224*(1-reach)+.009*Math.cos(t*6.1),-.416,.109-.42*(1-reach),.12,-.26+.055*Math.sin(t*4.)],1)
 }
 gunG.position.set(pos[0]+spr.p.x*.35,pos[1]+spr.p.y*.35,pos[2]+spr.p.z*.42);gunG.rotation.set(rot[0]+spr.r.x*.30,rot[1]+spr.r.y*.3,rot[2]+spr.r.z*.35);gunG.updateMatrix();
 gunG.visible=diving||!air&&!(P.plate>.11);for(const k of['smg','pistol','knife'])VMD[k].visible=k===w.cur;const sl=VMD.pistol.pistol_slide;
 const travel=pistol&&w.ammo.pistol===0&&shotT>.012?1:pistol&&shotT<.081?sm((shotT+.004)/.016)*(1-sm((shotT-.026)/.055)):0;
 const lock=pistol&&w.empty&&q>0&&q<.78?sm((shotT+.005)/.018)*(1-sm((q-.771)/.029)):0;
 sl.position.set(0,0,pistol?Math.max(travel,lock,bp)*.032:0);
 VMD.pistol.pistol_hammer.rotation.x=pistol?-.6*Math.max(travel,lock,bp):0;
 const fl=w.fl>0&&!!g.mag;if(fl&&!w.fd){w.fd=1;muzzleFlash(A);w.fli=rand(.6,1.15);vflash.position.set(0,.02,isS?-.44:-.14).applyMatrix4(gunG.matrix).applyQuaternion(cam.quaternion)}if(!fl)w.fd=0;vflash.intensity=fl?.8*w.fli*Math.min(1,w.fl/.03):0;
 G.flashHold=Math.max(0,(G.flashHold||0)-dt);if(!G.flashHold)flash.intensity=fl?flash.intensity*Math.exp(-30*dt):0;
 // руки
 VMD.plate.visible=VMD.frag.visible=false;if(HK.k<=.02||air||md==='mantle')VMD.hook.visible=false;const gp=GP[w.cur],jit=k=>rand(-k,k);
 const PF_=FC.relax.map((x,i)=>i<3||i>14?x:x*.95),pump=s=>{const a=Math.sin(ph+(s==='L'?0:Math.PI)),b=Math.cos(ph+(s==='L'?0:Math.PI)),m=s==='L'?-1:1,am=clamp(bobA,0,1.3),u=Math.max(0,a);return m<0?{p:V3(-.225+.085*u*am,-.325+.150*a*am,-.29-.13*a*am+.03*b),q:qFD([.45+.30*u,.34+.40*a,-.80],[-.80,.42,.20+.2*a]),c:PF_,e:V3(-.36,-.54-.06*a,.06+.18*a)}:{p:V3(.250-.070*u*am,-.330+.150*a*am,-.29-.12*a*am+.03*b),q:qFD([-.52-.22*u,.10+.26*a,-.82],[.42,.88,.10+.12*a]),c:FC.fist,e:V3(.38,-.52-.06*a,.08+.18*a)}};
 if(air){if(drop){const y=P.dropT;setArm('L','rel',nud(VP.relL,-y*.02,Math.sin(y*9)*.012-y*.05,y*.03),dt,.17);setArm('R','rel',nud(VP.relR,y*.02,-Math.sin(y*8)*.012-y*.07,y*.03),dt,.20)}else if(md==='chute'&&P.chT<.36){setArm('L','off',nud(VP.offL,0,-csp.p.y*.4,0),dt,.13);setArm('R','off',nud(VP.offR,0,-csp.p.y*.4,0),dt,.11)}else if(diving){
 setArm('L','tuck',nud(VP.lowL,-.04,-.035,0),dt,.23);
 setArm('R','divegun',inGun(GP.pistol.R),dt,.17)
 }else if(md==='fall'){const n=.0015,sw=Math.sin(t*2.3)*.058;const pk=P.pull||0;setArm('L','fall',nud(VP.fallL,jit(n),sw+jit(n),jit(n)),dt,.3);if(pk>0)setArm('R','pull',VP.pullR,dt,.12);else setArm('R','fall',nud(VP.fallR,jit(n),-sw+jit(n),jit(n)),dt,.3)}else{const a=(K.KeyA?1:0),d=(K.KeyD?1:0),b=Math.sin(P.sway*1.7)*.022;P.cl=damp(P.cl||0,a,6,dt);P.cr_=damp(P.cr_||0,d,6,dt);setArm('L','chute',nud(VP.chuteL,csp.p.x*-.3+P.cr_*-.03,b-P.cl*.13+P.cr_*.075-csp.p.y*.45,P.cl*.06),dt,.20);setArm('R','chute',nud(VP.chuteR,csp.p.x*-.3+P.cl*.03,.022-b-P.cr_*.13+P.cl*.075-csp.p.y*.45,P.cr_*.06),dt,.23)}}
 else{
  // правая
  if(P.plate>0){insertArmorPlate(P.plate,dt,ph,bobA)}
  else if(md==='mantle'&&P.mant?.pane){
   // Сначала закрываем лицо правым предплечьем, левой опираемся на раму.
   const k=P.mant.t,u=sm(k/.30),go=sm((k-.30)/.43),drop=sm((k-.67)/.33);
   const left=HP([-.137-.083*go,-.175-.035*u-.188*drop,-.397+.206*go],
     [.24,-.24+.20*u,-1],[-.15,1,.04],'flat',[-.37,-.48,.07]);
   const right=HP([.195-.085*u+.17*go,-.19+.24*u-.29*go-.19*drop,-.294+.065*go],
     [-.78,.64-.68*go,-.37],[.02,.7,.68],'relax',[.39,-.26-.13*go,.05]);
   setArm('L','sill',left,dt,.116);setArm('R','guard',right,dt,.13)
  }
  else if(md==='mantle'){const k=clamp(P.mant?.t||0,0,1),y=sm(k)*-.30;setArm('L','man',nud(VP.manL,0,y+.05,y*-.3),dt,.10);setArm('R','man',nud(VP.manR,0,y+.02,y*-.3),dt,.10)}
  else{const elb=o=>{if(G.elb>0){const q=V3(1,0,0).applyQuaternion(o.q);o.e=(o.e||V3(0,-.6,.1)).clone().lerp(o.p.clone().addScaledVector(q,-.40),Math.min(1,G.elb*1.4))}return o};setArm('R',w.cur,elb(inGun(boltHand||gp.R)),dt,.10);const pk=poseS>.4&&poseT>.4||kn&&poseS>.3;
   if(HK.k>.02&&hookHands(dt));else if(w.gren>0){const k=1-w.gren/.75,th=k>.46;const o_=th?{p:V3(lerp(-.09,.02,sm((k-.46)/.18)),lerp(.06,-.42,sm((k-.52)/.42)),lerp(-.22,-.50,sm((k-.46)/.14))),q:qFD([.25,lerp(.95,-.5,sm((k-.46)/.22)),lerp(-.1,-.9,sm((k-.46)/.16))],[-.35,.25,.9]),c:FC.open,e:V3(-.34,-.40,.10)}:{p:V3(-.13,lerp(-.36,.05,sm(k/.32)),lerp(-.30,-.24,sm((k-.2)/.2))),q:qFD([.35,.90,-.15],[-.80,.20,.58]),c:FC.mag,e:V3(-.36,-.46,.06)};setArm('L',th?'thr':'fr',o_,dt,.07);VMD.frag.visible=!th;VMD.frag.position.set(.088,-.030,.0).applyQuaternion(ARM.L.q).add(ARM.L.p)}
   else if(w.bash>0&&!(A>.3)){const k=1-w.bash/.42,s=sm(k/.14)*(1-sm((k-.45)/.55));setArm('L','bash',nud(VP.bashL,0,-.10*(1-s),.10*(1-s)-.06*s),dt,.06)}
   else if(q>0)setArm('L','rel',inGun(hL),dt,.085);
   else if(P.slide>0&&!isS&&A<.2&&w.fireT>.25)setArm('L','slide',nud(VP.slideL,Math.sin(t*31)*.004,Math.sin(t*41)*.005,0),dt,.13);
   else if(pk)setArm('L','pump',pump('L'),dt,.16);
   else if(kn){
    const dip=sm(1-w.sw)+G.elb;
    setArm('L','kn',{p:V3(-.023-s1*.007-.085*dip,-.185-c2*.004-.16*dip+Math.sin(t*2+.3)*.004,-.147-.04*dip),q:qFD([.71,.77,-.13],[-.22,.17,.97]),c:FC.open,e:V3(-.29,-.46,.05)},dt,.18)
   }
   else if(w.sw<.5||w.next)setArm('L','low',VP.lowL,dt,.14);
   else {
    const hold=inGun(gp.L);
    if(isS){
     hold.e=V3(-.268,-.38,.01).lerp(V3(-.402,-.16,-.142),A);
    }
    setArm('L','hold',elb(hold),dt,.18)
   }}}
 // При выстреле палец поджимается раньше возврата затвора.
 const pull=!kn&&w.fireT<.105&&w.rel<=0&&w.sw>.9?1-sm(w.fireT/.105):0;
 VMD.pistol.pistol_trigger.rotation.x=pull*.23;
 if(pull>0&&ARM.R.key===w.cur){
  ARM.R.f[4].b.quaternion.multiply(_qx.setFromAxisAngle(_ax,-.19*pull));
  ARM.R.f[5].b.quaternion.multiply(_qx.setFromAxisAngle(_ax,-.075*pull))
 }
 // нога в подкате
 const lk=G.legK=damp(G.legK||0,P.slide>0?1:0,P.slide>0?16:11,dt);LEG.mesh.visible=lk>.03;if(LEG.mesh.visible)slideLeg(lk,dt);
 // прицел с увеличением
 scopeOn=!!(o?.zoom&&A>.05&&gunG.visible);
 if(o?.lens)o.lens.material.uniforms.outdoor.value=P.amb??1;
 if(o?.lens)o.lens.material.uniforms.k.value=sm((A-.35)/.5)*(boltHand?1-sm(primaryModels[primaryLook].bolt.rotation.z/.80):1);
 if(scopeOn){
  const dist=Math.abs(o.z+o.rear),fr=o.radius/dist/Math.tan(vcam.fov*D2/2);
  scam.fov=2*Math.atan(fr*Math.tan(bf*D2/2)/o.zoom)/D2;
  scam.position.copy(cam.position);scam.quaternion.copy(cam.quaternion);scam.updateProjectionMatrix();scam.updateMatrixWorld()
 }
 // общий свет для рук: небо, тень, помещение
 G.lt=(G.lt||0)-dt;if(G.lt<=0){G.lt=.12;const e=cam.position;P.tAmb=air?1:sky(e);P.tLit=sunlit(V3(e.x,e.y-.12,e.z))?1:0}P.amb=damp(P.amb,P.tAmb,5,dt);P.lit=damp(P.lit,P.tLit,11,dt);P.inn=damp(P.inn,P.tAmb<.45?1:0,3,dt);vsun.intensity=SUN_I*P.lit;const ai=lerp(.16,.95,P.amb);for(const m of VMM)m.envMapIntensity=ai*(m.userData.weaponMetal?.74:1);M.arm_glove.emissiveIntensity=lerp(.036,.33,P.inn);R.toneMappingExposure=lerp(.975,1.83,P.inn);if(rvInG){rvInG.gain.setTargetAtTime(P.inn*1.1,AC.currentTime,.1);rvOutG.gain.setTargetAtTime(.55*(1-P.inn*.8),AC.currentTime,.1)}}
const VMM=[];

// Траектория из записи 49,40–50,45 с. Отсчёт от начала цикла до следующего
// захвата. Пластина входит справа, на ходу поворачивается и уходит вниз к груди.
const armorPath=[
 [0,    .385,-.425,-.30,  .10,-.48,-1.20],
 [.156, .335,-.304,-.275, .05,-.47,-1.17],
 [.223, .251,-.220,-.252,-.06,-.42,-1.11],
 [.275, .180,-.157,-.241,-.12,-.38,-1.04],
 [.335, .119,-.110,-.234,-.13,-.33,-.96],
 [.387, .114,-.117,-.230,-.11,-.28,-.92],
 [.476, .111,-.147,-.226,-.07,-.16,-.78],
 [.530, .099,-.150,-.223,-.03,-.07,-.71],
 [.576, .081,-.148,-.214, .04, .04,-.588],
 [.625, .047,-.154,-.203, .01, .13,-.382],
 [.671, .027,-.200,-.183,-.22, .14,-.145],
 [.709, .021,-.235,-.177,-.36, .10,-.055],
 [.755, .008,-.320,-.155,-.48, .04, .024],
 [.807, .004,-.405,-.150,-.56, .01, .045],
 [1,    .015,-.475,-.144,-.58, .00, .046]
];
function armorSample(t){
 // Непрерывная скорость кисти. При смене направления касательная равна нулю.
 const a=armorPath;
 let i=0;while(i<a.length-2&&a[i+1][0]<t)i++;
 const start=a[i],end=a[i+1],span=end[0]-start[0],u=clamp((t-start[0])/span,0,1);
 function slope(k,j){
  if(!k||k===a.length-1)return 0;
  const v=(a[k][j]-a[k-1][j])/(a[k][0]-a[k-1][0]),w=(a[k+1][j]-a[k][j])/(a[k+1][0]-a[k][0]);
  return v*w>0?2*v*w/(v+w):0
 }
 return start.slice(1).map((x,j)=>lerp(x,end[j+1],sm(u))+span*u*(1-u)*((1-u)*slope(i,j+1)-u*slope(i+1,j+1)))
}
function insertArmorPlate(k,dt,phase,movement){
 const pl=VMD.plate,v=armorSample(k),w=sm((k-.46)/.23),release=sm((k-.717)/.14);
 const carry=Math.sin(phase)*movement*(1-w),half=Math.cos(phase*2)*movement*(1-w);
 if(k<.11&&pl.userData.again)gunG.visible=false;
 if(k>.11)pl.userData.again=!!P.plQ&&P.plates>0&&P.ar<150;
 pl.visible=k>.07&&k<.84;
 pl.position.set(v[0]+.004*carry,v[1]+.003*half,v[2]-.002*carry);
 pl.rotation.set(v[3],v[4]+.008*carry,v[5]+.010*carry);
 // Ладонь за верхней гранью, большой палец прижимает ткань к пластине
 // со стороны надписи. До отпускания кисть ведёт пластину как единое целое.
 const hand=V3(.104-.006*w,.172+.002*w,.011);
 hand.applyQuaternion(pl.quaternion).add(pl.position);
 const q=pl.quaternion.clone().multiply(qFD([-.827,-.06,-.559],[-.03,.97,.04]));
 const fingers=[-18,-5,-4,-15,-57,-20,-21,-55,-20,-32,-46,-25,-35,-45,-20,-20,33];
 const push={p:hand,q,c:fingers,e:V3(.44-.025*w,-.24-.016*w,.048)};
 const palm=HP([.133,-.177,-.153],[-.965,-.20,-.19],[-.13,.85,.54],'relax',[.41,-.36,.015]);
 const down=HP([.212,-.32,-.205],[-.64,-.41,-.77],[.1,.87,.34],'hold',[.43,-.53,.06]);
 const rightHand=mixP(push,mixP(palm,down,sm((k-.80)/.15)),release);
 setArm('R','armor',rightHand,dt,.112);
 // Левой рукой удерживаем карман открытым. На краю экрана остаётся
 // только большой палец и край перчатки, при втором движении рука отпускает ткань.
 const pull=sm((k-.06)/.16)*(1-sm((k-.38)/.175));
 const follow=sm((k-.672)/.092)*(1-sm((k-.84)/.112));
 const latch=HP([-.209+.004*pull,-.137-.006*follow,-.114],[.81,.38,-.45],[-.34,.1,-.92],'hold',[-.426,-.47,.046]);
 latch.c=[-15,-18,-4,-48,-72,-32,-52,-62,-30,-56,-62,-31,-61,-68,-31,-8,-12];
 setArm('L','armor',mixP(VP.lowL,latch,pull+follow),dt,.10)
}
