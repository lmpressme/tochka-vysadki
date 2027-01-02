/* ===== ИГРА: звук, игрок, оружие, враги, интерфейс ===== */
const NAMES=['vortex','n1ghtowl','Kairo','ZeroTwo','maxwave','Driftin','Solace','Rook_7','lunarfox','Echo9','Blitz','NovaK','jaxon','Raze','K1TSU','Ghostline','AxelR','Onyx','sk8erboi','Tempest','MIKO','Vandal','hexa','Dune','Pulse','Nyx','ace_high','Koda','Frost','ViperX','Toxin','slate'];
// Смена карты и выход из одиночного матча перезагружают документ.
// Передаём комплект только следующей странице этой вкладки.
function carryLoadout(map){
 const {operator,primary,shuffle,profiles}=SET;
 try{sessionStorage.setItem('tv_nextLoadout',JSON.stringify({map,operator,primary,shuffle,profiles}))}catch{}
}
const SET=(()=>{
 const d={sens:1,fov:105,shift:'toggle',aim:'hold',vol:1,blur:1,voice:1,auto:1,mode:'br',bots:16,ff:0,map:1,kit:'swat',language:'ce',talk:1};
 try{Object.assign(d,JSON.parse(localStorage.getItem('tv_set')||'{}'))}catch{}
 if(d.aim!=='toggle')d.aim='hold';
 try{
  const raw=sessionStorage.getItem('tv_nextLoadout');
  if(raw){
   sessionStorage.removeItem('tv_nextLoadout');
   const {map,operator,primary,shuffle,profiles}=JSON.parse(raw);
   if(map===MAPID)return Object.assign(d,{operator,primary,shuffle,profiles})
  }
 }catch{}
 // При новом запуске показываем Аслана. Сохраняем голос и настройки второго бойца.
 const look={kit:'swat',helmet:true,mask:false,eyewear:'mirror'};
 d.profiles={...d.profiles,aslan:{...d.profiles?.aslan,...look}};
 return Object.assign(d,look,{operator:'aslan',primary:'karst',shuffle:false})
})(),saveSet=()=>{try{localStorage.setItem('tv_set',JSON.stringify(SET))}catch{}};
const G={tot:17,deaths:0,state:'load',t:0,time:0,ts:1,kills:0,downs:0,left:0,cash:0,xp:0,free:false,shots:0,hits:0,heads:0,spawnT:4,spawned:0,multi:0,multiT:0};
/* --- ЗВУК --- */
let AC,master,rvIn,rvOut,rvInG,rvOutG,windN;const BUF={};let SYN=null;
const pickN=L=>{if(L.length<2)return L[0];let i=Math.random()*L.length|0;if(i===L._l)i=(i+1+(Math.random()*(L.length-1)|0))%L.length;L._l=i;return L[i]};
const wk=(()=>{const s=makeSfx.toString()+';const S=makeSfx(32000),o={};for(const k in S)o[k]=S[k];postMessage(o)';const w=new Worker(URL.createObjectURL(new Blob([s])));w.onmessage=e=>{SYN=e.data;if(AC)mkBufs();w.terminate()};return w})();
function mkBufs(){for(const k in SYN){if(BUF[k])continue;BUF[k]=SYN[k].map(a=>{const b=AC.createBuffer(1,a.length,32000);b.copyToChannel(a,0);return b})}}
let windF,planeN;const REAL={};
function loopNode(name){const g=AC.createGain();g.gain.value=0;g.connect(master);const st=()=>{if(!BUF[name]){setTimeout(st,300);return}const w=AC.createBufferSource();w.buffer=BUF[name][0];w.loop=true;w.connect(g);w.start()};st();return g}
// Записи из файлов игры. На сайте они могут приехать уже после открытия меню, тогда банк собирает LATE.
function loadBanks(){
 for(const[k,A]of Object.entries(window.REC||{})){REAL[k]=1;BUF[k]=A.map(s=>{const u=b64(s),i=new Int16Array(u.buffer),n=i.length>>1,b=AC.createBuffer(2,n,44100),l=b.getChannelData(0),r=b.getChannelData(1);for(let j=0;j<n;j++){l[j]=i[j*2]/32768;r[j]=i[j*2+1]/32768}return b})}FINSND.init();if(SYN)mkBufs();mkPlates();mkPistolShots();mkCrawl();
}
function audioInit(){if(AC){AC.resume();return}AC=new (window.AudioContext||webkitAudioContext)({latencyHint:'interactive'});master=AC.createGain();const L=AC.createDynamicsCompressor();L.threshold.value=-3;L.knee.value=4;L.ratio.value=14;L.attack.value=.002;L.release.value=.14;const g=AC.createGain();g.gain.value=SET.vol;master.connect(L).connect(g).connect(AC.destination);G.mg=g;
 if(!LATE.sound)loadBanks();
 useVoice(SET.language);
 
 const ir=(len,dec,lp,pre)=>{const n=AC.sampleRate*len|0,b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0,z=0;for(let i=0;i<n;i++){const t=i/AC.sampleRate,q=lp*Math.exp(-t/dec*.5);y+=((Math.random()*2-1)-y)*q;z+=(y-z)*q;d[i]=t<pre?0:z*Math.exp(-t/dec)*Math.min(1,(t-pre)*90)}}const v=AC.createConvolver();v.buffer=b;return v};
 rvIn=ir(.7,.13,.6,.003);rvOut=ir(2.6,.5,.30,.03);rvInG=AC.createGain();rvOutG=AC.createGain();rvIn.connect(rvInG).connect(master);rvOut.connect(rvOutG).connect(master);rvInG.gain.value=0;rvOutG.gain.value=.5;windN=loopNode('wind');windF=loopNode('windfall');planeN=loopNode('plane')}
/* звук из записи уже содержит помещение и громкость — он играет как есть; реверберация только для синтезированных и далёких */
function play(n,{v=1,r=1,pos=null,rv,lp=0,d=0,max=60,far=0,pan=0}={}){const L=BUF[n];if(!AC||!L)return;let k=v;const real=REAL[n];if(rv===undefined)rv=real?(pos?.10:0):.14;const t=AC.currentTime+d,s=AC.createBufferSource();s.buffer=pickN(L);s.playbackRate.value=r*G.ts*(real?rand(.99,1.01):rand(.97,1.03));let node=s;
 if(pos){const e=cam.position,dx=pos.x-e.x,dy=pos.y-e.y,dz=pos.z-e.z,q=Math.hypot(dx,dy,dz);if(q>max)return;k*=far?1/(1+q*.045+q*q*.0016):1/(1+q*q*.012+q*.05);const occ=q>1.5&&!los(e,pos);const f=AC.createBiquadFilter();f.type='lowpass';f.Q.value=.4;f.frequency.value=clamp((occ?2200:17000)/(1+q*.03),420,19000);if(occ)k*=.7;const p=AC.createStereoPanner();p.pan.value=clamp((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/Math.max(1.5,q),-1,1)*.85;node.connect(f).connect(p);node=p;if(far)rv+=q*.012}
 if(pan&&!pos){
  const p=AC.createStereoPanner();
  p.pan.setValueAtTime(pan,t);
  p.pan.linearRampToValueAtTime(-pan,t+s.buffer.duration/s.playbackRate.value);
  node.connect(p);node=p
 }
 if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;node.connect(f);node=f}
 const g=AC.createGain();g.gain.value=k;node.connect(g).connect(master);if(rv){const h=AC.createGain();h.gain.value=rv;g.connect(h);h.connect(rvIn);h.connect(rvOut)}s.start(t);s.g=g;return s}
const hush=s=>{if(s&&s.g){s.g.gain.setTargetAtTime(0,AC.currentTime,.025);try{s.stop(AC.currentTime+.15)}catch{}}};
// В исходных фрагментах выстрелы пистолета начинаются с разной задержкой.
// Берём атаки около 57.174 и 57.464 с, а затухание до следующего попадания
// из первого фрагмента. В третьем фрагменте (27.819 с) слышны посторонние удары.
function mkPistolShots(){
 const raw=BUF.pistol;
 if(!REAL.pistol||!raw||raw.length<2||raw[0].duration<.25||raw[1].duration<.12)return;
 const sr=raw[0].sampleRate,n=Math.floor(.183*sr),rise=.00085*sr;
 const decay=1-Math.exp(-2*Math.PI*42/sr);
 function make(index,start,tail){
  const out=AC.createBuffer(2,n,sr),offset=Math.round(sr*start),echo=Math.round(sr*tail);
  let energy=0,peak=0;
  for(let c=0;c<2;c++){
   const dst=out.getChannelData(c),src=raw[index].getChannelData(c),room=raw[0].getChannelData(c);
   let low=0;
   for(let i=0;i<n;i++){
    const t=i/sr,mix=Math.min(1,Math.max(0,(t-.034)/.026));
    const head=mix<1?src[offset+i]:0;
    const x=head*Math.cos(mix*Math.PI/2)+room[echo+i]*Math.sin(mix*Math.PI/2);
    low+=(x-low)*decay;
    const y=(x-low)*Math.min(1,i/rise,(n-1-i)/(.029*sr));
    dst[i]=y;peak=Math.max(peak,Math.abs(y));if(t<.035)energy+=y*y
   }
  }
  // Выравниваем громкость удара, сохраняя запас для наложения соседних выстрелов.
  const gain=Math.min(.83/Math.max(peak,.001),.245/Math.sqrt(energy/(.070*sr)+1e-7));
  for(let c=0;c<2;c++){const a=out.getChannelData(c);for(let i=0;i<n;i++)a[i]*=gain}
  return out
 }
 BUF.pistol=[make(0,.024,.061),make(1,.047,.066)]
}
/* пластины: из двух дублей записи, шороха и щелчков собираются восемь разных вариантов */
// Ползание: мягкое трение одежды о землю. Берётся из записи скольжения: без щелчка
// в начале, приглушено сверху, плавно нарастает и затихает. Четыре варианта.
function crawlWave(src,sr,i){
 const from=[.05,.15,.02,.20][i],rate=[.80,.88,.74,.84][i],n=sr*.56|0,out=new Float32Array(n);
 const lo=1-Math.exp(-2*Math.PI*1900/sr),hi=1-Math.exp(-2*Math.PI*190/sr);
 let a=0,b=0,c=0,pk=0;
 for(let k=0;k<n;k++){
  const x=from*sr+k*rate,j=x|0,s=j+1<src.length?src[j]+(src[j+1]-src[j])*(x-j):0;
  a+=(s-a)*lo;b+=(a-b)*lo;c+=(b-c)*hi;
  const t=k/n,e=Math.sin(Math.PI*Math.pow(t,.72));
  out[k]=(b-c)*e*e;pk=Math.max(pk,Math.abs(out[k]))
 }
 for(let k=0;k<n;k++)out[k]*=.5/(pk||1);
 return out
}
function mkCrawl(){
 const s=BUF.slide&&BUF.slide[0];if(!s)return;
 BUF.crawl=[0,1,2,3].map(i=>{const b=AC.createBuffer(2,s.sampleRate*.56|0,s.sampleRate);for(let c=0;c<2;c++)b.copyToChannel(crawlWave(s.getChannelData(Math.min(c,s.numberOfChannels-1)),s.sampleRate,i),c);return b});
 REAL.crawl=1
}
function mkPlates(){const P_=BUF.plate,F=BUF.foley,C=(BUF.magin||[]).concat(BUF.boltgo||[]);if(!P_||P_.length<2)return;const O=[];for(let v=0;v<8;v++){const n=44100*1.02|0,b=AC.createBuffer(2,n,44100),mix=(src,at,from,len,g,r,fi=.012,fo=.06)=>{for(let c=0;c<2;c++){const d=b.getChannelData(c),s=src.getChannelData(Math.min(c,src.numberOfChannels-1)),m=len*44100/r|0,o=at*44100|0;for(let i=0;i<m&&o+i<n;i++){const x=from*44100+i*r,k=x|0;if(k+1>=s.length)break;const t=i/44100,e=Math.min(1,t/fi,(m-i)/44100/fo);d[o+i]+=(s[k]+(s[k+1]-s[k])*(x-k))*g*e}}},a=P_[v%2],z=P_[(v>>1)%2],r1=[.93,1.06,1,1.11,.96,1.03,.9,1.08][v],r2=[1.04,.92,1.09,.97,.88,1.12,1,.95][v],sp=.44+[0,.03,-.02,.05,.01,-.03,.04,.02][v];
  mix(a,0,0,sp*r1,.95,r1,.004,.07);if(F&&F.length)mix(F[v%F.length],[.05,.16,.10,.22,.02,.13,.19,.08][v],0,.34,[.55,.8,.4,.65,.9,.5,.7,.45][v],[1.1,.86,.95,1.2,1,.8,1.05,1.15][v],.02,.1);mix(z,sp-.04,.40,.62,1,r2,.03,.12);if(C.length&&v%3!==1)mix(C[v%C.length],sp+[.16,0,.21,.13,0,.18,.24,0][v],0,.16,.30,[.72,1,.8,.66,1,.76,.7,1][v],.002,.08);O.push(b)}BUF.plate=O;REAL.plate=1}
