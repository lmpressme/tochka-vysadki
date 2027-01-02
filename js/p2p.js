/* ===== СВЯЗЬ МЕЖДУ БРАУЗЕРАМИ БЕЗ СВОЕГО СЕРВЕРА =====
   Игроки соединяются напрямую (WebRTC). Чтобы найти друг друга, браузеры обмениваются адресами через два открытых сервера сообщений (MQTT);
   адреса зашифрованы кодом комнаты. Если сети не пускают напрямую, через эти же серверы идёт и сама игра, тоже зашифрованная; голос так не передаётся. Комнату держит вкладка хозяина, снаружи объект ведёт себя как обычный WebSocket */
const ICE_={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const P2P=(()=>{
const MQ=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'],MAX=8;
const rid=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>'abcdefghijklmnopqrstuvwxyz0123456789'[v%36]).join('');
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}return null};
/* --- встреча: крошечный клиент MQTT 3.1.1, сообщения уходят сразу на оба сервера, повторы отбрасываются --- */
const TE=new TextEncoder(),TD=new TextDecoder(),mstr=t=>{const b=TE.encode(t);return[b.length>>8,b.length&255,...b]};
const pkt=(h,...parts)=>{let n=0;for(const p of parts)n+=p.length;const L=[];let q=n;do{let d=q%128;q=q/128|0;if(q)d|=128;L.push(d)}while(q);const o=new Uint8Array(1+L.length+n);o[0]=h;o.set(L,1);let i=1+L.length;for(const p of parts){o.set(p,i);i+=p.length}return o};
function mqtt(url,topic,up,got){const m={up:false,dead:false,n:0,pub(t,b){if(m.up)m.ws.send(pkt(0x30,mstr(t),b))},close(){m.dead=true;clearInterval(m.t);if(m.ws)m.ws.close()}};
 const go=()=>{if(m.dead)return;let w,buf=new Uint8Array(0);try{w=m.ws=new WebSocket(url,'mqtt')}catch{return}w.binaryType='arraybuffer';w.onopen=()=>w.send(pkt(0x10,mstr('MQTT'),[4,2,0,60],mstr('tv'+rid(14))));
  w.onmessage=e=>{const d=new Uint8Array(e.data),j=new Uint8Array(buf.length+d.length);j.set(buf);j.set(d,buf.length);buf=j;for(;;){if(buf.length<2)return;let n=0,i=1,k=1,c;do{if(i>=buf.length)return;c=buf[i++];n+=(c&127)*k;k*=128}while(c&128);if(n>2e5){w.close();return}if(buf.length<i+n)return;const ty=buf[0]>>4,b=buf.slice(i,i+n);buf=buf.slice(i+n);
   if(ty===2)w.send(pkt(0x82,[0,1],mstr(topic),[0]));else if(ty===9){m.up=true;m.n=0;up()}else if(ty===3){const l=b[0]<<8|b[1];got(b.slice(2+l))}}};
  w.onclose=()=>{m.up=false;if(!m.dead)setTimeout(go,Math.min(9000,800*++m.n))}};
 m.t=setInterval(()=>{if(m.up)m.ws.send(new Uint8Array([0xC0,0]))},25000);go();return m}
async function secret(code){const b=await crypto.subtle.importKey('raw',TE.encode('tochka-vysadki|'+code),'PBKDF2',false,['deriveBits','deriveKey']),o=s=>({name:'PBKDF2',salt:TE.encode(s),iterations:60000,hash:'SHA-256'});
 const t=new Uint8Array(await crypto.subtle.deriveBits(o('topic'),b,96)),k=await crypto.subtle.deriveKey(o('key'),b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);return{room:'tvys/'+[...t].map(v=>v.toString(16).padStart(2,'0')).join('')+'/',k}}
