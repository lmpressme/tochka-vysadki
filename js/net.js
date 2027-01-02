/* ===== СЕТЬ: комната на локальном сервере (server.js) или во вкладке хозяина (p2p.js). Свой боец считается у себя, боты — у хозяина комнаты ===== */
const NET={on:false,host:false,id:0,room:'',ws:null,peers:new Map(),cfg:null,play:null,tS:0,tB:0,
auth(){return !this.on||this.host},list(){return[...this.peers.values()]},
raw(s){if(this.ws&&this.ws.readyState===1)this.ws.send(s)},url(){try{const q=new URLSearchParams(location.search);if(this.on)q.set('room',this.room);else q.delete('room');WIFI.sync(q,this.on);history.replaceState(null,'',location.pathname+(q.size?'?'+q:''))}catch{}},ctl(o){this.raw('!'+JSON.stringify(o))},all(o){this.raw(JSON.stringify(o))},to(id,o){this.raw('@'+id+'|'+JSON.stringify(o))},
ev(k,d){
 if(!this.on||!this.live())return;
 // В одиночном зачёте оружие погибшего доступно всем, в том числе ботам.
 // В команде боец может вернуться с тем же снаряжением.
 if(k==='pd'&&MD.loot&&!squad()&&!P.car){
  keepMagazine();
  const slot=W_.slots[W_.activeSlot];
  if(slot){
   d.gun=slot.id;d.n=slot.n;
   if(this.host&&P.gunOn!==false)addField(loot('smg',P.p.clone().add(V3(0,1.05,0)),slot.n,null,slot.id))
  }
 }
 this.all(['e',k,d])
},live(){return G.state==='play'||G.state==='pause'||G.state==='end'&&!G.over},
open(room,make){room=String(room).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(this.ws&&this.ws.readyState<2){this.ws.onclose=null;this.ws.close()}return new Promise((ok,no)=>{const loc=WIFI.local(),w=this.ws=loc?WIFI.channel():make?P2P.host(room,cfgNow()):P2P.guest(room);let key;try{key=sessionStorage.tv_key||(sessionStorage.tv_key=Math.random().toString(36).slice(2))}catch{key=Math.random().toString(36).slice(2)}w.onopen=()=>this.ctl({t:'join',room,make:make?1:0,name:ME(),key,cfg:make?cfgNow():null});const failure='Комната недоступна. Проверь, что вы в одной сети Wi-Fi и хозяин не закрыл игру.';
 const timer=loc?setTimeout(()=>{if(!this.on&&this.ws===w){w.close();no(failure)}},11500):null;
 const resolve=()=>{clearTimeout(timer);ok()},reject=e=>{clearTimeout(timer);no(e)};
 w.hold=()=>!this.live();w.onerror=()=>reject(loc?failure:'Не удалось подключиться. Проверь интернет.');w.fail=reject;w.onpause=()=>{if(this.on){this.gone=true;TALK.reset();lobby('Связь с хозяином прервалась, пробую вернуться…');if(this.live())msg('RECONNECTING…',30)}};w.onclose=()=>{if(this.ws!==w)return;if(!this.on){reject(loc?failure:'Соединение закрыто');return}
 if(this.on){const p=this.live();TALK.leave();this.on=false;this.peers.clear();WIFI.clear();this.url();lobby('Связь с комнатой потеряна');if(p){msg('CONNECTION LOST',4);if(!this.host)endGame(false,{lost:1})}}};w.onmessage=e=>{try{if(this.ws===w)this.got(e.data,resolve,reject)}catch(x){console.warn('сеть',x.message)}}})},
got(s,ok,no){if(s[0]==='!'){const m=JSON.parse(s.slice(1));this.sys(m,ok,no);return}const i=s.indexOf('|'),from=+s.slice(0,i),m=JSON.parse(s.slice(i+1)),q=this.peers.get(from);if(!q)return;if(m[0]==='s')this.state(q,m[1],m[2],m[3],m[4]===1);else if(m[0]==='b'&&q.id===this.hid)this.bots(m);else if(m[0]==='h')this.hitMe(m[1],from);else if(m[0]==='e')this.event(q,m[1],m[2]);else if(m[0]==='y')this.sync(m[1]);else if(m[0]==='v')TALK.sig(q,m[1])},
sys(m,ok,no){if(m.t==='no'){no&&no(m.m);P2P.noHost();this.ws.onclose=null;this.ws.close();return}
 if(m.t==='hi'){const back=this.gone;this.gone=false;TALK.reset();this.on=true;this.id=m.id;this.room=m.room;this.hid=m.host;this.host=m.host===m.id;this.cfg=m.cfg;this.ips=m.ips||[];WIFI.connected();this.peers.clear();for(const p of m.peers)this.add(p);if(m.cfg.map===3)goMap(3,m.room);else if(m.cfg.map!==MAPID){goMap(m.cfg.map,m.room);return}this.url();ok&&ok();lobby(this.ws.relayed?'Напрямую не вышло, играете через запасной сервер. Возможна небольшая задержка':'');if(TALK.on)for(const p of m.peers)TALK.join(p.id);else try{if(sessionStorage.tv_mic){sessionStorage.removeItem('tv_mic');TALK.set(true)}}catch{}if(m.play)startNet(m.play,m.el);else if(back&&this.live()){msg('HOST LEFT THE MATCH',4);endGame(false,{lost:1})}}
 if(m.t==='in'){this.add(m.p);TALK.join(m.p.id);lobby();if(this.host&&this.play&&this.live()&&this.cfg.map!==3){const p=this.peers.get(m.p.id);p.team=this.cfg.ff?(MD===MODES.ctf?2:0):P.team;this.to(m.p.id,['y',this.snap(p)])}}
 if(m.t==='out'){const p=this.peers.get(m.id);if(p){if(p.e)FIN.interrupt(p.e);if(p.e&&p.e.on&&p.e.st!=='dead'){MD.drop(p.e);p.e.on=false;p.e.g.visible=false}this.peers.delete(m.id);TALK.drop(m.id);lobby();if(G.state==='play')msg(p.name+' LEFT',3)}}
 if(m.t==='host'){FIN.reset();this.hid=m.id;this.host=m.id===this.id;lobby()}
 if(m.t==='cfg'){this.cfg=m.cfg;if(m.cfg.map===3){goMap(3,this.room);lobby()}else if(m.cfg.map!==MAPID)goMap(m.cfg.map,this.room);else lobby()}
 if(m.t==='start')startNet(m.m,0);if(m.t==='lobby')toLobby()},
add(p){this.peers.set(p.id,{id:p.id,name:p.name,team:0,alive:true,e:null,lvl:20+p.id*7%60})},
snap(p){return{bn:BOTS.length,team:p.team,time:G.time,sc:SC.slice(1),fl:[1,2].map(t=>[t,FL[t].st,FL[t].by?FL[t].by===P?this.id:FL[t].by.id:null,rv3(FL[t].p)]),dr:DOORS.map((D,i)=>[i,D.tgt,D.broken?1:0]).filter(a=>a[1]||a[2]),gl:GLS.map((c,i)=>c.off?i:-1).filter(i=>i>=0),bx:BOX.map((b,i)=>b.o?i:-1).filter(i=>i>=0),dead:BOTS.filter(b=>!b.alive).map(b=>b.id),guns:fieldSnapshot(),ca:CARS.map(carPack)}},
sync(d){if(d.bn!=null)setBots(d.bn);if(MD.loot&&d.guns)for(const l of d.guns)receiveField(l);P.team=d.team;G.time=d.time;SC[1]=d.sc[0];SC[2]=d.sc[1];for(const[i,t,b]of d.dr){const D=DOORS[i];D.tgt=D.ang=t;D.col.off=true;if(b){D.broken=1;D.g.visible=false}}if(d.ca)d.ca.forEach((s,i)=>CARS[i]&&carSet(CARS[i],s));for(const i of d.gl){GLS[i].off=true;GLS[i].glass.visible=false}for(const i of d.bx){const b=BOX[i];if(b){b.o=true;b.t=8;b.pending=null;updateCache(b)}}for(const b of BOTS)if(d.dead.includes(b.id))b.alive=false;for(const[t,s,b,p]of d.fl)setFlag(t,s,actor(b),V3(...p),1);if(MD===MODES.ctf)respawnP()},
/* --- отправка --- */
// Модель оружия занимает биты 7, 8 и 10. Бит 9 отвечает за положение лёжа. Биты 11–14 задают форму, бойца и маску.
// Нижние 15 бит сохранены для прежних клиентов, включая флаг подката 16.
// Нулевой код фазы — старый клиент. Длина пакета и данные машины не меняются.
// 24 — цвет балаклавы, 25–26 — очки. По умолчанию штатный визор.
appearance(){
 const phase=P.slide>0?1+Math.round(254*clamp(1-P.slide/(P.slideT||.88),0,1)):0;
 const glasses=SET.eyewear==='smoke'?1:SET.eyewear==='none'?2:0;
 return (SET.helmet===false?32768:0)|(phase<<16)|(SET.mask&&SET.maskColor==='olive'?1<<24:0)|(glasses<<25)|WATCH.bits()
},
// Необязательный хвост снимка бойца: нож, патроны P90, тихий шаг. Нет ничего — хвоста нет.
extra(){const p90=W_.cur==='smg'&&GUNS.smg.id==='karst',k=p90||P.mode==='walk'?+(W_.knife||0).toFixed(3):0;
 return P.mode==='walk'&&P.quiet?[k,p90?W_.ammo.smg:null,1]:p90?[k,W_.ammo.smg]:k>0?[k]:[]},
tick(dt){if(!this.on)return;this.tV=(this.tV||0)-dt;if(this.tV<=0){this.tV=.25;const h=Math.max(0,Math.ceil(P.hp)),a=Math.ceil(P.ar),v=h+','+a;if(v!==this.vS||++this.vN>7){this.vS=v;this.vN=0;this.ev('vit',{h,a})}}this.tS-=dt;if(this.tS<=0){this.tS=.05;const gun=Math.max(0,primaryIds.indexOf(GUNS.smg.id)),fl=(P.cr||P.slide>0?1:0)|(P.mode==='chute'?2:0)|(P.mode==='fall'||P.mode==='drop'?4:0)|(!standing(P)?8:0)|(P.slide>0?16:0)|(W_.cur==='pistol'?32:0)|(P.prot>0?64:0)|(P.prone?512:0)|((gun&3)<<7)|((gun&4)<<8)|(SET.kit==='swat'?2048:4096)|(SET.operator==='maxim'?8192:0)|(SET.mask?16384:0)|this.appearance(),sp=Math.hypot(P.v.x,P.v.z);this.all(['s',[+P.p.x.toFixed(2),+P.p.y.toFixed(2),+P.p.z.toFixed(2),+(WATCH.on&&P.wound?WATCH.own.yaw:P.yaw).toFixed(3),+P.pitch.toFixed(3),fl,+sp.toFixed(1),sp>.3?+Math.atan2(P.v.x,P.v.z).toFixed(2):0,P.sprint?0:1,...(P.car?[P.car.i,P.seat,...(P.seat?[]:carPack(P.car))]:[])],
  // m[2] — фаза ножа, m[3] — патроны P90 для видимого магазина у наблюдателя, m[4] — тихий шаг. Все необязательные.
  ...this.extra()])}
 if(this.host){this.tB-=dt;if(this.tB<=0){this.tB=.075;const L=[];for(const e of EN)if(e.on&&!e.net&&e.st!=='dead')L.push([e.id,+e.p.x.toFixed(2),+e.p.y.toFixed(2),+e.p.z.toFixed(2),+e.yaw.toFixed(2),(e.st==='chute'?2:0)|(e.prot>0?64:0),+e.spd.toFixed(1),+e.crouch.toFixed(1),+e.aimK.toFixed(1),+(e.aimP||0).toFixed(2),e.mv?+Math.atan2(e.mv.x,e.mv.z).toFixed(2):0,primaryIds.indexOf(e.primary),Math.ceil(e.hp),Math.ceil(e.ar)]);const m=FIN.packet(['b',+G.time.toFixed(2),G.left,L]);if(m.length<5)m.push(0);m.push(Object.fromEntries(this.list().map(q=>[q.id,q.hn||0])),performance.now()|0);this.all(m)}}},
/* --- чужие бойцы --- */
state(q,a,knife=0,rounds,quiet=false){if(!this.live())return;q.s=a;const down=!!(a[5]&8);if(down){q.alive=MD===MODES.ctf?q.alive:false;if(!squad())return}else q.alive=true;if(!q.e||!q.e.on||q.e.st==='dead'){q.net=q.id;const e=body(q);e.net=q.id;e.p.set(a[0],a[1],a[2]);e.gunOn=true;q.e=e;if(down){e.st='down';e.stT=9}}{const e=q.e,c=a.length>9?CARS[a[9]]:null;if(down!==(e.st==='down')){e.st=down?'down':'hunt';e.stT=0;e.buf=null}e.car=c||null;e.seat=a[10]||0;e.gunOn=!c&&!down;if(c&&a[10]===0){if(P.car===c&&P.seat===0){if(q.id<this.id)P.seat=1;else return}carRecv(c,a.slice(11))}}const kit=a[5]&2048?'swat':a[5]&4096?'mc':null;
 const op=kit?(a[5]&8192?'maxim':'aslan'):null,mask=!!(a[5]&16384)&&(a[5]&(1<<24)?'olive':true),helmet=!(a[5]&32768);
 const glasses=(a[5]>>>25)&3,eyewear=glasses===1?'smoke':glasses===2?'none':'mirror';
 if(kit!==q.e.kit||op!==q.e.operator||mask!==q.e.mask||helmet!==q.e.helmet||eyewear!==q.e.eyewear){
  q.e.kit=kit;q.e.operator=op;q.e.mask=mask;q.e.helmet=helmet;q.e.eyewear=eyewear;kitTint(q.e)
 }
 if(Number.isInteger(rounds))q.e.p90Left=clamp(rounds,0,50);
 setEnemyGun(q.e,a[5]&32?'pistol':primaryIds[((a[5]>>7)&3)|((a[5]>>8)&4)]||'karst');this.push(q.e,{quiet,knife:Number.isFinite(knife)?clamp(knife,0,MEL):0,x:a[0],y:a[1],z:a[2],yaw:a[3],pt:a[4],f:a[5],sp:a[6],md:a[7],am:a[8],cr:a[5]&1})},
// Снимки ставятся на время хозяина, а не на время прихода: неровная сеть не дёргает ботов. Запас подстраивается под сеть.
clock(t){const now=performance.now(),d=now-t;if(this.bo===undefined||Math.abs(d-this.bo)>1500){this.bo=d;this.bj=40;this.bt=now}
 const s=now-this.bt;this.bt=now;this.bo=Math.min(d,this.bo+s*.002);this.bj=Math.max(d-this.bo,this.bj-s*.01);this.bd=clamp(this.bj+95,115,330);return t+this.bo},
bots(m){if(this.host||!this.live())return;let at;this.ack=m[5]?m[5][this.id]||0:null;
 if(m[6]){if(m[6]<this.bs&&this.bs-m[6]<2000)return;this.bs=m[6];at=this.clock(m[6])}else this.bd=170;if(Math.abs(G.time-m[1])>.4)G.time=m[1];G.leftN=m[2];for(const a of m[3]){const b=BOTS.find(b=>b.id===a[0]);if(!b)continue;
 if(b.hits)b.hits=b.hits.filter(h=>h[0]>this.ack);
 if(b.ghost){if(this.ack<b.ghost.n&&performance.now()-b.ghost.t<3000)continue;const g=b.ghost.e;b.ghost=null;b.alive=true;G.kills=Math.max(0,G.kills-1);if(g.st==='dead'&&g.bot===b){g.on=false;g.g.visible=false}}
 if(!b.e||!b.e.on||b.e.st==='dead'){if(b.kt&&G.t-b.kt<.5)continue;const e=body(b);e.p.set(a[1],a[2],a[3]);if(a[5]===2){e.st='chute';play('chute',{v:.8,pos:e.p,max:200,far:1})}}if(a.length>11)setEnemyGun(b.e,a[11]===-1?'pistol':primaryIds[a[11]]);this.push(b.e,{x:a[1],y:a[2],z:a[3],yaw:a[4],f:a[5],sp:a[6],cr:a[7],am:a[8],pt:a[9],md:a[10]},at);b.e.hpN=a[12];b.e.arN=a[13]}if(m[4])m[4].forEach(FIN.receive)},
push(e,s,at){s.t=at??performance.now();(e.buf||(e.buf=[])).push(s);if(e.buf.length>24)e.buf.shift()},
puppet(e,dt){const L=e.buf;if(!L||!L.length)return;if(e.car){const s=L[L.length-1];carSeatP(e.car,e.seat,e.p);e.yaw=s.yaw;e.aimP=s.pt;e.spd=e.crouch=e.aimK=e.proneK=0;e.prone=false;e.slideK=0;e.sliding=false;e.slideStart=null;e.dive=null;e.knifePose=0;e.mv=null;e.st='hunt';return}const t=performance.now()-(e.net?120:this.bd||170);while(L.length>2&&L[1].t<=t)L.shift();const a=L[0],b=L[1]||a,k=b===a?1:clamp((t-a.t)/Math.max(1,b.t-a.t),0,1.25);e.p.set(lerp(a.x,b.x,k),lerp(a.y,b.y,k),lerp(a.z,b.z,k));let dy=b.yaw-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.yaw=a.yaw+dy*Math.min(1,k);e.aimP=b.pt;e.spd=damp(e.spd,b.sp,12,dt);
 if(e.net){
  const prev=a.knife||0,next=b.knife||0;
  e.knifePose=e.st==='hunt'&&t-b.t<180?(next>prev?next:lerp(prev,next,Math.min(1,k))):0
 }
 if(e.st==='down'){e.dive=null;e.ph+=dt*3*clamp(e.spd/.5,.12,1.2);e.prone=e.sliding=false;e.proneK=e.slideK=0;e.mv=null;return}e.crouch=damp(e.crouch,b.cr?1:0,10,dt);e.aimK=damp(e.aimK,b.am,9,dt);e.mv=b.sp>.3?V3(Math.sin(b.md),0,Math.cos(b.md)):null;const air=b.f&6;if(air){e.st='chute';e.fall=b.f&4}else if(e.st==='chute'){e.st='hunt';e.land=1;play('land',{v:.7,pos:e.p})}e.prot=b.f&64?.2:0;e.prone=!!(b.f&512)&&!air;
 e.proneK=clamp((e.proneK||0)+(e.prone?dt/.31:-dt/.34),0,1);
 if(e.dive){e.dive.t+=dt;if(e.st!=='hunt'||e.dive.t>2)e.dive=null}
 if(e.net)remoteSlide(e,a,b,t,k,dt);
 if(e.prone)e.ph+=dt*Math.min(1.5,e.spd)/1.22;else if(!air&&!e.sliding&&!(e.slideK>.35))strides(e,dt,e.net&&b.quiet);if(performance.now()-L[L.length-1].t>4000&&!e.net){e.on=false;e.g.visible=false}},
fell(id){const q=this.peers.get(id);if(q&&MD!==MODES.ctf)q.alive=false},
/* --- попадания и события --- */
// Гость не ждёт ответа хозяина: сам считает здоровье бота по последнему снимку и своим попаданиям, которые хозяин ещё не учёл.
// Попадания нумеруются, хозяин возвращает последний учтённый номер. Если бот у хозяина выжил, он возвращается на место.
hn:0,ack:null,
guess(e,dmg,part){const b=e.bot;
 if(this.host||e.net||!b||this.ack===null||e.hpN===undefined||FIN.locked(e)||!['head','body','arm','leg'].includes(part))return null;
 const n=++this.hn,L=b.hits||(b.hits=[]);L.push([n,e.flag?dmg*.5:dmg]);
 let hp=e.hpN,ar=e.arN;for(const[,m]of L){const k=Math.min(ar,m);ar-=k;hp-=m-k}
 return{n,fin:hp<=0}},
fall(e,n,part,p,d){const b=e.bot,f=e.flag;b.ghost={n,e,t:performance.now()};die(e,part,p,d);e.flag=f;onKill(P,e,part);e.flag=0},
hit(e,dmg,part,p,d,by,n){this.to(e.net||this.hostId(),['h',{v:e.id,m:+dmg.toFixed(1),k:part,p:rv3(p),d:rv3(d),b:by===P||!by?this.id:by.id,...(n?{n}:{})}])},hostId(){return this.hid},
hitMe(h,from){const by=actor(h.b)||this.peers.get(from)?.e||null;if(h.v===this.id){hurt(h.m,by?by.p:V3(...h.p),by,h.k);return}const e=actor(h.v);if(e&&this.host)damageEnemy(e,h.m,h.k,V3(...h.p),V3(...h.d),by||null);const q=this.peers.get(from);if(q&&h.n)q.hn=h.n},
event(q,k,d){if(!this.live())return;const v=a=>V3(...a);
 if(['finTry','finStart','finStop','finCancel','finNo'].includes(k))return FIN.event(q,k,d);
 if(k==='shot'){const e=q.e;if(!e||!e.on)return;e.kick=1;e.ping=1.2;if(d.gun==='karst'&&Number.isInteger(d.left))e.p90Left=clamp(d.left,0,50);const o=v(d.o),en=v(d.e),dr=en.clone().sub(o).normalize();shotFx(o,dr,en,d.gun);if(PRIMARY[d.gun]?.sniper)play('smg_tail',{pos:o,v:.72,r:PRIMARY[d.gun].pitch,rv:.18,far:1,max:175});whiz(o,dr,o.distanceTo(en));if(d.w){const w=ray(o,dr,o.distanceTo(en)+.4);if(w&&!w.c.glass)wallFx(w,dr)}if(this.host)alertAll(o,40,e);return}
 if(k==='bs'){const e=actor(d.i),o=v(d.o),en=v(d.e),dr=en.clone().sub(o).normalize();if(e){e.kick=1;e.ping=1.2}shotFx(o,dr,en,d.gun);whiz(o,dr,o.distanceTo(en));if(d.w){const w=ray(o,dr,o.distanceTo(en)+.4);if(w&&!w.c.glass)wallFx(w,dr)}return}
 if(k==='door'){const D=DOORS[d.i];if(!D||D.broken)return;if(d.b){const o=Math.sign(d.t)||1;burst(D,o,clamp(Math.abs(d.v)||22,18,26),q.e||P);if(d.b===1)tearDoor(D,o,V3(0,0,-o*4))}else{D.tgt=d.t;D.soft=1;D.vel=0;D.col.off=Math.abs(d.t)>.1;D.sh=d.t===0;play(D.sh?'doorsq':'door',{v:D.sh?.45:.8,pos:D.c})}return}
 if(k==='glass'){const c=GLS[d.i];if(c&&!c.off){NET.q=1;breakGlass(c,v(d.d),d.a);NET.q=0}return}
 if(k==='car'){const c=CARS[d.i];if(c&&!(P.car===c&&P.seat===0)){if(q.e&&q.e.car===c&&q.e.seat===0)q.e.car=null;carSet(c,d.s)}return}
 if(k==='hook'){hookNet(q,d);return}
 if(k==='dive'){remoteDive(q.e,d);return}
 if(['box','wantBox','wantGun','placed','claimed','exchange'].includes(k)){fieldEvent(q,k,d);return}
 if(k==='frag'){fragMotion.spawn(v(d.p),v(d.v),q.id);return}
 if(k==='boom'){for(let i=PROPS.length-1;i>=0;i--)if(PROPS[i].gren&&PROPS[i].rem===q.id){scene.remove(PROPS[i].mesh);CW.removeBody(PROPS[i].b);PROPS.splice(i,1);break}boom(v(d.p),q.e||null);return}
 if(k==='kill'){if(q.id!==this.hid)return;SniperHit.confirm(d.i,d.by,d.k,false);const b=BOTS.find(b=>b.id===d.i),e=b&&b.e;const gh=b&&b.ghost;if(b){b.kt=G.t;b.ghost=null;b.hits=null;if(MD!==MODES.ctf)b.alive=false}
  // смерть уже показана; если последним попал другой, зачёт уходит ему
  if(gh){if(d.by!==this.id){G.kills=Math.max(0,G.kills-1);onKill(actor(d.by),gh.e,d.k)}return}
  if(!e||!e.on||e.st==='dead')return;FIN.killed(e,d);die(e,d.k,v(d.p),v(d.d));onKill(actor(d.by),e,d.k);return}
 if(k==='pd'){const e=q.e;if(!e||!e.on||e.st==='dead')return;q.cp=e;SniperHit.confirm(q.id,d.by,d.k,squad());
  if(this.host&&MD.loot&&gunIdOk(d.gun)){
   setEnemyGun(e,d.gun);e.rounds=clamp(d.n|0,0,maxLoaded(d.gun))
  }
  FIN.killed(e,d);
  if(squad()){spill(e);e.st='down';e.stT=0;e.ph=0;e.gunOn=false;e.car=null;q.alive=false;play('down',{v:.5,rv:0,pos:e.p});onKill(actor(d.by),e,d.k);return}
  const f=e.flag;MD.drop(e);die(e,d.k,v(d.p),V3(0,0,0));e.flag=f;onKill(actor(d.by),e,d.k);e.flag=0;return}
 if(k==='flag'){setFlag(d.t,d.s,actor(d.b),v(d.p));return}
 if(k==='score'){SC[1]=d.s[0];SC[2]=d.s[1];const w=d.t===P.team;bigMsg(w?'POINT: '+TN[d.t]:TN[d.t]+' SCORES');play(w?'elim':'down',{v:.8,rv:0});if(d.b===this.id)xp(500,'FLAG CAPTURE');return}
 if(k==='vit'){q.hp=+d.h||0;q.ar=+d.a||0;return}
 if(k==='rl'){
  if(q.e){
   q.e.rl=1;
   q.e.loadView=d?.id==='karst'?{id:d.id,n:clamp(d.n|0,0,50),empty:!!d.empty,amount:clamp(d.amount|0,0,50)}:BoltRig.uses(d?.id)?{id:d.id,n:clamp(d.n|0,1,PRIMARY[d.id].mag),empty:!!d.empty}:null
  }
  return
 }
 if(k==='rv'){if(squad()&&P.mode==='dead'&&q.team===P.team)P.rvBy=d.t<0?null:{name:q.name,t:+d.t||0,at:G.t};return}
 if(k==='raise'){if(squad()&&P.mode==='dead'&&!G.done&&q.team===P.team){comeBack(P.p.clone(),60,0);WATCH.rise=.85;toastMsg('REVIVED BY '+q.name)}return}
 if(k==='back'){if(MD===MODES.br&&q.cp&&q.cp.st==='dead'&&q.cp.id===q.id){q.cp.on=false;q.cp.g.visible=false}q.cp=null;if(q.team===P.team&&P.team)msg(q.name+' IS BACK',2);return}
 if(k==='bots'){if(q.id===this.hid){const n=Math.max(0,Math.min(30,d.n|0));setBots(n);this.cfg.bots=n}return}
 if(k==='end')finish(d)}};