/* голос героя: реплики из записи, рация щёлкает до и после; одна и та же фраза не повторяется подряд */
const voiceBanks={};let VO={};
function useVoice(language){
 if(!AC)return;
 if(!voiceBanks[language]){
  const bank=language==='ru'?window.VOICE:window.VOICE_CE;if(!bank)return;
  const clips={};
  for(const [event,list] of Object.entries(bank))clips[event]=list.map(data=>{
   const pcm=new Int16Array(b64(data).buffer),buffer=AC.createBuffer(1,pcm.length,22050);
   const samples=buffer.getChannelData(0);
   for(let i=0;i<pcm.length;i++)samples[i]=pcm[i]/32768;
   return buffer;
  });
  voiceBanks[language]=clips
 }
 if(VO===voiceBanks[language])return;
 if(G.vs)hush(G.vs);
 VO=voiceBanks[language];voEnd=voP=0;voT=-9
}
let voEnd=0,voP=0,voT=-9;function say(ev,p=1,ch=1,d=0){const L=VO[ev];if(!AC||!L||!SET.voice||Math.random()>ch)return;const t=AC.currentTime+d;if(t<voEnd+.15&&p<=voP||p<2&&G.t-voT<3.5)return;if(G.vs)hush(G.vs);voT=G.t;voP=p;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=pickN(L);g.gain.value=1.05;s.connect(g).connect(master);s.g=g;s.start(t+.07);voEnd=t+.07+s.buffer.duration;G.vs=s;play('rclick',{v:.30,d:d,rv:0});play('rclick',{v:.22,d:voEnd-AC.currentTime+.02,rv:0,r:.9})}
/* Изолированные начала, середины и хвосты очередей из записи.
   Промежутком управляют аудиочасы, фильтры общие для всех выстрелов одной модели. */
const shotBuses=new Map();
function shotBus(id){
 if(shotBuses.has(id))return shotBuses.get(id);
 const [shelf,mid,hz,gain]=({mp5:[-1.8,2.1,3100,.97],m4:[3.1,-1.3,3900,.88],karst:[.55,.25,2200,.99]})[id];
 const bass=AC.createBiquadFilter(),presence=AC.createBiquadFilter(),level=AC.createGain();
 bass.type='lowshelf';bass.frequency.value=190;bass.gain.value=shelf;
 presence.type='peaking';presence.frequency.value=hz;presence.Q.value=1.06;presence.gain.value=mid;
 level.gain.value=gain;
 bass.connect(presence).connect(level).connect(master);
 const room=AC.createGain(),air=AC.createGain();room.gain.value=.165;air.gain.value=id==='m4'?.085:.038;
 level.connect(room).connect(rvIn);level.connect(air).connect(rvOut);
 shotBuses.set(id,bass);return bass;
}
let gT=-9,gTail=null,lastShotId='';
function smgSfx(){
 if(!AC||!BUF.smg)return;
 const g=GUNS.smg,bus=shotBus(g.id),speed=Math.max(.1,G.ts),rate=speed*g.pitch;
 const period=60/g.rpm/speed,now=AC.currentTime,first=now-gT>period*1.85+.018||lastShotId!==g.id;
 const t=first?now+.018:clamp(gT+period,now+.005,now+.046);
 function clip(n,at){
  const s=AC.createBufferSource(),q=AC.createGain();
  s.buffer=pickN(BUF[n]);s.playbackRate.value=rate;
  s.connect(q).connect(bus);s.start(Math.max(now,at));return {s,q,at};
 }
 if(gTail&&!first){
  const cut=Math.max(now,t-.006/rate);
  if(gTail.at>=cut-.001)gTail.s.stop(0);
  else {gTail.q.gain.setValueAtTime(1,cut);gTail.q.gain.linearRampToValueAtTime(0,cut+.012/rate)}
 }
 const a=clip(first?'smg_first':'smg',t-(first?.014:.006)/rate);
 // Длина семпла меняется с высотой тона. Не оставляем тишину перед затуханием.
 gTail=clip('smg_tail',a.at+(a.s.buffer.duration-.012)/rate);
 if(g.id==='m4'&&first)play('rifle',{v:.18,r:.94,lp:1400,d:t-now,rv:.06});
 gT=t;lastShotId=g.id;
}
/* далёкий бой за лесом */
let farT=3;function farWar(dt){farT-=dt;if(farT>0||!AC||!BUF.rifle)return;farT=rand(3,11);const a=rand(6.28),pn=Math.sin(a)*.9,boomy=Math.random()<.16,n=boomy?1:rand(3,11)|0,st=rand(.075,.12),v=rand(.05,.13),lp=rand(380,900);for(let i=0;i<n;i++){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),p=AC.createStereoPanner(),g=AC.createGain();s.buffer=pick(BUF[boomy?'boom':'rifle']);s.playbackRate.value=boomy?.6:.86;f.type='lowpass';f.frequency.value=boomy?240:lp;p.pan.value=pn;g.gain.value=(boomy?.28:v)*rand(.8,1.1)*(1-P.inn*.45);s.connect(f).connect(p).connect(g).connect(master);const h=AC.createGain();h.gain.value=.9;g.connect(h).connect(rvOut);s.start(AC.currentTime+i*st)}}
/* --- ВВОД --- */
function netEv(k,d){if(typeof NET!=='undefined'&&NET.on)NET.ev(k,d)}
const K={},E={};let mdx=0,mdy=0,vAt=-1e9;const locked=()=>document.pointerLockElement===R.domElement;
// Смена режима по событию ввода. Два клика за кадр отменяют друг друга,
// а наблюдение по-прежнему получает обычное нажатие E.M2.
let aimLatched=false;
function resetAim(){aimLatched=false;K.M2=0;P.ads=0}
function aimActive(ready=true){
 if(!ready||G.state!=='play'){aimLatched=false;return false}
 return SET.aim==='toggle'?aimLatched:!!K.M2
}
function pressInput(c,count=1){
 if(c==='M2'&&!K[c]&&SET.aim==='toggle'&&G.state==='play'&&P.mode==='walk'&&
    !FIN.busy()&&(!window.CH1?.active||CH1.armed))aimLatched=!aimLatched;
 K[c]=1;E[c]=count
}
addEventListener('keydown',e=>{
 const c=keyMap(e.code);
 if((c==='Stance'||c==='Quiet')&&G.state!=='play')return;
 if((e.metaKey||e.ctrlKey)&&c!=='Stance'&&!e.repeat&&K.Stance&&/^(Meta|Control)/.test(BIND.Stance)){
  if(!P.stanceHold?.started){cancelStanceInput();return}
  if(c&&KREV[e.code])e.preventDefault()
 }
 if(G.state==='play'&&((KREV[e.code]&&!e.metaKey)||['Space','Tab','Slash','Quote','Backspace'].includes(e.code)))e.preventDefault();
 if(!e.repeat&&c){
  // Кадр подвис, и оба нажатия V пришли до его обработки: 2 — это двойное, а не одно
  const twice=c==='KeyV'&&E.KeyV&&e.timeStamp-vAt<=450;
  if(c==='KeyV')vAt=e.timeStamp;
  pressInput(c,twice?2:1)
 }
});
addEventListener('keyup',e=>{const c=keyMap(e.code);if(c)K[c]=0});
addEventListener('mousedown',e=>{if(G.state!=='play')return;if(!locked()&&!G.free){lock();return}const c=keyMap('M'+e.button);if(e.button>2)e.preventDefault();if(c)pressInput(c)});addEventListener('mouseup',e=>{const c=keyMap('M'+e.button);if(c)K[c]=0});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(G.state==='play'&&(locked()||G.free)){mdx+=e.movementX;mdy+=e.movementY}});addEventListener('wheel',e=>{if(G.state==='play')E.Wheel=1},{passive:true});addEventListener('blur',()=>{resetAim();cancelStanceInput();for(const k in K)K[k]=0});
function lock(){const soft=G.escLock;try{const p=R.domElement.requestPointerLock({unadjustedMovement:true});p&&p.catch&&p.catch(()=>{const q=R.domElement.requestPointerLock();q&&q.catch&&q.catch(()=>{if(!soft)G.free=true})})}catch{G.free=true}}
document.addEventListener('pointerlockchange',()=>{if(!locked()&&G.state==='play'&&!G.free)pause()});
/* --- ИГРОК --- */
const P={p:V3(0,240,64),v:V3(),yaw:0,pitch:0,h:1.8,eye:1.66,step:0,ground:false,mode:'fall',hp:100,ar:100,plates:1,frags:1,hasSmg:false,cr:false,prone:false,proneK:0,crawlPhase:0,slide:0,slideCd:0,slideD:V3(),tac:0,sprint:false,air:0,bob:0,stepD:0,hurtT:9,pr:0,yr:0,trauma:0,roll:0,mant:null,plate:0,fell:0,amb:1,lit:1,inn:0,ads:0,land:0,run:0,tacK:0,gp:0,sp:0,opt:'iron',opts:['iron','ring'],runOn:false,tacOn:false,tacE:1,pull:0,lag:0,team:0,prot:0,flag:0,gas:0};
const fwd=()=>V3(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),right=()=>V3(Math.cos(P.yaw),0,-Math.sin(P.yaw)),eyeP=()=>V3(P.p.x,P.p.y+P.eye-P.step,P.p.z);
const PR_=.29;
function moveAx(k,d,sh=true){
 if(!d)return true;
 const p=P.p,r=PR_,sign=Math.sign(d),target=p[k]+d,step=P.prone?.16:.47;
 // Slice only long moves (slide/grapple) so stairs remain traversable.
 const n=Math.ceil(Math.abs(d)/.22);
 for(let i=n;i>0;i--){
  const delta=(target-p[k])/i;
  const hit=bodySweep(p,r,P.h,k==='x'?delta:0,0,k==='z'?delta:0);
  if(!hit){p[k]+=delta;continue}
  const c=hit.c,old=p[k],y=p.y;
  if(sh&&(P.ground||P.air<.15)&&c.b.y-y<step){
   p[k]+=delta;
   const foot=Math.max(c.b.y,bodyFloor(p,r,y+step));
   p.y=foot+.002;
   if(foot>y&&foot-y<=step&&!hits(p,r,P.h)){
    P.step+=p.y-y;P.v.y=Math.max(0,P.v.y);continue
   }
   p.y=y;p[k]=old
  }
  p[k]+=sign*Math.max(0,Math.abs(delta)*hit.time-.0005);
  if(c.door&&Math.hypot(P.v.x,P.v.z)>5){bashDoor(c.door);return true}
  P.v[k]=0;return false
 }
 return true
}
// For parachute, cut-away and free fall resolve the earliest impact and
// continue along the wall. Never relocate a landing by searching along Z.
function sweepDescent(p,v,dt){
 let remaining=dt;
 for(let i=0;i<4&&remaining>1e-8;i++){
  const hit=bodySweep(p,PR_,1.8,v.x*remaining,v.y*remaining,v.z*remaining);
  if(!hit){p.addScaledVector(v,remaining);break}
  p.addScaledVector(v,remaining*hit.time);
  const k=hit.axis;
  if(k==='y'&&v.y<0){p.y=hit.c.b.y+.002;return true}
  p[k]-=Math.sign(v[k])*.0005;v[k]=0;
  remaining*=1-hit.time
 }
 return false
}
/* F открывает створку рукой. Таран и подкат распахивают её, два удара V выбивают с петель. */
function openDoor(D){if(D.broken)return;const out=(P.p.z-D.h.z)>0?1:-1;D.tgt=Math.abs(D.tgt)>.1?0:out*1.62;D.vel=0;D.soft=1;D.col.off=Math.abs(D.tgt)>.1;if(D.tgt===0){const q=hits(P.p,PR_,P.h);if(q===D.col){D.tgt=out*1.62;D.col.off=true;return}}D.sh=D.tgt===0;W_.bash=.26;play(D.sh?'doorsq':'door',{v:D.sh?.45:.8,pos:D.c});netEv('door',{i:DOORS.indexOf(D),t:D.tgt,v:0})}
function burst(D,out,pw,by){
 D.soft=0;D.tgt=out*1.89;D.vel=out*pw;D.col.off=true;D.sh=false;
 // Сначала удар в замок и скрип петель. Звук упора совпадает с концом поворота.
 const lk=D.c.clone();lk.x+=(D.c.x-D.h.x)*.8;lk.y-=.1;
 play('bash',{v:1,pos:lk});play('doorsq',{v:.34,pos:D.h,r:1.45,d:.018});
 for(let i=0;i<5;i++)PN.add(lk.clone().add(V3(rand(-.07,.07),rand(-.35,.35),0)),V3(rand(-.4,.4),rand(0,.55),-out*rand(.45,1.8)),{life:rand(.28,.55),s0:.06,s1:rand(.2,.45),c:[.62,.56,.46],a:.18,drag:2.4});
 for(const e of EN)if(e.on&&e.st!=='dead'&&e!==by&&Math.hypot(e.p.x-D.c.x,e.p.z-D.c.z)<1.35&&(e.p.z-D.h.z)*-out>-.2){e.stun=.9;e.kb=V3(rand(-1,1),0,-out*4.5);if(!by)damageEnemy(e,45,'body',e.j.chest.clone(),V3(0,.1,-out))}}
