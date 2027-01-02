/* ===== ЛУТ, РЕЖИМЫ, ГЛАВНЫЙ ЦИКЛ ===== */
/* --- лут и ящики --- */
const LOOT=[],BOX=[],casePool=[];const INFO={cash:['cash','#3fae5a'],ammo:['ammo','#9aa3a8'],plate:['arm','#2f8fd8'],frag:['ammo','#58a34a'],smg:['ammo','#3f7fe0'],opt:['opt','#9a3fe0']};
let LM={},boxL;const glowTex=()=>canvas(128,128,(c)=>{for(const[r,a]of[[64,.35],[34,.45],[14,.8]]){const g=c.createRadialGradient(64,64,0,64,64,r);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(.4,'rgba(255,255,255,'+a*.35+')');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}});function buildLoot(){G.glTex=glowTex();boxL=new T.PointLight(0xffb23a,0,4.5,1.6);scene.add(boxL);LM.frag=fragMotion.model();LM.frag.userData.h=.04*fragMotion.scale;dressPickups(LM);
 for(const[x,y,z,r,l]of[...(PORT?[]:[[-6.45,.02,1.9,Math.PI/2,['smg','cash','ammo','plate']],[6.45,.02,-1.9,-Math.PI/2,['plate','ammo','frag','cash','plate']],[15.6,0,-9.9,0,['ammo','plate','frag','cash','smg']]]),...(WORLD.boxes||[]).map(([x,z,d,l])=>[x,.02,z,d*Math.PI/2,l]),...(PORT?[]:[[-2.85,.02,-4.03,0,['smg','cash','ammo','plate']]])]){const q=supplyCase(),h=q.getObjectByName('Hinge'),mats=new Set();q.position.set(x,y,z);q.rotation.y=r;q.traverse(o=>{if(o.isMesh){if(o.name==='Trace'||o.name==='Leds')return;o.castShadow=o.receiveShadow=true;if(o.material===q.children[0].material){o.material=o.material.clone();caseSurface(o.material);mats.add(o.material)}}});scene.add(q);const gl=new T.Mesh(new T.PlaneGeometry(1.15,.62),new T.MeshBasicMaterial({color:new T.Color(1.25,.66,.12),map:G.glTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));gl.position.set(x,y+.36,z);scene.add(gl);BOX.push({q,h,gl,mats,dk:0,trace:q.getObjectByName("Trace"),led:q.getObjectByName("Leds"),p:V3(),items:l,open:0,o:false,f:V3()});placeCase(BOX[BOX.length-1],x,y,z,r)}
 for(const[k,x,y,z]of WORLD.opt||[]){const g=new T.Group(),m=G3['opt_'+k].clone();m.position.set(0,-.047,0);m.traverse(q=>{if(q.isMesh){q.material=q.material.clone();q.material.envMapIntensity=lerp(.25,.92,sky(V3(x,y+.4,z)));q.castShadow=q.receiveShadow=true}});g.add(m);g.position.set(x,y+.002,z);g.rotation.y=rand(6.28);g.scale.setScalar(1.25);scene.add(g);const gl=new T.Mesh(new T.PlaneGeometry(.55,.55),new T.MeshBasicMaterial({color:new T.Color(.55,.25,1.3),map:G.glTex,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));gl.position.set(x,y+.06,z);scene.add(gl);OPTL.push({k,g,gl,p:V3(x,y+.05,z),t:0})}}
const OPTL=[];
function placeCase(b,x,y,z,r){
 const k=sky(V3(x,y+.6,z));
 b.q.position.set(x,y,z);b.q.rotation.y=r;b.gl.position.set(x,y+.36,z);
 b.p.set(x,y+.25,z);b.f.set(Math.sin(r),0,Math.cos(r));
 b.dk=clamp(1.3-k*1.6,0,1);for(const m of b.mats)m.envMapIntensity=lerp(.34,.62,k)
}
/* Места ящиков каждый матч новые. Их выбирает зерно матча, поэтому у всех
   игроков они совпадают и ничего пересылать не нужно. Двери и стёкла в расчёт
   не берём: у разных игроков они могут быть в разном состоянии. */
const CASE_W=.52,CASE_D=.34;
function caseFits(x,z,y,r,pad=0){
 const side=Math.abs(Math.sin(r))>.5,w=(side?CASE_D:CASE_W)+pad,d=(side?CASE_W:CASE_D)+pad;
 for(const c of near(x-w,x+w,z-d,z+d))if(!c.door&&x+w>c.a.x&&x-w<c.b.x&&z+d>c.a.z&&z-d<c.b.z&&y+.95>c.a.y&&y+.05<c.b.y)return false;
 return true
}
function caseSpots(){
 if(caseSpots.list)return caseSpots.list;
 const L=[],D=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let j=4;j<GZ-4;j++)for(let i=4;i<GX-4;i++){
  const k=j*GX+i;if(BLK[k]||!ROOFED[k])continue;
  const x0=cX(k),z0=cZ(k),y=floorY(x0,z0,gY(x0,z0)+.3)+.02;
  if(y<-.5)continue;
  for(const [dx,dz] of D){
   // спиной к стене, а перед ящиком есть где встать
   if(!BLK[k-dx-dz*GX]&&!BLK[k-2*dx-2*dz*GX])continue;
   if(BLK[k+dx+dz*GX]||BLK[k+2*dx+2*dz*GX]||BLK[k+3*dx+3*dz*GX])continue;
   const r=Math.atan2(dx,dz);let x=x0,z=z0;
   if(!caseFits(x,z,y,r))continue;
   for(let n=0;n<40&&caseFits(x-dx*.02,z-dz*.02,y,r);n++){x-=dx*.02;z-=dz*.02}
   if(caseFits(x-dx*.03,z-dz*.03,y,r))continue;
   x+=dx*.02;z+=dz*.02;
   if(DOORS.some(q=>Math.abs(q.h.y-y)<1.5&&Math.hypot(q.h.x-x,q.h.z-z)<1.9))continue;
   const house=HOUSES.findIndex(h=>x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]);
   // под свесом крыши снаружи дома не ставим
   if(house<0&&HOUSES.some(h=>x>h[0]-1.8&&x<h[2]+1.8&&z>h[1]-1.8&&z<h[3]+1.8))continue;
   if(OPTL.some(q=>Math.hypot(q.p.x-x,q.p.z-z)<1))continue;
   const flat=[[.5,.5],[.5,-.5],[-.5,.5],[-.5,-.5]].every(([a,b])=>Math.abs(floorY(x+a*.9,z+b*.9,y+.3)-y+.02)<.05||!caseFits(x+a*.3,z+b*.3,y,r));
   if(!flat)continue;
   L.push({x,y,z,r,house});break
  }
 }
 return caseSpots.list=L
}
function scatterCases(seed){
 const L=caseSpots().slice(),rnd=rng((seed|0)^0x5ca5e),used=[];
 for(let i=L.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[L[i],L[j]]=[L[j],L[i]]}
 const far=(s,d)=>used.every(q=>Math.hypot(q.x-s.x,q.z-s.z)>d);
 // сначала по одному в каждый дом, потом остальные подальше друг от друга
 for(let h=0;h<HOUSES.length&&used.length<BOX.length;h++){const s=L.find(q=>q.house===h);if(s)used.push(s)}
 for(const d of [13,9,6,4,2.5])for(const s of L){if(used.length>=BOX.length)break;if(far(s,d))used.push(s)}
 BOX.forEach((b,i)=>{const s=used[i];if(s)placeCase(b,s.x,s.y,s.z,s.r)})
}
function resetCases(){
 if(!casePool.length)casePool.push(...BOX);
 act=null;
 BOX.length=0;
 boxL.b=null;boxL.intensity=0;
 for(const b of casePool){
  if(!MD.loot){scene.remove(b.q,b.gl);continue}
  if(!b.q.parent)scene.add(b.q,b.gl);
  BOX.push(b);
  b.openedByBot=undefined;b.o=false;b.fl=0;b.open=0;b.t=0;b.pending=null;b.h.rotation.x=0;
  b.led.visible=true;b.gl.material.opacity=0
 }
 if(BOX.length){scatterCases(G.seed||1);HK.scatter?.()}
}
function loot(t,p,n,dir,id='karst'){const m=t==='smg'?pickupModel(id):LM[t].clone();if(t==='smg'&&id==='karst')primaryModels.karst.setRounds(n??50,m);m.traverse(x=>{if(x.isMesh)x.castShadow=true});if(t!=='smg')m.position.set(0,0,0);m.position.copy(p);m.visible=true;scene.add(m);const a=rand(6.28);LOOT.push({t,n,m,id,shadow:m.getObjectByName("Contact"),p:p.clone(),v:dir?dir.clone().multiplyScalar(rand(1.2,2)).add(V3(rand(-1,1),rand(2.4,3.4),rand(-1,1))):V3(Math.cos(a)*rand(1,2.2),rand(2.2,3.6),Math.sin(a)*rand(1,2.2)),t0:0,r:rand(6)});return LOOT[LOOT.length-1]}
function openBox(b,rem=false,remoteId){
 if(!MD.loot||b.o)return;
 if(!rem&&!NET.auth()){
  NET.to(NET.hid,['e','wantBox',{i:BOX.indexOf(b),first:SET.primary}]);return
 }
 b.o=true;b.t=0;
 const order=rem?0:G.boxCount++;
 // Оружие есть в каждом ящике. Модели идут по кругу, поэтому встречаются все.
 const gun=!rem||primaryIds.includes(remoteId);
 const id=rem?(gun?remoteId:'karst'):primaryIds[(primaryIds.indexOf(SET.primary)+order)%primaryIds.length];
 if(!rem)netEv('box',{i:BOX.indexOf(b),gun:gun?id:null});
 play('box',{v:1.05,rv:.09,pos:rem?b.p:null});boxL.b=b;boxL.position.copy(b.p).y+=.35;for(let i=0;i<5;i++)FXW.add({p:b.p.clone().add(V3(rand(-.25,.25),.12,rand(-.12,.12))),v:V3(rand(-.3,.3),rand(.3,.8),rand(-.3,.3)).addScaledVector(b.f,.3),life:rand(.9,1.8),s0:.16,s1:rand(.5,.85),c:[.50,.33,.12],a:.24,drag:2,w:rand(-.4,.4),fi:7});
 // Первый открытый кейс гарантированно содержит выбранную модель.
 const items=b.items.filter(t=>t!=='smg');
 if(gun)items.unshift('smg');
 b.pending=items.map((t,i)=>({t,id,at:.18+i*.09,side:[0,-.86,.95,-.42,.47,1.2][i%6]}));
 if(!rem)xp(240,'LOOTED')}