const cfgNow=()=>STORYMENU.pair?{mode:'story',map:3,bots:0,ff:0}:({mode:SET.mode,map:MAPID,bots:SET.bots,ff:SET.ff?1:0});
// Браузер может придержать старую страницу в памяти вместе с сокетом: тогда в комнате остаётся «призрак» игрока
addEventListener('pagehide',()=>{const w=NET.ws;if(w instanceof WebSocket){w.onclose=null;w.close()}});
function goMap(m,room){if(m===3)return CAMPAIGN.load();SET.map=m;saveSet();const q=new URLSearchParams();q.set('map',m);if(room){q.set('room',room);if(TALK.on)try{sessionStorage.tv_mic='1'}catch{}if(!WIFI.local()){if(!NET.host)P2P.goBack(room);else try{sessionStorage.tv_n=NET.peers.size}catch{}}}WIFI.sync(q,room);carryLoadout(m);location.search='?'+q}
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(WIFI.local()?6:5)),v=>'ABCDEFGHJKMNPQRSTUVWXYZ'[v%23]).join('');
// адрес опубликованной игры: нужен для ссылки, когда игра открыта просто файлом с диска
const SITE='https://lmpressme.github.io/tochka-vysadki/';
/* --- лобби --- */
function lobby(err){const N=NET,on=N.on;WIFI.render();$('nIn').hidden=on;$('nRoom').hidden=!on;if(err!==undefined)$('nErr').textContent=err||'';if(!on){gmUi();return}const c=N.cfg;gmUi();$('nCode').textContent=N.room;WIFI.invite(N);
 $('nList').replaceChildren(...[{id:N.id,name:ME()+' (ты)'},...N.list()].map(p=>{const l=document.createElement('li');l.dataset.i=p.id;l.textContent=p.name+(p.id===N.hid?' · хозяин':'');l.append(document.createElement('i'));return l}));TALK.ui();$('nCfg').textContent=c.mode==='story'?'Кампания «Тишина» на двоих':`${c.mode==='ctf'?'Захват флага':'Королевская битва'} · ${c.map===2?'Порт':'Горный двор'} · ботов: ${c.bots} · ${c.ff?'каждый за себя':'вы в одной команде'}`;$('nGo').hidden=!N.host;$('nWait').hidden=N.host;$('nGo').textContent=N.live()&&G.state!=='end'?'Новый матч':'Начать матч';STORYMENU.render()}
