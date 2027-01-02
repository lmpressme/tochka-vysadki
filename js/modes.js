/* ===== РЕЖИМЫ: королевская битва с газом и захват флага; состав ботов ===== */
let MD=null,BOTS=[];const TC=[null,0x2f7dff,0xff3b28],TCS=['#fff','#58a6ff','#ff5a45'],TN=['','BLUE','RED'];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const actor=id=>id==null?null:id===NET.id?P:EN.find(e=>e.on&&e.id===id&&e.st!=='dead')||null,everyone=()=>[P,...EN.filter(e=>e.on&&e.st!=='dead')],standing=a=>a===P?P.mode!=='dead'&&P.mode!=='spec':a.st!=='dead',spot3=(x,z)=>V3(x,gY(x,z),z);
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
/* --- газ: пять сужений, круги считаются из общего зерна и одинаковы у всех игроков --- */
const ZN={L:[],x:0,z:0,r:999,nx:0,nz:0,nr:0,st:0,left:0,mv:false},ZS=[[55,32,.56],[34,26,.33],[28,20,.18],[22,18,.08],[16,18,0]];let gasM;
function zoneInit(seed){const q=rng(seed),R0=PORT?108:146;let x=0,z=PORT?-8:4,r=R0;ZN.L=[[x,z,r]];for(const[,,k]of ZS){const nr=R0*k,a=q()*6.283,d=Math.sqrt(q())*(r-nr)*.8;x=clamp(x+Math.cos(a)*d,-NWX*.62,NWX*.62);z=clamp(z+Math.sin(a)*d*.8,-NWZ*.6,PORT?16:NWZ*.6);r=nr;ZN.L.push([x,z,r])}zoneAt(0)}
function zoneAt(t){let i=0;for(;i<ZS.length;i++){const[w,s]=ZS[i],a=ZN.L[i],b=ZN.L[i+1];if(t<w){Object.assign(ZN,{x:a[0],z:a[1],r:a[2],nx:b[0],nz:b[1],nr:b[2],st:i,left:w-t,mv:false});return}t-=w;if(t<s){const k=t/s;Object.assign(ZN,{x:lerp(a[0],b[0],k),z:lerp(a[1],b[1],k),r:lerp(a[2],b[2],k),nx:b[0],nz:b[1],nr:b[2],st:i,left:s-t,mv:true});return}t-=s}const b=ZN.L[i];Object.assign(ZN,{x:b[0],z:b[1],r:0,nx:b[0],nz:b[1],nr:0,st:i,left:0,mv:false})}
const inGas=p=>MD.zone&&Math.hypot(p.x-ZN.x,p.z-ZN.z)>ZN.r;
function buildModes(){const g=new T.CylinderGeometry(1,1,1,160,1,true);gasM=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:NZ},T:{value:0},r:{value:100}},vertexShader:'varying vec3 w;varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 w;varying vec2 u;varying float d;uniform sampler2D t;uniform float T,r;void main(){float a=u.x*r*.42;vec2 q=vec2(a,w.y*.05);float n=texture2D(t,q*.21+vec2(T*.006,-T*.013)).r*.55+texture2D(t,q*.63+vec2(-T*.017,-T*.024)).g*.30+texture2D(t,q*1.9-vec2(0.,T*.05)).b*.15;float h=smoothstep(46.,4.,w.y+n*16.);float k=smoothstep(.30,.72,n)*h;float f1=texture2D(t,vec2(a*.55,w.y*.012-T*.045)).r,f2=texture2D(t,vec2(a*.31+.37,w.y*.020-T*.028)).g;float fil=pow(clamp(1.-abs(f1-f2)*7.,0.,1.),3.)*h;float ft=exp(-max(w.y,0.)*.55);vec3 c=mix(vec3(.03,.16,.46),vec3(.22,.62,1.),smoothstep(.36,.75,n));c+=vec3(.42,.86,1.)*(fil*.85+ft*.55);gl_FragColor=vec4(c,clamp(k*.52+h*.13+fil*.40+ft*.36*h,0.,.88)*smoothstep(.2,5.,d));}'}));gasM.frustumCulled=false;gasM.renderOrder=4;gasM.visible=false;scene.add(gasM);for(const t of[1,2])FL[t]=mkFlag(t)}
/* --- флаги --- */
// Восстановление идёт и при движении, и за рулём. Урон прерывает его.
// Собственный таймер не зависит от коррекции сетевых часов хозяином.
const FLAG_ARMOR={max:150,delay:5,rate:50};
function tickFlagArmor(dt){
 if(!standing(P)||G.done||P.ar>=FLAG_ARMOR.max)return;
 const wait=Math.min(dt,P.armorWait);
 P.armorWait-=wait;
 if(dt<=wait)return;
 const value=P.ar+FLAG_ARMOR.rate*(dt-wait);
 P.ar=value>=FLAG_ARMOR.max-1e-6?FLAG_ARMOR.max:value;
 if(P.ar===FLAG_ARMOR.max)play('pick_armor',{v:.32,rv:0})
}
const FL=[null,null,null],SC=[0,0,0];
function mkFlag(t){const g=new T.Group(),pole=new T.Mesh(new T.CylinderGeometry(.022,.028,2.5,10).translate(0,1.25,0),M.bright),cg=new T.PlaneGeometry(1.25,.82,16,6);cg.translate(.64,2.0,0);const tex=canvas(256,168,(c,w,h)=>{c.fillStyle=t===1?'#1559d8':'#d2281a';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.save();c.translate(w/2,h/2);if(t===1){c.beginPath();for(let i=0;i<3;i++){c.moveTo(-46,30-i*28);c.lineTo(0,-4-i*28+8);c.lineTo(46,30-i*28);c.lineTo(46,14-i*28);c.lineTo(0,-20-i*28+8);c.lineTo(-46,14-i*28)}c.fill()}else{c.rotate(Math.PI/4);c.fillRect(-32,-32,64,64);c.fillStyle='#d2281a';c.fillRect(-18,-18,36,36);c.fillStyle='#fff';c.fillRect(-7,-7,14,14)}c.restore()});const cl=new T.Mesh(cg,std({map:tex,side:T.DoubleSide,roughness:.75}));cl.castShadow=pole.castShadow=true;g.add(pole,cl);
 const h=WORLD.flags[t-1],home=V3(h[0],0,h[1]);home.y=floorY(h[0],h[1],.6);const ring=new T.Mesh(new T.RingGeometry(1.45,1.62,56).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(TC[t]).multiplyScalar(2.4),transparent:true,opacity:.8,depthWrite:false}));ring.position.copy(home).y+=.03;const beam=new T.Mesh(new T.CylinderGeometry(.55,.75,9,24,1,true).translate(0,4.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(TC[t])}},vertexShader:'varying float h;void main(){h=position.y/9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*.55,pow(clamp(1.-h,0.,1.),2.2)*.42);}'}));beam.position.copy(home);scene.add(g,ring,beam);g.visible=ring.visible=beam.visible=false;return{t,g,cl,ring,beam,home,p:home.clone(),st:0,by:null,tm:0,rot:t===1?.4:3.5}}
