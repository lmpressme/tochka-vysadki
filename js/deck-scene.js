/* A separate stage and skeleton. No menu meshes are added to the match or the bot pool. */
function makeDeckStage(){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(12,1,.05,16);
 const actor=new T.Group(),s=mkSoldierMesh(false);
 const e={B:s.B,j:{},gun:new T.Group(),pO:{hands:{},feet:{},look:V3()}};
 for(const key of JN)e.j[key]=V3();
 s.mesh.userData.stage=true;actor.add(s.mesh,e.gun);stage.add(actor);
 const hands=lobbyHands(s);
 const cache={},v2=new T.Vector2();
 let fitNeeded=true,kit,id,person,masked,helmet,eyewear,close=0,longPose=0,t=0,tilt=0,rot=0,desiredRot=0,px=0,py=0,drag=0,prevX=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function lamp(col,strength,x,y,z){
  const l=new T.DirectionalLight(col,strength);l.position.set(x,y+1.35,z);
  l.target.position.y=1.35;stage.add(l.target,l);return l
 }
 stage.add(new T.HemisphereLight(0xf0f4ff,0x96887a,.88));
 const key=lamp(0xffeac9,5.25,-1.7,2.7,-1.65);
 key.castShadow=true;Object.assign(key.shadow.camera,{left:-.86,right:.86,top:.87,bottom:-.87,near:1.5,far:5.4});
 key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00028;key.shadow.normalBias=.0011;
 lamp(0xc8e0ff,5.1,2.2,1.3,1.4);lamp(0xffdfb0,2.3,-1.4,1.2,1.9);lamp(0xffeed7,1.06,1.6,.45,-1.9);
 const sky=new T.TextureLoader().load(PANORAMA['base'+MAPID]);
 sky.minFilter=T.LinearMipmapLinearFilter;
 const u={photo:{value:sky},time:{value:0},aspect:{value:1},mouse:{value:new T.Vector2()},tex:{value:null}};
 const quad=new T.PlaneGeometry(2,2),flat='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';
 // The world plate is an in-engine render of the selected map. Diffuse it behind the focal plane.
 const back=new T.Mesh(quad,new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,vertexShader:flat,fragmentShader:`
 varying vec2 v; uniform sampler2D photo; uniform float time,aspect;uniform vec2 mouse;
 void main(){
  vec2 st=v-.5, r=st*vec2(min(1.,aspect/1.78),min(1.,1.78/aspect));
  vec2 p=.5+.924*r+.008*mouse+vec2(.008*sin(time*.16),.003*cos(time*.38));
  vec3 c=texture2D(photo,p,2.0).rgb*2.;
  for(int i=0;i<12;i++){
   float a=float(i)*2.39996, l=.010*sqrt(float(i+1)/12.);
   c+=texture2D(photo,p+vec2(cos(a)/aspect,sin(a))*l,1.45).rgb;
  }
  c/=14.;
  float y=dot(c,vec3(.27,.63,.1));
  c=mix(vec3(y),c,.52);
  float sun=exp(-10.*dot(st-vec2(-.12,.21),st-vec2(-.12,.21)));
  float vapour=.086+.046*sin(p.x*14.+time*.17)+.04*cos(p.y*31.+time*.23);
  c=mix(c,vec3(.84,.88,.88),vapour*exp(-8.*pow(abs(p.y-.51),2.)));
  c+=.21*sun*vec3(1.,.94,.79);
  c*=vec3(.98,.98,1.00);
  c*=1.-.48*smoothstep(.16,.65,length(vec2(st.x*1.25,st.y)));
  gl_FragColor=vec4(pow(c,vec3(2.15))*.97,1.);
 }`}));
 back.renderOrder=-100;back.frustumCulled=false;stage.add(back);
 // Lens dust, sparse and out of focus. Its parallax follows the camera, not the bones.
 let rng=746;const rnd=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 const seeds=new Float32Array(3*126);
 for(let i=0;i<seeds.length;i++)seeds[i]=rnd();
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(seeds,3));
 const dust=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,uniforms:u,vertexShader:`
 varying float a;uniform float time;void main(){
 float k=position.z,t=time*(.008+.012*k);
 vec2 q=fract(position.xy+vec2(-t+sin(time*.4+k*73.)*.007,t*.6));
 gl_PointSize=1.5+5.*k*k;gl_Position=vec4(q*2.-1.,k<.76?.994:.3,1.);a=.2+.14*sin(time+k*80.);}`,
 fragmentShader:`varying float a;void main(){gl_FragColor=vec4(2.,1.68,1.17,(1.-smoothstep(.0,.47,length(gl_PointCoord-.5)))*a);}`}));
 dust.frustumCulled=false;stage.add(dust);
 const out=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const plane=new T.Mesh(quad,new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,vertexShader:flat,fragmentShader:`
 varying vec2 v;uniform sampler2D tex;
 void main(){
  vec3 c=texture2D(tex,v).rgb;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 rgb=gl_FragColor.rgb;
  float Y=dot(rgb,vec3(.26,.64,.1));
  rgb=mix(vec3(Y),rgb,.92);
  rgb+=vec3(.012,.025,.032)*(1.-Y);
  rgb+=.021*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
  gl_FragColor=vec4(rgb,1.);
 }`}));
 plane.frustumCulled=false;out.add(plane);
 let target=null;
 function release(){
  if(target){target.dispose();target=null;u.tex.value=null}
  drag=0;showTurn(false)
 }
 function sync(){
  const mask=SET.mask&&(SET.maskColor==='olive'?'olive':true);
  if(kit!==SET.kit||person!==SET.operator||masked!==mask||helmet!==SET.helmet||eyewear!==SET.eyewear){
   masked=mask;helmet=SET.helmet;eyewear=SET.eyewear;
   kit=SET.kit;person=SET.operator;
   kitOn(s.mesh,kit,0,eyewear);setOperatorLens(s.mesh,eyewear==='smoke'?'smoke':person==='aslan'?'ice':'amber',sky);s.mat.envMapIntensity=.45;
   s.mat.color.setRGB(...(kit==='swat'?[1.58,1.63,1.55]:[.69,.68,.57]));
   s.mat.normalScale.set(.89,.89);
   if(typeof dressFace==='function')dressFace(s,person,masked,eyewear);
   if(typeof fitCover==='function')fitCover(s,kit,helmet!==false);
   if(typeof fitHair==='function')fitHair(s,person,helmet!==false,masked);
   hands.dress(kit);fitNeeded=true;
   fitLobbyVest(s,kit);
  }
  if(id===SET.primary)return;
  id=SET.primary;
  if(!cache[id]){
   const m=cache[id]=makePickupGun(id);
   m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.envMapIntensity=.58;o.receiveShadow=o.castShadow=true}});
  }
  e.gun.clear();e.gun.add(cache[id]);
  hands.equip(e.gun,id);fitNeeded=true;
 }
 function animate(dt){
  if(!reduced.matches)t+=dt;
  // Стойка лобби не зависит от походки, скорости или фазы шага ботов.
  const breath=Math.sin(t*1.56),sway=.0055*Math.sin(t*.77)+.0017*Math.sin(t*1.37);
  const j=e.j,B=e.B;
  const heavy=PRIMARY[id].sniper;
  longPose=damp(longPose,heavy?1:0,12,dt);
  j.pelvis.set(0,.977,0);
  j.chest.set(sway,1.423+.0042*breath,-.078-.002*breath);
  // Keep the jaw ahead of the vest straps at both ends of the idle head turn.
  j.head.set(sway,1.634+.0045*breath,-.190-.003*breath);
  e.pO.look.set(-.528+.130*Math.sin(t*.7)+.05*Math.sin(t*1.23),-.038+.02*Math.sin(t*.78),-1).normalize();
  const {size,left,right}=hands.pose;
  const angle=(heavy?.685:.307)+.009*Math.sin(t*.94);
  const dir=V3(-Math.sin(angle),-(heavy?.212:.157)+.009*breath,-Math.cos(angle)).normalize();
  // Опора приклада у правого плеча. Небольшой ход всего оружия при дыхании.
  const grip=j.chest.clone().add(V3(.150,heavy?.01:.003,heavy?-.161:-.134))
   .addScaledVector(dir,(heavy?.414:.28)*size);
  gunAt(e,grip,dir,V3(.055,1,0));
  for(const side of ['L','R']){
   const sign=side==='R'?1:-1;
   j['hip'+side].set(sign*.109,.955,sign*.012);
   j['ft'+side].set(sign*.169,.091,sign*.097);
   const hip=j['hip'+side],foot=j['ft'+side];
   const lift=Math.max(1,(hip.distanceTo(foot)+.01)/(SLEN.l1+SLEN.l2));
   B['th'+side].scale.set(1.031,lift,1.018); B['sh'+side].scale.set(1.02,lift,1.02);
   j['kn'+side]=ik(hip,foot,SLEN.l1*lift,SLEN.l2*lift,V3(sign*.22,0,-1));
   e.pO.feet[side]={f:V3(sign*.2,0,-1).normalize(),u:V3(0,1,0)};
   j['sh'+side].copy(j.chest).add(V3(sign*.181,-.017+sign*(heavy?.008:.023),heavy?sign*.04-.027:sign*.093-.045));
   const g=side==='L'?left:right;
   j['ha'+side].copy(g.p).multiplyScalar(size).applyQuaternion(e.gun.quaternion).add(grip);
   e.pO.hands[side]={q:e.gun.quaternion.clone().multiply(g.q)}
  }
  // Сначала сохраняем обе точки хвата, только потом решаем положение локтей.
  for(const side of ['L','R']){
   const shoulder=j['sh'+side],wrist=j['ha'+side];
   const reach=shoulder.distanceTo(wrist),k=Math.max(1.06,(reach+.012)/(SLEN.a1+SLEN.a2));
   B['ua'+side].scale.set(.94,k,.94); B['fa'+side].scale.set(.982,k,.982);
   const pole=side==='L'?V3(heavy?-.37:-.57,-1,.07):id==='kar98'?V3(1,-.68,-1.22):
    id==='awp'?V3(.46,-.91,-.85):V3(.96,-.776,-.55);
   j['el'+side]=ik(shoulder,wrist,SLEN.a1*k,SLEN.a2*k,pole);
  }
  setBones(B,j,e.pO);
  // Slightly shorten the plate carrier and raise the belt. Keep the volume of the
  // trousers, with both feet on the floor and the head clear of the raised arm.
  B.chs.scale.set(.849,.925,.814);B.pel.scale.set(.943,.997,.985);
  if(fitNeeded){hands.seat(e.gun,id);fitNeeded=false}
  B.head.rotateX(-.136-.029*Math.sin(t*.83));
  B.head.rotateZ(-.057);
  rot=damp(rot,desiredRot,14,dt);
  tilt=damp(tilt,px*.028,4,dt);

  e.B.head.scale.setScalar(1.017);
  const a=innerWidth/innerHeight;
  camera.aspect=a;
  close=damp(close,$('deck').dataset.screen==='actor'?1:0,9,dt);
  // Leave room for the barrel on 16:10 laptops and narrow windows.
  const narrow=sm((1.78-a)/.48);
  const portrait=close*(1-.72*longPose)*(id==='m4'?.58:1);
  actor.rotation.y=.55-longPose*(.31+.1*close)+rot+tilt;
  // During a full turn, give the barrel the same clearance on either side.
  // The support hand and butt stay in their original weapon-local frame.
  const bearing=Math.sin(actor.rotation.y+angle-.18);
  const facing=2*sm(.5+bearing/1.29)-1;
  const broadside=sm((Math.abs(bearing)-.68)/.29);
  const zoom=Math.max(1,Math.min(1.9,1.635/a))+.025*longPose-.143*portrait+.025*narrow
   +broadside*(.085*longPose+.066*portrait);
  camera.position.set(.006,1.31,-6.52*zoom);
  camera.lookAt(facing*(-.131-.054*longPose+.032*portrait+.027*narrow),1.404-.017*longPose+.002*py+.076*portrait,0);camera.updateProjectionMatrix();
  u.time.value=t;u.aspect.value=a;u.mouse.value.lerp(new T.Vector2(px,py),.043)
 }
 function render(dt){
  sync();animate(dt);
  R.getDrawingBufferSize(v2);const k=Math.min(1,Math.sqrt(2900000/(v2.x*v2.y)));
  const w=Math.max(1,Math.round(v2.x*k)),h=Math.max(1,Math.round(v2.y*k));
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:Math.min(4,GRAPHICS.cfg.msaa),resolveDepthBuffer:false});
   u.tex.value=target.texture
  }else target.setSize(w,h);
  const auto=R.autoClear;
  R.autoClear=true;R.shadowMap.needsUpdate=true;
  R.setRenderTarget(target);R.render(stage,camera);
  R.setRenderTarget(null);R.render(out,postCam);R.autoClear=auto;
 }
 const spin=$('turnOperator');
 const showTurn=on=>$('deck').classList.toggle('turning',on);
 spin.onpointerdown=ev=>{if(ev.button!==0)return;prevX=ev.clientX;drag=1;showTurn(true);spin.setPointerCapture(ev.pointerId)};
 spin.onpointermove=ev=>{if(drag){desiredRot+=(ev.clientX-prevX)*.012;prevX=ev.clientX}};
 spin.onlostpointercapture=()=>{drag=0;showTurn(false)};
 spin.ondblclick=()=>desiredRot=0;
 spin.onkeydown=ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){desiredRot+=ev.key==='ArrowLeft'?-.42:.42;ev.preventDefault()}else if(ev.key==='Home')desiredRot=0};
 addEventListener('pointermove',ev=>{if(G.state==='menu'&&!reduced.matches){px=2*ev.clientX/innerWidth-1;py=1-2*ev.clientY/innerHeight}});
 return {release,render,reset:()=>desiredRot=0};
}