function tearDoor(D,out,v){if(D.broken)return;D.broken=1;D.col.off=true;D.g.visible=false;const m=new T.Group(),q=D.g.clone();q.visible=true;q.position.set(D.h.x-D.c.x,D.h.y-D.c.y,D.h.z-D.c.z);q.rotation.set(0,0,0);m.add(q);const b=addProp(m,new CANNON.Box(new CANNON.Vec3(.52,1.0,.035)),D.c.x,D.c.y+.02,D.c.z-out*.12,16,{snd:'im_wood',door:D}).b;b.velocity.set(v.x*.7,1.3,v.z*.9-out*3.4);b.angularVelocity.set(-out*rand(1.6,2.8),rand(-1.2,1.2),rand(-.8,.8));b.angularDamping=.35;b.sleepTimeLimit=1.2}
function bashDoor(D){
 if(D.broken||D.col.off)return;
 const out=P.p.z>D.h.z?1:-1,hard=P.tac||P.slide>0;
 W_.bash=.42;P.trauma=Math.min(1,P.trauma+(hard?.4:.30));G.hs=.035;G.rb=.7;
 jolt([rand(-.4,.4),.3,-2.8],[-1.3,rand(-.8,.8),1.5]);gunJolt([.3,-.2,1.2],[1.4,0,-1.6]);
 burst(D,out,hard?24:21);
 P.v.x*=.92;P.v.z*=.92;
 netEv('door',{i:DOORS.indexOf(D),t:D.tgt,v:D.vel,b:2})
}
// бег или подкат в закрытую дверь: она распахивается сама чуть раньше касания, а плечо не цепляется за косяк
function autoDoor(dt){const p=P.p,v=P.v,g=P.dg;if(g){g.t-=dt;const d=g.x-p.x;if(Math.abs(d)>.12&&Math.abs(p.z-g.z)<.8)moveAx('x',clamp(d,-1,1)*Math.min(1,7*dt),false);if(g.t<=0)P.dg=null}
 if(!(P.sprint||P.runOn&&P.run>.4||P.slide>0||Math.hypot(v.x,v.z)>5.2)||Math.abs(v.z)<2)return;const f=fwd();
 for(const D of DOORS){if(D.broken||D.col.off)continue;const dz=D.c.z-p.z,t=(Math.abs(dz)-PR_-.05)/Math.abs(v.z);if(dz*v.z<=0||t>.10||Math.abs(p.y+.9-D.c.y)>1.3)continue;if(Math.abs(p.x+v.x*Math.max(0,t)-D.c.x)>.78||f.z*Math.sign(v.z)<-.2)continue;P.dg={x:D.c.x,z:D.c.z,t:.3};bashDoor(D);return}}
function kickDoor(D){const out=(P.p.z-D.h.z)>0?1:-1;W_.mhit=1;G.hs=.06;G.rb=.6;P.trauma=Math.min(1,P.trauma+.45);if(W_.cur==='knife')jolt([0,.5,-2.6],[1.2,0,.8]);else jolt([0,.15,-.87],[.32,-.19,.08]);D.kicks=(D.kicks||0)+1;burst(D,out,26);if(D.kicks>1)tearDoor(D,out,fwd().multiplyScalar(5));netEv('door',{i:DOORS.indexOf(D),t:D.tgt,v:D.vel,b:D.broken?1:2})}
function tryMantle(){
 const windowPlan=windowVaultPlan();
 if(windowPlan){beginWindowVault(windowPlan);return true}
 const f=fwd(),p=P.p;
 for(const D of[.45,.65,.85]){
  const x=p.x+f.x*D,z=p.z+f.z*D;
  let top=gY(x,z)-9,frame=false;
  const x0=Math.min(x,p.x)-PR_,x1=Math.max(x,p.x)+PR_,z0=Math.min(z,p.z)-PR_,z1=Math.max(z,p.z)+PR_;
  for(const c of near(x0,x1,z0,z1)){
   // Не используем подоконник как обход проверки всего оконного проёма.
   if(c.win&&x0<c.b.x&&x1>c.a.x&&z0<c.b.z&&z1>c.a.z){frame=true;break}
   if(c.off||c.nb||c.glass||x<=c.a.x-.05||x>=c.b.x+.05||z<=c.a.z-.05||z>=c.b.z+.05)continue;
   if(c.a.y<p.y+2.15&&c.b.y>top&&c.b.y<p.y+2.35)top=c.b.y
  }
  const up=top-p.y;if(frame||up<.5||up>2.3)continue;
  const q=V3(x,top+.01,z);
  const high=V3(p.x,q.y,p.z);
  if(hits(q,PR_*.8,1.05)||bodySweep(high,PR_*.8,1.05,x-p.x,0,z-p.z))continue;
  const full=!hits(q,PR_,1.8);
  P.mant={t:0,d:.26+up*.17,a:p.clone(),b:q,f,cr:!full};P.mode='mantle';
  P.v.set(0,0,0);P.slide=0;play('foley',{v:1});play('step_dirt',{v:.8});
  if(up>1.2)play('foley',{v:.9,d:.16});return true
 }
 return false
}
function hurt(d,from,by,part){if(P.mode==='dead'||P.mode==='spec'||G.state!=='play'&&!(NET.on&&G.state==='pause')||P.god||P.prot>0)return;P.hurtT=0;if(MD===MODES.ctf&&d>0)P.armorWait=FLAG_ARMOR.delay;const a0=P.ar;if(P.ar>0){const k=Math.min(P.ar,d);P.ar-=k;d-=k;pGrade.uniforms.vf.value.set(rand()<.5?-1:1,rand()<.5?-1:1);G.arm=Math.max(G.arm||0,.58);if(P.ar<=0&&a0>0){play('armor',{v:.55});play('gcrack',{v:.35,rv:0});G.arm=1.35;say('armor',2,.8,.15)}}P.hp-=d;if(d>0)G.hurt=Math.min(1,(G.hurt||0)+.48+.40*clamp(1-P.hp/100,0,1));if(d>0)G.bl=Math.min(1,(G.bl||0)+.34);P.trauma=Math.min(1,P.trauma+.22);P.pitch+=rand(.004,.014);play('hurt',{v:.6,rv:.03});if(from)dmgDir(from);say(P.hp>0&&P.hp<35&&VO.wound?'wound':'hurt',1,.35,.1);if(P.hp<=0)playerDown(by||null,part||'gun')}
function footstep(k=1){
 if(P.quiet&&P.mode==='walk'&&P.ground&&!P.prone&&!P.dive)return;
 if(window.CH1?.active)return CH1.footstep(k);
 const y=P.p.y,c=ray(V3(P.p.x,y+.3,P.p.z),V3(0,-1,0),1);
 const m=c?c.c.m:'dirt';
 if(m==='dirt')play('step_dirt',{v:k,rv:0});
 else{
  const metal=m==='metal',wood=m==='wood';
  play('step_dirt',{v:k*(metal?.36:.29),r:1.12,rv:.08,lp:3700});
  play(wood?'step_wood':'step_concrete',{v:k*(wood?.55:metal?.28:.44),rv:.13,r:metal?1.11:1});
  if(metal)play('step_metal',{v:.19*k,lp:6300,rv:.15});
 }
 if(m==='dirt'&&k>.7)PN.add(V3(P.p.x,y+.05,P.p.z),V3(rand(-.3,.3),.35,rand(-.3,.3)),{life:.7,s0:.1,s1:.5,c:DC.dirt,a:.14,drag:3})}