function setFlag(t,st,by,p,quiet){const f=FL[t];if(f.by)f.by.flag=0;f.st=st;f.by=st===1?by:null;if(f.by)f.by.flag=t;if(st===0)f.p.copy(f.home);if(st===2){f.p.copy(p);f.p.y=floorY(p.x,p.z,p.y+.4);f.tm=20}if(quiet)return;
 const me=by===P,my=t===P.team;if(st===1){bigMsg(me?'YOU HAVE THE FLAG':my?'YOUR FLAG IS TAKEN':'FLAG TAKEN');play(my?'down':'streak',{v:.5,rv:0});if(me)xp(150,'FLAG TAKEN')}else if(st===2){msg(my?'YOUR FLAG IS DROPPED':'ENEMY FLAG IS DROPPED',2)}else if(by){msg(my?'YOUR FLAG RETURNED':'ENEMY FLAG RETURNED',2);play('pick',{v:.6,rv:0});if(me)xp(120,'FLAG RETURNED')}
 if(NET.auth())netEv('flag',{t,s:st,b:by?by===P?NET.id:by.id:null,p:rv3(f.p)})}
function addScore(team,by){SC[team]++;const w=team===P.team;bigMsg(w?'POINT: '+TN[team]:TN[team]+' SCORES');play(w?'elim':'down',{v:.8,rv:0});if(by===P)xp(500,'FLAG CAPTURE');if(w)say('win',3,.8,.3);netEv('score',{s:SC.slice(1),t:team,b:by===P?NET.id:by.id});if(SC[team]>=3)finish({team})}
function animFlags(dt){for(const t of[1,2]){const f=FL[t],on=MD===MODES.ctf;f.ring.visible=f.beam.visible=on;f.g.visible=on&&f.by!==P;if(!on)continue;f.beam.position.copy(f.st===0?f.home:f.p);f.beam.visible=f.by!==P;const a=f.cl.geometry.attributes.position,T_=G.t,sp=f.by?.10:.055;for(let i=0;i<a.count;i++){const u=(a.getX(i)-.015)/1.25;a.setZ(i,Math.sin(u*7-T_*(f.by?11:6)+a.getY(i)*1.4)*sp*u*1.6)}a.needsUpdate=true;f.cl.geometry.computeVertexNormals();
 if(f.by){const e=f.by;if(e!==P){f.p.copy(e.p);f.g.position.copy(e.j.chest).add(V3(Math.sin(e.yaw)*.24,-1.05,Math.cos(e.yaw)*.24));f.g.rotation.set(0,e.yaw+1.57,-.18)}else f.p.copy(P.p)}else{f.g.position.copy(f.p);f.g.rotation.set(f.st===2?.35:0,f.rot,f.st===2?.25:0)}}}