// The lobby has its own body index, glove rig and materials. The gameplay
// viewmodel, pickups and the shared meshes of remote players stay untouched.
function lobbyHands(s){
 const fitted=new WeakMap(),models=new Map();
 const ha=['haL','haR'].map(n=>SOL.bones.indexOf(n)),fa=['faL','faR'].map(n=>SOL.bones.indexOf(n));
 // Keep the rounded shoulder cap. Tailor the sleeve below it in the bind pose.
 // Apply the same displacement to the insignia using its interpolated weights.
 const bones=SOL.bones.map(name=>{
  if(!/^(ua|fa)[LR]$/.test(name))return null;
  const upper=name.startsWith('ua'),h=name.slice(-1);
  const a=SOL.J[(upper?'sh':'el')+h],z=SOL.J[(upper?'el':'ha')+h];
  const axis=z.clone().sub(a),length=axis.length();
  return {a,axis:axis.normalize(),length,upper}
 });
 function tailor(pos,indices,weights){
  const q=V3(),delta=V3(),off=V3();
  for(let i=0;i<pos.count;i++){
   q.fromBufferAttribute(pos,i);delta.set(0,0,0);
   for(let k=0;k<4;k++){
    const w=weights.getComponent(i,k);if(!w)continue;
    const b=bones[indices.getComponent(i,k)];if(!b)continue;
    off.subVectors(q,b.a);
    const l=off.dot(b.axis),f=l/b.length;
    off.addScaledVector(b.axis,-l);
    const narrow=b.upper?.025+.14*sm((f-.04)/.51)-.053*sm((f-.78)/.22):.112*(1-sm((f-.38)/.32));
    delta.addScaledVector(off,-w*narrow)
   }
   q.add(delta);pos.setXYZ(i,q.x,q.y,q.z)
  }
 }
 function strip(base,patch){
  if(fitted.has(base))return fitted.get(base);
  const {skinIndex:b,skinWeight:w}=base.attributes,ids=base.index.array,indices=[];
  const glove=i=>ha.includes(b.getX(i))&&(patch||w.getX(i)>.99)||patch&&fa.includes(b.getX(i));
  for(let i=0;i<ids.length;i+=3){
   if(glove(ids[i])&&glove(ids[i+1])&&glove(ids[i+2]))continue;
   indices.push(ids[i],ids[i+1],ids[i+2])
  }
  const g=new T.BufferGeometry();
  for(const [name,a] of Object.entries(base.attributes))g.setAttribute(name,a);
  if(!patch){
   // The cut of the old sleeve was off-centre by 25 mm. Bring its terminal
   // loop inside the elastic closing band instead of leaving a see-through rim.
   const pos=base.attributes.position.clone(),q=V3();
   const basis=fa.map(i=>SINV[i].clone().invert());
   const chest=SOL.bones.indexOf('chs');
   for(let i=0;i<pos.count;i++){
    const bone=b.getX(i),h=fa.indexOf(bone);
    if(bone===chest){
     // Shorten just the flexible antenna's tip so it clears the chin.
     const y=pos.getY(i);
     if(y>1.45&&pos.getZ(i)<-.19&&Math.abs(pos.getX(i)+.098)<.007)pos.setY(i,1.45+.13*(y-1.45))
     // The headset lead on this model runs through the left shoulder strap.
     // Guide it beneath the gaiter, stowing its loose end with the headset off.
     if(i>=12140&&i<=12313){
      const rise=sm((y-1.496)/.044),out=sm((y-1.579)/.076);
      pos.setX(i,pos.getX(i)+.039*rise*(1-out));
      if(SET.helmet===false&&y>1.522)pos.setY(i,1.522+.08*(y-1.522))
     }
     // Fold the notched shirt collar inside the gaiter, including its back seam.
     if(i>=30403&&i<=30976){
      pos.setXYZ(i,.87*pos.getX(i),y-.014,.875*pos.getZ(i)-.002)
     }
    }
    if(h<0)continue;
    q.fromBufferAttribute(pos,i).applyMatrix4(SINV[bone]);
    const y=q.y-SLEN.a2;
    if(y<-.18)continue;
    const mix=sm((y+.18)/.105);
    q.x-=.010*mix;q.z+=.024*mix;
    const r=Math.hypot(q.x,q.z),end=sm((y+.086)/.053);
    const rad=lerp(r,.053,end);
    if(r>0){q.x*=rad/r;q.z*=rad/r}
    q.y=SLEN.a2+lerp(y,-.046,end);
    q.applyMatrix4(basis[h]);pos.setXYZ(i,q.x,q.y,q.z)
   }
   g.setAttribute('position',pos)
  }
  if(patch){
   const p=base.attributes.position.clone(),ch=SOL.bones.indexOf('chs');
   // Flare the gaiter over the base of the neck. Drop the front edge below
   // the turning jaw, retaining the higher rim over the back of the collar.
   for(let i=0;i<p.count;i++){
    if(b.getX(i)!==ch)continue;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y<1.461||y>1.58||z>.14||z<-.152||Math.abs(x)>.132)continue;
    const rise=sm((y-1.461)/.035),back=rise*sm((z+.090)/.112);
    const front=sm((-.018-z)/.064),top=sm((y-1.494)/.079);
    const drop=front*top*(.016+.015*sm((-x-.01)/.064));
    p.setXYZ(i,x*(1+.185*back+.23*top*sm((.054-z)/.08)),y+.002*back-drop,z+.024*back-.018*front*top)
   }
   g.setAttribute('position',p)
  }
  tailor(g.attributes.position,b,w);
  // The wrinkle field follows the elbow, not the world-space lighting.
  // Carry the longitudinal sleeve distance and the section's bend into the shader.
  if(!patch){
   const pos=g.attributes.position,folds=new Float32Array(pos.count*3),v=V3();
   for(let i=0;i<pos.count;i++){
    const bone=bones[b.getX(i)];if(!bone)continue;
    v.fromBufferAttribute(pos,i).sub(bone.a);
    const h=v.dot(bone.axis);v.addScaledVector(bone.axis,-h);
    const bend=bone.upper?h-bone.length:h;
    folds[i*3]=bend;folds[i*3+1]=v.z+.54*v.y;
    folds[i*3+2]=sm((bend+.237)/.144)*sm((.224-bend)/.096);
   }
   g.setAttribute('sleeveFold',new T.BufferAttribute(folds,3))
  }
  g.setIndex(indices);fitted.set(base,g);fitted.set(g,g);return g
 }
 // Pinched creases at the crook of the elbow, broader folds along the forearm.
 const baseFinish=s.mat.onBeforeCompile;
 s.mat.customProgramCacheKey=()=> 'lobby-pleats-241';
 s.mat.onBeforeCompile=shader=>{
  baseFinish(shader);
  shader.vertexShader='attribute vec3 sleeveFold; varying vec3 vSleeve;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvSleeve=sleeveFold;');
  shader.fragmentShader='varying vec3 vSleeve;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>', `
   #include <normal_fragment_maps>
   {
    float t=vSleeve.x, r=vSleeve.y;
    float offset=.019*sin(25.*t+14.*r)+.011*sin(65.*r+12.*t);
    float f=(t+offset)*108.+3.*sin(t*31.+17.*r);
    float gathering=.65*cos(f)+.24*sin(2.11*f-.9)+.11*sin(3.*f+.2);
    float crease=pow(.5+.5*sin(f-1.2),3.);
    float h=vSleeve.z*(.00265*gathering-.00089*crease);
    vec3 nX=dFdx(vViewPosition),nY=dFdy(vViewPosition);
    vec3 S=cross(nY,normal),T=cross(normal,nX);
    float det=dot(nX,S);
    vec3 perturb=sign(det)*(dFdx(h)*S+dFdy(h)*T)/max(.00000001,abs(det));
    normal=normalize(normal+smoothstep(.01,.33,vSleeve.z)*perturb/max(1.,1.55*length(perturb)));
    diffuseColor.rgb*=1.-.24*vSleeve.z*crease;
   }`)
 };
 const leather=M.arm_glove.clone(),tips=new T.MeshStandardMaterial({roughness:.82,normalMap:M.arm_skin.normalMap,normalScale:new T.Vector2(.48,.48)});
 leather.emissive.set(0);leather.envMapIntensity=.32;leather.onBeforeCompile=M.arm_glove.onBeforeCompile;
 const knit=new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide}),rim=new T.MeshStandardMaterial({color:0x202124,roughness:.8});
 // A closed ribbed cuff follows the forearm, including when the wrist bends.
 const profile=[[-.108,0],[-.091,.048],[-.073,.058],[-.059,.061],[-.055,.064],[-.052,.064],[-.050,.062],[-.037,.06],[-.032,.058],[-.030,.056],[-.026,.054],[-.019,.052],[.004,.045],[.016,.037],[.026,0]];
 let cuffR;
 const cuff=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),40);
 const seam=new T.TorusGeometry(.054,.0016,6,40);
 for(const h of ['L','R']){
  const band=new T.Mesh(h==='R'?cuff.clone():cuff,knit);
  if(h==='R')cuffR=band;
  band.position.y=SLEN.a2;band.scale.z=1.0;band.castShadow=band.receiveShadow=true;
  s.B['fa'+h].add(band);
  const lip=new T.Mesh(h==='R'?seam.clone():seam,rim);lip.rotation.x=Math.PI/2;lip.position.y=-.026;band.add(lip)
 }
 function dress(kit){
  s.mesh.geometry=strip(s.mesh.geometry,false);
  const patch=s.mesh.userData.patch;patch.geometry=strip(patch.geometry,true);
  const sw=kit==='swat';
  leather.color.setRGB(...(sw?[.62,.69,.84]:[1.08,1.02,.76]));
  tips.color.setHex(sw?0x292d31:0x4d483b);knit.color.setHex(sw?0x292e32:0x514e3c)
 }
 // Use the vertex weights from first-person gloves, including each finger joint.
 // Freeze the pose in gun space once per weapon instead of animating two rigs.
 function bake(grip,h){
  const a=ARM[h],palm=a.hand.clone(true),fore=a.fore.clone(false);
  const root=new T.Group();root.add(palm,fore);
  palm.position.copy(grip.p);palm.quaternion.copy(grip.q).multiply(a.qh);
  fore.position.copy(grip.p);fore.quaternion.copy(grip.q).multiply(a.qf);
  const xAxis=V3(1,0,0);
  a.f.forEach(({b,q},i)=>{
   const joint=palm.getObjectByName(b.name);
   joint.quaternion.copy(q);
   if(!i)joint.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,grip.c[15]*D2,grip.c[16]*D2)));
   joint.quaternion.multiply(new T.Quaternion().setFromAxisAngle(xAxis,grip.c[i]*D2))
  });
  root.updateMatrixWorld(true);
  const model=new T.Group();
  for(const part of ['glove','skin']){
   const source=a.grp.getObjectByName(part+h),geo=source.geometry.clone();
   const inverseBind=source.bindMatrix.clone().invert();
   const matrices=source.skeleton.bones.map((bone,i)=>root.getObjectByName(bone.name).matrixWorld.clone()
    .multiply(source.skeleton.boneInverses[i]).multiply(source.bindMatrix).premultiply(inverseBind));
   const {position:p,skinIndex:si,skinWeight:sw}=geo.attributes;
   if(part==='skin'){
    const ix=geo.index.array,only=[];
    for(let i=0;i<ix.length;i+=3)if(Math.min(p.getX(ix[i]),p.getX(ix[i+1]),p.getX(ix[i+2]))>0)only.push(ix[i],ix[i+1],ix[i+2]);
    geo.setIndex(only)
   }
   const v=V3(),q=V3(),d=V3();
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);q.set(0,0,0);
    for(let k=0;k<4;k++){
     const weight=sw.getComponent(i,k);if(!weight)continue;
     q.addScaledVector(d.copy(v).applyMatrix4(matrices[si.getComponent(i,k)]),weight)
    }
    p.setXYZ(i,q.x,q.y,q.z)
   }
   geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const surface=new T.Mesh(geo,part==='glove'?leather:tips);surface.name=part+h;
   surface.castShadow=surface.receiveShadow=true;model.add(surface)
  }
  return model
 }
 // Wrist position in metres, orientation, then the 15 phalange and 2 thumb-base angles.
 const poses={
 kar98:{left:HQ([-0.0629,-0.0219,-0.1615],[0.9582,-0.04,-0.279,-0.0482],[-31.4,4.5,-19.2,-16.6,-63.8,-34.2,-50.5,-52.8,-27.3,-54.4,-64.8,-24.4,-75.5,-49.3,-20.1,-10.2,0.9]),
        right:HQ([0.0399,-0.0363,0.1398],[0.3789,0.4219,-0.6047,0.5593],[-31.3,-63.7,-4.7,-15.1,-57,-51.5,-35.2,-61,-43.5,-50.1,-67.3,-35.7,-77.5,-58.7,-28.9,17.4,9.2])},
 awp:{left:HQ([-0.0662,-0.0316,-0.1503],[0.9677,0.0031,-0.249,-0.0387],[-18.2,6.1,-33,-15.4,-63.3,-42.8,-38.3,-66.3,-20.3,-59.8,-50.6,-15.8,-62.6,-65.6,-15.5,-4.4,-3.3]),
        right:HQ([0.0354,-0.1108,0.1142],[0.5286,0.5067,-0.5033,0.4589],[-31.3,-14.1,5.4,-19.4,-68.6,-48.5,-28.5,-58.3,-48.7,-55.8,-60.1,-35.3,-68.1,-51.9,-34.5,37.9,6.7])},
 m4:{left:HQ([-0.0613,-0.0309,-0.1794],[0.9647,0.0538,-0.2561,-0.0299],[-31,-4.9,-20.8,-7.3,-62.4,-31.1,-35.1,-57,-23.2,-49.5,-49.4,-24.1,-60.9,-44.5,-19.3,-8.9,-7.4]),
        right:HQ([0.0019,-0.103,0.132],[0.5349,0.4171,-0.4422,0.5868],[-13,-15.8,2.2,-32.9,-60.3,-46.1,-41.2,-70.1,-50,-47,-74.1,-44.3,-61.1,-81.8,-38.9,17.5,6.1])},
 mp5:{left:HQ([-0.0613,-0.0422,-0.1628],[0.9852,0.1482,-0.0803,0.0322],[-19,-16.8,-34,-54.3,-46.8,-27.9,-65.2,-46.6,-28.1,-70.9,-40.5,-30.8,-66.4,-44.3,-16.1,-15.5,-8.5]),
        right:HQ([0.0123,-0.1013,0.1279],[0.5442,0.4346,-0.4563,0.5538],[-16.7,-18.4,2.8,-43.5,-52.5,-50.3,-49.2,-66,-53.2,-57.4,-70.5,-45,-55.6,-73.4,-40.7,17.4,5.1])},
 karst:{left:cp_(LEFT_GRIPS.karst),
        right:HQ([0.0019,-0.103,0.132],[0.5349,0.4171,-0.4422,0.5868],[-13,-15.8,2.2,-32.9,-60.3,-46.1,-41.2,-70.1,-50,-47,-74.1,-44.3,-61.1,-81.8,-38.9,17.5,6.1])},
 };
 // A soft fold at the inside of the sleeve clears the stock. Fit once on
 // changing weapons, always from the uncompressed pose in the bind space.
 const forms=new WeakMap();
 function seat(gun,id){
  const long=PRIMARY[id].sniper;
  gun.updateMatrix();
  const gunInv=gun.matrix.clone().invert();
  const fore=s.B.faR,upper=s.B.uaR;
  for(const bone of [fore,upper])bone.updateMatrix();
  function fit(geometry,links,glove=false){
   const p=geometry.attributes.position,si=geometry.attributes.skinIndex;
   let rest=forms.get(geometry);
   if(!rest){rest=p.clone();forms.set(geometry,rest)}
   else p.copyArray(rest.array);
   p.needsUpdate=true;
   if(!long)return;
   const v=V3();
   for(const [bone,frame] of links){
    const m=gunInv.clone().multiply(frame),back=m.clone().invert();
    for(let i=0;i<p.count;i++){
     if(!glove&&si.getX(i)!==bone)continue;
     v.fromBufferAttribute(rest,i).applyMatrix4(m);
     // Soft boundary of the butt and the wooden wrist of the Kar98k.
     const f=sm((v.z-.116)/.06)*sm((.451-v.z)/.055)*sm((v.y+.157)/.052)*sm((.063-v.y)/.055);
     if(!f||v.x<-.04||v.x>.033)continue;
     const edge=.022+.005*sm((v.z-.275)/.08);
     v.x+=f*Math.max(0,edge-v.x);
     v.applyMatrix4(back);p.setXYZ(i,v.x,v.y,v.z)
    }
   }
  }
  const links=[fore,upper].map(b=>{
   const i=s.mesh.skeleton.bones.indexOf(b);
   return [i,b.matrix.clone().multiply(SINV[i])]
  });
  fit(s.mesh.geometry,links);
  fitSleeveCaps(s);
  cuffR.updateMatrix();
  const frame=fore.matrix.clone().multiply(cuffR.matrix);
  fit(cuffR.geometry,[[0,frame]],true);
  const seamR=cuffR.children[0];seamR.updateMatrix();
  fit(seamR.geometry,[[0,frame.multiply(seamR.matrix)]],true);
 }
 const api={dress,seat,pose:null,equip(group,id){
  if(!models.has(id)){
   const size={karst:1.245,mp5:1.23,m4:1.195,kar98:1.12,awp:1.155}[id];
   const {left,right}=poses[id];
   const mesh=new T.Group();mesh.add(bake(left,'L'),bake(right,'R'));
   models.set(id,{size,left,right,mesh})
  }
  api.pose=models.get(id);group.scale.setScalar(api.pose.size);group.add(api.pose.mesh)
 }};
 return api
}
