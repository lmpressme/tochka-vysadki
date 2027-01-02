/* ===== НАБЛЮДЕНИЕ ОТ ПЕРВОГО ЛИЦА, ЛЕЧЕНИЕ, ДРУЗЬЯ РЯДОМ С НИКОМ =====
   Пока свой боец лежит или выбыл, руки и камера рисуются по состоянию того, за кем
   смотрим. Свои оружие, прицел и положение сохраняются и возвращаются в stop(). */
const WATCH_OPT=['iron','ring','holo','px','long'];
const healed=()=>P.mode==='dead'&&!!P.rvBy&&G.t-P.rvBy.at<.7;
const WATCH={on:false,rig:true,pick:null,t:null,own:null,p:null,w:null,gun:'',rise:0,
 // состояние прицела едет в свободных битах того же числа, что и внешность
 bits(){return (P.ads>.5?1<<27:0)|(Math.max(0,WATCH_OPT.indexOf(P.opt))<<28)},
 target(){
  const L=this.list();
  if(P.mode==='spec'){
   if(!L.includes(P.sp_))P.sp_=L.find(e=>e.net&&e.team&&e.team===P.team)||L[0]||null;
   return P.sp_
  }
  if(!P.wound||P.mode!=='dead'||healed()||G.done||!L.includes(this.pick))this.pick=null;
  return this.pick
 },
 // Погибший листает всех живых, сначала людей. Раненый листает друзей и себя.
 list(){
  const live=e=>e&&e.on&&e.st!=='dead';
  if(P.mode==='dead')return P.wound?mates().map(q=>q.e).filter(live).sort((a,b)=>a.id-b.id):[];
  return EN.filter(live).sort((a,b)=>(b.net?1:0)-(a.net?1:0)||a.id-b.id)
 },
 next(d){
  const L=this.list();if(!L.length)return;
  if(P.mode==='spec'){P.sp_=L[(Math.max(0,L.indexOf(P.sp_))+d+L.length)%L.length];return}
  const A=[null,...L];this.pick=A[(A.indexOf(this.pick)+d+A.length)%A.length]
 },
 input(){
  if(G.state!=='play'||!(P.mode==='spec'||P.mode==='dead'&&P.wound&&P.deadT>.7&&!healed()))return;
  const spec=P.mode==='spec';
  if(E.M0||spec&&(E.KeyD||E.ArrowRight))this.next(1);
  else if(E.M2||spec&&(E.KeyA||E.ArrowLeft))this.next(-1)
 },
 start(t){
  this.stop();this.on=true;this.t=t;this.gun='';
  this.own={smg:{...GUNS.smg},opt:P.opt,yaw:P.yaw,pitch:P.pitch,kit:SET.kit};
  this.p={gp:0,run:0,tacK:0,ads:0,eye:1.66,step:0,v:V3(),ground:true,air:0,slide:0,slideT:.88,roll:0,cr:false,proneK:0,crawlPhase:0,plate:0,pitch:t.aimP||0,trauma:0,mode:'walk'};
  this.w={cur:'smg',next:null,ammo:{smg:30,pistol:12},rel:0,empty:false,p90Next:50,sw:0,fireT:9,rn:0,fl:0,fd:0,knife:0,gren:0,bash:0,bolt:0,slide:0,cycleWait:0,cast:null,spent:null,feedCount:0,feedDone:0};
  this.kick=t.kick||0;this.rl=0;t.rl=0;
  if(t.kit&&t.kit!==SET.kit){SET.kit=t.kit;setKit();SET.kit=this.own.kit}
 },
 stop(){
  if(!this.on)return;const o=this.own;this.on=false;this.rig=true;this.t=this.own=null;
  P.opt=o.opt;Object.assign(GUNS.smg,o.smg);applyPrimaryLook(o.smg.id);setOptic(o.opt);
  P.yaw=o.yaw;P.pitch=o.pitch;G.lx=P.yaw;G.ly=P.pitch;setKit();hudGun()
 },
 wear(t){
  const id=t.primary||'karst',s=t.net&&NET.peers.get(t.net)?.s,g=PRIMARY[id];
  const opt=id==='pistol'?'iron':s&&(s[5]>>>28)<WATCH_OPT.length&&s[5]>>>28?WATCH_OPT[s[5]>>>28]:g?.sniper?'long':'iron';
  if(this.gun===id+opt)return;
  if(this.id!==id||!this.gun)this.w.sw=0;
  this.gun=id+opt;this.id=id;this.w.cur=id==='pistol'?'pistol':'smg';this.w.rel=0;this.w.bolt=0;this.w.empty=false;this.w.feedCount=0;
  if(id==='karst')this.w.ammo.smg=t.p90Left??g.mag;
  if(g){Object.assign(GUNS.smg,{sniper:false,adsSpread:.0009},g);applyPrimaryLook(id)}
  setOptic(opt)
 },
 view(dt){
  this.input();
  const t=this.target();
  if(!t){this.stop();this.getUp(dt);updView(dt);return}
  if(this.t!==t||!this.on)this.start(t);
  if(t.car){this.rig=false;updView(dt);specCam(t);return}
  this.wear(t);
  const S=this.p,w=this.w,g=GUNS[w.cur],sp=t.spd||0,s=t.net&&NET.peers.get(t.net)?.s,hunt=t.st==='hunt';
  const sprint=hunt&&!t.prone?clamp((sp-3)/2.6,0,1)*(1-sm(t.aimK||0)):0,sliding=t.sliding||t.slideK>.35;
  const aim=hunt&&w.rel<=0&&(s?!!(s[5]&(1<<27)):(t.aimK||0)>.6&&sp<2.6);
  S.dive=hunt?t.dive:null;
  w.knife=hunt&&!FIN.locked(t)?t.knifePose||0:0;
  S.p=t.p;S.yaw=t.yaw;S.pitch=damp(S.pitch,clamp(t.aimP||0,-1.5,1.5),20,dt);
  S.ads=clamp(S.ads+(aim?dt:-dt)/(g.adsT||.2),0,1);S.run=damp(S.run,sprint,8,dt);
  if(t.mv)S.v.copy(t.mv).multiplyScalar(sp);else S.v.set(0,0,0);
  S.proneK=t.proneK||0;S.crawlPhase+=dt*Math.min(sp,1.5)*Math.PI/.61;
  if(sliding){S.slideT=.88;S.slide=Math.max(.05,.88*(1-(t.slidePhase||0)))}else S.slide=0;
  S.eye=damp(S.eye,t.st==='down'?.47:lerp(sliding?.76:lerp(1.66,1.05,t.crouch||0),PRONE_EYE,sm(S.proneK)),14,dt);
  if(!sliding&&sp>.4)S.gp+=sp*dt/lerp(1.25,1.95,S.run)*Math.PI;
  // выстрел и перезарядка видны по событиям бойца
  if(g.id==='karst'&&!w.rel&&t.p90Left!=null)w.ammo.smg=t.p90Left;
  w.fireT+=dt;w.fl=Math.max(0,w.fl-dt);w.sw=Math.min(1,w.sw+dt/.28);
  if((t.kick||0)>this.kick+.12){
   const a=lerp(1,.45,S.ads);w.fireT=0;w.empty=false;w.fl=.05;w.fd=0;w.rel=0;w.bolt=g.sniper?1:0;
   if(g.id==='karst')w.ammo.smg=t.p90Left??Math.max(0,w.ammo.smg-1);
   spr.pv.z+=g.kick*62*a;spr.pv.y+=g.kick*11*a;spr.rv.x+=1.3*a*(g.auto?1:2);spr.rv.z+=rand(-1.5,1.5)*a
  }
  this.kick=t.kick||0;
  if(w.bolt&&w.fireT*g.rpm/60>=1)w.bolt=0;
  const rl=t.rl||t.reloadLeft>0;if(rl&&!this.rl&&w.rel<=0){w.rel=1e-4;if(g.id==='karst'){
   const e=t.loadView?.id===g.id?t.loadView:null;
   w.empty=e?.empty??true;w.ammo.smg=e?.n??0;w.p90Next=e?.amount??g.mag;t.loadView=null
  }else if(BoltRig.uses(g.id)){const load=t.loadView?.id===g.id?t.loadView:null;
   w.bolt=0;w.empty=load?.empty??(t.reloadLeft>0);
   w.feedCount=load?.n??(t.net?1:g.mag);t.loadView=null}}this.rl=rl;t.rl=0;
  if(w.rel>0){
   w.rel+=dt/((BoltRig.uses(g.id)||g.id==='karst')&&w.empty?g.relE:g.rel||2);
   if(g.id==='karst'&&w.rel>=P90Motion.clip(w).put)w.ammo.smg=w.p90Next;
   if(w.rel>=1)w.rel=0
  }
  this.rig=hunt;t.g.visible=false;
  // подставляем чужое состояние только на время расчёта кадра рук
  const p0={},w0={...W_};for(const k in S)p0[k]=P[k];
  Object.assign(P,S);Object.assign(W_,w);
  try{updView(dt)}finally{for(const k in w)w[k]=W_[k];Object.assign(P,p0);for(const k in w)W_[k]=w0[k]}
  P.yaw=t.yaw;P.pitch=S.pitch;if(P.mode==='spec')P.p.copy(t.p)
 },
 // после лечения взгляд плавно поднимается с земли
 getUp(dt){
  if(this.rise<=0)return;
  this.rise-=dt;const k=1-clamp(this.rise/.85,0,1),e=sm(k);
  if(P.mode!=='walk'||P.cr||P.prone||P.slide>0){this.rise=0;P.roll=0;return}
  P.eye=lerp(.28,1.66,e);P.roll=.9*(1-e)
 }
};
/* --- зелёный круг с плюсом: виден и тому, кто лечит, и тому, кого лечат --- */
let healDim=null,healEl=null,watchEl=null,fateEl=null,keysEl=null;
function drawHeal(){
 if(!healEl){
  healEl=document.createElement('div');healEl.id='heal';healEl.hidden=true;
  healEl.innerHTML='<svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fill" cx="60" cy="60" r="50" pathLength="100"/><path class="cross" d="M49 31h22v18h18v22H71v18H49V71H31V49h18z"/><path class="beat" d="M22 60h26l5-13 9 27 6-14h30"/></svg><b></b>';
  watchEl=document.createElement('div');watchEl.id='watchName';watchEl.hidden=true;
  fateEl=document.createElement('div');fateEl.id='fate';fateEl.hidden=true;fateEl.innerHTML='<strong></strong><span></span>';
  keysEl=document.createElement('div');keysEl.id='fateKeys';keysEl.hidden=true;
  healDim=document.createElement('div');healDim.id='healDim';$('hud').before(healDim);
  $('hud').after(healEl,watchEl,fateEl,keysEl)
 }
 const mine=healed(),q=P.mode==='walk'&&P.rvq,on=mine||!!q;
 if(healEl.hidden===on){healEl.hidden=!on;healDim.classList.toggle('on',on)}
 $('hud').classList.toggle('reviving',on);
 if(on){
  const t=mine?P.rvBy.t+(G.t-P.rvBy.at):P.rvT;
  healEl.classList.toggle('mine',mine);
  healEl.style.setProperty('--k',(100*(1-clamp(t/RVT,0,1))).toFixed(1));
  const s=mine?P.rvBy.name+' IS REVIVING YOU':'REVIVING '+q.name,b=healEl.lastChild;
  if(b.textContent!==s)b.textContent=s
 }
 const w=WATCH.on&&WATCH.t;watchEl.hidden=!w;$('hud').classList.toggle('watching',!!w);
 if(w&&watchEl.textContent!==w.name)watchEl.textContent=w.name;
 drawFate(mine)
}
/* --- гибель: сразу видно, что случилось и кто это сделал, затем остаются подсказки --- */
function drawFate(heal){
 const st=fighterState(),out=st==='wounded'||st==='dead',set=(e,s)=>{if(e.textContent!==s)e.textContent=s};
 const big=out&&!G.done&&!heal&&!WATCH.on&&(st==='dead'||P.deadT<2.6);
 if(fateEl.hidden===big)fateEl.hidden=!big;
 fateEl.classList.toggle('wound',st==='wounded');
 if(big){set(fateEl.firstChild,st==='wounded'?'YOU ARE DOWN':'YOU WERE KILLED');set(fateEl.lastChild,P.fate?'BY '+P.fate:'')}
 $('hud').classList.toggle('fallen',out&&!WATCH.on);
 const many=st==='watching'?WATCH.list().length>1:st==='wounded'&&!heal&&WATCH.list().length>0;
 const show=!G.done&&(many||st==='wounded'&&!heal);
 if(keysEl.hidden===show)keysEl.hidden=!show;
 if(show){
  const a=keyName('M0'),b=keyName('M2'),wasd=['KeyW','KeyA','KeyS','KeyD'].map(k=>keyName(k)).join(' ');
  set(keysEl,WATCH.on?a+' / '+b+'   SWITCH PLAYER':(wasd+'   CRAWL')+(many?'     '+a+'   WATCH A FRIEND':''))
 }
}
/* --- друзья по команде над своим ником: номер, имя, броня и здоровье --- */
let matesEl=null;const mateRows=[];
function drawMates(){
 if(!matesEl){matesEl=document.createElement('div');matesEl.id='mates';$('gL').append(matesEl)}
 const L=NET.on&&P.team>0?NET.list().filter(q=>q.team===P.team).sort((a,b)=>a.id-b.id).slice(0,3):[];
 while(mateRows.length<L.length){
  const e=document.createElement('div');
  e.innerHTML='<i class="num s"></i><b></b><em></em><div class="ab"><u><s></s></u><u><s></s></u><u><s></s></u></div><div class="hb"><s></s></div>';
  matesEl.append(e);mateRows.push({e,n:e.children[0],b:e.children[1],d:e.children[2],a:[...e.querySelectorAll('.ab s')],h:e.querySelector('.hb s')})
 }
 $('hud').style.setProperty('--mates',L.length);
 mateRows.forEach((r,i)=>{
  const q=L[i];r.e.hidden=!q;if(!q)return;
  const up=q.alive&&!(q.s&&q.s[5]&8),hp=up?q.hp??100:0,ar=up?q.ar??0:0,key=[q.name,i,up,hp,ar].join();
  if(r.key===key)return;r.key=key;
  r.n.textContent=i+2;r.b.textContent=q.name;r.d.textContent=up?'':'DOWN';r.e.classList.toggle('down',!up);
  r.a.forEach((s,j)=>s.style.width=clamp((ar-j*50)/50,0,1)*100+'%');
  r.h.style.width=clamp(hp,0,100)+'%';r.h.style.background=hp<35?'#ff4a3d':'#fff'
 })
}