/* --- режимы --- */
const poi=()=>{const h=pick(HOUSES),x=rand(h[0]+1,h[2]-1),z=rand(h[1]+1,h[3]-1);return Math.random()<.45?{x,z}:Math.random()<.5&&BOX.length?(b=>({x:b.p.x,z:b.p.z}))(pick(BOX)):randFree(0,0,0,70,0)};
const MODES={
br:{n:'BATTLE ROYALE',downs:true,loot:true,zone:true,
 start(){zoneInit(G.seed);gasM.visible=true;for(const b of BOTS){b.t=rand(5,27);b.near=Math.random()<.36}},
 tick(dt){zoneAt(G.time);const k=ZN.r;gasM.position.set(ZN.x,22,ZN.z);gasM.scale.set(Math.max(k,.01),64,Math.max(k,.01));gasM.material.uniforms.T.value=G.t;gasM.material.uniforms.r.value=Math.max(6,Math.round(k/6)*6);gasM.visible=k>.05;
  if(ZN.mv&&G.zs!==ZN.st){G.zs=ZN.st;bigMsg('ZONE IS CLOSING');play('down',{v:.5,r:.6,rv:0})}
  G.gT=(G.gT||0)-dt;const tick=G.gT<=0;if(tick)G.gT=.5;const dm=[3,4,6,9,13,18][ZN.st]*.5*2;P.gas=damp(P.gas||0,standing(P)&&P.p.y<60&&inGas(P.p)?1:0,3,dt);if(tick&&standing(P)&&P.p.y<60&&inGas(P.p))gasHurt(dm);
  if(NET.auth()){if(tick)for(const e of EN)if(e.on&&e.bot&&!e.net&&(e.st==='hunt'||e.st==='down')&&inGas(e.p))damageEnemy(e,dm,'gas',e.j.chest.clone(),V3(0,-.1,0),null);
   for(const b of BOTS)if(b.alive&&!b.e&&G.time>b.t){let p=null;for(let i=0;i<24&&!p;i++){const q=b.near&&standing(P)?randFree(P.p.x,P.p.z,13,40):randFree(0,0,0,PORT?72:80);if(EN.every(e=>!e.on||e.st==='dead'||d2(e.p,q)>9)&&d2(P.p,q)>11&&(!b.near||i>16||true))p=q}if(p)dropIn(b,p)}}
  downTick(dt);this.count()},
 count(){const L=[];if(standing(P))L.push(P.team||'me');for(const q of NET.list())if(q.alive)L.push(q.team||'p'+q.id);let bn=0;for(const b of BOTS)if(b.alive){bn++;L.push('b'+b.id)}G.left=NET.on&&!NET.host?G.leftN??L.length:L.length;if(!NET.auth()||G.state==='end'||G.time<=3||G.done)return;if(squad()&&!standing(P)&&!mates().length){finish({team:null,id:'bots'});return}if(G.tot>1&&(BOTS.length||!squad())&&new Set(L).size<=1)finish({team:null,id:L[0]})},
 rush:e=>inGas(e.p)||ZN.mv&&Math.hypot(e.p.x-ZN.nx,e.p.z-ZN.nz)>ZN.nr+6,
 // вдали от игрока боты дерутся не с каждым встречным, иначе матч кончается за минуту
 truce:(e,a)=>a!==P&&!a.net&&e.d>42&&a.d>42&&G.left>4&&ZN.st<3&&((e.id+a.id)*7+(G.time/22|0)*5)%9>0,
 goal(e){if(Math.hypot(e.p.x-ZN.nx,e.p.z-ZN.nz)>ZN.nr*.9||ZN.st>1){const a=Math.atan2(e.p.z-ZN.nz,e.p.x-ZN.nx)+rand(-.9,.9),r=ZN.nr*Math.sqrt(rand(.05,.75)),k=freeNear(ZN.nx+Math.cos(a)*r,ZN.nz+Math.sin(a)*r,30);return{x:k<0?ZN.nx:cX(k),z:k<0?ZN.nz:cZ(k)}}for(let i=0;i<14;i++){const q=i<9&&Math.random()<.5?randFree(0,0,0,PORT?70:78,0):poi();if(Math.hypot(q.x-ZN.nx,q.z-ZN.nz)<ZN.nr&&d2(q,e.p)<58)return q}return randFree(e.p.x,e.p.z,6,30,0)},
 drop(){},kill(by,v){if(v.bot&&!v.net)v.bot.alive=false;if(v.net)NET.fell(v.net)},
 died(by){G.place=G.left;P.back=BACK;this.count();if(squad())return;if(NET.on){setTimeout(()=>{if(G.state==='play'||G.state==='pause')spectate(by)},2100)}else setTimeout(()=>endGame(false),2100)}},
ctf:{n:'CAPTURE THE FLAG',downs:false,loot:false,zone:false,
 start(){G.flagPrimary=SET.primary;gasM.visible=false;SC[1]=SC[2]=0;for(const t of[1,2])setFlag(t,0,null,null,1);const R=['a','a','d','m'],c=[0,0,0];for(const b of BOTS){b.role=R[c[b.team]++%4];b.t=rand(.2,2)}},
 base(t){const f=FL[t],s=t===1?-1:1;for(let i=0;i<40;i++){const x=f.home.x+s*rand(-1,5),z=f.home.z+rand(-9,9);if(freeAt(x,z)&&Math.hypot(x-f.home.x,z-f.home.z)>2.4&&!roofAt(x,z))return V3(x,gY(x,z),z)}return randFree(f.home.x,f.home.z,2,8)},
 // пути к чужому флагу: центр, края двора и обходы за забором
 lane(){const z=pick(PORT?[-34,-24,-24,-11,0,11,22,26]:[-21,-13,-11,0,11,13,21,24]);return randFree(rand(-9,9),z,0,4,0)},
 yaw:t=>t===1?-Math.PI/2:Math.PI/2,
 tick(dt){tickFlagArmor(dt);P.gas=0;if(NET.auth()&&!G.done){for(const b of BOTS)if(!b.e&&G.time>b.t){standAt(b,this.base(b.team),this.yaw(b.team));b.e.goalT=0;b.via=this.lane()}
   const L=everyone().filter(a=>standing(a)&&a.team&&(a===P?P.mode!=='fall':a.st==='hunt'));for(const t of[1,2]){const f=FL[t];if(f.st===1){const a=f.by;if(!a||!standing(a)||a!==P&&!a.on){setFlag(t,2,null,f.p.clone());continue}f.p.copy(a.p);if(d2(a.p,FL[a.team].home)<2.1&&Math.abs(a.p.y-FL[a.team].home.y)<2){const w=a.team;setFlag(t,0,null,null,1);netEv('flag',{t,s:0,b:null,p:[0,0,0]});addScore(w,a)}continue}
    for(const a of L)if(Math.abs(a.p.y-f.p.y)<1.6&&d2(a.p,f.p)<1.4){if(a.team!==t&&!a.flag){setFlag(t,1,a);break}if(a.team===t&&f.st===2){setFlag(t,0,a);break}}if(f.st===2&&(f.tm-=dt)<=0)setFlag(t,0,null)}
   if(G.time>600)finish({team:SC[1]===SC[2]?0:SC[1]>SC[2]?1:2})}
  if(P.mode==='dead'&&!G.done){P.resp=(P.resp??4)-dt;msg('RESPAWN IN '+Math.max(1,Math.ceil(P.resp)));if(P.resp<=0){msg('');respawnP()}}G.left=1},
 rush:e=>!!e.flag||e.bot&&e.bot.role==='a'&&(d2(e.p,FL[3-e.team].p)<19||!e.tgt||d2(e.p,e.tgt.p)>6||e.see>1.6),
 goal(e){const t=e.team,own=FL[t],en=FL[3-t],b=e.bot||{};if(e.flag)return{x:own.home.x,z:own.home.z,r:.7,hold:1};if(own.st!==0&&(b.role!=='a'||d2(e.p,own.p)<22)){e.goalT=0;return{x:own.p.x,z:own.p.z,r:.6}}if(b.role==='d'){const q=randFree(own.home.x,own.home.z,2.5,11,0);return{x:q.x,z:q.z}}if(b.via){const v=b.via;if(d2(e.p,v)<4)b.via=null;else return{x:v.x,z:v.z,r:3}}if(en.st===1){const q=en.by&&en.by.p||own.home;return{x:q.x+rand(-4,4),z:q.z+rand(-4,4),r:3}}if(b.role==='m'&&Math.random()<.5){const q=randFree(0,0,0,PORT?22:14,0);return{x:q.x,z:q.z}}return{x:en.p.x,z:en.p.z,r:.6}},
 drop(a){if(a.flag&&NET.auth())setFlag(a.flag,2,null,a.p.clone())},
 kill(by,v){if(v.bot&&!v.net){v.bot.t=G.time+rand(4,6);v.bot.via=null}if(v.net)NET.fell(v.net)},
 died(){this.drop(P);P.resp=4}}};