function land(vy,soft){play('land',{v:clamp(-vy/9,.35,1)});const k=clamp(-vy/9,.25,2);jolt([0,-1.7*k,soft?1.9:.5*k],[-.62*k,rand(-.2,.2)*k,rand(-.3,.3)*k]);gunJolt([0,-.5*k,.15*k],[-1.6*k,0,rand(-1.2,1.2)*k]);P.lag=clamp(-vy/30,.08,.5)}
function cutChute(free){P.mode=free?'fall':'drop';P.dropT=0;P.pull=0;P.cutT=0;P.autoA=P.alt>30?24:0;if(free)P.trauma=Math.max(P.trauma,.45);const F=fwd();P.v.x+=F.x*3.4;P.v.z+=F.z*3.4;P.v.y+=1.2;const s=Math.sign(P.v.x*F.z-P.v.z*F.x)||1;jolt([0,1.6,-1.6],[-1.5,.5*s,1.7*s]);G.chute.visible=false;G.chFree={t:0,p:G.chute.position.clone(),r:G.chute.rotation.y};play('foley',{v:1.2});play('boltgo',{v:.4,r:1.2});W_.sw=0;msg('')}
function updPlayer(dt){if(P.mode==='car'&&(mdx||mdy))P.camT=0;const p=P.p,v=P.v;const zoom=lerp(1,W_.cur==='smg'?(P.opt==='long'?.165:P.opt==='px'?.34:P.opt==='ring'?.43:.62):.62,P.ads);P.yaw-=mdx*.00205*SET.sens*zoom;P.pitch=clamp(P.pitch-mdy*.00205*SET.sens*zoom,-1.5,1.5);mdx=mdy=0;
 const {ix,iz,il,F,Rr,want}=footInput();
 if(P.mode==='fall'||P.mode==='chute'||P.mode==='drop'){const ch=P.mode==='chute',dr=P.mode==='drop',dive=clamp(-P.pitch/1.2,0,1),s=ch?5:dr?6:lerp(24,11,dive),glide=(iz<0?3:9)*sm((P.chT-.25)/1.1);
  if(dr){P.dropT+=dt;v.y-=15*dt;v.x=damp(v.x,want.x*s+F.x*2.4,1.1,dt);v.z=damp(v.z,want.z*s+F.z*2.4,1.1,dt)}else{v.x=damp(v.x,want.x*s+(ch?F.x*glide:F.x*6*dive),ch?1.9:1.6,dt);v.z=damp(v.z,want.z*s+(ch?F.z*glide:F.z*6*dive),ch?1.9:1.6,dt);const vy=damp(v.y,ch?(iz>0?-9:iz<0?-4.2:-6.2):-lerp(40,58,dive),ch?3.6:1.1,dt);v.y=ch?vy:Math.max(vy,v.y-17*dt)}
  const lx=PORT?88:NWX+16,lz=PORT?58:NWZ+16,to=V3(clamp(p.x,-lx,lx)-p.x,0,clamp(p.z,-lz,PORT?28:lz)-p.z);if(p.y<150)v.addScaledVector(to,dt*(ch||dr?1.5:.55));P.roll=damp(P.roll,-ix*(ch?.17:.10),2.4,dt);const landed=sweepDescent(p,v,dt);
  const gy0=bodyFloor(p,PR_,p.y+.003);P.alt=Math.max(0,p.y-gy0);
  if(P.mode==='fall'){P.cutT=(P.cutT??9)+dt;if(!P.pull&&(E.Space&&P.alt>3||SET.auto&&P.alt<P.autoA)&&p.y<232&&P.cutT>.35){P.pull=1e-3;G.chFree=null;G.chute.visible=false;play('foley',{v:1})}if(P.pull){P.pull+=dt;if(P.pull>.30){P.pull=0;P.mode='chute';P.chT=0;P.chB=0;P.op=P.pitch;play('chute',{v:1});play('thud',{v:.5,r:.7,d:.03});P.trauma=1;G.rb=1.5;G.chute.visible=true;jolt([rand(-.6,.6),4.2,-8.2],[4.4,rand(-.9,.9),rand(-1,1)*2.4]);v.y*=.34;v.x-=F.x*9;v.z-=F.z*9;msg('')}}}
  else if(ch){P.chT+=dt;const a=P.chT;if(a<.62)P.pitch=lerp(P.pitch,Math.max(P.pitch,-.10),1-Math.exp(-7*dt));if(!P.chB&&a>.30){P.chB=1;jolt([rand(-.4,.4),-2.2,3.6],[-2.6,rand(-.5,.5),rand(-1.2,1.2)]);P.trauma=Math.max(P.trauma,.5);play('foley',{v:1,r:.8})}if(P.chB===1&&a>.72){P.chB=2;jolt([0,1.1,-1.3],[1.1,0,rand(-.6,.6)]);play('foley',{v:.5})}G.chute.scale.setScalar(Math.min(1,.25+P.chT*2.2));if(P.alt<8.5&&v.y>-13||P.alt<1.5)cutChute();else if(E.KeyC&&P.chT>.35)cutChute(P.alt>11)}
  if(windF)windF.gain.setTargetAtTime(ch?.16:dr?.30:lerp(.45,1.05,clamp(-v.y/58,0,1)),AC.currentTime,ch?.35:.12);
  if(landed||p.y<=gy0+.03&&v.y<=0){p.y=gy0+.002;
   if(PORT&&gy0< -2.2){
    for(let n=0;n<90&&gY(p.x,p.z)<-2.2;n++){p.x*=.985;p.z*=.975}
    p.y=bodyFloor(p,PR_,Infinity)+.002
   }
   const vi=-v.y;P.mode='walk';P.ground=true;P.air=0;land(-13,1);P.trauma=.42;G.chute.visible=false;const q=Math.hypot(v.x,v.z);if(q>6.5){v.x*=6.5/q;v.z*=6.5/q}v.y=0;P.sp=q;if(K.KeyW)P.runOn=true;for(let i=0;i<22;i++)PN.add(p,V3(rand(-2.8,2.8),rand(.2,1.1),rand(-2.8,2.8)),{life:rand(.8,1.7),s0:.2,s1:rand(.8,1.5),c:DC.dirt,a:.28,drag:3});if(!dr)setWeapon(P.w||'pistol',true);if(vi>20&&!P.god){const d=(vi-20)*7;P.hp-=d;G.hurt=1;P.trauma=.9;P.lag=.5;play('flesh',{v:1});play('hurt',{v:.8});if(P.hp<=0){playerDown(null,'fall');return}}say('land',2,1,.55);toastMsg('WEAPON CRATES ARE INSIDE THE HOUSES')}
  P.eye=1.66;P.run=damp(P.run,0,6,dt);P.tacK=0;return}
 if(windN){windN.gain.setTargetAtTime((.045+.10*clamp((Math.hypot(v.x,v.z)-3)/6,0,1))*(1-P.inn*.75),AC.currentTime,.25);windF.gain.setTargetAtTime(P.tac?.06:0,AC.currentTime,.25)}
 if(P.mode==='spec'||P.mode==='car')return;if(P.mode==='dead'){P.deadT+=dt;if(P.wound)return crawlWounded(dt,want);P.eye=damp(P.eye,.28,5,dt);P.roll=damp(P.roll,.9,3,dt);P.run=damp(P.run,0,6,dt);P.tacK=damp(P.tacK,0,6,dt);return}
 if(P.mode==='mantle'&&P.mant?.pane)return stepWindowVault(P.mant,dt);
 if(P.mode==='mantle'){const m=P.mant;m.t+=dt/m.d;const t=clamp(m.t,0,1);{const y0=m.a.y;if(m.o){const q=sm(t/.28);p.lerpVectors(V3(lerp(m.a.x,m.o.x,q),0,lerp(m.a.z,m.o.z,q)),m.b,sm((t-.52)/.48));p.y=lerp(y0,m.b.y+.04,sm((t-.06)/.58))}else{p.lerpVectors(m.a,m.b,sm((t-.45)/.55));p.y=lerp(y0,m.b.y,sm(t/.62))}}P.roll=Math.sin(t*Math.PI)*-.055;P.pitch+=Math.cos(t*Math.PI)*-.0035;if(t>=1){P.mode='walk';p.copy(m.b);v.copy(m.f).multiplyScalar(4);P.cr=m.cr||P.cr;P.autoCr=m.cr;P.ground=true;footstep(.9);jolt([0,-1.1,.3],[-.35,0,.15])}P.eye=damp(P.eye,P.mant&&P.mant.cr?1:1.55,9,dt);P.run=damp(P.run,0,6,dt);return}
 if(P.lunge){const L=P.lunge;L.t-=dt;const d=V3().subVectors(L.e.p,p),l=Math.hypot(d.x,d.z);if(L.t<=0||L.e.st==='dead')P.lunge=null;else if(l>1.15){const k=Math.min(11,(l-1.1)/.10);v.x=d.x/l*k;v.z=d.z/l*k;P.sp=Math.max(P.sp,k*.8);let dy=Math.atan2(-d.x,-d.z)-P.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));P.yaw+=dy*(1-Math.exp(-14*dt))}}
 moveOnFoot(dt,{ix,iz,il,F,want})
}
function footInput(){
 let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),iz=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0);const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}const F=fwd(),Rr=right(),want=V3().addScaledVector(F,iz).addScaledVector(Rr,ix);
 return {ix,iz,il,F,Rr,want}
}
// Один мотор персонажа для боя и главы. У карты свои пол и препятствия.
function moveOnFoot(dt,{ix,iz,il,F,want},stage=null){
 const p=P.p,v=P.v;
 const sp=Math.hypot(v.x,v.z);
 // Одно короткое нажатие меняет режим, удержание работает до отпускания.
 if(E.Quiet){P.walkPress=G.t;P.runOn=P.tacOn=false}
 if(P.walkPress!=null&&!K.Quiet){
  if(G.t-P.walkPress<.26)P.walkOn=!P.walkOn;
  P.walkPress=null
 }
 if(E.ShiftLeft||E.ShiftRight){P.walkOn=false;P.walkPress=null}
 updateStance(dt,sp);stanceHeight(dt);
 // бег: Shift одним нажатием или удержанием, двойной Shift — рывок
 const tg=SET.shift==='toggle';if(E.ShiftLeft||E.ShiftRight){const dbl=G.t-(P.sh||-9)<.34;P.sh=G.t;if(dbl){P.runOn=true;P.tacOn=P.tacE>.25}else if(tg){P.runOn=!P.runOn;P.tacOn=false}else P.runOn=true}if(!tg&&!(K.ShiftLeft||K.ShiftRight)){P.runOn=false;P.tacOn=false}
 const canS=!K.Quiet&&!P.walkOn&&!P.prone&&!P.dive&&!P.stanceHold?.started&&P.runOn&&iz>.3&&P.slide<=0&&(!stage||stage.armed?!busyFire()&&!aimActive():true)&&P.plate<=0;if(canS&&P.cr&&!(stage?stage.blocked(1.8):hits(p,PR_*.95,1.8)))P.cr=false;P.sprint=canS&&!P.cr;P.stopT=P.sprint?0:(P.stopT||0)+dt;if(tg&&iz<=.3&&P.wasS){P.runOn=false;P.tacOn=false}P.wasS=P.sprint||P.wasS&&P.runOn;if(!P.runOn)P.wasS=false;
 const tac0=P.tac;P.tac=P.sprint&&P.tacOn&&(P.tacE-=dt/4.8)>0?1:0;if(P.tacE<=0)P.tacOn=false;if(!P.tac)P.tacE=Math.min(1,P.tacE+dt/5);if(P.tac&&!tac0){jolt([0,-.55,-1.1],[-.30,0,.12]);play('foley',{v:.55})}
 P.quiet=!!(K.Quiet||P.walkOn)&&!P.sprint&&!P.dive&&!P.prone&&P.slide<=0&&HK.st!==3;
 const stroll=P.quiet&&!P.cr;
 let spd=P.prone?1.32:P.sprint?(P.tac?8.5:6.9):P.cr?2.6:stroll?3.2:4.9;if(!stage&&!stroll&&W_.cur==='knife')spd*=1.05;spd*=lerp(1,.62,P.ads);if(iz<0&&!stroll)spd*=.84;if(P.plate>0)spd*=.84;if(!stage&&PORT&&P.p.y<SEA-.05){spd*=.6;if(sp>1&&Math.random()<dt*26)PN.add(V3(p.x+rand(-.3,.3),SEA+.03,p.z+rand(-.3,.3)),V3(v.x*.3+rand(-1,1),rand(.8,2.4),v.z*.3+rand(-1,1)),{life:.6,s0:.03,s1:.09,c:[.85,.95,1],a:.5,g:9})}P.lag=Math.max(0,P.lag-dt);if(P.lag>0)spd*=.62;P.sp=spd>P.sp?Math.min(spd,Math.max(P.sp,Math.min(4.2,spd))+9*dt):damp(P.sp,spd,11,dt);if(!il)P.sp=Math.min(P.sp,3.4);
 if(P.slide>0){P.slide-=dt;const k=1-clamp(P.slide/P.slideT,0,1),s=P.slideV*lerp(1,.36,Math.pow(k,1.7));
  // Меньше прибавка вдоль траектории, боковое управление сохраняется.
  const drift=s-.40*Math.max(0,want.x*P.slideD.x+want.z*P.slideD.z);
  v.x=damp(v.x,P.slideD.x*drift+want.x*1.5,10,dt);v.z=damp(v.z,P.slideD.z*drift+want.z*1.5,10,dt);
  if(!stage&&Math.random()<dt*55)PN.add(V3(p.x+rand(-.25,.25),p.y+.05,p.z+rand(-.25,.25)),V3(v.x*.35+rand(-1,1),rand(.3,1.6),v.z*.35+rand(-1,1)),{life:rand(.5,1.2),s0:.12,s1:rand(.5,1.1),c:DC.dirt,a:.26,drag:2.6});if(!stage&&Math.random()<dt*30)PN.add(V3(p.x,p.y+.04,p.z),V3(v.x*.7+rand(-2,2),rand(1,3),v.z*.7+rand(-2,2)),{life:.7,s0:rand(.012,.03),s1:.01,c:[.26,.19,.12],a:1.5,g:10,chip:1,floor:p.y+.01});if(P.slide<=0){P.cr=!!P.stanceHold||!(P.runOn&&iz>.3);jolt([0,1.2,.5],[-.22,0,-.75]);gunJolt([0,-.5,.2],[-1.2,0,-1.4])}}
 else if(P.dive)stepDive(dt,want);
 else if(stroll&&P.ground){
  v.x=damp(v.x,want.x*spd,14,dt);v.z=damp(v.z,want.z*spd,14,dt)
 }
 else if(HK.st!==3){const tx_=want.x*P.sp-v.x,tz=want.z*P.sp-v.z,l=Math.hypot(tx_,tz),a=(P.ground?(il?44:34):8.5)*dt;if(l<=a||l<1e-4){v.x+=tx_;v.z+=tz}else{const e=Math.max(a,P.ground?l*(1-Math.exp(-6*dt)):0)/l;v.x+=tx_*e;v.z+=tz*e}}
 if(HK.st===3)hookPull(dt,want);if(!P.prone&&!P.dive&&E.Space&&P.mode==='walk'&&!(stage?stage.tryMantle():tryMantle())){if(P.ground||P.air<.12){if(P.cr&&P.slide<=0){P.cr=false}else{v.y=6.3;P.ground=false;P.air=1;if(P.slide>0){P.slide=0;P.cr=false;v.x*=.95;v.z*=.95}play('foley',{v:.7});footstep(.7);jolt([0,-.7,0],[.45,0,rand(-.15,.15)]);gunJolt([0,-.6,0],[-1.4,0,.6])}}}
 if(P.mode==='mantle'||stage?.climb)return;v.y-=19.5*dt;
 if(stage)stage.integrate(dt);else{
 const x0=p.x,z0=p.z,g0=gY(x0,z0);autoDoor(dt);moveAx('x',v.x*dt);moveAx('z',v.z*dt);if(PORT){const g1=gY(p.x,p.z);if(g1<-2.45&&g1<g0){p.x=x0;p.z=z0;v.x=v.z=0}}{const o=Math.hypot(p.x/1.25,p.z);if(o>OUT){P.oob=(P.oob||0)+dt;msg('RETURN TO THE COMBAT AREA',.3);if(P.oob>5){P.oob=4.2;gasHurt(12)}if(o>OUT+22){p.x=x0;p.z=z0}}else P.oob=0}const vy=v.y,wasG=P.ground,py=p.y;
 const hitY=bodySweep(p,PR_,P.h,0,vy*dt,0);
 P.ground=false;
 if(hitY){
  if(vy<0){p.y=hitY.c.b.y+.001;P.ground=true}
  else p.y=hitY.c.a.y-P.h-.001;
  v.y=0
 }else p.y+=vy*dt;
 const gg=gY(p.x,p.z);if(p.y<=gg){p.y=gg;P.ground=true;v.y=0}
 carRide(dt);
 if(!P.ground&&wasG&&v.y<0){const f=bodyFloor(p,PR_,py+.002);if(p.y-f<.47){P.step-=p.y-f;p.y=f+.001;P.ground=true;v.y=0}}
 if(P.ground){if(P.air>.18&&vy<-3){land(vy);if(vy<-14)hurt((-vy-13)*7,null,null,'fall');for(let i=0;i<5;i++)PN.add(p,V3(rand(-1.4,1.4),rand(.1,.5),rand(-1.4,1.4)),{life:.8,s0:.1,s1:.6,c:DC.dirt,a:.18,drag:3})}P.air=0}else P.air+=dt;
 }
 P.step=damp(P.step,0,13,dt);stanceEye(dt);
 const speed=Math.hypot(v.x,v.z);
 P.walkPhase=(P.walkPhase||0)+speed*dt*2.56;
 P.walkMix=damp(P.walkMix||0,stroll&&P.ground?1:0,14,dt);
 // фаза шага: 0.26 с на шаг в рывке, как на записи
 P.run=damp(P.run,P.sprint?clamp(sp/6.4,0,1):0,P.sprint?7:9,dt);P.tacK=damp(P.tacK,P.tac?1:0,P.tac?6:8,dt);
 if(P.prone&&P.ground&&sp>.15)crawlStep(dt,sp);
 else if(!P.prone&&P.ground&&P.slide<=0&&sp>.4){const L=P.cr?1.25:lerp(1.62,lerp(1.92,1.98,P.tacK),P.run),o=Math.floor(P.gp/Math.PI);P.gp+=sp*dt/L*Math.PI;if(Math.floor(P.gp/Math.PI)!==o){const s=o%2?1:-1,k=P.run*(1+P.tacK*.5);footstep(P.sprint?1:P.cr?.3:.62);jolt([s*.08*k,-.50*k,0],[-.085*k,s*.035*k,s*.060*k]);gunJolt([s*.10*k,-.30*k,.10*k],[-.55*k,s*.3*k,s*.9*k]);if(!stage&&P.sprint&&P.inn<.4)for(let i=0;i<3;i++)PN.add(V3(p.x-F.x*.3,p.y+.04,p.z-F.z*.3),V3(rand(-1.2,1.2),rand(.6,2.2),rand(-1.2,1.2)).addScaledVector(F,-1.2),{life:.6,s0:rand(.01,.03),s1:.01,c:[.27,.20,.13],a:1.4,g:10,chip:1,floor:p.y+.01})}}
 P.roll=damp(P.roll,(P.slide>0?.07+.075*P.slide/(P.slideT||.88):0)-ix*(P.sprint?.026:.014),8,dt);
 P.hurtT+=dt;if(!stage&&P.hurtT>5&&P.hp<100)P.hp=Math.min(100,P.hp+34*dt);
}
/* Раненый ползёт медленно, смотрит по сторонам и не стреляет. Пока его лечат или
   он смотрит за другом, остаётся на месте. Позу со стороны рисует ветка 'down' в enemy.js. */
