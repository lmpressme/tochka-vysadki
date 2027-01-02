/* Два сменных слота и нож. У каждого ствола свой магазин и профиль.
   Для обычного и снайперского оружия выбранные прицелы запоминаются отдельно. */
const PRIMARY = {
  // P90 занимает исходный слот 0. Код karst остаётся в сохранениях и сетевых пакетах.
  karst: { ...GUNS.smg, id:'karst', type:'SUBMACHINE GUN', pitch:1, grade:'RARE' },
  mp5: { ...GUNS.smg, id:'mp5', n:'MP5', type:'SUBMACHINE GUN', grade:'UNCOMMON',
    mag:30, rpm:810, dmg:30, rec:[.0049,.0023], kick:.014, rel:1.72, relE:2.25, spread:.024, adsT:.165, pitch:1.09 },
  m4: { ...GUNS.smg, id:'m4', n:'M4A1', type:'ASSAULT RIFLE', grade:'EPIC',
    mag:30, rpm:740, dmg:34, rec:[.0087,.0035], kick:.022, rel:2.21, relE:2.78, spread:.036, adsT:.235, pitch:.875 },
  awp: { ...GUNS.smg, id:'awp', n:'AWP', type:'SNIPER RIFLE', grade:'LEGENDARY',
    sniper:true, auto:0, mode:'BOLT', mag:10, rpm:46, dmg:182, rec:[.060,.009], kick:.058,
    rel:3.15, relE:3.75, spread:.107, adsSpread:.00017, adsT:.39, pitch:.78 },
  kar98: { ...GUNS.smg, id:'kar98', n:'Kar98k', type:'SNIPER RIFLE', grade:'LEGENDARY',
    sniper:true, auto:0, mode:'BOLT', mag:5, rpm:57, dmg:158, rec:[.047,.007], kick:.046,
    rel:2.72, relE:3.24, spread:.087, adsSpread:.00026, adsT:.305, pitch:.91 }
};
const primaryIds=Object.keys(PRIMARY);
if(!primaryIds.includes(SET.primary))SET.primary='karst';
function returnOptics(){const own=P.lent||[];P.opts=P.opts.filter(x=>x!=='long'&&!own.includes(x));P.lent=[]}
function selectPrimary(id,rounds){
  const g=PRIMARY[id]||PRIMARY.karst;
  const old=GUNS.smg;
  if(old.id&&P.opts.includes(P.opt)&&(!old.sniper||P.opts.includes('long'))){
    if(old.sniper)P.sniperOpt=P.opt;
    else if(P.opt!=='long')P.standardOpt=P.opt;
  }
  returnOptics();
  for(const k of ['iron','ring'])if(!P.opts.includes(k))P.opts.push(k);
  // Для снайперской винтовки доступен весь набор прицелов.
  if(g.sniper)for(const k of ['holo','px','ring','long'])if(!P.opts.includes(k)){P.opts.push(k);P.lent.push(k)}
  const desired=g.sniper?P.sniperOpt:P.standardOpt;
  Object.assign(old,{sniper:false,adsSpread:.0009},g);
  W_.ammo.smg=rounds??g.mag;W_.bolt=0;W_.cycleWait=0;W_.spent=W_.cast=null;W_.feedCount=0;W_.boltReload=null;
  applyPrimaryLook(g.id);
  setOptic(P.opts.includes(desired)?desired:g.sniper?'long':'iron');
}
function setupArsenal(){
  for(const r of document.getElementsByName('primary')){
    r.checked=SET.primary===r.value;
    r.onchange=()=>{SET.primary=r.value;saveSet()};
  }
}
// В каждом слоте свой магазин, прицел и время до следующего выстрела.
// Общий запас патронов остаётся общим, как и до появления второго слота.
const firearm=id=>id==='pistol'?GUNS.pistol:PRIMARY[id];
const maxLoaded=id=>firearm(id).mag+(id==='karst'?0:1);
const gunKind=id=>id==='pistol'?'pistol':'smg';
function newLoadout(){
 const w=W_;
 w.slots=[null,{id:'pistol',n:GUNS.pistol.mag,opt:null}];
 w.activeSlot=1;w.nextSlot=null;w.cycleWait=w.bolt=w.pulse=w.fl=w.slide=w.rn=0;
 w.fireT=9;w.empty=false
}
function keepMagazine(){
 const w=W_,held=w.slots?.[w.activeSlot];
 if(!held||w.cur==='knife')return;
 held.n=w.ammo[w.cur];
 held.opt=w.cur==='smg'?P.opt:null;
 held.ready=G.t+Math.max(0,w.cycleWait||0,w.cd||0)
}
function activateSlot(i){
 const w=W_,slot=w.slots[i],g=firearm(slot.id);
 w.activeSlot=i;w.nextSlot=null;w.cur=gunKind(slot.id);
 if(w.cur==='smg'){
  selectPrimary(slot.id,slot.n);
  setOptic(P.opts.includes(slot.opt)?slot.opt:g.sniper?'long':'iron');
  slot.opt=P.opt
 }else{
  w.ammo.pistol=slot.n;returnOptics();
  setOptic('iron')
 }
 w.cycleWait=Math.max(0,(slot.ready||0)-G.t);
 w.cd=Math.max(.05,w.cycleWait);
 w.fireT=9;w.empty=false;w.next=null;w.rel=w.rn=w.slide=w.bolt=w.pulse=w.fl=0;resetAim();
 P.hasSmg=w.slots.some(s=>s&&s.id!=='pistol')
}
function refillLoadout(id){
 const w=W_;
 if(!w.slots)newLoadout();
 if(w.slots[0]?.id!==id){
  w.slots[0]={id,opt:PRIMARY[id].sniper?'long':'iron'}
 }
 for(const slot of w.slots)if(slot){slot.n=firearm(slot.id).mag;slot.ready=0}
 activateSlot(0);setWeapon(w.cur,true)
}
function requestSlot(index){
 const w=W_;
 // Клавиша оружия, которое уже в руках, достаёт другое: 1 и 2 обе меняют стволы.
 if(w.cur!=='knife'&&index===w.activeSlot)index=1-index;
 const slot=w.slots?.[index];
 if(!slot||w.next)return;
 setWeapon(gunKind(slot.id),false,index)
}
function swapIndex(){
 const w=W_;
 if(!w.slots[0])return 0;
 return w.activeSlot
}
function takePrimary(l,awarded=false){
 const w=W_,i=LOOT.indexOf(l),g=firearm(l.id);
 if(i<0||!g||w.gren>0||w.knife>0||w.next)return;
 if(NET.on&&l.uid&&!awarded){
  if(!NET.host){NET.to(NET.hid,['e','wantGun',{uid:l.uid}]);return}
  netEv('claimed',{uid:l.uid,owner:NET.id})
 }
 const index=swapIndex(),prev=w.slots[index];
 keepMagazine();
 const preferred=l.opt||(!g.sniper&&P.optNext)||(g.sniper?'long':'iron');
 w.slots[index]={id:l.id,n:clamp(l.n??g.mag,0,maxLoaded(l.id)),opt:l.id==='pistol'?null:preferred,ready:l.ready||0};
 if(l.id!=='pistol'&&!g.sniper)P.optNext=null;
 activateSlot(index);setWeapon(w.cur,true);
 take(l,i,g.n);
 if(prev)returnSlot(prev,l);
 play('boltgo',{v:.55,r:g.pitch||1,d:.19});say('loot',2,.8,.3);hudGun()
}
function groundPistol(){
 // Снимок без анимации затвора, курка и смены магазина.
 const p=new T.Group();
 for(const key of ['pistol_frame','pistol_slide','pistol_mag','pistol_hammer','pistol_trigger']){
  const mesh=VMD.pistol[key].clone();mesh.visible=true;
  mesh.position.copy(key==='pistol_hammer'||key==='pistol_trigger'?G3[key].position:V3());
  mesh.quaternion.identity();p.add(mesh)
 }
 return p
}
const lootModels={};
function pickupModel(id){
  if(lootModels[id])return lootModels[id].clone();
  const group=new T.Group(),weapon=id==='pistol'?groundPistol():makePickupGun(id);
  weapon.rotation.z=Math.PI/2;weapon.scale.multiplyScalar(id==='pistol'?1.52:id==='karst'?1.36:id==='mp5'?1.25:id==='awp'||id==='kar98'?1.10:1.29);
  weapon.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(weapon);
  weapon.position.sub(bounds.getCenter(V3()));
  const h=(bounds.max.y-bounds.min.y)/2;
  group.userData.h=h+.003;
  weapon.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=true;o.castShadow=o.receiveShadow=true;
  });
  group.add(weapon);
  // Рассеянная тень остаётся на земле даже в помещении.
  const sh=new T.Mesh(new T.PlaneGeometry(.42,bounds.max.z-bounds.min.z+.28),
    new T.MeshBasicMaterial({color:0,map:G.glTex,transparent:true,opacity:.83,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=-h;sh.name='Contact';group.add(sh);
  lootModels[id]=group;
  return group.clone();
}
function supplyHint(a,el){
  const box=a.sub==='SUPPLY BOX',g=a.sub===GUNS.pistol.n?{type:'PISTOL',grade:'COMMON',id:'pistol'}:Object.values(PRIMARY).find(v=>a.sub===v.n);
  el.classList.toggle('supply',box||!!g);el.classList.toggle('on-floor',!!g);
  if(!box&&!g)return false;
  const level=box?'COMMON':g.grade;
  el.style.setProperty('--grade',({COMMON:'#e0e6ea',UNCOMMON:'#8cc779',RARE:'#79bfff',EPIC:'#cf9cf7',LEGENDARY:'#ffc45b'})[level]);
  el.style.setProperty('--hs',Math.max(.6,HS));
  const sym=g?.id==='pistol'?'<path fill="white" d="M2 5h33l2 7-4 2 3 11h-9l-3-8H14l-3-4H2ZM15 13l2 3h6l-1-3Z"/>':box?'<path d="M1 8h36v16H1zM3 5h32l2 3H1z" fill="#fff"/><path d="M1 12h36M7 9v6M30 9v6" stroke="#62696f" stroke-width="2"/>':'<path fill="white" d="M0 11H9L13 8h9l2 3h9v2h5v2h-8v1h-8l2 6-5 1-2-7h-3l-3 6H8l1-7H6l-6 4z"/>';
  const code=level+a.txt+a.sub+keyName('KeyF');
  if(el.dataset.card!==code){
    el.dataset.card=code;
    el.innerHTML='<div class="rarity"><span>'+level+'</span></div><div class="item"><svg viewBox="0 0 38 28">'+sym+'</svg><div>'+a.sub+'<em>'+(box?'LOOT CACHE':g.type)+'</em></div></div><div class="pickkey"><i class="key">'+keyName('KeyF')+'</i> '+a.txt+'</div>';
  }
  return true;
}