/* --- отряд в королевской битве: упавшего поднимает друг, иначе он сам возвращается; бой проигран, когда лежат все --- */
const BACK=15,RVT=3,squad=()=>NET.on&&MD===MODES.br&&P.team>0,mates=()=>NET.list().filter(q=>q.team===P.team&&q.alive),fallen=()=>squad()?NET.list().filter(q=>q.team===P.team&&!q.alive&&q.s&&q.s[5]&8&&q.s[1]<60):[];
function comeBack(p,hp,ar){WATCH.stop();WATCH.pick=null;P.wound=false;P.rvBy=null;resetStance();P.p.set(p.x,floorY(p.x,p.z,p.y+.4),p.z);P.v.set(0,0,0);Object.assign(P,{hp,ar,mode:'walk',plates:Math.max(P.plates,1),h:1.8,eye:.5,step:0,cr:false,slide:0,roll:0,ads:0,ground:true,air:0,landT:2,prot:2.5,hurtT:0,pitch:0,mant:null,plate:0,car:null,back:0,rvq:null});if(hits(P.p,PR_,1.8)){P.cr=P.autoCr=true;P.h=1.15;if(hits(P.p,PR_,1.15)){P.prone=true;P.proneK=1;P.h=PRONE_H}}if(W_.ammo[W_.cur]<5)W_.ammo[W_.cur]=GUNS[W_.cur].mag;W_.rel=0;setWeapon(W_.cur,true);G.hurt=G.arm=G.bl=G.gz=0;play('foley',{v:1});hudGun();netEv('back',{})}
function downTick(dt){if(!squad()||G.done)return;
 if(P.mode==='dead'){if(healed()){msg('');return}P.back=(P.back||BACK)-dt;const m=mates();if(!m.length)return;msg('A FRIEND CAN REVIVE YOU. BACK IN '+Math.max(1,Math.ceil(P.back)),.4);if(P.back<=0){const s=m[0].s,q=s&&s[1]<60?randFree(s[0],s[2],5,16):randFree(ZN.nx,ZN.nz,0,Math.max(8,ZN.nr*.5));q.y=gY(q.x,q.z);comeBack(q,100,50);bigMsg('BACK IN ACTION')}return}
 const q=P.rvq;if(!q)return;if(P.mode!=='walk'||!K.KeyF||!fallen().includes(q)||Math.hypot(q.s[0]-P.p.x,q.s[2]-P.p.z)>2.8){P.rvq=null;NET.to(q.id,['e','rv',{t:-1}]);return}
 P.rvT+=dt;P.rvS=(P.rvS||0)-dt;if(P.rvS<=0){P.rvS=.15;NET.to(q.id,['e','rv',{t:+P.rvT.toFixed(2)}])}if(P.rvT>=RVT){P.rvq=null;NET.to(q.id,['e','raise',{}]);xp(200,'REVIVED '+q.name);play('plate',{v:.8})}}