function crawlWounded(dt,want){
 const p=P.p,v=P.v,still=P.deadT<.7||WATCH.on||healed()||G.done;
 const beat=.55+.45*Math.sin(P.gp*2),sp=still?0:.95*beat;
 v.x=damp(v.x,want.x*sp,9,dt);v.z=damp(v.z,want.z*sp,9,dt);
 P.h=hits(p,PR_,1.1)?PRONE_H:1.1;
 const x0=p.x,z0=p.z;
 moveAx('x',v.x*dt);moveAx('z',v.z*dt);
 if(Math.hypot(p.x/1.25,p.z)>OUT||PORT&&gY(p.x,p.z)<-2.2&&gY(x0,z0)>=-2.2){p.x=x0;p.z=z0}
 v.y-=19.5*dt;
 const hit=bodySweep(p,PR_,P.h,0,v.y*dt,0);
 P.ground=false;
 if(hit){if(v.y<0){p.y=hit.c.b.y+.001;P.ground=true}v.y=0}else p.y+=v.y*dt;
 const g=gY(p.x,p.z);if(p.y<=g){p.y=g;P.ground=true;v.y=0}
 P.step=damp(P.step,0,13,dt);
 const s=Math.hypot(v.x,v.z),at=P.gp;
 if(!still&&il_(want)){P.gp+=dt*2.9;if(Math.floor(at/Math.PI)!==Math.floor(P.gp/Math.PI)){play('crawl',{v:.30,r:rand(.93,1.07),rv:.03});footstep(.07);jolt([0,-.28,0],[-.05,0,rand(-.12,.12)])}}
 if(s>.2&&Math.random()<dt*1.6)DEC.blood.add(V3(p.x+rand(-.2,.2),p.y+.01,p.z+rand(-.2,.2)),V3(0,1,0),rand(.3,.6),v.clone(),5+(rand()*2|0));
 P.eye=damp(P.eye,.43,6,dt);
 P.roll=damp(P.roll,P.deadT<.6?.55:.07*Math.sin(P.gp),P.deadT<.6?5:4,dt);
 P.run=damp(P.run,0,6,dt);P.tacK=damp(P.tacK,0,6,dt);P.hurtT+=dt
}
const il_=w=>w.x*w.x+w.z*w.z>.01;
/* --- ОРУЖИЕ --- */
const GUNS={smg:{n:'P90',mag:50,rpm:925,auto:1,dmg:25,sight:.082,hip:[.074,-.112,-.235,.015,.055,-.035],ads:[0,-.082,-.205],adsT:.20,rec:[.0074,.00365],kick:.019,rel:2.05,relE:2.65,mode:'AUTO',spread:.030},
 pistol:{n:'VANTA 9MM',mag:13,rpm:360,auto:0,dmg:38,sight:.0262,hip:[.078,-.088,-.285,.02,.06,-.05],ads:[0,-.0262,-.594],adsT:.155,rec:[.019,.0038],kick:.012,rel:1.48,relE:1.94,mode:'SEMI',spread:.021},
 knife:{n:'COMBAT KNIFE',hip:[.10,-.13,-.27,.5,.35,-.3]}};
const START_RESERVE=78;
const MEL=.60,W_={cur:'pistol',next:null,ammo:{smg:GUNS.smg.mag,pistol:GUNS.pistol.mag},res:START_RESERVE,cd:0,bolt:0,cycleWait:0,rel:0,relT:0,empty:false,relDone:false,sw:1,fireT:9,rn:0,m4Shot:0,fl:0,knife:0,insp:0,slide:0,gren:0};
const busyFire=()=>W_.fireT<.14||W_.cd>.04&&W_.fireT<.2;
function setWeapon(n,now,slot=null){if(!now&&(W_.next||W_.cur===n&&(slot==null||slot===W_.activeSlot)))return;
 if(!now&&W_.slots)keepMagazine();
 W_.nextSlot=slot;W_.rel=0;W_.bolt=0;W_.next=n;W_.sw=now?0:1;stopPlate();if(now){W_.cur=n||W_.cur;W_.next=null;W_.sw=0}play('foley',{v:.9});hudGun()}
function stopPlate(){if(P.plate>0){hush(P.plA);P.plate=0;P.plQ=0;W_.sw=Math.min(W_.sw,.45)}}
function reload(){const g=GUNS[W_.cur];if(!g.mag||W_.rel>0||W_.ammo[W_.cur]>=g.mag||W_.res<=0||W_.next)return;if(BoltRig.uses(g.id))BoltRig.startReload(W_,g);W_.bolt=0;W_.empty=W_.ammo[W_.cur]===0;W_.rel=1e-4;W_.relDone=false;W_.ev=0;if(g.id==='karst')W_.p90Next=Math.min(g.mag,W_.ammo.smg+W_.res);netEv('rl',g.id==='karst'?{id:g.id,n:W_.ammo.smg,amount:W_.p90Next,empty:W_.empty}:BoltRig.uses(g.id)?{id:g.id,n:W_.feedCount,empty:W_.empty}:{});play('foley',{v:.8});say('reload',1,.4,.15)}
function updWeapon(dt){if(FIN.input(dt))return;const w=W_,walk=P.mode==='walk';w.fireT+=dt;w.cd-=dt;w.cycleWait=Math.max(0,w.cycleWait-dt);w.fl=Math.max(0,w.fl-dt);w.slide=damp(w.slide,w.ammo[w.cur]===0&&w.cur==='pistol'?1:0,28,dt);if(w.knife>0){w.knife=Math.max(0,w.knife-dt);if(!w.mh&&1-w.knife/MEL>=.255){w.mh=1;melee()}}w.bash=Math.max(0,(w.bash||0)-dt);if(P.mode==='drop'&&P.dropT<.5)w.sw=0;w.gren=Math.max(0,w.gren-dt);
 if(w.next){w.sw+=dt/-.17*1;if(w.sw<=0){w.sw=0;
 if(w.nextSlot!=null){keepMagazine();activateSlot(w.nextSlot)}
 else{w.cur=w.next;w.next=null;w.cd=.05}
 hudGun();toastMode()}}else w.sw=Math.min(1,w.sw+dt/.24);
 const g=GUNS[w.cur];
 // Короткое отпускание кнопки не должно заново давать три точных патрона.
 if(w.m4Shot&&(g.id!=='m4'||w.fireT>=.24))w.m4Shot=0;
 if(!walk&&P.mode!=='mantle'&&P.mode!=='drop')return;
 if(E.Digit1)requestSlot(0);
 else if(E.Digit2)requestSlot(1);
 else if(E.Digit3)setWeapon('knife');
 else if(E.KeyQ||E.Wheel){
  if(w.cur==='knife')requestSlot(w.activeSlot);
  else if(w.slots[1-w.activeSlot])requestSlot(1-w.activeSlot);
  else setWeapon('knife')
 }
 // R во время взведения выполняется при возврате кисти к рукояти.
 if(w.boltReload&&(w.boltReload!==g.id||!walk||w.next||w.knife||P.plate||w.gren||HK.st))w.boltReload=null;
 if(E.KeyR&&w.bolt&&BoltRig.uses(g.id)&&w.ammo.smg>0&&w.res>0)w.boltReload=g.id;
 else if(E.KeyR||w.boltReload&&!w.bolt){w.boltReload=null;reload()}
 if(E.KeyV&&w.knife<=0&&P.plate<=0&&w.gren<=0)strike();
 if(E.KeyT&&!w.next&&P.opts.length>1&&w.cur==='smg'&&w.rel<=0){const i=(P.opts.indexOf(P.opt)+1)%P.opts.length;mountOptic(P.opts[i])}
 if(E.KeyG&&P.frags>0&&w.gren<=0){P.frags--;w.gren=.75;w.rel=0;play('pin',{v:.7});say('frag',2,.8);setTimeout(throwFrag,360)}
 // бронепластина: одно нажатие X запускает вставку, выстрел её срывает — броня не добавится, пластина останется
 if(MD!==MODES.ctf&&(E.KeyX||E.Digit4)&&walk){if(P.plate>0)P.plQ=1;else if(P.plates<=0)msg('NO ARMOR PLATES',1.4);else if(P.ar>=150)msg('ARMOR FULL',1.2);else if(w.gren<=0&&w.knife<=0){w.rel=0;P.plate=1e-4;P.plOk=0;P.plQ=0;P.ads=0;P.plA=play('plate',{v:1});say('plate',1,.35)}}
 if(P.plate>0){if(E.M0||K.M0||E.KeyR||E.KeyV||E.KeyG||!walk||P.slide>0&&0){const ok=P.plOk;stopPlate();if(!ok)msg('INTERRUPTED',.9)}else{P.plate+=dt/1.08;if(!P.plOk&&P.plate>=.70){P.plOk=1;P.plates--;P.ar=Math.min(150,P.ar+50);G.plf=1;jolt([0,-.25,0],[-.18,0,0])}if(P.plate>=1){P.plate=0;if(P.plQ&&P.plates>0&&P.ar<150){P.plate=1e-4;P.plOk=0;P.plQ=0;P.plA=play('plate',{v:1})}else w.sw=Math.min(w.sw,.35)}}}
 if(w.rel>0&&BoltRig.uses(g.id))BoltRig.reload(w,g,dt);
 else if(w.rel>0){const r=g.pitch||1,R_=RT[w.cur],e=g.id==='karst'?P90Motion.clip(w):w.empty?R_.e:R_.n,D=w.empty?g.relE:g.rel;w.rel+=dt/D;const at=(n,t,f)=>{if(w.ev===n&&w.rel>=t){w.ev++;f()}};at(0,Math.min(e.take,e.gone),()=>{play(g.id==='kar98'?'boltpull':'magout',{r,rv:.055});if(g.id!=='kar98'&&g.id!=='karst'&&(w.empty||w.cur==='pistol'))dropMag()});at(1,e.put-.03,()=>play('magin',{r,rv:.055}));at(2,e.put,()=>{const n=Math.min(g.mag+(w.empty||g.sniper||g.id==='karst'?0:1)-w.ammo[w.cur],w.res);w.ammo[w.cur]+=n;w.res-=n;gunJolt([0,.55,.05],[1.1,0,.8])});if(g.id==='kar98'){at(3,.67,()=>play('magin',{r:1.3,v:.51}));at(4,.878,()=>play('boltgo',{r,rv:.06}))}else if(e.bolt){at(3,g.sniper?.63:e.bolt[0],()=>play('boltpull',{r}));at(4,g.sniper?.87:e.bolt[1]+.03,()=>{play('boltgo',{r,rv:.07});gunJolt([0,.1,-.5],[-1,0,.8])})}if(w.rel>=1)w.rel=0}
 if(w.bolt){
  const phase=w.fireT*g.rpm/60;
  if(!g.sniper||w.next||w.rel>0||w.knife>0||w.gren>0||P.plate>0||HK.st)w.bolt=0;
  else{
   if(w.bolt===1&&phase>=.21){w.bolt=2;play('boltpull',{v:.77,r:g.pitch*1.07})}
   if(w.bolt===2&&phase>=.38){w.bolt=3;if(BoltRig.uses(g.id))w.cast=g.id;else ejectCasing(cam.position,P.ads)}
   if(w.bolt===3&&phase>=.73){w.bolt=4;play('boltgo',{v:.84,r:g.pitch*1.05});gunJolt([0,.09,-.28],[-.63,.08,.35])}
   if(phase>=1)w.bolt=0;
  }
 }
 const canAds=aimActive(!HK.st&&w.rel<=0&&w.sw>.8&&!w.next&&w.knife<=0&&P.plate<=0&&w.gren<=0&&g.mag&&walk&&P.slide<=0&&!P.dive);P.ads=clamp(P.ads+(canAds?dt:-dt)/(g.adsT||.2),0,1);
 // Нажатия в последние миллисекунды возврата не теряются на низкой частоте кадров.
 if(w.cur!=='pistol'||w.next||w.rel>0||P.plate||w.gren||w.knife)w.pulse=0;
 else w.pulse=E.M0&&w.cd<.047&&w.sw>.90?.052:Math.max(0,(w.pulse||0)-dt);
 const trig=g.auto?K.M0:E.M0||w.pulse>0,handsFree=P.plate<=0&&w.knife<=0&&w.gren<=0;
 const drawn=w.sw>.92&&!w.next;
 if(trig&&handsFree){
  if(w.cur==='knife')strike();
  else if(drawn&&w.cd<=0&&(!g.sniper||w.cycleWait<=0)){
   // При пустом магазине дожидаемся взведения затвора даже с зажатой кнопкой.
   if(!w.empty&&w.rel>(g.id==='karst'?.79:.66)&&w.ammo[w.cur]>0)w.rel=0;
   if(w.rel<=0&&(P.sprintOut||0)<=0){
    if(w.ammo[w.cur]>0)shoot(g);
    else if(E.M0&&w.res<=0){play('dry',{v:.7});w.cd=.15;say('low',1,.6);msg('NO AMMO',1)}
   }
  }
 }
 // Последняя пуля, смена оружия и подбор патронов обрабатываются без нового нажатия.
 if(g.mag&&w.ammo[w.cur]===0&&w.res>0&&w.rel<=0&&drawn&&handsFree&&walk&&!HK.st&&!w.bash)reload();
 P.sprintOut=P.sprint?(P.tac?.20:.13):Math.max(0,(P.sprintOut||0)-dt);
 if(w.fireT>.16)w.rn=Math.max(0,w.rn-dt*16);
 // возврат отдачи
 const sidearm=w.cur==='pistol';
 const k=1-Math.exp(-(sidearm?(w.fireT>.046?18:0):w.fireT>.09?7:0)*dt),ret=sidearm?.935:.72;P.pitch-=P.pr*k*ret;P.yaw-=P.yr*k*ret;P.pr*=1-k;P.yr*=1-k}
