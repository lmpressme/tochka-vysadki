/* ===== СЮЖЕТ: ЭКРАН, УПРАВЛЕНИЕ И СЕТЬ =====
   Соединяет ядро (story-core.js) с игрой. Файлы оружия, бойцов и карты не меняет.
   Для постановки снаружи:
     STORY.on('cue'|'scene'|'line'|'rec'|'end', fn)   подписаться на ход истории
     STORY.place.S03={spawn:[[x,z,yaw],…], props:{spoon:[x,z,y]}}   где что стоит на карте
     STORY.models.card=()=>THREE.Object3D             чем показать предмет при осмотре
     STORY.images['card-back']='assets/story/card-back.jpg'   готовая картинка из Gemini вместо заглушки */
MODES.story={n:'ТИШИНА',downs:false,loot:false,zone:false,start(){gasM.visible=false;STORY.boot()},tick(dt){STORY.tick(dt)},
 rush:()=>false,truce:()=>true,goal:e=>({x:e.p.x,z:e.p.z}),base:()=>V3(0,gY(0,20),20),yaw:()=>0,count(){G.left=1},drop(){},kill(){},died(){P.resp=3.5}};
const STORY=(()=>{
 const el=document.createElement('div');el.id='story';
 el.innerHTML='<div id="stDark"></div><div id="stTitle"><span></span></div><div id="stAct"></div><div id="stRec"><span id="stLamp"></span><span id="stClock"></span><div id="stBar"><u></u></div></div><div id="stVote"></div><div id="stItem"><p></p></div><div id="stSub" aria-live="polite"></div><div id="stKeys"></div>';
 document.body.append(el);
 const q=id=>document.getElementById(id),hooks={},place={},models={},images={};
 // Одиночное и парное прохождения хранятся отдельно. duo закрепляется на входе: обрыв связи не должен увести запись в чужое сохранение.
 let duo=false;
 const key=(d=duo)=>d?'tv_tishina_duo':'tv_tishina';
 const load=d=>{try{return JSON.parse(localStorage.getItem(key(d)))}catch{return null}},store=s=>{try{localStorage.setItem(key(),JSON.stringify({...s,title:chapter.scenes.find(x=>x.id===s.scene)?.title}))}catch{}};
 // Место игрока в гостинице, на дороге и станции лежит отдельно. Новое прохождение не должно его помнить.
 const forget=()=>{try{localStorage.removeItem(key()+'_at')}catch{}};
 const known=id=>chapter.scenes.some(x=>x.id===id)&&(!chapter.ready||chapter.ready(id));
 // Готовая часть кончилась, а продолжения на карте ещё нет: возвращаемся в последнюю сцену, не в начало игры.
 const resume=()=>{const s=load();if(!s?.end||known(s.end.to))return s;const done={...s.done};for(const k in done)if(k.startsWith(s.scene+'.'))delete done[k];return{...s,end:null,at:null,q:[],done}};
 let fresh=false;
 const fire=(k,...a)=>{for(const f of hooks[k]||[])try{f(...a)}catch(e){console.warn('сюжет',k,e)}};
 const on_=()=>MD===MODES.story,auth=()=>NET.auth(),me=()=>NET.on?NET.id:0;
 const chapter=TISHINA1,group=new T.Group();group.visible=false;scene.add(group);
 let preview=false,core=null,seen={k:'',i:-1},beatT=0,recAt=-1,replay=null,placed='',beatSend=0,sentRev=-1,title=0,dark=0,item=null,shown=0,taps=[],ended=false,hint='',late=false;
 const S=()=>core.S;
 /* --- прослушивание: стрелка, лампа, звук и подпись берут одни и те же метки --- */
 let held=null,cap={text:'',t:0};
 function mark(m){if(m.snd)tone(m.snd);if(m.text)cap={text:m.text,t:1.3};if(m.cue)cue(m.cue);fire('mark',m)}
 // Метка на последней секунде звучит, только когда хозяин подтвердил, что дослушали. Пропущенные из-за подвисания идут подряд.
 function listen(s,b,joined){const h=b?.hold;
  if(!h){if(held){const x=held;held=null;if(!x.h.off?.(s.f))while(x.n<x.h.marks.length)mark(x.h.marks[x.n++])}return}
  if(held?.h!==h||s.t<held.t-2)held={h,n:joined?h.marks.filter(m=>m.t<=s.t).length:0};
  held.t=s.t;while(held.n<h.marks.length&&h.marks[held.n].t<=s.t&&h.marks[held.n].t<h.dur)mark(h.marks[held.n++])}
 /* --- звуки-заглушки: стук и помехи собраны на месте, на этапе звуков их заменят файлы --- */
 function tone(name){if(!AC)return;const t=AC.currentTime,g=AC.createGain();g.connect(master);
  if(name==='static'){const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*.6,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(Math.random()<.4?1:.3);n.buffer=b;g.gain.setValueAtTime(.05,t);g.gain.linearRampToValueAtTime(0,t+.6);n.connect(g);n.start();return}
  const v=name==='knock-soft'?.10:.2;for(const[f,k]of[[412,1],[1130,.5],[2380,.22]]){const o=AC.createOscillator(),h=AC.createGain();o.frequency.value=f;h.gain.setValueAtTime(v*k,t);h.gain.exponentialRampToValueAtTime(1e-4,t+.34/(.6+k*.5));o.connect(h);h.connect(g);o.start();o.stop(t+.6)}}
 let signalNo=0,jump=0;
 function cue(name,fast=false){
  // Пропущенные события важны для постановки, но шумы и титр уже позади.
  if(!fast){
   if(name==='black')dark=1;if(name==='walk'||name==='wiper')dark=0;if(name==='static')tone('static');
   if(name==='title'){title=4;dark=1}
   if(name==='knockDemo'){
    const c=core,cut=S().cut;
    for(const ms of [0,420,1900])setTimeout(()=>{if(on_()&&core===c&&c.S.cut===cut)tone('knock')},ms)
   }
  }
  fire('cue',name,fast)}
 /* --- показ: одинаково у хозяина и у гостя, по тому же состоянию --- */
 function present(){
  const s=S(),b=core.beat(),id=s.scene+'.'+(s.run?.k||'');
  if(late){signalNo=s.signalNo;jump=s.jump}
  if(jump!==s.jump){
   jump=s.jump;title=dark=cap.t=0;held=null;replay=null;recAt=-1;seen.k='';
   window.TISHINA_VOICE?.stop();drop()
  }
  listen(s,b,late);
  if(s.scene!==seen.scene){shown=late?(s.show?.n||0):0;seen={scene:s.scene,k:'',i:-1};dark=s.scene==='S01'&&s.run?.i<2?1:0;fire('scene',s.scene)}
  // Не выводим сигналы заново из конечного номера реплики. У хозяина и гостя
  // один и тот же упорядоченный журнал, в том числе когда s.run уже пуст.
  const begin=s.signalNo-s.signals.length;
  for(let n=Math.max(signalNo,begin);n<s.signalNo;n++)cue(s.signals[n-begin],n<s.mutedThrough);
  signalNo=s.signalNo;
  if(s.run&&(id!==seen.k||s.run.i!==seen.i)){
   // что уже случилось в этом разговоре до загрузки: постановка сразу ставит итоговое положение
   if(late){
    const L=chapter.scenes.find(x=>x.id===s.scene).scripts[s.run.k];
    fire('restore',s.scene,L.slice(0,s.run.i).filter(x=>x.cue&&(!x.when||x.when(s.f))).map(x=>x.cue));late=false
   }
   seen.k=id;seen.i=s.run.i;recAt=-1;if(b?.text)fire('line',b,voiceKey(s.scene,s.run.k,s.run.i));if(b?.rec)fire('rec',b.rec)
  }
  if(!s.run){seen.k='';seen.i=-1;if(late){late=false;fire('restore',s.scene,[])}}
  const r=b?.rec?{rec:b.rec,t:s.t}:replay;let who='',text='';
  if(r){for(const c of r.rec.cues){if(c.t>recAt&&c.t<=r.t){if(c.snd)tone(c.snd);if(c.cue)fire('cue',c.cue)}if(c.text&&r.t>=c.t&&r.t<c.t+c.dur){who=c.who;text=c.said||c.text}}recAt=r.t;
   const lamp=r.rec.cues.some(c=>c.snd&&r.t>=c.t&&r.t<c.t+.28);q('stLamp').classList.toggle('on',lamp);q('stClock').textContent='00:'+String(Math.min(14,r.t|0)).padStart(2,'0');q('stBar').firstElementChild.style.width=clamp(r.t/r.rec.dur,0,1)*100+'%'}
  q('stRec').style.display=r?'flex':'none';
  if(b?.text){who=b.who;text=b.said||b.text}else if(!text&&cap.t>0)text=cap.text;
  if(who==='Вера')who='Вера · штаб';
  const key=who+text;if(q('stSub').dataset.k!==key){q('stSub').dataset.k=key;q('stSub').replaceChildren();if(text){const n=document.createElement('b');n.textContent=who;q('stSub').append(n,text)}}
  q('stDark').style.opacity=dark?.93:0;q('stTitle').style.opacity=title>0?1:0;
  const v=s.votes&&b?.vote;q('stVote').style.display=v?'block':'none';
  if(v){const k=JSON.stringify(s.votes);if(q('stVote').dataset.k!==k){q('stVote').dataset.k=k;q('stVote').replaceChildren(v.ask||'',...v.options.map((o,i)=>{const d=document.createElement('div'),n=Object.values(s.votes.by).filter(x=>x===o.id).length;d.innerHTML='<i class="key">'+(i+1)+'</i>';d.append(o.text+(n?' · выбрали: '+n:''));return d}))}}
  const H=[];
  if(item){
   H.push([keyName('KeyF',1),'убрать'],['мышь',item.id==='card'&&!s.f.sawFish?'посмотреть оборот':'повернуть']);
   if(NET.on)H.push(['Enter','показать другу'])
  }else if(!s.end){
   if(core.canSkip()&&!CH1.held()){
    if(s.skip?.by[me()])H.push(['1/2','ждём напарника']);
    else H.push(['Enter',s.skip?'подтвердить пропуск · 1/2':duo?'пропустить сцену вдвоём':'пропустить сцену'])
   }
   if(s.lock&&cabItem())H.push([keyName('KeyF',1),'карточка задания']);
   if(s.f.heard&&!b?.text&&!b?.rec&&!b?.hold&&!b?.vote&&!replay)H.push(['J','повторить запись'])
  }
  const hs=H.map(x=>x.join()).join('|');if(hs!==hint){hint=hs;q('stKeys').innerHTML=H.map(([k,t])=>'<span><i class="key">'+k+'</i>'+t+'</span>').join('')}
  if(s.show&&s.show.n!==shown){shown=s.show.n;if(s.show.by!==me())look(s.show.id,true)}
  if(s.end&&!ended){ended=true;if(!auth())store({...load(),v:1,ch:chapter.id,scene:s.scene,f:s.f,done:s.done,hist:s.hist,end:s.end});const t=q('stTitle');t.firstElementChild.textContent='';const m=document.createElement('small');m.textContent='Конец готовой части. Дальше: «'+(TISHINA_NEXT[s.end.to]||'')+'»';t.firstElementChild.append(m);title=1e9;dark=1;fire('end',s.end)}
 }
 const voiceKey=(a,k,i)=>chapter.id+'/'+a+'-'+k+'-'+i;
 const cabItem=()=>chapter.scenes.find(x=>x.id===S().scene)?.props?.find(p=>p.inCab);
 /* --- осмотр предмета в руках: вторая маленькая сцена, живёт только пока предмет открыт --- */
 function look(id,from){if(item)drop();const make=models[id];if(!make)return;
  const c=document.createElement('canvas');q('stItem').prepend(c);const r=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(innerWidth,innerHeight,false);
  const sc=new T.Scene(),cm=new T.PerspectiveCamera(32,innerWidth/innerHeight,.01,20),o=make();cm.position.z=3;sc.add(o,new T.HemisphereLight(0xffffff,0x59636a,2.2));const l=new T.DirectionalLight(0xfff1dd,2.4);l.position.set(1,2,3);sc.add(l);
  item={id,r,sc,cm,o,x:.12,y:-.25,c};q('stItem').style.display='block';q('stItem').querySelector('p').textContent=from?'Друг показывает тебе находку':'';play('foley',{v:.5})}
 function drop(){if(!item)return;item.sc.traverse(o=>{o.geometry?.dispose();for(const m of[].concat(o.material||[])){m.map?.dispose();m.dispose()}});item.r.dispose();item.r.forceContextLoss();item.c.remove();item=null;q('stItem').style.display='none'}
 function spin(){if(!item)return;item.o.rotation.set(item.x,item.y,0);item.r.render(item.sc,item.cm);if(item.id==='card'&&Math.cos(item.y)*Math.cos(item.x)<-.6&&!S().f.sawFish)send({a:'flag',id:'sawFish'})}
 /* --- поступки: гость просит хозяина, хозяин решает --- */
 function send(a){if(CH1.held())return;if(a.a==='skip')a={cut:S().cut,...a};if(auth()){if(core.act(me(),a))sync(true)}else NET.to(NET.hid,['e','story',a])}
 function sync(now){if(!NET.on||!NET.host)return;const s=S();if(now||s.rev!==sentRev||beatSend<=0){sentRev=s.rev;beatSend=1;netEv('story',{s})}}
 const oldEvent=NET.event;
 NET.event=function(p,k,d){if(k!=='story')return oldEvent.call(this,p,k,d);if(!on_()||!core||!d)return;
  if(this.host){
   if(d.a==='skip'&&(CH1.held()||d.cut!==S().cut))return;
   // Охрану ведёт хозяин. Скрытые действия школьной фотографии доступны обоим.
   if((d.a==='flag'&&d.id==='hotelSeen')||(d.a==='use'&&(d.id==='seen'||d.id==='clear')&&core.prop(d.id)?.hidden))return;
   if(!d.s&&core.act(p.id,d))sync(true)}else if(p.id===this.hid&&d.s){if(!CH1.ready)core.S.rev=-1;if(d.s.scene===chapter.first)forget();core.load(d.s);CH1.ready=true;store(core.snapshot())}};
 const oldHook=hookActs;
 hookActs=function(tryA){if(!on_())return oldHook(tryA);if(!core||S().lock||item)return;const def=chapter.scenes.find(x=>x.id===S().scene),at=place[S().scene]?.props||{};
  for(const p of def?.props||[]){const a=at[p.id];if(!a||p.hidden||p.inCab||!p.item&&!core.open(p,me()))continue;tryA(V3(a[0],CH1.height(a[0],a[1])+(a[2]??1),a[1]),2.6,p.act,p.sub,()=>{
   if(p.item)return look(p.item);
   if(p.rhythm){tone('knock');CH1.tap();taps.push(G.t);if(STORYCORE.knock(taps)){taps=[];send({a:'use',id:p.id})}return}
   send({a:'use',id:p.id})},.1)}};
 // в машине и во время сцены оружия в руках нет
 const oldStowed=FIN.stowed;FIN.stowed=()=>oldStowed()||on_()&&!!core&&(S().lock||!!item);
 /* --- каждый кадр игры --- */
 function tick(dt){if(!core||(!auth()&&!CH1.ready))return;beatSend-=dt;title-=dt;cap.t-=dt;
  if(placed!==S().scene){placed=S().scene;spawn();build()}
  if(auth()){if(!CH1.wait())core.step(dt);sync()}else if(!CH1.wait())S().t+=dt;
  if(replay){replay.t+=dt;if(replay.t>=replay.rec.dur||core.beat()?.text)replay=null}
  if(S().lock){P.v.set(0,0,0);if(tick.at)P.p.copy(tick.at)}else tick.at=null;
  if(S().lock&&!tick.at)tick.at=P.p.clone();
  if(P.mode==='dead'){P.resp=(P.resp??3.5)-dt;if(P.resp<=0){spawn()}}
  const e=q('stAct');if(act&&!S().lock&&!item&&P.mode==='walk'){const h='<small>'+(act.sub||'')+'</small><i class="key">'+keyName('KeyF')+'</i>'+act.txt;if(e.dataset.k!==h){e.dataset.k=h;e.innerHTML=h}e.style.opacity=1}else e.style.opacity=0;
  present();spin();fire('hud',S())}
 function spawn(){const L=place[S().scene]?.spawn;if(!L)return;const ids=NET.on?[NET.id,...NET.list().map(x=>x.id)].sort((a,b)=>a-b):[0],[x,z,y]=L[Math.max(0,ids.indexOf(me()))%L.length],p=V3(x,CH1.height(x,z),z);
  comeBack(p,100,100);P.p.copy(p);Object.assign(P,{sp:0,cr:false,autoCr:false,h:1.8,sprint:false,runOn:false,tacOn:false,run:0,tac:0,tacK:0,lag:0,slideCd:0,stanceHold:null});
  P.pitch=-.075;P.eye=1.66;P.prot=0;P.yaw=y;P.landT=3;G.chute.visible=false;if(G.plane)G.plane.visible=false;tick.at=null}
 function build(){group.clear();const at=place[S().scene]?.props||{},make=place[S().scene]?.make;group.visible=true;if(make)group.add(make(at))}
 function boot(){late=!auth();signalNo=jump=0;held=null;cap.t=0;for(const b of BOX){b.o=true}seen={k:'',i:-1};placed='';replay=null;sentRev=-1;title=0;ended=false;shown=0;taps=[];drop();q('stTitle').firstElementChild.textContent='ТИШИНА';
  duo=NET.on;const walk=CAMPAIGN.walking,anew=fresh&&auth();preview=!!walk;fresh=false;if(anew&&!walk)forget();
  core=STORYCORE.create(chapter,{save:s=>!walk&&auth()&&store(s),players:()=>NET.on?[NET.id,...NET.list().map(x=>x.id)]:[0]});core.start(walk==='road'?{v:1,ch:chapter.id,scene:'ROAD',hist:['S04'],f:{entry:'kitchen',heard:1,hotelWay:'quiet',hotelExit:'road',ledger:1,blueKey:1,archive:1,recorderGap:1,photo:1,photoBack:1},done:{'S05.after.pantry':1}}:walk==='start'?null:walk==='hotel'?{v:1,ch:chapter.id,scene:'S05',f:{heard:1,from:'S04',entry:'kitchen'},hist:['S04'],done:{}}:walk?{v:1,ch:chapter.id,scene:'S03',f:{heard:1},hist:[],done:{'S01.main':1,'S02.main':1}}:anew?null:resume());late=late||!!core.resumed||!S().run}
 function begin(anew=false){fresh=anew===true;return CAMPAIGN.begin()}
 const progress=d=>{const s=load(d);return s&&s.v===1&&s.ch===chapter.id&&s.scene&&(s.end||s.scene!==chapter.first||s.at?.i)?{title:s.title||''}:null};
 setInterval(()=>{if(!on_()&&group.visible)group.visible=false},400);
 // Во время кат-сцены и осмотра предмета кнопки боя не работают. Мышь по-прежнему поворачивает голову.
 const live=()=>on_()&&core&&G.state==='play';
 addEventListener('keydown',e=>{if(!live()||e.code==='Escape'||e.metaKey||e.ctrlKey)return;const c=e.code,v=core.beat()?.vote;
  if(c==='Enter'||c==='NumpadEnter'){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(S().end){if(NET.on){if(NET.host)NET.ctl({t:'lobby'})}else toLobby();return}if(item){if(NET.on)send({a:'show',id:item.id})}else send({a:'skip'});return}
  if(v&&/^Digit[1-9]$/.test(c)&&v.options[+c[5]-1]){e.stopImmediatePropagation();send({a:'vote',id:v.options[+c[5]-1].id});return}
  if(c==='KeyJ'&&S().f.heard&&!item&&!v&&!replay&&!core.beat()?.text&&!core.beat()?.hold&&!core.beat()?.rec){const r=chapter.scenes.flatMap(s=>Object.values(s.scripts).flat()).find(b=>b.rec)?.rec;recAt=-1;replay={rec:r,t:0};fire('rec',r,true);return}
  if(item||S().lock){e.stopImmediatePropagation();if(e.repeat)return;if(keyMap(c)==='KeyF'){if(item)drop();else if(cabItem())look(cabItem().item)}}},true);
 addEventListener('mousedown',e=>{if(live()&&(item||S().lock)&&(locked()||G.free))e.stopImmediatePropagation()},true);
 addEventListener('mousemove',e=>{if(live()&&item){e.stopImmediatePropagation();item.y+=e.movementX*.006;item.x=clamp(item.x+e.movementY*.006,-1.3,1.3)}},true);
 return{on:(k,f)=>{(hooks[k]||(hooks[k]=[])).push(f)},place,models,images,voiceKey,boot,tick,begin,look,send,get replaying(){return !!replay},get preview(){return preview},get duo(){return duo},progress,get placeKey(){return key()+'_at'},get core(){return core},get item(){return item},get listening(){const h=core?.beat()?.hold;return h?{t:Math.min(core.S.t,h.dur),dur:h.dur,marks:h.marks}:null},close(){drop();core=null;group.visible=false;tick.at=null},reset(){try{localStorage.removeItem(key())}catch{}}}
})();