function reviveActs(tryA){for(const q of fallen())tryA(V3(q.s[0],q.s[1]+.35,q.s[2]),2.6,'HOLD TO REVIVE',q.name,()=>{P.rvq=q;P.rvT=0;P.rvS=0;play('foley',{v:.9})},.3)}
/* число ботов меняется и посреди матча: имена и команды берутся из того же зерна, поэтому списки у всех игроков совпадают */
function setBots(n){const o=BOTS;if(n===o.length)return;const hs=[...NET.list()];roster(n,MD===MODES.ctf?'ctf':'br',G.seed,G.hum||[]);const R=['a','a','d','m'];BOTS=BOTS.map((b,i)=>{if(o[i])return o[i];b.t=G.time+rand(.5,7);b.near=Math.random()<.36;b.role=R[(i>>1)%4];return b});
 for(const b of o.slice(n)){b.alive=false;const e=b.e;if(e){MD.drop(e);e.on=false;e.g.visible=false;b.e=null}}G.tot=1+hs.length+BOTS.length}
function gasHurt(d){if(P.god)return;P.hp-=d;P.hurtT=0;G.gz=1;if(Math.random()<.5)play('hurt',{v:.3});if(P.hp<=0)playerDown(null,'gas')}
/* смерть игрока: одна дорога для пуль, взрывов, падения и газа */
/* Состояния бойца: alive — в бою; wounded — упал в отряде, ползёт и ждёт друга;
   dead — погиб; watching — выбыл и смотрит за другими. По сети раненый и погибший
   едут одним флагом 8: в отряде королевской битвы он означает «ранен». */