const _e=V3(),isOpt=()=>W_.cur==='smg'&&P.opt!=='iron';
function mountOptic(k){if(!P.opts.includes(k))P.opts.push(k);setOptic(k);play('magin',{v:.6,r:1.25});play('boltgo',{v:.35,r:1.4,d:.12});msg(OPTS[k].n,1.6);gunJolt([0,-.7,0],[-2.2,0,1.6])}
function shoot(g){const w=W_;w.pulse=0;w.ammo[w.cur]--;w.cd=g.sniper?60/g.rpm:Math.max(w.cd+60/g.rpm,60/g.rpm*.5);w.fireT=0;w.fl=.05;w.fd=0;w.slide=1.6;G.shots++;if(P.sprint)P.sprint=false;
 if(g.sniper){
  w.cast=null;w.spent=BoltRig.uses(g.id)?g.id:null;w.cycleWait=w.cd;w.bolt=(w.ammo.smg||!w.res)?1:0;
  const heavy=g.id==='awp';
  play('rifle',{v:1.12,r:heavy?.78:.94,rv:.19+P.inn*.12});
  play('smg_first',{v:.61,r:heavy?.84:1.07,rv:.05});
  play('thud',{v:heavy?.65:.45,r:heavy?.72:.93,lp:460,d:.008});
  play('smg_tail',{v:heavy?.86:.64,r:g.pitch,rv:.17,d:.054});
 }else if(w.cur==='smg')smgSfx();else play('pistol',{rv:.035+P.inn*.15,r:rand(.982,1.018)});
 const n=w.rn++,ad=P.ads,m=lerp(1.25,1,ad)*(P.cr?.82:1);
 const m4=g.id==='m4',steady=m4&&++w.m4Shot<=3;
 const climb=m4?(steady?0:.54+.22*sm((w.m4Shot-4)/7)):1;
 const up=g.rec[0]*m*(n<3?.75:n<12?1.12:.72)*climb;
 const si=(Math.sin(n*.52+.6)*.75+rand(-.5,.5))*g.rec[1]*m*climb;
 // Завершаем возврат от предыдущей очереди в текущей точке прицеливания.
 if(steady){P.pr=P.yr=0}
 else{
  P.pitch=Math.min(1.5,P.pitch+up);P.yaw-=si;P.pr+=up;P.yr-=si;
  camRv.x+=.32*climb;P.trauma=Math.min(.35,P.trauma+.045*climb)
 }
 camRv.z+=rand(-.7,.7)*(steady?.26:climb);
 // Отдача в плечо видна сразу, на первых трёх выстрелах взгляд не тянет вверх.
 const back=lerp(1,isOpt()?.34:.5,ad),a=back*(m4?(steady?1/6:.75):1);
 spr.pv.z+=g.kick*62*back;spr.pv.y+=g.kick*rand(6,16)*a;spr.pv.x+=g.kick*rand(-9,9)*a;spr.rv.x+=rand(1.0,1.7)*a*(g.auto?1:2);spr.rv.y+=rand(-.8,.8)*a;spr.rv.z+=rand(-1.7,1.7)*a;
 const sp=(ad>.85?(g.adsSpread||.0009):g.spread*(P.cr?.6:1)*(1+Math.hypot(P.v.x,P.v.z)*.09)*(1-ad*.8)*(1+Math.min(n,8)*.06))*Math.sqrt(Math.random())*(m4?(steady?0:.5):1),th=rand(6.28);
 // Считываем свежий ввод мыши для каждого выстрела. У камеры прошлого кадра
 // ещё может быть дрожание от анимаций, оно не должно менять точную очередь.
 const d=steady?fwd().multiplyScalar(Math.cos(P.pitch)).setY(Math.sin(P.pitch)):
  V3(Math.cos(th)*sp,Math.sin(th)*sp,-1).normalize().applyQuaternion(cam.quaternion);
 const o=steady?eyeP():cam.position.clone();
 const muz=muzzleWorld();flash.position.copy(muz).addScaledVector(d,.25);flash.intensity=lerp(3.2,6.5,P.amb||0)*rand(.6,1.15);{const q=fireBullet(o,d,g.dmg,null,muz);alertAll(P.p,40);netEv('shot',{...(g.id==='karst'?{left:w.ammo.smg}:{}),gun:w.cur==='pistol'?'pistol':g.id,o:rv3(muz),e:rv3(q||o.clone().addScaledVector(d,120)),w:q?1:0})}
 if(g.id==='karst'){
  // Нижнее окно выброса гильз находится за рукоятью.
  const port=V3(.004,-.092,.12).applyMatrix4(gunG.matrix).applyQuaternion(cam.quaternion).add(cam.position);
  shell(port,V3(rand(-.19,.29),-1.38,rand(-.08,.15)).applyQuaternion(cam.quaternion).add(V3(P.v.x,0,P.v.z)))
 }else if(!w.bolt&&!BoltRig.uses(g.id))ejectCasing(o,ad)
}
function ejectCasing(o,ad){
 const rr=V3(1,0,0).applyQuaternion(cam.quaternion),u=V3(0,1,0).applyQuaternion(cam.quaternion),f=V3(0,0,-1).applyQuaternion(cam.quaternion);shell(o.clone().addScaledVector(rr,.055+.05*(1-ad)).addScaledVector(u,-.05).addScaledVector(f,.30),rr.multiplyScalar(rand(1.5,2.3)).addScaledVector(u,rand(1.5,2.5)).addScaledVector(f,rand(-.3,.35)).add(V3(P.v.x,0,P.v.z)))}
/* пуля: стекло пробивает, тонкое дерево и жесть тоже (с потерей урона) */
const LETHAL=1000,RIC={};function fireBullet(o,d,dmg,who,muz){let from=o.clone(),pen=who?0:1,left=160,first=null;
 for(let s=0;s<5&&left>0;s++){const h=ray(from,d,left);const mx=h?h.t:left;let eb=null;if(!who)for(const e of EN){if(!e.on||e.st==='dead'||!foe(P,e))continue;const q=hitEnemy(e,from,d,mx);if(q&&(!eb||q.t<eb.t))eb=q}
  const pr=who?null:hitProps(from,d,eb?eb.t:mx);
  if(pr){
   const wood=pr.q.snd==='im_wood';
   puff(pr.p,d.clone().negate(),wood?'wood':'metal',.5);
   play(wood?'im_wood':'im_metal',{v:.27,pos:pr.p,rv:.045});first=first||pr.p;break
  }
  if(eb){first=first||eb.p;// снайперка в голову или корпус убивает сразу, броня не спасает; руки, ноги и выстрел сквозь стену — обычный урон
   const lethal=s===0&&dmg>=150&&(eb.part==='head'||eb.part==='body');
   const hits=G.hits;
   damageEnemy(eb.e,lethal?LETHAL:dmg*(eb.part==='head'?1.6:eb.part==='leg'?.85:1)*Math.pow(.6,s),eb.part,eb.p,d);
   if(!who&&G.hits>hits&&W_.cur==='smg')SniperHit.mark(GUNS.smg.id,eb.e,eb.part,eb.p.distanceTo(o));
   break}
  if(!h)break;first=first||h.p;const c=h.c,m=c.m;
  if(c.glass){hitGlass(c,h.p,d);from=h.p.clone().addScaledVector(d,.05);left-=h.t;s--;if(s<-3)break;continue}
  puff(h.p,h.n,m,who?.6:1);const D=h.c.car?0:DEC[m==='concrete'?'plaster':m];if(D&&!c.door)D.add(h.p,h.n,m==='metal'?.075:rand(.09,.16));
  const nm='im_'+(m==='fence'?'metal':m);if(!(G.t-(RIC[nm]||-1)<.035)){RIC[nm]=G.t;
   if(nm==='im_metal')play(nm,{v:m==='fence'?.22:.30,rv:.04,pos:h.p});
   else play(nm,{v:who?.5:.55,pos:h.p})}
  if(pen>0&&(m==='wood'||m==='metal')&&!c.ground&&!c.car){const q=c.door?.09:(()=>{const r=rayBox(h.p.clone().addScaledVector(d,6),d.clone().negate(),c.a,c.b,6);return r?6-r[0]:9})();if(q<.22){pen--;const x=h.p.clone().addScaledVector(d,q+.02);left-=h.t+q;from=x;continue}}break}
 tracer(muz||o,first||o.clone().addScaledVector(d,120));return first}