function updateCache(b){
 const k=clamp(b.t/.38,0,1),spring=1+2.4*(k-1)**3+1.4*(k-1)**2;
 b.open=spring;b.h.rotation.x=-spring*1.77;
 while(b.pending?.length&&b.t>=b.pending[0].at){
  const {t,id,side}=b.pending.shift(),dir=b.f.clone();
  if(t==='smg'&&!NET.auth())continue;
  const l=loot(t,b.p.clone().addScaledVector(dir,.11).add(V3(0,.27,0)),t==='smg'?PRIMARY[id].mag:({cash:500,ammo:60}[t]||1),dir,id);
  l.v.copy(dir).multiplyScalar(t==='smg'?1.38:1.26);l.v.x+=dir.z*side;l.v.z-=dir.x*side;l.v.y=t==='smg'?2.53:2.1+Math.abs(side)*.43;
  l.r=b.q.rotation.y+Math.PI/2+side*.5+rand(-.3,.3);
  if(t==='smg'){l.openedByBot=b.openedByBot;addField(l)}
 }
}
function updLoot(dt){for(const b of BOX){b.trace.visible=!b.o&&cam.position.distanceToSquared(b.p)<24;b.led.visible=!b.o||b.t<.13;b.gl.quaternion.copy(cam.quaternion);if(b.o){b.t=(b.t||0)+dt;updateCache(b);const k=Math.min(1,b.t*5)*Math.exp(-Math.max(0,b.t-.25)*1.15);b.gl.material.opacity=k*.70*(1+.12*Math.sin(b.t*23)*Math.sin(b.t*9));if(boxL.b===b)boxL.intensity=1.95*k;if(b.t<1.1&&rand()<dt*46)PA.add(b.p.clone().add(V3(rand(-.32,.32),rand(.02,.12),rand(-.18,.18))),V3(rand(-.25,.25),rand(.35,1.3),rand(-.25,.25)),{life:rand(.7,1.7),s0:rand(.008,.018),s1:.003,c:[1,.70,.22],a:1.3,g:-.15,drag:1.5})}else b.gl.material.opacity=(.028+.021*Math.sin(G.t*2.2))*(1+5*b.dk)}
 for(const o of OPTL){o.gl.visible=!o.t;if(!o.t){o.gl.quaternion.copy(cam.quaternion);o.gl.material.opacity=.20+.10*Math.sin(G.t*3.4)}}
 for(let i=LOOT.length-1;i>=0;i--){const l=LOOT[i];l.t0+=dt;const h=l.m.userData.h||{smg:.03,plate:.02,cash:.03,ammo:.05,frag:.04}[l.t],f=floorY(l.p.x,l.p.z,l.p.y)+h;l.v.y-=11*dt;const nx=l.p.x+l.v.x*dt,nz=l.p.z+l.v.z*dt,c=hits(V3(nx,l.p.y,nz),.08,.05);if(!c){l.p.x=nx;l.p.z=nz}else{l.v.x*=-.3;l.v.z*=-.3}l.p.y+=l.v.y*dt;if(l.p.y<f){l.p.y=f;l.v.y=Math.abs(l.v.y)>1?-l.v.y*.3:0;l.v.x*=.6;l.v.z*=.6}l.m.position.copy(l.p);const airborne=clamp((l.p.y-f)*4,0,1);
  if(l.t==='smg')l.m.visible=cam.position.distanceToSquared(l.p)<2500;
  l.m.rotation.set(l.t==='plate'?-Math.PI/2:airborne*(l.t==='smg'?.71:.36),l.r+airborne*.6,airborne*Math.sin(l.t0*5)*.65,'YXZ');
  if(l.shadow){l.shadow.castShadow=false;if(l.shadow.ground)l.shadow.ground(airborne,h);else l.shadow.visible=airborne<.01}
  if(P.mode!=='walk'||l.t0<.55)continue;const d=Math.hypot(l.p.x-P.p.x,l.p.z-P.p.z),y=Math.abs(l.p.y-P.p.y);if(l.t==='smg')continue;if(d<1.35&&y<1.6){if(l.t==='cash'){G.cash+=l.n;take(l,i,'$ '+l.n)}else if(l.t==='ammo'){W_.res+=l.n;take(l,i,'Ammo x '+l.n)}else if(l.t==='plate'){if(P.plates>=5)continue;P.plates++;take(l,i,'Armor Plate x1')}else if(l.t==='frag'){if(P.frags>=3)continue;P.frags++;take(l,i,'Frag x1')}}}}