const fighterState=(a=P)=>a===P?(P.mode==='spec'?'watching':P.mode!=='dead'?'alive':P.wound?'wounded':'dead'):a.st==='down'?'wounded':a.st==='dead'||!a.on?'dead':'alive';
const fateText=(by,part)=>by===P?'YOUR OWN GRENADE':by?nameOf(by):part==='gas'?'THE ZONE':part==='fall'?'A FALL':'AN EXPLOSION';
function playerDown(by,part){if(P.mode==='dead'||P.mode==='spec')return;if(P.car)carExit();resetStance();P.hp=0;P.mode='dead';P.deadT=0;P.wound=squad();P.fate=fateText(by,part);P.v.set(0,0,0);P.back=0;P.rvq=null;WATCH.pick=null;P.resp=undefined;W_.rel=0;stopPlate();play('down',{v:.9,r:.7});say(squad()&&VO.wound?'wound':'dead',4,1,.2);G.deaths=(G.deaths||0)+1;P.by=by&&by!==P?by.id:null;netEv('pd',{by:by?by===P?NET.id:by.id:null,k:part,p:rv3(eyeP())});onKill(by,P,part);P.gunOn=true;MD.died(by)}
function respawnP(){
 WATCH.stop();P.wound=false;
 resetStance();refillHook();
 const p=MD.base(P.team);
 Object.assign(P,{hp:100,ar:FLAG_ARMOR.max,armorWait:0,mode:'walk',plates:0,plQ:0,hook:1,frags:Math.max(P.frags,1),hasSmg:true,h:1.8,eye:1.66,step:0,cr:false,slide:0,roll:0,ads:0,ground:true,air:0,landT:0,prot:2,hurtT:9,yaw:MD.yaw(P.team),pitch:0,mant:null,plate:0,resp:undefined,flag:0});P.p.copy(p);P.v.set(0,0,0);W_.res=Math.max(W_.res,120);refillLoadout(G.flagPrimary);G.hurt=G.arm=G.bl=G.gz=0;play('foley',{v:1});hudGun()}