const TRC=[];function tracer(a,b){const l=a.distanceTo(b);if(l<3)return;let t=TRC.find(x=>x.t<=0);if(!t){if(TRC.length>24)return;const m=new T.Mesh(new T.CylinderGeometry(.009,.004,1,5).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(4,2.7,1.2),transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));m.frustumCulled=false;scene.add(m);TRC.push(t={m})}t.a=a.clone();t.d=V3().subVectors(b,a).normalize();t.l=l;t.s=1.5;t.t=1;t.m.visible=true;t.m.lookAt(0,0,0)}
function updTracers(dt){for(const t of TRC){if(t.t<=0)continue;t.s+=260*dt;if(t.s>t.l){t.t=0;t.m.visible=false;continue}const L=Math.min(5,t.l-t.s,t.s);t.m.position.copy(t.a).addScaledVector(t.d,t.s);t.m.lookAt(V3().addVectors(t.m.position,t.d));t.m.scale.set(1,1,L)}}
/* гильзы */
let SH;const shd=[];function buildShells(){const g=T.mergeGeometries([new T.CylinderGeometry(.0052,.0052,.019,10),new T.CylinderGeometry(.0058,.0058,.0018,10).translate(0,-.0100,0)]);SH=new T.InstancedMesh(g,std({color:0xd9a441,metalness:.95,roughness:.24}),60);SH.castShadow=true;SH.frustumCulled=false;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<60;i++)SH.setMatrixAt(i,z);scene.add(SH)}
let shi=0;function shell(p,v){shd[shi]={p,v,r:V3(rand(6),rand(6),rand(6)),w:V3(rand(-22,22),rand(-22,22),rand(-22,22)),f:floorY(p.x,p.z,p.y)+.006,n:0,t:0};shi=(shi+1)%60}
const o3=new T.Object3D();function updShells(dt){for(let i=0;i<60;i++){const s=shd[i];if(!s||s.t<0)continue;s.t+=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);s.r.addScaledVector(s.w,dt);if(s.p.y<s.f){s.p.y=s.f;if(s.n===0)play('shell',{v:.084,r:rand(.94,1.04),lp:6200,pos:s.p,rv:.02,max:9});s.n++;s.v.y*=-.36;s.v.x*=.55;s.v.z*=.55;s.w.multiplyScalar(.5);if(s.n>3){s.r.x=Math.PI/2;s.r.y=0;s.v.set(0,0,0);s.t=-1}}o3.position.copy(s.p);o3.rotation.set(s.r.x,s.r.y,s.r.z);o3.scale.setScalar(1);if(s.rifle)BoltRig.showShell(s,o3);o3.updateMatrix();SH.setMatrixAt(i,o3.matrix)}SH.instanceMatrix.needsUpdate=true}
/* твёрдые тела: ящики, бутылки, магазины, гранаты (cannon-es) */
const CW=new CANNON.World({gravity:new CANNON.Vec3(0,-13,0)});{const O=()=>{let m={},n=0;return{get:(a,b)=>{a=a.id;b=b.id;return m[a>b?a*65536+b:b*65536+a]?1:0},set:(a,b,v)=>{a=a.id;b=b.id;const k=a>b?a*65536+b:b*65536+a;if(v){m[k]=1;n++}else delete m[k]},reset(){if(n){m={};n=0}},setNumObjects(){}}};CW.collisionMatrix=O();CW.collisionMatrixPrevious=O();
 // пары ищутся по сетке столкновений: неподвижные тела не перебираются
 class Bp extends CANNON.Broadphase{collisionPairs(w,A,B){const D=Bp.dyn;D.length=0;for(const p of PROPS)D.push(p.b);if(PB)D.push(PB);for(const b of D)if(b.aabbNeedsUpdate)b.updateAABB();let st=0;for(let i=0;i<D.length;i++){const b=D[i];if(b!==PB&&b.sleepState!==2){const l=b.aabb.lowerBound,u=b.aabb.upperBound;Bp.n++;for(const c of near(l.x,u.x,l.z,u.z)){const s=c.body;if(!s||s._q===Bp.n||c.off)continue;s._q=Bp.n;if(s.aabbNeedsUpdate)s.updateAABB();if(s.aabb.overlaps(b.aabb)){A.push(b);B.push(s)}}for(const s of Bp.gr){if(s.aabbNeedsUpdate)s.updateAABB();if(s.aabb.overlaps(b.aabb)){A.push(b);B.push(s)}}}for(let j=0;j<i;j++){const o=D[j];if(o.aabb.overlaps(b.aabb)&&this.needBroadphaseCollision(b,o)){A.push(b);B.push(o)}}}}aabbQuery(w,q,r=[]){return r}}Bp.dyn=[];Bp.gr=[];Bp.n=0;CW.broadphase=new Bp();CW.grounds=Bp.gr}CW.allowSleep=true;CW.defaultContactMaterial.friction=.45;CW.defaultContactMaterial.restitution=.22;const PROPS=[];let PB;
// Размеры и массы задаёт buildPhysics. У подвижных вещей нет запечённой карты света.
function makePackingProps() {
  let seed=3447;
  const rr=()=>(seed=seed*16807%2147483647)/2147483647;
  const paper=canvas(1024,1024,c=>{
    const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const line=(col,x,y,a,b,w)=>{
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
    };
    for(let f=0;f<4;f++){
      c.save();c.translate(f%2*512,Math.floor(f/2)*512);
      c.beginPath();c.rect(0,0,512,512);c.clip();
      fill('#98714c',0,0,512,512);
      c.globalAlpha=.25;c.drawImage(TX.concrete.image,0,0,512,512);c.globalAlpha=1;
      for(let i=0;i<512;i+=4)fill('rgba(70,40,10,'+rr()*.13+')',i,0,1.5,512);
      for(let j=0;j<5200;j++)fill(rr()<.52?'#29180919':'#ffdcad18',rr()*512,rr()*512,rr()*7+.5,rr()+.6);
      for(let i=0;i<24;i++){
        const x=rr()*512, y=rr()>.5?512:0, dx=(rr()-.5)*29, dy=(y?1:-1)*rr()*-99;
        line('#351e0a41',x,y,x+dx,y+dy,1.8);
        line('#edd0a23f',x+2,y,x+dx+2,y+dy,1.5);
      }
      if(f===0 || f===2 || f===3){
        // Лента проходит через обе створки и заворачивается на лицевую грань.
        const height=f===0?86:512;
        fill('#c49f70c4',222,0,68,height);
        fill('#ebcea58c',225,0,2,height);
        fill('#835e3780',289,0,2,height);
        if(f===0)fill('#d7b6878c',222,448,68,64);
        else {
          fill('#52361c8a',254,0,4,512);
          fill('#e4cfa493',259,0,2,512);
          for(let j=0;j<18;j++)line('#f8dfb432',222,rr()*512,228+rr()*43,rr()*512,.9);
        }
      }
      if(f===1){
        for(const x of [357,423]){
          fill('#453525',x,78,13,62);
          line('#453525',x+6,62,x-13,88,9);
          line('#453525',x+6,62,x+26,88,9);
        }
        fill('#453525',333,145,125,8);
        c.strokeStyle='#473623';c.lineWidth=4;c.strokeRect(319,39,153,134);
        c.fillStyle='#443120';c.font='900 68px Arial';c.fillText(freightMark,46,348,412);
        fill('#443120',48,369,412,5);
        c.font='bold 28px monospace';c.fillText('LOT 81-04',48,418);
        c.font='17px monospace';c.fillText('FRAGILE   24 / 36',48,449);
      }
      if(f===0||f===2){
        c.save();c.translate(f===0?49:324,f===0?155:278);c.rotate(f===0?.031:-.052);
        fill('#44352988',1,3,145,128);fill('#d4ccb3',0,0,145,128);
        fill('#45413a',6,7,133,22);c.fillStyle='#d5cdba';c.font='bold 19px Arial';c.fillText(freightMark,13,25,118);
        for(let x=11;x<133;x+=3+rr()*4)fill('#292823',x,77,1+rr()*3,34);
        for(let i=0;i<4;i++)fill('#57544d',10,39+i*8,34+rr()*35,3);
        fill('#292823',85,36,48,32);c.fillStyle='#d1c6ad';c.font='bold 28px monospace';c.fillText('03',92,61);
        c.restore();
      }
      for(let j=0;j<2;j++){
        const ramp=c.createLinearGradient(0,0,0,512);
        for(const [k,col] of [[0,'#361a0950'],[.018,'#fff4c320'],[.12,'#572e1000'],[.83,'#572e1000'],[1,'#28160475']])
          ramp.addColorStop(k,col);
        fill(ramp,0,0,512,512);c.translate(512,0);c.rotate(Math.PI/2);
      }
      c.restore();
    }
  });
  const carton=std({map:paper,roughness:.91,envMapIntensity:.62,vertexColors:true});
  function box(x,y,z,dims){
    const g=new T.BoxGeometry(...dims,3,3,3);
    const {position:p,normal:n,uv}=g.attributes;
    const paint=new T.BufferAttribute(new Float32Array(3*p.count),3);
    const shade=.72+rr()*.39;
    const radius=.005;
    const inner=V3(...dims).multiplyScalar(.5).addScalar(-radius);
    const point=V3(), dir=V3();
    // Радиус загиба картона около 5 мм. Атлас хранит верх, низ и два разных борта.
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);
      dir.set(Math.abs(point.x)>inner.x?Math.sign(point.x):0, Math.abs(point.y)>inner.y?Math.sign(point.y):0,
        Math.abs(point.z)>inner.z?Math.sign(point.z):0).normalize();
      point.set(Math.sign(point.x)*inner.x,Math.sign(point.y)*inner.y,Math.sign(point.z)*inner.z).addScaledVector(dir,radius);
      const f=n.getY(i)>.5?2:n.getY(i)<-.5?3:Math.abs(n.getX(i))>.5?1:0;
      const local=u=>u<.01?.009:u>.99?.991:u<.5?.019:.981;
      uv.setXY(i,(f%2+local(uv.getX(i)))*.5,(1-Math.floor(f/2)+local(uv.getY(i)))*.5);
      p.setXYZ(i,point.x,point.y,point.z);n.setXYZ(i,dir.x,dir.y,dir.z);
      const k=shade*(point.y<0?.77:1);
      paint.setXYZ(i,k,k,k*.98);
    }
    g.setAttribute('color',paint);
    const shape=new CANNON.Box(new CANNON.Vec3(dims[0]/2,dims[1]/2,dims[2]/2));
    addProp(new T.Mesh(g,carton),shape,x,y,z,3);
  }

  const wornPaint=canvas(768,384,c=>{
    c.fillStyle='#dad8cb';c.fillRect(0,0,768,384);
    c.globalAlpha=.35;c.drawImage(TX.concrete.image,0,0,768,384);c.globalAlpha=1;
    for(let j=0;j<140;j++){
      c.fillStyle='rgba(49,37,17,'+rr()*.16+')';
      c.fillRect(rr()*768,0,rr()*9,rr()*186);
    }
    for(let j=0;j<170;j++){
      const x=rr()*768,y=rr()<.25?rr()*384:[8,134,251,376][j%4]+rr()*7-4;
      for(let k=0;k<12;k++){
        c.fillStyle=rr()<.3?'#fff3d044':'#260e0288';
        c.fillRect(x+rr()*20,y+rr()*4,rr()*6,.5+rr()*3);
      }
    }
    c.fillStyle='#282824';c.font='bold 19px monospace';c.fillText('UN 1A1 / 200 L',310,78);
    c.font='bold 15px monospace';c.fillText('LOT 381-09',311,98);
    c.font='900 47px Arial';c.fillText(freightMark,274,209,234);
    c.fillRect(275,223,230,3);
    c.strokeStyle='#302e28';c.lineWidth=2;c.strokeRect(303,56,174,52);
  });
  const drumMat=std({map:wornPaint,normalMap:TX.gmetal_n,vertexColors:true,roughness:.59,metalness:.24,envMapIntensity:.75});
  drumMat.normalScale.setScalar(.18);
  const variants={};
  function drum(x,z,color){
    if(!variants[color]){
      const profile=[[0,-.448],[.282,-.448],[.293,-.44],[.293,-.428],[.282,-.422],
        [.282,-.158],[.293,-.149],[.294,-.137],[.282,-.127],[.282,.127],[.294,.137],[.293,.149],
        [.282,.158],[.282,.421],[.294,.43],[.294,.443],[.287,.45],[.278,.448],[.275,.435],[0,.435]];
      const paint=new T.Color(color);
      const body=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28);
      const {position:p,uv}=body.attributes;
      const t=new T.BufferAttribute(new Float32Array(p.count*3),3);
      for(let i=0;i<p.count;i++){
        const j=i%profile.length;
        const k=[1,2,3,5,7,10,12,14,15,16].includes(j)?.57:1;
        t.setXYZ(i,paint.r*k,paint.g*k,paint.b*k);
        uv.setY(i,.5+p.getY(i)/.91);
      }
      body.setAttribute('color',t);
      const parts=[body];
      for(const side of [-1,1]){
        const r=side===1?.038:.023;
        const cap=new T.CylinderGeometry(r,r+.006,.013,8).translate(.162*side,.441,.058*side);
        const cc=new T.BufferAttribute(new Float32Array(3*cap.attributes.position.count).fill(.21),3);
        cap.setAttribute('color',cc);parts.push(cap);
      }
      variants[color]=T.mergeGeometries(parts);
      parts.forEach(g=>g.dispose());
    }
    addProp(new T.Mesh(variants[color],drumMat),new CANNON.Cylinder(.29,.29,.9,10),x,.5,z,14,{snd:'im_metal'});
  }
  return {box,drum};
}
function buildPhysics(){const st=(a,b)=>{const h=new CANNON.Vec3((b.x-a.x)/2,(b.y-a.y)/2,(b.z-a.z)/2),q=new CANNON.Body({mass:0,shape:new CANNON.Box(h)});q.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);CW.addBody(q);return q};for(const c of COL)if(!c.door&&!c.tree)c.body=st(c.a,c.b);CW.grounds.push(st(V3(-EX+1,-2,-EZ+1),V3(EX-1,0,GZ1)));for(const p of PADS)CW.grounds.push(st(V3(p[0],-2,p[1]),V3(p[2],-.02,p[3])));
 PB=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,shape:new CANNON.Cylinder(.3,.3,1.5,8)});CW.addBody(PB);
 const {box,drum}=makePackingProps();
 const mG=std({color:0x1c4a2a,roughness:.12,transparent:true,opacity:.8}),mT=std({color:0x9b2a1e,roughness:.45,metalness:.3}),mB=std({color:0x51483c,map:TX.gmetal,normalMap:TX.gmetal_n,roughness:.73,metalness:.23,envMapIntensity:.21,side:T.DoubleSide});
 const cyl=(x,y,z,r,h,m,k,geo)=>addProp(new T.Mesh(geo||new T.CylinderGeometry(r,r,h,18),m),new CANNON.Cylinder(r,r,h,10),x,y,z,k);
 const bot=new T.LatheGeometry([[0,-.14],[.036,-.14],[.038,-.13],[.038,.03],[.014,.08],[.013,.14],[0,.14]].map(a=>new T.Vector2(...a)),14);
 if(MAPID===1)for(const[x,z,y]of[[-6.31,-.72,.3],[-5.63,-.72,.3],[-6.32,-.73,.83],[.6,-.4,.3],[3.4,-3.2,.3],[4.1,-3.7,.3],[3.6,-3.3,.8],[2.6,2.8,.3],[8.4,2.2,.3],[-12.8,9.8,.3]])box(x,y,z,[rand(.38,.6),rand(.32,.48),rand(.38,.55)]);
 if(MAPID===1)for(const[x,y,z]of[[-.3,.95,3.5],[-.1,.95,3.75],[.6,.95,3.5],[5.6,.95,-4.3],[6.2,.95,-4.2],[-6.1,.95,-4.3],[-5.3,.95,-4.4],[2.4,.95,11],[3.9,.95,11.3]])cyl(x,y,z,.038,.28,mG,.4,bot);
 if(PORT){for(const[x,z,y]of[[-6,-3,.3],[-5.4,-3.4,.3],[-5.8,-3.1,.8],[6,3,.3],[5.4,3.4,.3],[5.8,3.1,.8],[2.2,-4.4,.3],[-2.2,4.4,.3],[-30,-9.6,.3],[30,9.6,.3],[-24,9.2,.3],[24,-9.2,.3]])box(x,y,z,[rand(.38,.6),rand(.32,.48),rand(.38,.55)]);for(const[x,z]of[[-17,-3],[17,3],[-31,6],[31,-6],[-12.6,-9],[12.6,9]])drum(x,z,x<0?0x365c84:0x9b3a27);return}
 const pail=new T.LatheGeometry([[0,-.15],[.126,-.15],[.135,-.141],[.153,.132],[.161,.14],[.161,.15],[.149,.15],[.145,.144],[.14,.05],[.13,.046],[.12,-.134],[0,-.134]].map(a=>new T.Vector2(...a)),32);
 cyl(-.55,.2,-3.38,.15,.3,mB,1.2,pail);cyl(6.3,.2,1.1,.15,.3,mT,1.5);drum(-9,6.5,0x576345);drum(5.4,8.6,0x913a28);cyl(-8.2,.2,-6.2,.15,.3,mT,1.5)}
