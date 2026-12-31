/* ===== ГОЛОСОВОЙ ЧАТ =====
   Выключен, пока игрок сам его не включит. Голос идёт напрямую между игроками комнаты; договариваются о связи через уже открытую комнату */
const TALK={on:false,busy:false,mic:null,pc:new Map(),lv:0,an:null,note:'',
 say(t){this.note=t;const e=$('nTm');if(e)e.textContent=t;if(t&&G.state==='play')toastMsg(t)},
 async set(v){if(this.busy||v===this.on)return;if(v){if(!NET.on){this.say('Голосовой чат работает, когда ты в комнате с друзьями');return}
   const native=!!window.tvLan,macStatus=window.tvLan?.microphone;
   if(!navigator.mediaDevices?.getUserMedia){
    this.say(native?'Не удалось запустить микрофон. Перезапусти игру.':
     'Браузер не даёт доступ к микрофону по этому адресу. Открой игру по HTTPS или в приложении.');
    return
   }
   const room=NET.room,id=NET.id;
   const current=()=>NET.on&&room===NET.room&&id===NET.id;
   this.busy=true;this.say('');this.ui();
   let m,permission;
   try{
    if(macStatus){
     permission=await macStatus(true);
     if(!current())return;
     if(['denied','restricted'].includes(permission))throw new DOMException('macOS','NotAllowedError')
    }
    m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   }catch(e){
    if(!current())return;
    if(e.name==='NotAllowedError'&&macStatus)permission=await macStatus(false).catch(()=>permission);
    if(!current())return;
    let message;
    if(permission==='restricted')message='Доступ к микрофону ограничен на этом Mac.';
    else if(permission==='denied')message='Включи «Точка высадки» в системных настройках macOS → Конфиденциальность и безопасность → Микрофон. Затем закрой игру через ⌘Q и открой снова.';
    else if(e.name==='NotAllowedError')message=native?
      'Приложение не получило доступ к микрофону. Закрой игру через ⌘Q и открой снова.':
      'Разреши доступ к микрофону в настройках этого сайта и попробуй снова.';
    else if(e.name==='NotFoundError')message='Микрофон не найден. Проверь подключение и устройство ввода.';
    else if(e.name==='NotReadableError')message='Не удалось открыть микрофон. Проверь устройство ввода и закрой приложения, которые могут его занимать.';
    else message='Не удалось включить микрофон ('+e.name+'). Попробуй снова.';
    this.say(message);return
   }finally{this.busy=false;this.ui()}
   if(!current()){m.getTracks().forEach(t=>t.stop());return}
   this.mic=m;this.on=true;m.getAudioTracks()[0].onended=()=>this.set(false);if(AC){try{const s=AC.createMediaStreamSource(m);this.an=AC.createAnalyser();this.an.fftSize=512;s.connect(this.an);this.src=s}catch{}}
   for(const p of NET.list())this.join(p.id);this.say('')}
  else{this.on=false;if(this.mic)this.mic.getTracks().forEach(t=>{t.onended=null;t.stop()});this.mic=null;if(this.src)this.src.disconnect();this.src=this.an=null;this.lv=0;this.say('')}
  this.track();NET.all(['v',{m:this.on?1:0}]);if(G.state==='play')msg(this.on?'VOICE CHAT ON':'VOICE CHAT OFF',2);this.ui()},
 track(){const t=this.mic?this.mic.getAudioTracks()[0]:null;for(const c of this.pc.values())if(c.tr)c.tr.sender.replaceTrack(t).catch(()=>{})},
 // предлагает связь всегда тот, у кого номер меньше: встречных предложений не бывает
 join(id){NET.to(id,['v',{m:this.on?1:0}]);if(!this.on)return;if(NET.id<id)this.offer(id);else NET.to(id,['v',{w:1}])},
 make(id){const o=this.pc.get(id);if(o)this.drop(id);const pc=new RTCPeerConnection(WIFI.local()?{iceServers:[]}:ICE_),c={pc,tr:null,au:new Audio(),cand:[],rd:false};this.pc.set(id,c);c.au.autoplay=true;
  pc.onicecandidate=e=>{if(e.candidate)NET.to(id,['v',{c:e.candidate.toJSON()}])};pc.ontrack=e=>{c.rc=e.receiver;c.au.srcObject=e.streams[0]||new MediaStream([e.track]);this.vol();c.au.play().catch(()=>addEventListener('pointerdown',()=>c.au.play().catch(()=>{}),{once:true}))};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&this.pc.get(id)===c){this.drop(id);if(NET.id<id)setTimeout(()=>{if(NET.peers.has(id)&&!this.pc.has(id)&&(this.on||NET.peers.get(id).mic))this.offer(id)},1500)}};return c},
 async offer(id){const o=this.pc.get(id);if(o&&/new|connecting|connected/.test(o.pc.connectionState))return;const c=this.make(id);c.tr=c.pc.addTransceiver('audio',{direction:'sendrecv'});this.track();try{await c.pc.setLocalDescription(await c.pc.createOffer());NET.to(id,['v',{o:c.pc.localDescription.sdp}])}catch(e){console.warn('voice',e.message)}},
 async sig(q,d){const id=q.id;try{if('m'in d){q.mic=d.m;q.lv=0;this.ui();return}if(d.w){if(NET.id<id)this.offer(id);return}
   if(d.o){const c=this.make(id);await c.pc.setRemoteDescription({type:'offer',sdp:d.o});c.tr=c.pc.getTransceivers()[0];c.tr.direction='sendrecv';this.track();this.ices(c);await c.pc.setLocalDescription(await c.pc.createAnswer());NET.to(id,['v',{a:c.pc.localDescription.sdp}]);return}
   const c=this.pc.get(id);if(!c)return;if(d.a){await c.pc.setRemoteDescription({type:'answer',sdp:d.a});this.ices(c)}else if(d.c){if(c.rd)c.pc.addIceCandidate(d.c).catch(()=>{});else c.cand.push(d.c)}}catch(e){console.warn('voice',e.message)}},
 ices(c){c.rd=true;for(const x of c.cand.splice(0))c.pc.addIceCandidate(x).catch(()=>{})},
 drop(id){const c=this.pc.get(id);if(!c)return;this.pc.delete(id);c.au.srcObject=null;try{c.pc.close()}catch{}},
 reset(){for(const id of[...this.pc.keys()])this.drop(id);this.ui()},vol(){for(const c of this.pc.values())c.au.volume=clamp(SET.talk,0,1)},
 leave(){this.reset();if(this.on){this.on=false;if(this.mic)this.mic.getTracks().forEach(t=>{t.onended=null;t.stop()});this.mic=null;this.an=null;this.lv=0}this.ui()},
 poll(){if(!NET.on)return;if(this.an){const a=this.buf||(this.buf=new Float32Array(512));this.an.getFloatTimeDomainData(a);let m=0;for(const v of a)m+=v*v;this.lv=Math.sqrt(m/512)>.012?1:0}
  for(const p of NET.list()){const c=this.pc.get(p.id);let v=0;if(p.mic&&c&&c.rc&&c.rc.getSynchronizationSources){const s=c.rc.getSynchronizationSources()[0];if(s&&performance.now()-(s.timestamp-(s.timestamp>1e11?performance.timeOrigin:0))<900&&(s.audioLevel??1)>.006)v=1}p.hold=v?3:Math.max(0,(p.hold||0)-1);p.lv=p.hold>0?1:0}
  this.hud()},
 hud(){const k=(this.on?1:0)+'|'+this.lv+'|'+NET.on+NET.list().map(p=>p.name+p.mic+p.lv).join();if(k===this.key)return;this.key=k;const h=$('tk');h.hidden=!NET.on||!this.on&&!NET.list().some(p=>p.mic);
  const row=(n,on,lv)=>{const d=document.createElement('div');d.className=(on?'':'off')+(lv?' lv':'');d.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2a2.6 2.6 0 0 0-2.6 2.6v5a2.6 2.6 0 0 0 5.2 0v-5A2.6 2.6 0 0 0 10 2.2ZM5 9.6a5 5 0 0 0 10 0M10 14.6v3M7 17.6h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';const b=document.createElement('b');b.textContent=n;d.append(b);return d};
  h.replaceChildren(row(this.on?'MIC ON':'MIC OFF · '+keyName('KeyB'),this.on,this.lv),...NET.list().filter(p=>p.mic).map(p=>row(p.name,1,p.lv)));
  for(const l of document.querySelectorAll('#nList li')){const p=NET.peers.get(+l.dataset.i),me=+l.dataset.i===NET.id;const e=l.querySelector('i');if(e)e.textContent=me?(this.on?(this.lv?' · говорит':' · микрофон включён'):''):p&&p.mic?(p.lv?' · говорит':' · микрофон включён'):''}},
 ui(){this.key='';const b=$('nTalk');if(b){b.textContent=this.busy?'Подключаю микрофон…':this.on?'Выключить микрофон':'Включить голосовой чат';b.setAttribute('aria-pressed',this.on)}this.hud()}};
setInterval(()=>TALK.poll(),130);