function take(l,i,txt,k){scene.remove(l.m);LOOT.splice(i,1);const sample={cash:'cash',smg:'pick_gun',ammo:'pick_ammo',plate:'pick_armor'}[l.t]||'pick';play(sample,{v:l.t==='smg'?.93:.72,rv:.043});const[a,c]=INFO[k||l.t];pickup(a,txt,c);if(l.t!=='smg'&&LOOT.length<2)say('loot',1,.3,.2);hudGun()}
let act=null;function interact(){const previous=act;act=null;if(P.mode!=='walk'){$('act').style.opacity=0;return}const o=cam.position,d=V3(0,0,-1).applyQuaternion(cam.quaternion);let best=.80;const tryA=(p,r,txt,sub,f,b=0)=>{const v=V3().subVectors(p,o),l=v.length();if(l>r)return;const k=v.normalize().dot(d)+b;if(k>best){best=k;act={txt,sub,f,p}}};
 for(const D of DOORS){
  const door=doorAction(D,o,d,previous);
  if(door&&door.score>best){act=door;best=door.score}
 }
 for(const b of BOX)if(!b.o&&los(o,b.p))tryA(b.p,3.0,'OPEN','SUPPLY BOX',()=>openBox(b),.12);
 for(const l of LOOT)if(l.t==='smg'&&l.t0>.36&&!W_.next&&l.p.distanceToSquared(o)<8.41&&los(o,l.p.clone().add(V3(0,.035,0)))){
  const index=swapIndex(),prior=W_.slots[index];
  const action=(prior?'SWAP':'TAKE')+' · '+keyName(index?'Digit2':'Digit1');
  tryA(l.p,2.9,action,firearm(l.id).n,()=>takePrimary(l),.14)
 }
 for(const q of OPTL)if(!q.t)tryA(q.p,2.4,'TAKE',OPTS[q.k].n,()=>{q.t=1;q.g.visible=false;play('pick',{v:.7});pickup('opt',OPTS[q.k].n,INFO.opt[1]);if(!P.opts.includes(q.k))P.opts.push(q.k);P.lent=(P.lent||[]).filter(k=>k!==q.k);if(P.hasSmg){
  if(W_.cur==='smg'&&!W_.next&&W_.rel<=0)mountOptic(q.k);
  else{const slot=W_.slots[W_.activeSlot]?.id!=='pistol'?W_.activeSlot:1-W_.activeSlot;
   if(W_.slots[slot])W_.slots[slot].opt=q.k;
   if(W_.cur==='smg')setOptic(q.k)}
 }else{P.optNext=q.k;msg('SIGHT STORED: NEEDS A WEAPON',2.4)}},.16);
 hookActs(tryA);carActs(tryA);reviveActs(tryA);
 const e=$('act');if(act){e.style.opacity=1;if(!supplyHint(act,e)){e.dataset.card='';e.innerHTML=(act.sub?`<small>${act.sub.replace(/`(\w+)`/,(_,k)=>keyName(k))}</small>`:'')+`<i class="key">${keyName('KeyF')}</i> ${act.txt}`;}const v=act.door?V3(0,-.25,0):act.p.clone().project(cam);e.style.left=clamp(50+v.x*50,20,80)+'%';e.style.top=clamp(50-v.y*50,25,70)+'%';if(E.KeyF)act.f()}else e.style.opacity=0}