function addProp(mesh,shape,x,y,z,mass,o={}){mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);const b=new CANNON.Body({mass,shape,position:new CANNON.Vec3(x,y,z),linearDamping:.12,angularDamping:.25,sleepSpeedLimit:.25,sleepTimeLimit:.4});CW.addBody(b);const p={mesh,b,...o};PROPS.push(p);b.addEventListener('collide',e=>{const v=Math.abs(e.contact.getImpactVelocityAlongNormal());if(v>1.6&&G.t-(p.ct||-1)>.1&&G.t>1){p.ct=G.t;play(o.snd||'im_wood',{v:clamp(v*.07,.04,.4),pos:mesh.position,max:22})}});return p}
function hitProps(o,d,max){let b=null;const c=new T.Vector3();for(const p of PROPS){if(p.gren)continue;c.copy(p.b.position);const r=p.b.boundingRadius*.72,t=V3().subVectors(c,o).dot(d);if(t<0||t>max)continue;const q=o.clone().addScaledVector(d,t);if(q.distanceTo(c)<r&&(!b||t<b.t))b={t:t-r*.5,p:q.addScaledVector(d,-r*.6),q:p}}if(b){b.q.b.wakeUp();b.q.b.applyImpulse(new CANNON.Vec3(d.x*5,d.y*5+1.2,d.z*5),new CANNON.Vec3(b.p.x-b.q.b.position.x,b.p.y-b.q.b.position.y,b.p.z-b.q.b.position.z))}return b}
function dropMag(){
 const source=W_.cur==='smg'?primaryModels[primaryLook].pickup.getObjectByName(primaryLook+'_mag'):G3.pistol_mag;
 if(!source)return;
 const m=source.clone(),h=new T.Group();m.visible=true;
 const center=new T.Box3().setFromObject(m).getCenter(V3());
 m.position.sub(center);h.add(m);
 if(W_.cur==='smg'&&(primaryLook==='m4'||primaryLook==='awp')){
  const feed=m.getObjectByName(primaryLook+'_feed');if(feed)feed.visible=false;
  // Руки и мир рисуются с разным углом обзора. При отпускании магазина
  // переносим его в физическую сцену с тем же положением на экране.
  const attached=primaryModels[primaryLook].mag,rot=attached.getWorldQuaternion(new T.Quaternion());
  const p=center.applyMatrix4(attached.matrixWorld).applyQuaternion(cam.quaternion.clone().invert());
  p.z*=Math.tan(vcam.fov*D2/2)/Math.tan(cam.fov*D2/2);
  p.applyQuaternion(cam.quaternion).add(cam.position);
  const v=V3(-.16,-1.18,.05).applyQuaternion(rot);
  const {b}=addProp(h,new CANNON.Box(new CANNON.Vec3(.016,.08,.03)),p.x,p.y,p.z,.6,{snd:'bounce',life:25});
  h.position.copy(p);h.quaternion.copy(rot);b.quaternion.copy(rot);
  b.velocity.set(P.v.x+v.x,v.y,P.v.z+v.z);
  b.angularVelocity.set(rand(-4,4),rand(-4,4),rand(-4,4));b.collisionFilterMask=1;
  return
 }
 const p=cam.position.clone().add(V3(-.05,-.35,-.35).applyQuaternion(cam.quaternion));const q=addProp(h,new CANNON.Box(new CANNON.Vec3(.016,.08,.03)),p.x,p.y,p.z,.6,{snd:'bounce',life:25});q.b.velocity.set(P.v.x-.2,-1,P.v.z);q.b.angularVelocity.set(rand(-4,4),rand(-4,4),rand(-4,4));q.b.collisionFilterMask=1}
function throwFrag(){
 if(P.mode==='dead')return;
 const d=V3(0,.16,-1).normalize().applyQuaternion(cam.quaternion),p=fragMotion.release(d);
 const v=d.clone().multiplyScalar(14.45).add(V3(P.v.x*.48,.98,P.v.z*.48));
 // Передаём те же исходные координаты, что использует локальная физика.
 fragMotion.spawn(p,v);
 netEv('frag',{p:p.toArray(),v:v.toArray()});play('knife',{v:.7,r:.8})
}
function boom(p,by=P){if(by===P)netEv('boom',{p:rv3(p)});play('boom',{v:1.7,pos:p,max:200,rv:.35,far:1});const e=p.distanceTo(cam.position);P.trauma=Math.min(1,P.trauma+clamp(1.5-e/16,0,1));flash.position.copy(p).y+=.4;flash.intensity=260;G.flashHold=.09;blast(p);carBlast(p);G.white=Math.max(G.white||0,clamp(.5-e/22,0,.5));
 DEC.dirt.add(V3(p.x,floorY(p.x,p.z,p.y)+.004,p.z),flat0(p.x,p.z)?V3(0,1,0):gN(p.x,p.z),2.4);const src=p.clone();src.y+=.35;
 for(const q of PROPS){const d=V3().copy(q.b.position).sub(p),l=d.length();if(l<8&&!q.gren){q.b.wakeUp();d.normalize();const k=(1-l/8)*13*Math.min(q.b.mass,6);q.b.applyImpulse(new CANNON.Vec3(d.x*k,d.y*k+k*.6,d.z*k),new CANNON.Vec3(.05,.05,0))}}
 for(const c of GLS)if(!c.off){const m=V3().addVectors(c.a,c.b).multiplyScalar(.5);if(m.distanceTo(p)<7&&los(src,m))breakGlass(c,m.sub(p).normalize().multiplyScalar(2.2))}
 for(const e of EN){if(!e.on)continue;const c=e.j.chest.clone(),l=c.distanceTo(p);if(l<7.5){const d=V3().subVectors(c,p).normalize();d.y+=.5;if(e.st==='dead'){for(const k in e.j)e.vj[k].addScaledVector(d,-(1-l/7.5)*.2)}else if(by===P&&los(src,c))damageEnemy(e,(1-l/7.5)*260,'boom',c,d)}}
 const l=eyeP().distanceTo(p);if(l<7&&(by===P||!by||foe(by,P))&&los(src,eyeP()))hurt((1-l/7)*130,p,by,'boom')}
/* удар прикладом, рукоятью или ножом: рывок к цели, стоп-кадр при попадании, отдача в руки и камеру */
function meleeTgt(r){const f=V3(0,0,-1).applyQuaternion(cam.quaternion),o=eyeP();let b=null,bk=.72;for(const e of EN){if(!e.on||e.st==='dead'||!foe(P,e))continue;const low=e.st==='down'||e.proneK>.5,c=e.st==='down'?e.j.pelvis:e.j.chest,d=V3().subVectors(c,o),l=d.length();if(l>r)continue;d.divideScalar(l);let k=d.dot(f);if(low){const h=Math.hypot(d.x,d.z)*Math.hypot(f.x,f.z);if(h>1e-3)k=Math.max(k,(d.x*f.x+d.z*f.z)/h-.04)}if(l<1.2)k+=.2;if(k>bk&&los(o,c)){bk=k;b={e,c,d,l}}}return b}
function strike(pairAttempt=false){const w=W_;w.knife=MEL;w.mh=0;w.mhit=0;w.rel=0;P.ads=0;const t=meleeTgt(3.6);play('swing',{v:pairAttempt?.24:.44,rv:.04});if(!pairAttempt)play('knife',{v:.55,r:.86});if(w.cur==='knife')jolt([.10,.05,-.9],[.12,-.85,.55]);else jolt([-.04,.025,-.32],[-.105,.125,.12]);if(t&&!P.prone){P.lunge={e:t.e,t:.19};P.runOn=P.runOn&&t.l>2}}
function melee(){const w=W_,f=V3(0,0,-1).applyQuaternion(cam.quaternion),t=meleeTgt(2.55),kn=w.cur==='knife';P.lunge=null;if(kn)jolt([-.25,-.25,3.4],[-.55,1.9,-1.5]);else jolt([-.05,.015,.36],[.44,-.29,-.19]);
 if(t){const e=t.e,back=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)).dot(V3(t.d.x,0,t.d.z).normalize())>.35;w.mhit=1;const p=t.c.clone().addScaledVector(t.d,-.12);p.y+=.12;G.hs=.095;G.rb=1;P.trauma=Math.min(1,P.trauma+.62);play('thud',{v:1.25,rv:.05});play('flesh',{v:.9,r:.8});play(kn?'knife':'crack',{v:.85,r:.9});if(kn)jolt([rand(-.4,.4),.7,-2.6],[1.1,-2.0,1.7]);else jolt([.016,.16,-.81],[.35,-.21,.06]);gunJolt([.5,.35,2.4],[2.2,-2.4,-2.8]);
  blood(p,t.d.clone().add(V3(-.5,.25,0).applyQuaternion(cam.quaternion)).normalize(),1.7);G.bl=Math.min(1,(G.bl||0)+rand(.35,.6));const ns=back||e.st==='down'||kn;e.stun=.75;e.kb=t.d.clone().setY(0).normalize().multiplyScalar(5.2);damageEnemy(e,ns?400:155,'knife',p,V3(t.d.x*1.5,.35,t.d.z*1.5));return}
 const h=ray(cam.position,f,1.75);if(h){if(h.c.door&&!h.c.door.broken){kickDoor(h.c.door);return}w.mhit=1;G.hs=.05;P.trauma=Math.min(1,P.trauma+.30);if(kn)jolt([0,.2,-2.0],[.7,-1.5,1.2]);else jolt([0,.106,-.7],[.27,-.16,.046]);gunJolt([.3,.2,1.6],[1.4,-1.6,-1.8]);play('thud',{v:.55,r:1.25});if(h.c.glass)hitGlass(h.c,h.p,fwd().multiplyScalar(1.6),true);else{play('im_'+(h.c.m==='fence'?'metal':h.c.m),{v:.7,pos:h.p});puff(h.p,h.n,h.c.m,1);const D=h.c.car?0:DEC[h.c.m==='concrete'?'plaster':h.c.m];if(D)D.add(h.p,h.n,h.c.m==='metal'?.06:.13)}}
 else for(const q of PROPS){const c=V3().copy(q.b.position),d=c.sub(cam.position),l=d.length();if(l<1.9&&d.divideScalar(l).dot(f)>.7){const m=Math.min(q.b.mass,3);q.b.wakeUp();q.b.applyImpulse(new CANNON.Vec3(f.x*7*m,3*m,f.z*7*m),new CANNON.Vec3(.05,.05,0));play('im_wood',{v:.6,pos:q.mesh.position});P.trauma=Math.min(1,P.trauma+.2);break}}}