/* наблюдение за живым после гибели в сетевой игре */
function spectate(by){const L=EN.filter(e=>e.on&&e.st!=='dead'),t=by&&L.includes(by)?by:L.find(e=>e.net&&e.team===P.team)||L[0];P.mode='spec';P.sp_=t||null;if(!t)msg('SPECTATING',3)}
// за машиной камера идёт сзади, в остальных случаях смотрим глазами бойца: js/watch.js
function specCam(t){const y=t.yaw,b=V3(Math.sin(y)*3.1+Math.cos(y)*.6,2.15,Math.cos(y)*3.1-Math.sin(y)*.6),o=t.p.clone().add(V3(0,1.5,0)),d=b.clone().sub(V3(0,1.5,0)),l=d.length(),h=ray(o,d.clone().divideScalar(l),l);cam.position.lerp(o.addScaledVector(d,h?Math.max(.15,h.t/l-.08):1),.25);cam.lookAt(t.p.x-Math.sin(y)*4,t.p.y+1.35,t.p.z-Math.cos(y)*4);cam.fov=70;cam.updateProjectionMatrix();cam.updateMatrixWorld();if(P.mode==='spec')P.p.copy(t.p)}
function finish(w){if(G.done)return;G.done=1;if(NET.on&&NET.host)netEv('end',w);const win=w.team!=null?w.team===P.team:w.id==='me'||w.id===P.team||w.id==='p'+NET.id||NET.on&&w.id==null&&standing(P);G.slow=w.team===0?0:2.2;if(win&&w.team!==0)say('win',4,1,1.1);bigMsg(w.team===0?'DRAW':win?'VICTORY':'DEFEAT');setTimeout(()=>endGame(win,w),3600)}
/* --- состав: боты добавляются и убираются числом в меню --- */
function roster(n,mode,seed,humans){const q=rng(seed+7),nm=NAMES.slice();for(let i=nm.length-1;i>0;i--){const j=q()*(i+1)|0;[nm[i],nm[j]]=[nm[j],nm[i]]}const c=[0,0,0];for(const h of humans)c[h.team||0]++;BOTS=[];for(let i=0;i<n;i++){let team=0;if(mode==='ctf'){team=c[1]<=c[2]?1:2;c[team]++}BOTS.push({id:1000+i,name:nm[i%nm.length]+(i>=nm.length?'_'+(i/nm.length|0):''),team,lvl:3+q()*87|0,alive:true,e:null,t:0})}}