/* --- режимы --- */
function reset(){FIN.reset();resetField();resetStance();hookReset(1);carsReset();for(const e of EN){e.on=false;e.g.visible=false}resetGlass();for(const l of LOOT)scene.remove(l.m);LOOT.length=0;resetCases();for(const o of OPTL){o.t=0;o.g.visible=true}for(const D of DOORS){D.tgt=0;D.ang=0;D.vel=0;D.kicks=0;D.broken=0;D.g.visible=true;D.col.off=false}for(let i=PROPS.length-1;i>=0;i--)if(PROPS[i].door||PROPS[i].life||PROPS[i].gren){scene.remove(PROPS[i].mesh);CW.removeBody(PROPS[i].b);PROPS.splice(i,1)}DEC.blood.clear();
 Object.assign(P,{hp:100,ar:100,plates:2,frags:1,hasSmg:false,cr:false,slide:0,mode:'fall',yaw:0,pitch:-.62,roll:0,trauma:0,h:1.8,eye:1.66,step:0,mant:null,ads:0,plate:0,plQ:0,hurtT:9,sprint:false,runOn:false,tacOn:false,tac:0,tacE:1,tacK:0,run:0,sp:0,pull:0,lag:0,pr:0,yr:0,autoCr:false,opts:['iron','ring'],standardOpt:'iron',sniperOpt:'long',optNext:null,alt:240,autoA:46,cutT:9});setOptic('iron');P.p.set(rand(-22,22),240,66);P.v.set(0,-34,-14);Object.assign(P,{landT:0,prot:0,flag:0,gas:0,oob:0,sp_:null,resp:undefined});Object.assign(W_,{cur:'pistol',next:null,ammo:{smg:PRIMARY.karst.mag,pistol:GUNS.pistol.mag},res:START_RESERVE,rel:0,cd:0,sw:1,knife:0,gren:0});Object.assign(G,{time:0,kills:0,downs:0,left:0,deaths:0,zs:-1,leftN:undefined,cash:500,xp:0,shots:0,hits:0,heads:0,spawnT:2,spawned:0,multi:0,slow:0,hurt:0,arm:0,chFree:null});for(const s of[spr,csp])for(const k of['p','pv','r','rv'])s[k].set(0,0,0);G.boxCount=0;selectPrimary(SET.primary);newLoadout();G.chute.visible=false;G.plane.position.set(P.p.x+4,P.p.y+9,P.p.z+8);$('feed').innerHTML=$('bans').innerHTML=$('picks').innerHTML='';hudGun()}