function netCfg(){if(NET.on&&NET.host){const c=cfgNow();c.map=SET.map;NET.ctl({t:'cfg',cfg:c})}}
// Число ботов берём из текущей настройки: ползунок могли сдвинуть прямо во время прошлого матча.
function netStart(){const c={...NET.cfg,bots:SET.bots},seed=Math.random()*1e9|0,teams={},ids=[NET.id,...NET.list().map(p=>p.id)];ids.forEach((id,i)=>teams[id]=c.mode==='ctf'?(c.ff?1+i%2:1):(c.ff?0:1));NET.ctl({t:'start',m:{cfg:c,seed,teams}})}
function startNet(m,el){if(m.cfg.mode==='story'&&!window.CH1?.active)return CAMPAIGN.start(m,el);NET.play=m;if(NET.cfg)NET.cfg.bots=m.cfg.bots;for(const p of NET.list()){p.team=m.teams[p.id]??(m.cfg.ff?(m.cfg.mode==='ctf'?2:0):1);p.alive=true;p.e=null}G.over=false;newMatch({mode:m.cfg.mode,bots:m.cfg.bots,seed:m.seed,team:m.teams[NET.id]??(m.cfg.ff?(m.cfg.mode==='ctf'?2:0):1),el:el||0});start(1)}
