// Мировые координаты суставов уже учитывают положение обоих бойцов.
// Корни сеток остаются в начале координат, как у остальных моделей в бою.
const FINACT=(()=>{
 const actions=new WeakMap(),cuts=new WeakMap(),spare=[];
 let player,owner;
 function localBody(){
  if(!player){
   player=mkSoldierMesh(false);
   player.mesh.userData.stage=true;
   player.mesh.visible=false;
   scene.add(player.mesh)
  }
  const s=player,kit=SET.kit,op=SET.operator,helmet=SET.helmet!==false;
  const mask=SET.mask&&(SET.maskColor==='olive'?'olive':true),eyes=SET.eyewear||'mirror';
  kitOn(s.mesh,kit,MD===MODES.ctf?P.team:0,eyes);
  setOperatorLens(s.mesh,eyes==='smoke'?'smoke':op==='aslan'?'ice':'amber');
  dressFace(s,op,mask,eyes);fitCover(s,kit,helmet);fitHair(s,op,helmet,mask);
  fitLobbyVest(s,kit);
  return s
 }
 // Для крупных планов оставляем рукава, а застывший оружейный хват
 // заменяем подвижными перчатками. Общие буферы персонажей не меняются.
 // Срез стандартного рукава смещён к тыльной стороне кисти. Как в лобби,
 // края втачиваем в закрытую манжету, здесь в системе координат предплечья.
 function cuffs(base){
  const p=base.attributes.position.clone(),bone=base.attributes.skinIndex,v=V3();
  const frames=SOL.bones.map((name,k)=>name==='faL'||name==='faR'?SINV[k].clone().invert():null);
  for(let i=0;i<p.count;i++){
   const k=bone.getX(i);if(!frames[k])continue;
   v.fromBufferAttribute(p,i).applyMatrix4(SINV[k]);
   const y=v.y-SLEN.a2;if(y<-.17)continue;
   const align=sm((y+.17)/.10),end=sm((y+.09)/.042);
   v.x-=.010*align;v.z+=.024*align;
   const r=Math.hypot(v.x,v.z),scale=r>0?lerp(1,.052/r,end):1;
   v.set(v.x*scale,SLEN.a2+lerp(y,-.044,end),v.z*scale).applyMatrix4(frames[k]);
   p.setXYZ(i,v.x,v.y,v.z)
  }
  return p
 }
 function cut(base,patch,hideHead=false){
  let cache=cuts.get(base);
  if(!cache){cache=[];cuts.set(base,cache)}
  const key=+hideHead;
  if(cache[key])return cache[key];
  const {skinIndex:bone,skinWeight:w}=base.attributes,src=base.index.array,idx=[];
  const remove=i=>{
   const part=SOL.bones[bone.getX(i)];
   if(hideHead&&part==='head')return true;
   return (part==='haR'||part==='haL')&&(patch||w.getX(i)>.99)||patch&&(part==='faR'||part==='faL')
  };
  for(let n=0;n<src.length;n+=3){
   const a=src[n],b=src[n+1],c=src[n+2];
   if(!(remove(a)&&remove(b)&&remove(c)))idx.push(a,b,c)
  }
  const geo=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(base.attributes))geo.setAttribute(name,attr);
  if(!patch)geo.setAttribute('position',hideHead?cut(base,false).attributes.position:cuffs(base));
  geo.setIndex(idx);
  return cache[key]=geo
 }
 const axis=V3(1,0,0),tips=new WeakMap();
 function fingertips(geo){
  if(tips.has(geo))return tips.get(geo);
  const g=new T.BufferGeometry(),idx=[],src=geo.index.array,p=geo.attributes.position;
  for(const [name,attr] of Object.entries(geo.attributes))g.setAttribute(name,attr);
  for(let i=0;i<src.length;i+=3){
   const a=src[i],b=src[i+1],c=src[i+2];
   if(Math.min(p.getX(a),p.getX(b),p.getX(c))>0)idx.push(a,b,c)
  }
  g.setIndex(idx);tips.set(geo,g);return g
 }
 function gloves(){
  const leather=M.arm_glove.clone(),ends=new T.MeshStandardMaterial({roughness:.85,normalMap:M.arm_skin.normalMap});
  leather.onBeforeCompile=M.arm_glove.onBeforeCompile;leather.emissive.set(0);leather.envMapIntensity=.38;
  ends.normalScale.setScalar(.46);
  const cuff=new T.MeshStandardMaterial({roughness:.88});
  const profile=[[-.09,0],[-.07,.061],[-.062,.067],[-.056,.067],[-.054,.064],[-.023,.057],[-.021,.059],[-.015,.059],[.01,.045],[.022,0]];
  const band=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),28);
  const sides=['L','R'].map(h=>{
   const src=ARM[h],group=new T.Group(),palm=src.hand.clone(true),fore=src.fore.clone(false);
   palm.position.set(0,0,0);palm.quaternion.copy(src.qh);
   fore.position.set(0,0,0);fore.quaternion.copy(src.qf);
   group.add(palm,fore);
   const fingers=src.f.map(({b,q})=>({joint:palm.getObjectByName(b.name),rest:q}));
   for(const part of ['glove','skin']){
    const base=src.grp.getObjectByName(part+h),sk=base.skeleton;
    const geo=part==='glove'?base.geometry:fingertips(base.geometry);
    const m=new T.SkinnedMesh(geo,part==='glove'?leather:ends);
    const bones=sk.bones.map(b=>group.getObjectByName(b.name));
    m.bind(new T.Skeleton(bones,sk.boneInverses.slice()),base.bindMatrix);
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m)
   }
   const edge=new T.Mesh(band,cuff);edge.castShadow=edge.receiveShadow=true;
   return {h,group,edge,fingers}
  });
  const bend=new T.Quaternion();
  return {
   attach(B,kit){
    const sw=kit==='swat';
    leather.color.setRGB(...(sw?[.62,.69,.84]:[1.08,1.02,.76]));
    ends.color.setHex(sw?0x292d31:0x4d483b);cuff.color.setHex(sw?0x292e32:0x514e3c);
    for(const {h,group,edge} of sides){B['ha'+h].add(group);B['fa'+h].add(edge)}
   },
   move(j,clench=.3){
    for(const {h,edge,fingers} of sides){
     const k=clamp(clench[h]??clench,0,1);
     edge.position.y=j['el'+h].distanceTo(j['ha'+h]);
     for(let i=0;i<fingers.length;i++){
      const {joint,rest}=fingers[i],angle=lerp(FC.relax[i],FC.fist[i],k);
      joint.quaternion.copy(rest).multiply(bend.setFromAxisAngle(axis,angle*D2))
     }
    }
   },
   release(){for(const {group,edge} of sides){group.removeFromParent();edge.removeFromParent()}}
  }
 }
 function wear(e){
  const local=e===P,s=local?localBody():{mesh:e.sm,B:e.B};
  const mesh=s.mesh,patch=mesh.userData.patch,base=mesh.geometry,trim=patch.geometry;
  const hands=spare.pop()||gloves();
  hands.attach(s.B,local?SET.kit:e.kit||(e.team===1?'swat':'mc'));
  mesh.geometry=cut(base,false);patch.geometry=cut(trim,true);
  const face=local?mesh.children.find(q=>q.isSkinnedMesh&&q!==patch&&q.visible):null;
  return {e,id:e.id,bot:e.bot,local,mesh,B:s.B,base,patch,trim,hands,face,headHidden:false}
 }
 function visible(r,hide){
  const head=hide==='head';
  r.mesh.visible=hide!==true;
  if(head===r.headHidden)return;
  r.headHidden=head;
  r.B.head.visible=!head;if(r.face)r.face.visible=!head;
  r.mesh.geometry=cut(r.base,false,head);r.patch.geometry=cut(r.trim,true,head)
 }
 function animate(r,p){
  const e=r.e;
  let j=p.j;
  if(!r.local){
   for(const key of JN)e.j[key].copy(j[key]);
   j=e.j;
   // die() заново вычисляет стойку при накопленном времени позы.
   // Нулевой остаток передаёт в физику именно последний кадр приёма.
   e.ac=0;e.mv=null;e.spd=0;
   e.g.visible=true;e.gun.visible=false;e.chute.visible=false;
   e.pO={look:p.look||p.forward,hands:p.hands,feet:p.feet}
  }
  setBones(r.B,j,r.local?{look:p.look||p.forward,hands:p.hands,feet:p.feet}:e.pO);
  if(p.headUp)bYF(r.B.head,j.head,p.headUp,p.look);
  r.hands.move(j,p.clench);
  r.mesh.updateWorldMatrix(true,true)
 }
 function release(r){
  if(!r)return;
  const {e,mesh,patch,base,trim,hands}=r;
  if(r.local)visible(r,true);
  if(mesh.geometry===cut(base,false))mesh.geometry=base;
  if(patch.geometry===cut(trim,true))patch.geometry=trim;
  hands.release();spare.push(hands);
  if(!r.local&&e.bot===r.bot&&e.id===r.id){
   e.gun.visible=e.st!=='dead'&&!!e.gunOn;
   e.chute.visible=e.st==='chute'&&!e.fall
  }
 }
 function status(a){
  if(!actions.has(a))actions.set(a,{hide:false});
  return actions.get(a)
 }
 function end(a){
  const s=actions.get(a);if(!s)return;
  release(s.actor);release(s.target);
  if(owner===a)owner=null;
  actions.delete(a)
 }
 function pose(a,attacker,defender){
  const s=status(a);
  for(const side of ['actor','target']){
   const e=a[side],p=side==='actor'?attacker:defender,r=s[side];
   if(!e||!p||e!==P&&(!e.on||e.st==='dead'||r&&(r.id!==e.id||r.bot!==e.bot))){
    if(r){release(r);s[side]=null}
    continue
   }
   if(e===P&&owner!==a){if(owner)end(owner);owner=a}
   const body=s[side]||(s[side]=wear(e));
   if(body.local)visible(body,s.hide);
   animate(body,p)
  }
 }
 function hideSelf(a,yes){
  const side=a.actor===P?'actor':a.target===P?'target':null;if(!side)return;
  const s=status(a);s.hide=yes;
  if(s[side])visible(s[side],yes)
 }
 return {pose,hideSelf,end}
})();