/* новый матч: режим, число ботов и зерно; в сети их присылает хозяин комнаты */
function newMatch(o){SniperHit.reset();BoltRig.reset();WATCH.stop();P.rvBy=null;DECK.launch();MD=MODES[o.mode]||MODES.br;G.seed=o.seed;G.done=0;G.over=false;if(P.mode!=='fall')P.mode='fall';reset();P.team=o.team;for(const b of BOTS)b.e=null;G.hum=[{team:o.team},...NET.list().map(q=>({team:q.team}))];Object.assign(P,{back:0,rvq:null,wound:false,fate:''});WATCH.pick=null;roster(o.bots,o.mode,o.seed,G.hum);G.tot=1+NET.list().length+BOTS.length;MD.start();if(o.el)G.time=o.el;if(MD===MODES.ctf){P.p.copy(MD.base(P.team));respawnP();P.landT=2;bigMsg(TN[P.team]+' TEAM');toastMsg('TAKE THE ENEMY FLAG, BRING IT TO YOUR BASE')}document.body.dataset.m=o.mode;hudMode();if(MD!==MODES.story)prepareFlight()}
function start(net){DECK.leave();setPage('',0);audioInit();const nw=G.state!=='pause'||net===1;if(nw&&net!==1)newMatch({mode:SET.mode,bots:SET.bots,seed:Math.random()*1e9|0,team:SET.mode==='ctf'?1:0});G.state='play';if(nw&&MD!==MODES.story&&MD!==MODES.ctf&&P.mode!=='plane')say('jump',2,1,.9);document.body.className='play';if(net!==1||navigator.userActivation&&navigator.userActivation.isActive)lock();hudScale()}
const mute=()=>{window.CH1?.mute();FINSND.pause();if(AC)carMute();if(AC)for(const n of[windN,windF,planeN])n.gain.setTargetAtTime(0,AC.currentTime,.05)};
function pause(){cancelStanceInput();if(G.state!=='play')return;resetAim();setPage('',0);G.state='pause';document.body.className='menu paused';$('ttl').textContent='Пауза';$('sub').textContent=(MD===MODES.ctf?`Счёт ${SC[1]} : ${SC[2]}`:'В живых: '+G.left)+(NET.on?'. Матч идёт дальше, игра по сети не останавливается':'');$('go').textContent='Продолжить';$('backToBase').hidden=NET.on;gmUi();mute()}
function endGame(win,w){if(G.state!=='play'&&G.state!=='pause')return;resetAim();FIN.reset();G.over=true;setPage('',0);G.state='end';document.body.className='menu end';try{document.exitPointerLock()}catch{}const cf=MD===MODES.ctf;$('ttl').textContent=w&&w.lost?'Связь потеряна':w&&w.team===0?'Ничья':win?'Победа':cf?'Поражение':'Ты выбыл';$('sub').textContent=`${cf?`Счёт ${SC[1]} : ${SC[2]}. `:win?'':`Место ${G.place||G.left+1} из ${G.tot}. `}Устранено ${G.kills}, точность ${G.shots?Math.min(100,Math.round(G.hits/G.shots*100)):0}%, в голову ${G.heads}, ${G.xp} XP`;$('go').textContent='Ещё раз';$('backToBase').hidden=NET.on;mute();if(NET.on){lobby();setPage('net',0)}gmUi();if(win)play('streak',{v:.9})}
/* общий выход в лобби: возвращаются все, комната и голосовой чат остаются */
function toLobby(){window.CH1?.deactivate();resetAim();WATCH.stop();FIN.reset();NET.play=null;G.done=1;G.over=true;if(G.state==='play'||G.state==='pause')mute();G.state='menu';document.body.className='menu';try{document.exitPointerLock()}catch{}$('backToBase').hidden=true;$('ttl').textContent='Точка высадки';$('go').textContent='Играть';modeNote();const tale=MD===MODES.story;if(tale)STORYMENU.duo(NET.on);setPage(tale&&!NET.on?'camp':'net',0);lobby('');if(NET.cfg?.mode!=='story')netCfg()}
$('lby').onclick=$('nLob').onclick=()=>NET.ctl({t:'lobby'});
// режим, карта и боты: один и тот же блок стоит на главном экране, в паузе и в сетевой комнате
function gmUi(){const g=$('gm'),net=NET.on&&$('menu').dataset.p==='net',at=net?$('nGm'):$('sub');if(net?g.parentNode!==at:g.previousElementSibling!==at)net?at.append(g):at.after(g);const c=NET.on&&!NET.host&&NET.cfg||{mode:SET.mode,map:SET.map,bots:SET.bots},gu=NET.on&&!NET.host,lv=NET.on&&NET.live()&&G.state!=='end';
 for(const r of g.querySelectorAll('[name=gmode],[name=gmap]')){r.checked=r.value===String(r.name==='gmode'?c.mode:c.map);r.disabled=gu||lv}for(const r of document.querySelectorAll('[name=gff]')){r.checked=r.value===String(gu?NET.cfg.ff:SET.ff);r.disabled=gu||lv}for(const r of g.querySelectorAll('[name=primary]'))r.disabled=lv||G.state==='pause'&&MD===MODES.ctf;const b=$('sBots');b.value=c.bots;b.disabled=gu;$('sBotsv').textContent=c.bots?c.bots:'без ботов';
 $('nQ').textContent=gu?'Режим, карту и ботов выбирает хозяин комнаты.':lv?'Ботов можно менять прямо сейчас. Режим и карту меняют в лобби.':'';let need=0;try{need=+sessionStorage.tv_n||0;if(need&&NET.on&&(!NET.host||NET.peers.size>=need||lv)){sessionStorage.removeItem('tv_n');need=0}}catch{}if(need&&NET.on)$('nQ').textContent=`Вернулись ${NET.peers.size} из ${need}. Остальные ещё загружают карту, они войдут сами.`;const on=NET.on&&G.state!=='menu'&&G.state!=='load';$('lby').hidden=$('nLob').hidden=!on}
