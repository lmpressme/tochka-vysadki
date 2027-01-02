// Только полевые записи. Источники и лицензии в assets/ambience-credits.md.
const STORYSOUND=(()=>{
 const {min,max}=Math,clamp=(x,a,b)=>min(b,max(a,x));
 const MOOD={'S04.out':[.34,0],FREQ:[.3,0],'FREQ.answer':[.45,0],'FREQ.silent':[.45,0],BUS:[.5,0],'BUS.help':[.42,0],'BUS.open':[.42,0],'BUS.free':[.2,0],
  S05:[.16,0],'S05.desk':[.42,0],'S05.hide':[.72,0],'S05.pass':[.5,0],'S05.fight':[1,0],'S05.after':[.08,.5],'S05.pantry':[0,.6],'S06.list':[.14,.5],S07:[0,.7],
  REC:[.16,0],ROAD:[.1,.7],S08:[.2,.3],'S08.yard':[.5,0],'S08.wait':[.6,0],'S08.side':[.5,0],'S08.fight':[1,0],'S08.after':[.12,.4],S09:[.14,.4],S10:[.2,0],S03:[.05,1],S04:[.06,.8],S11:[0,.6]};
 function create(ctx,dest){
  const out=ctx.createGain(),mix={},layers={};
  out.gain.value=0;out.connect(dest);
  let speed=0,lastTime=ctx.currentTime;
  const set=(p,v,t=.25)=>p.setTargetAtTime(v,ctx.currentTime,t);
  const ready=Promise.all(Object.entries(window.TISHINA_BEDS).map(async([id,b64])=>{
   const raw=atob(b64),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   const buf=await ctx.decodeAudioData(bytes.buffer);
   const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain();
   s.buffer=buf;s.loop=true;q.type='lowpass';q.frequency.value=14800;q.Q.value=-2;
   g.gain.value=0;s.connect(q).connect(g).connect(out);s.start();
   layers[id]={s,q,g}
  })).catch(e=>console.error('Тишина · Звук окружения',e));
  function level(id,gain,freq=14800,rate=1,fade=.26){
   const l=layers[id];if(!l)return;
   if(mix[id]!==gain){mix[id]=gain;set(l.g.gain,gain,fade)}
   if(l.freq!==freq){l.freq=freq;set(l.q.frequency,freq)}
   if(l.rate!==rate){l.rate=rate;set(l.s.playbackRate,rate,.22)}
  }
  return {ready,mute(){set(out.gain,0,.04)},update(v){
   const t=ctx.currentTime,dt=clamp(t-lastTime,0,.1);lastTime=t;
   const on=v.cab&&v.motor!==false,wall=clamp(v.inside||0,0,1),hush=v.hush||0;
   speed+=((v.vel||0)-speed)*min(1,dt*5);
   const moving=clamp(speed/8,0,1),high=clamp(speed/15,0,1);
   set(out.gain,(v.talk?.46:1)*(1-.98*hush),hush?.16:.24);
   level('idle',on?.81-.54*moving:0,2500,1+.28*moving,.15);
   level('drive',on?.67*moving:0,1800+4100*high,.86+.24*high,.22);
   level('roof',v.cab?.34*v.rain:0,9200);
   level('rain',v.rain*(v.cab?.046:.46*(1-.76*wall)),v.cab?1350:14500-13400*wall);
   level('trees',v.trees*(v.cab?.03:.55)*(1-.83*wall),v.cab?720:10600-9800*wall,1,.5);
   level('river',(v.river||0)*.54*(1-.88*wall),12500-11500*wall,1,.48);
   level('room',(v.room||0)*.30,9800);
   level('cricket',(v.cricket||0)*.17*(1-clamp(v.mood*2,0,1)),9500,1,.55);
   level('hum',v.mood*.19,400+790*v.mood,1,v.mood>.5?.58:1.1)
  }}
 }
 // Что слышно в этой сцене и в этом месте.
 let dry=false,at='';
 function scene(s,{inCab,t,vel,x,z,roof,beat,talk,still}){
  const id=s.scene,stage=TISHINA1.scenes.find(q=>q.id===id)?.stage,[mood,lone]=MOOD[id]||[0,0];
  if(stage!==at){if(stage!=='road')dry=false;at=stage}
  const hush=beat?.hold?1:(beat?.rec||still) ? .9 : 0,v={cab:inCab,t,vel,talk,hush,mood,lone:s.run?0:lone,rain:.8,trees:.5};
  if(inCab){v.motor=t<94.75;v.rain=1;return v}
  if(stage==='hotel'||x>1160&&z< -990){
   if(z>=-990)return{...v,rain:.72,trees:.76,river:.28};
   const near=(k,r)=>{const p=TISHINA_HOTEL.points[k]?.[0];return p?clamp(1-Math.hypot(x-p[0],z-p[1])/r,0,1):0};
   return{...v,inside:1,rain:.7,trees:.3,room:1,clock:.25+.75*near('desk',16),cricket:near('pantry',15),drip:0}
  }
  if(x<230&&z< -340&&z> -427){
   const river=clamp(1-Math.abs(z+388+(x-127)*.1)/42,.05,1);
   return{...v,trees:.83,river,inside:roof?.7:0}
  }
  if(stage==='dispatch')return{...v,inside:1,rain:.35,trees:.3,river:.9,room:1,clock:.5};
  if(stage==='station'||stage==='parking')return{...v,rain:.4,trees:.55,river:1,drip:.6};
  if(stage==='road')return{...v,rain:dry?0:.8,trees:.8,river:.25,drip:dry?1:.3,inside:roof?.7:0};
  if(stage==='bridge')return{...v,rain:1,trees:.7,river:1};
  if(stage==='market')return{...v,rain:.4,trees:.6,drip:.5};
  return{...v,trees:.75,river:stage==='street'?.35:.1,drip:.35,inside:roof?.7:0}
 }
 if(typeof STORY!=='undefined'){
  STORY.on('cue',c=>{if(c==='rainStops')dry=true});STORY.on('restore',(id,L)=>{dry=(L||[]).includes('rainStops')||id.startsWith('ROAD')&&!!STORY.core?.S.done['ROAD.main']});
  // Страница, открытая сразу в игре, молчит до первого нажатия: так требует браузер.
  for(const e of ['pointerdown','keydown'])addEventListener(e,()=>{if(AC?.state==='suspended')AC.resume()},true)
 }
 return{create,scene,MOOD}
})();