// h.open — хотя бы один сервер на связи; h.fail — ни один не ответил за 25 с; h.sig(от кого, вид, данные)
function meet(code,me,h){const b={up:false,dead:false,L:[],q:[],seen:new Set(),
  async send(dst,t,p){const x=JSON.stringify({i:rid(10),f:me,t,p});const s=await sec,iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},s.k,TE.encode(x))),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);for(const m of b.L)m.pub(s.room+dst,o)},
  close(){b.dead=true;clearTimeout(b.t);for(const m of b.L)m.close()}};
 const sec=secret(code);sec.then(s=>{if(b.dead)return;b.L=MQ.map(u=>mqtt(u,s.room+me,()=>{if(b.dead)return;b.up=true;clearTimeout(b.t);h.open&&h.open()},async d=>{try{const m=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},s.k,d.slice(12))));if(b.dead||m.f===me||b.seen.has(m.i))return;b.seen.add(m.i);if(b.seen.size>600)b.seen.clear();h.sig(m.f,m.t,m.p)}catch{}}))}).catch(()=>h.fail());
 b.t=setTimeout(()=>{if(!b.up&&!b.dead){b.close();h.fail()}},25000);return b}
// адреса собираются пачкой: одно сообщение вместо десятка
const gathered=(pc,ms=1300)=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,ms);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
// одно прямое соединение: надёжный канал для событий и быстрый без повторов для положений бойцов
function link(sig,h){const pc=new RTCPeerConnection(ICE_),l={pc,ok:false,dead:false,cand:[],
  r:pc.createDataChannel('r',{negotiated:true,id:0}),u:pc.createDataChannel('u',{negotiated:true,id:1,ordered:false,maxRetransmits:0}),
  send(s){const c=/^(?:\d+\|)?\["[sb]",/.test(s)&&l.u.readyState==='open'?l.u:l.r;if(c.readyState!=='open')return;if(c===l.u&&c.bufferedAmount>262144)return;c.send(s)},
  async desc(d){await pc.setRemoteDescription(d);for(const c of l.cand.splice(0))pc.addIceCandidate(c).catch(()=>{});l.rd=true},ice(c){if(l.rd)pc.addIceCandidate(c).catch(()=>{});else l.cand.push(c)},
  close(){if(l.dead)return;l.dead=true;try{pc.close()}catch{}h.close&&h.close()}};
 pc.onicecandidate=e=>{if(e.candidate&&l.sent)sig('C',{sid:h.sid,c:e.candidate.toJSON()})};pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')l.close()};
 l.r.onopen=()=>{l.ok=true;h.open&&h.open()};l.r.onclose=()=>l.close();l.r.onmessage=l.u.onmessage=e=>{if(typeof e.data==='string'&&e.data.length<3e5)h.msg(e.data)};return l}
/* --- запасной путь: сети не пускают напрямую, игра идёт через серверы встречи ---
   Серверы открытые: один режет больше 10 сообщений в секунду, другой иногда замирает. Поэтому всё за 110 мс уходит одной пачкой
   сразу через оба, дубли отбрасываются. События нумеруются и повторяются до подтверждения, положения бойцов — нет. */
function relay(b,dst,h){const now=()=>performance.now(),l={relay:true,ok:false,dead:false};
 let out=[],fast=[],seq=0,next=1,pn=0,got=0,ack=false,last=0,heard=now(),off=null,offT=0,due=0,tick=null;const held=new Map();
 const flush=()=>{if(l.dead||!l.ok)return;const t=now();if(t-heard>15000){l.close();return}
  const r=[];let size=0;for(const m of out){if(t-m.at<1100)continue;if(size>6e4)break;m.at=t;size+=m.s.length;r.push([m.n,m.t,m.s])}
  if(!r.length&&!fast.length&&!ack&&t-last<1500)return;last=t;ack=false;b.send(dst,'D',{sid:h.sid,n:++pn,t:t|0,a:next-1,r,u:fast});fast=[]};
 const play=(t,s)=>{const q=now(),at=document.hidden?q:Math.max(q,due,Math.min(t+off+60,q+400));due=at;if(at-q<2)h.msg(s);else setTimeout(()=>{if(!l.dead)h.msg(s)},at-q)};
 l.send=s=>{if(l.dead)return;const t=now()|0,f=/^(?:\d+\|)?\["([sb])",/.exec(s);
  if(f){if(f[1]==='b')fast=fast.filter(m=>!/^(?:\d+\|)?\["b"/.test(m[1]));fast.push([t,s]);if(fast.length>24)fast.shift()}
  else{out.push({n:++seq,t,s,at:-1e9});if(s[0]==='!')flush()}};
 l.start=()=>{if(l.ok||l.dead)return;l.ok=true;heard=now();tick=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),110)'])));tick.onmessage=flush;h.open&&h.open()};
 l.recv=p=>{if(l.dead)return;l.start();const q=heard=now(),d=q-p.t;off=off===null?d:Math.min(d,off+(q-offT)*.002);offT=q;
  out=out.filter(m=>m.n>p.a);const L=[];
  for(const[n,t,s]of p.r){ack=true;if(n>=next&&held.size<4000)held.set(n,[t,s])}
  while(held.has(next)){L.push(held.get(next));held.delete(next++)}
  if(p.n>got){got=p.n;L.push(...p.u)}
  L.sort((x,y)=>x[0]-y[0]);for(const[t,s]of L)if(typeof s==='string')play(t,s)};
 l.close=()=>{if(l.dead)return;flush();l.dead=true;if(tick)tick.terminate();h.close&&h.close()};return l}
/* --- комната: те же правила, что в server.js --- */
const cleanCfg=o=>({mode:o&&['ctf','story'].includes(o.mode)?o.mode:'br',map:o?.mode==='story'?3:o&&o.map===2?2:1,bots:Math.max(0,Math.min(30,(o&&o.bots)|0)),ff:o&&o.ff?1:0});
function mkRoom(code,cfg){const r={code,c:new Map(),cfg:cleanCfg(cfg),n:0,play:null,ts:0,host:0},J=o=>'!'+JSON.stringify(o),all=(o,no)=>{for(const x of r.c.values())if(x!==no)x.send(J(o))};
 r.msg=(c,s)=>{if(s[0]==='!'){let m;try{m=JSON.parse(s.slice(1))}catch{return}ctl(c,m);return}if(!c.id)return;if(s[0]==='@'){const i=s.indexOf('|'),t=r.c.get(+s.slice(1,i));if(t)t.send(c.id+'|'+s.slice(i+1));return}for(const x of r.c.values())if(x!==c)x.send(c.id+'|'+s)};
 function ctl(c,m){if(m.t==='join'){if(c.id)return;if(r.c.size>=MAX){c.send(J({t:'no',m:'Комната заполнена'}));return}c.id=++r.n;let nm=String(m.name||'PLAYER').replace(/[<>&"]/g,'').slice(0,14);if([...r.c.values()].some(x=>x.name===nm))nm=nm.slice(0,12)+'_'+c.id;c.name=nm;const peers=[...r.c.values()].map(x=>({id:x.id,name:x.name}));r.c.set(c.id,c);if(c.me)r.host=c.id;c.send(J({t:'hi',id:c.id,room:code,host:r.host,cfg:r.cfg,peers,ips:[],play:r.play,el:r.play?(Date.now()-r.ts)/1000:0}));all({t:'in',p:{id:c.id,name:c.name}},c);return}
  if(m.t==='bye'){r.leave(c);c.bye&&c.bye();return}
  if(m.t==='lobby'&&c.id){r.play=null;all({t:'lobby'});return}
  if(!c.me||!c.id)return;if(m.t==='cfg'){r.cfg=cleanCfg(m.cfg);r.play=null;all({t:'cfg',cfg:r.cfg})}if(m.t==='start'){r.play=m.m;r.ts=Date.now();all({t:'start',m:m.m})}if(m.t==='over')r.play=null}
 r.leave=c=>{if(!c.id)return;r.c.delete(c.id);const id=c.id;c.id=0;all({t:'out',id})};return r}
const sock=()=>({readyState:0,p2p:true,onopen:null,onmessage:null,onclose:null,onerror:null,fail:null});
const NOMEET='Серверы, через которые игроки находят друг друга, не отвечают. Проверь интернет и попробуй ещё раз';
// хозяин: ждёт гостей в комнате, сам сидит в ней через короткое замыкание
function host(code,cfg){const w=sock(),room=mkRoom(code,cfg),L=new Map();ss('tv_host',code);
 const me={me:true,id:0,send(s){const slow=s.startsWith('!{"t":"cfg"');setTimeout(()=>{if(w.readyState===1&&w.onmessage)w.onmessage({data:s})},slow?500:0)}};
 const drop=(id,l)=>{if(L.get(id)===l)L.delete(id);room.leave(l.c);l.close()};
 const b=meet(code,'h',{open(){if(w.readyState===0){w.readyState=1;w.onopen&&w.onopen()}},fail(){if(w.readyState)return;w.readyState=3;w.fail&&w.fail(NOMEET)},
  async sig(src,type,p){try{if(type==='O'){const old=L.get(src);if(old&&old.sid===p.sid){if(old.ans&&!old.ok)b.send(src,'A',old.ans());return}if(old)drop(src,old);if(L.size>=MAX*2)return;
    const l=link((t,q)=>b.send(src,t,q),{sid:p.sid,msg:s=>room.msg(l.c,s),close:()=>drop(src,l)});l.sid=p.sid;l.c={id:0,send:s=>l.send(s),bye:()=>setTimeout(()=>l.close(),50)};L.set(src,l);
    await l.desc({type:'offer',sdp:p.sdp});await l.pc.setLocalDescription(await l.pc.createAnswer());await gathered(l.pc);l.sent=true;l.ans=()=>({sid:p.sid,sdp:l.pc.localDescription.sdp});b.send(src,'A',l.ans());setTimeout(()=>{if(!l.ok)drop(src,l)},30000)}
   else if(type==='C'){const l=L.get(src);if(l&&l.sid===p.sid&&!l.relay)l.ice(p.c)}
   else if(type==='R'){const old=L.get(src);if(!old||old.sid!==p.sid){if(old)drop(src,old);if(L.size>=MAX*2)return;
    const l=relay(b,src,{sid:p.sid,msg:s=>room.msg(l.c,s),close:()=>drop(src,l)});l.sid=p.sid;l.c={id:0,send:s=>l.send(s),bye:()=>setTimeout(()=>l.close(),50)};L.set(src,l);l.start()}
    b.send(src,'K',{sid:p.sid})}
   else if(type==='D'){const l=L.get(src);if(l&&l.relay&&l.sid===p.sid)l.recv(p);else b.send(src,'X',{sid:p.sid})}}catch(e){console.warn('p2p',e.message)}}});
 w.send=s=>room.msg(me,s);w.close=()=>{if(w.readyState===3)return;w.readyState=3;ss('tv_host',null);for(const l of L.values())try{l.send('!{"t":"closed"}')}catch{}setTimeout(()=>{for(const l of[...L.values()])l.close();b.close()},200);w.onclose&&w.onclose()};w.links=()=>L.size;w.room=room;
 addEventListener('pagehide',()=>{for(const l of L.values())try{l.pc.close()}catch{}b.close()});return w}
// гость: зовёт хозяина, пока тот не ответит; если связь оборвалась, пробует вернуться сам
function guest(code){const w=sock(),id='g'+rid(12),back=ss('tv_back')===code;let l=null,stop=false,dl=0,heard=false,tm=0,ti=0,was=false,rl=ss('tv_relay')===code;const now=()=>performance.now();
 const lost=()=>{if(stop)return;l=null;clearInterval(ti);if(was&&w.readyState===1){w.readyState=0;dl=now()+(w.hold&&w.hold()?300000:45000);was=false;w.onpause&&w.onpause()}clearTimeout(tm);if(now()>dl){end();return}tm=setTimeout(call,900)};
 const end=()=>{if(stop)return;stop=true;ss('tv_back',null);clearInterval(ti);const first=!w.ever;w.readyState=3;const q=l;l=null;if(q)q.close();b.close();if(first)w.fail&&w.fail(heard?'Комната есть, но соединиться не вышло. Пусть оба обновят игру до последней версии и попробуют ещё раз':'Такой комнаты нет, или хозяин закрыл игру. Проверь код');else w.onclose&&w.onclose()};
 async function call(){if(stop||l)return;if(now()>dl){end();return}const sid=rid(8),hk={sid,open(){clearTimeout(tm);clearInterval(ti);was=true;w.ever=true;w.relayed=!!me.relay;ss('tv_back',null);w.readyState=1;w.onopen&&w.onopen()},msg:s=>{if(s==='!{"t":"closed"}'){end();return}if(w.onmessage)w.onmessage({data:s})},close:()=>{if(me.rd&&!me.ok&&!me.relay){rl=true;ss('tv_relay',code);dl=Math.max(dl,now()+25000)}if(l===me)lost()}};
  const me=l=rl?relay(b,'h',hk):link((t,q)=>b.send('h',t,q),hk);me.sid=sid;
  if(rl){const ask=()=>{if(l!==me||me.ok)return;if(now()>dl){end();return}b.send('h','R',{sid})};clearInterval(ti);ti=setInterval(ask,1500);ask();return}
  try{await me.pc.setLocalDescription(await me.pc.createOffer());await gathered(me.pc);if(l!==me)return;me.sent=true;const t0=now(),say=()=>{if(l!==me||me.rd)return;if(now()>dl){end();return}if(now()-t0>25000){me.close();return}b.send('h','O',{sid,sdp:me.pc.localDescription.sdp})};say();clearInterval(ti);ti=setInterval(say,2500)}catch(e){console.warn('p2p',e.message)}}
 const b=meet(code,id,{open(){if(!dl){dl=now()+(back?600000:30000);call()}},fail(){if(stop)return;stop=true;w.readyState=3;w.fail&&w.fail(NOMEET)},
  async sig(src,type,p){const me=l;if(!me||src!=='h'||p.sid!==me.sid)return;try{if(type==='A'){if(me.relay||me.rd||me.busy)return;me.busy=true;heard=true;clearInterval(ti);dl=Math.max(dl,now()+25000);await me.desc({type:'answer',sdp:p.sdp});clearTimeout(tm);tm=setTimeout(()=>{if(l===me&&!me.ok)me.close()},back&&!w.ever?6000:9000)}else if(type==='C'){if(!me.relay)me.ice(p.c)}else if(me.relay){if(type==='K')me.start();else if(type==='D')me.recv(p);else if(type==='X')me.close()}}catch(e){console.warn('p2p',e.message)}}});
 w.send=s=>{if(l&&l.ok)l.send(s)};w.close=()=>{if(stop)return;ss('tv_back',null);w.send('!{"t":"bye"}');stop=true;w.readyState=3;clearTimeout(tm);clearInterval(ti);const q=l;l=null;setTimeout(()=>{if(q)q.close();b.close()},120);w.onclose&&w.onclose()};
 addEventListener('pagehide',()=>{if(l)try{l.send('!{"t":"bye"}');l.pc.close()}catch{}b.close()});return w}
return{local:()=>location.protocol==='http:'&&/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.*\.local$)/.test(location.hostname)&&!/[?&]p2p\b/.test(location.search),
 host,guest,wasHost:c=>ss('tv_host')===c,wasIn:c=>ss('tv_back')===c,noHost(){ss('tv_host',null)},goBack(c){ss('tv_back',c)}}})();