$('backToBase').onclick=()=>{if(!NET.on&&(G.state==='pause'||G.state==='end')){carryLoadout(MAPID);location.reload()}};
$('go').onclick=()=>{if(NET.on&&G.state!=='pause')setPage('net');else start()};
function setPage(k,f=1){
 const n=$('menu'),was=n.dataset.p,controls=k==='kb';
 if(capt)captEnd();
 if(controls)k='set';
 if(k)n.dataset.p=k;else delete n.dataset.p;
 n.scrollTop=0;gmUi();WIFI.browse();DECK.stopVoice();if(!k&&G.state==='menu')DECK.refresh();
 if(k==='set')SETTINGS.show(controls?'controls':undefined,f);
 else if(f)$(k==='camp'?'cmSoloGo':k==='net'?'bck3':was==='net'||was==='camp'?'opw':'ops').focus({preventScroll:true})
}
$('ops').onclick=()=>setPage('set');
$('bck').onclick=()=>setPage();$('bck3').onclick=()=>WIFI.back();
$('opw').onclick=()=>G.state==='menu'?STORYMENU.open():setPage('net');
addEventListener('keydown',e=>{
 if(e.code==='Escape'&&$('menu').dataset.p&&G.state!=='play'){e.preventDefault();if($('menu').dataset.p==='net')WIFI.back();else setPage()}
});
buildKeys();
/* --- настройки --- */
{const sl=(id,k,f)=>{const e=$(id),v=$(id+'v'),up=()=>{v.textContent=f(SET[k])};e.value=SET[k];up();e.oninput=()=>{SET[k]=+e.value;up();saveSet();if(k==='vol'&&G.mg)G.mg.gain.value=SET.vol;if(k==='talk')TALK.vol();if(k==='music')LobbyMusic.volume()}};sl('sFov','fov',v=>v+'°');sl('sSens','sens',v=>v.toFixed(2));sl('sVol','vol',v=>Math.round(v*100)+'%');sl('sMusic','music',v=>Math.round(v*100)+'%');sl('sTalk','talk',v=>v>0?Math.round(v*100)+'%':'не слышно');sl('sBlur','blur',v=>Math.round(v*100)+'%');
 for(const r of document.querySelectorAll('[name=shift]')){r.checked=r.value===SET.shift;r.onchange=()=>{SET.shift=r.value;P.runOn=P.tacOn=false;saveSet()}}
 for(const r of document.querySelectorAll('[name=aim]')){r.checked=r.value===SET.aim;r.onchange=()=>{SET.aim=r.value;resetAim();saveSet()}}
 const toggle=(id,key,on,off)=>{
  const input=$(id),label=$(id+'v');
  const sync=()=>{input.checked=!!SET[key];label.textContent=input.checked?on:off};
  input.onchange=()=>{
   SET[key]=input.checked?1:0;
   if(key==='voice'&&!SET.voice&&G.vs)hush(G.vs);
   sync();saveSet()
  };
  sync()
 };
 toggle('sAuto','auto','На малой высоте','Только вручную');
 toggle('sVoice','voice','Включены','Выключены');
 const n=$('sName');n.value=SET.name||'';n.oninput=()=>{SET.name=n.value.replace(/[<>&"]/g,'').trim().slice(0,14);saveSet()}}
/* --- выбор режима, карты и числа ботов; сетевая комната --- */
{const seg=(n,k,f)=>{for(const r of document.querySelectorAll(`[name=${n}]`)){r.checked=String(SET[k])===r.value;r.onchange=()=>{SET[k]=isNaN(+r.value)?r.value:+r.value;saveSet();f&&f();netCfg()}}};SET.map=MAPID;seg('gmode','mode',()=>modeNote());seg('gmap','map',()=>{if(!NET.on)goMap(SET.map)});seg('gff','ff');const b=$('sBots'),up=()=>{$('sBotsv').textContent=SET.bots?SET.bots:'без ботов'};b.value=SET.bots;up();b.oninput=()=>{SET.bots=+b.value;up();saveSet()};b.onchange=()=>{const lv=NET.live()&&G.state!=='end';if(lv&&MD&&NET.auth()){setBots(SET.bots);NET.cfg.bots=SET.bots;netEv('bots',{n:SET.bots})}if(!lv)netCfg()};
 const a=$('sName'),n=$('nName');n.value=a.value;
 n.oninput=()=>{a.value=n.value;a.dispatchEvent(new Event('input'));a.dispatchEvent(new Event('change'))};
 n.onfocus=()=>{n.value=a.value};
 $('nGo').onclick=()=>{audioInit();netStart()};WIFI.init();GRAPHICS.init()}
$('nTalk').onclick=()=>TALK.set(!TALK.on);addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||keyMap(e.code)!=='KeyB'||!NET.on||/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)&&document.activeElement.type==='text')return;audioInit();TALK.set(!TALK.on)});
function modeNote(){const c=SET.mode==='ctf';$('sub').textContent=c?'Две команды. Забери чужой флаг и донеси до своей базы, до трёх очков':'Выбранное оружие будет в первом открытом кейсе'}
/* --- цикл --- */
function sim(dt){G.t+=dt;if(MD===MODES.story&&window.CH1?.active){G.time+=dt;CH1.tick(dt);for(const k in E)E[k]=0;return}if(P.mode==='plane'){stepFlight(dt);return}farWar(dt);if(planeN)planeN.gain.setTargetAtTime(P.mode==='fall'?clamp((P.p.y-150)/90,0,1)*.6:0,AC.currentTime,.3);G.time+=dt;P.prot=Math.max(0,(P.prot||0)-dt);if(!FIN.busy()){updHook(dt);updPlayer(dt)}updCars(dt);P.landT=P.mode==='fall'||P.mode==='chute'||P.mode==='drop'?0:(P.landT||0)+dt;if(!FIN.busy()){interact();updWeapon(dt)}
 for(const D of DOORS){
  if(D.broken)continue;
  if(D.soft&&D.tgt){D.vel+=(D.tgt-D.ang)*16*dt;D.vel*=Math.exp(-5*dt)}
  else{const fast=Math.abs(D.vel)>6;D.vel+=(D.tgt-D.ang)*(fast?18:70)*dt;D.vel*=Math.exp(-(fast?1.6:8)*dt)}
  const a0=D.ang;D.ang+=D.vel*dt;
  if(D.tgt===0&&a0*D.ang<0){D.ang=0;D.vel=0;if(D.sh){D.sh=false;play('doorshut',{v:.85,pos:D.c})}}
  if(Math.abs(D.ang)>2.05){
   D.ang=2.05*Math.sign(D.ang);
   if(Math.abs(D.vel)>5){
    const edge=D.h.clone().add(V3(Math.cos(D.ang),1,-Math.sin(D.ang)));
    play('im_wood',{v:.72,pos:edge,r:.82});play('thud',{v:.55,pos:edge,r:.9});
    if(D.c.distanceTo(cam.position)<3)P.trauma=Math.min(1,P.trauma+.12)
   }
   // Ограничитель гасит импульс, створка чуть отскакивает, оставляя проход свободным.
   D.vel=-Math.sign(D.ang)*Math.min(Math.abs(D.vel)*.14,2.7)
  }
  D.g.rotation.y=D.ang
 }
 MD.tick(dt);updAll(dt);FIN.tick(dt);animFlags(dt);NET.tick(dt);
 updatePlayerBody();PB.velocity.set(P.v.x,0,P.v.z);CW.step(1/60,dt,3);for(let i=PROPS.length-1;i>=0;i--){const p=PROPS[i];if(!p.gren&&!flat0(p.b.position.x,p.b.position.z)&&p.b.sleepState!==2){const q=p.b.position,g=gY(q.x,q.z)+.05;if(q.y<g){q.y=g;const v=p.b.velocity;if(v.y<0)v.y*=-.25;v.x*=.9;v.z*=.9;p.b.angularVelocity.scale(.9,p.b.angularVelocity)}}p.mesh.position.copy(p.b.position);p.mesh.quaternion.copy(p.b.quaternion);let rm=false;if(p.gren){p.gren-=dt;if(p.gren<=0){if(!p.rem)boom(p.mesh.position.clone());rm=true}}if(p.life&&(p.life-=dt)<=0)rm=true;if(rm){scene.remove(p.mesh);CW.removeBody(p.b);PROPS.splice(i,1)}}
 updLoot(dt);updGlass(dt);updShells(dt);updTracers(dt);PN.update(dt);PA.update(dt);WATCH.view(dt);FIN.camera(dt);hookRope(dt);if(P.mode==='car')carCam(dt);updChute(dt);updFx(dt);updSun();if(seaM)seaM.userData.t&&(seaM.userData.t.value=G.t);{const k=P.gas||0;scene.fog.density=lerp(PORT?.0022:.00217,.024,k);scene.fog.color.setRGB(lerp(.21,.10,k),lerp(.41,.36,k),lerp(.54,.74,k));$('gas').style.opacity=k*.55}
 if(G.chFree){const c=G.chFree;c.t+=dt;if(c.t>2.4){G.chFree=null;G.chute.visible=false}else{const k=c.t;G.chute.visible=true;G.chute.position.set(c.p.x+Math.sin(c.r)*(1.6*k+k*k*2),c.p.y+k*2.2-k*k*.7,c.p.z+Math.cos(c.r)*(1.6*k+k*k*2));G.chute.rotation.set(-k*.75,c.r,Math.sin(k*4)*.22);G.chute.scale.set(1-k*.18,Math.max(.25,1-k*.34),1-k*.1)}}else if(P.mode==='chute')0;
 if(P.inn>.5&&Math.random()<dt*9){const q=cam.position;PN.add(V3(q.x+rand(-3,3),q.y+rand(-1,1),q.z+rand(-3,3)),V3(rand(-.05,.05),rand(-.04,.04),rand(-.05,.05)),{life:4,s0:.008,s1:.012,c:[1,.92,.75],a:.5,drag:0})}
 G.hurt=Math.max(0,(G.hurt||0)-dt*1.4);G.arm=Math.max(0,(G.arm||0)-dt*(G.arm>.75?1.5:.62));G.bl=Math.max(0,(G.bl||0)-dt*(G.bl>.5?.42:.24));DEC.blood.update(dt);G.white=Math.max(0,(G.white||0)-dt*1.6);if(P.hp<35&&P.mode!=='dead'){G.hb=(G.hb||0)-dt;if(G.hb<=0){G.hb=.85;play('heart',{v:.9,rv:0})}}if(mT>0&&(mT-=dt)<=0)msg('');
 updateSkydive(dt);for(const k in E)E[k]=0}
let qUp=0,qBad=0,bRad=0,last=0,ft=16,qT=0,hudT=0,pyaw=0,ppit=0;function frame(now){requestAnimationFrame(frame);
 // меню и пауза не должны занимать видеокарту: 30 и 8 кадров в секунду
 if(G.state!=='play'&&(!NET.on||G.state==='menu')&&now-last<(G.state==='pause'?120:G.state==='hold'?0:30))return;let dt=clamp((now-last)/1000||.016,.001,.05);const raw=(now-last);last=now;if(document.hidden||G.state==='load')return;const live_=G.state==='play'||NET.on&&G.state==='pause';G.ts=1;if(G.hs>0){G.hs-=dt;G.ts=.06}G.rb=Math.max(0,(G.rb||0)-dt*2.6);
 if(live_){if(G.slow>0){G.slow-=dt;G.ts=.32}sim(dt*G.ts);hudT-=dt;if(MD!==MODES.story&&hudT<=0){hudT=.033;drawHud()}ft=lerp(ft,raw,.04);qT+=dt;if(GRAPHICS.cfg.auto&&qT>2.5){qT=0;if(ft>21&&QS>.65){QS=Math.max(.65,QS*.85);qUp=G.t+(qBad+=12);resize()}else if(ft<17.6&&QS<1&&G.t>qUp){QS=Math.min(1,QS/.85);qUp=G.t+8;resize()}}}
 else if(G.state==='menu'){G.t+=dt;DECK.render(dt);return}
 if(window.CH1?.active&&MD===MODES.story){CH1.render();return}
 rig.visible=!FIN.stowed()&&G.state!=='menu'&&G.state!=='end'&&WATCH.rig&&(P.mode!=='spec'&&(P.mode!=='dead'||P.wound)||WATCH.on)&&P.mode!=='plane'&&P.mode!=='car';const u=pBlur.uniforms,pl=G.state==='play',dy=FIN.active()?Math.sin(cam.rotation.y-pyaw):cam.rotation.y-pyaw,dp=cam.rotation.x-ppit;pyaw=cam.rotation.y;ppit=cam.rotation.x;const kb=pl&&P.mode!=='plane'?(FIN.active()?.16:.42)*SET.blur*clamp(.016/dt,.3,2):0,fh=cam.fov*D2;u.v.value.set(clamp(-dy/(fh*cam.aspect)*kb,-.05,.05),clamp(dp/fh*kb,-.05,.05));
 const spd=Math.hypot(P.v.x,P.v.z);bRad=damp(bRad,pl?SET.blur*(P.mode==='fall'?.131*clamp(-P.v.y/52,0,1):P.mode==='drop'?.06:P.mode==='car'?.026*clamp((spd-8)/15,0,1):P.slide>0?.046*clamp(spd/8,0,1):HK.st===3?.042*clamp(P.v.length()/18,0,1):P.run*(.010+.020*P.tacK)*clamp(spd/7,0,1.2))+Math.min(.05,Math.max(0,csp.r.length()-.01)*.6)*SET.blur:0,9,dt);u.rad.value=bRad*(1+.10*Math.sin(P.gp*2)*P.run)+(pl?.13*Math.min(1.4,G.rb||0)*SET.blur:0);u.t.value=now*.001%7;pBlur.enabled=u.v.value.lengthSq()>4e-7||u.rad.value>.002;updFlare(dt);
 const q=pGrade.uniforms;q.t.value=now*.001%10;q.hurt.value=G.hurt||0;q.low.value=G.state==='play'||G.state==='end'?clamp(1-P.hp/45,0,1)*(WATCH.on?0:1):0;q.white.value=G.white||0;G.gz=Math.max(0,(G.gz||0)-dt*1.7);q.gas.value.set(clamp((P.gas||0)*(P.mode==='dead'?0:1),0,1),G.gz);q.arm.value=clamp(G.arm||0,0,1);q.bl.value=clamp(G.bl||0,0,1);if(scopeOn&&pl){const s=R.shadowMap.autoUpdate,b=G.chute.visible;R.shadowMap.autoUpdate=false;R.setRenderTarget(scopeRT);R.clear();R.render(scene,scam);R.setRenderTarget(null);R.shadowMap.autoUpdate=s}comp.render(dt);SniperHit.draw()}
(async()=>{const st=t=>{$('sub').textContent=t};try{const nf=()=>new Promise(r=>setTimeout(r,20));st('Загружаю текстуры…');await nf();await loadTex();st('Собираю мир…');await nf();await buildWorld();await finishDoors();st('Готовлю физику…');await nf();PN=new Particles(1400,false);PA=new Particles(420,true);buildDecals();buildVM();buildFlight();selectPrimary(SET.primary);setupArsenal();buildChute();buildShells();buildPhysics();buildNav();buildFx();buildLoot();buildModes();buildHook();buildIcons();hudScale();buildCars();MD=MODES[SET.mode]||MODES.br;for(let i=0;i<8;i++)mkEnemy();
 {const mp={};rig.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){const k=o.material.uuid;o.material=mp[k]||(mp[k]=o.material.clone());o.receiveShadow=o.castShadow=true;o.frustumCulled=false}});VMM.push(...Object.values(mp));for(const k of['arm_sleeve','arm_glove'])if(mp[M[k].uuid])M[k]=mp[M[k].uuid];setKit();finishViewMaterials()}
 buildPost();GRAPHICS.ready();if(document.fonts)document.fonts.load('20px "Share Tech Mono"').catch(()=>{});for(const e of EN)e.g.visible=true;
 // Программы видеокарты собираем сразу под тот холст, на который рисует игра, и параллельно: иначе треть собиралась дважды
 {R.setRenderTarget(comp.A);const a=R.compileAsync(scene,cam),b=R.compileAsync(vs,vcam);R.setRenderTarget(null);await Promise.all([a,b])}
 comp.render(.016);G.state='menu';for(const e of EN)e.g.visible=false;modeNote();DECK.render(.016);SniperHit.prepare();$('go').disabled=false;$('go').textContent='Играть';lobby();WIFI.boot();
 // файлы игры остаются в браузере, а вторая карта докачивается заранее: смена карты в комнате ничего не качает
 LATE.ready();SAVE.boot()}catch(e){console.error(e);st('Ошибка загрузки: '+e.message)}})();requestAnimationFrame(frame);

/* хозяин комнаты считает ботов и в свёрнутой вкладке: таймер в воркере не засыпает */
{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));let bl=0;w.onmessage=()=>{const n=performance.now();if(!NET.on||G.state!=='play'&&G.state!=='pause'||n-Math.max(last,0)<200){bl=n;return}let dt=Math.min(.3,(n-bl)/1000);bl=n;G.ts=1;while(dt>.001){sim(Math.min(dt,.05));dt-=.05}}}
