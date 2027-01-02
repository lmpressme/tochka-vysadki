// Глава живёт в собственной сцене. На диске и в лобби MAPID остаётся картой боя,
// в комнате во время операции используется номер 3. Сокет не перезапускается.
const CAMPAIGN=(()=>{
 let job=null,pending=false,serial=0,walk=false;
 const preview=location.hash.slice(1),direct=['walk','hotel','start','road'].includes(preview)&&!new URL(location.href).searchParams.has('room');
 if(direct){
  const timer=setInterval(()=>{
   if(G.state!=='menu'||$('go').disabled)return;
   clearInterval(timer);if(NET.on)return;
   history.replaceState(null,'',location.pathname+location.search);walk=preview;
   begin().finally(()=>{walk=false})
  },120)
 }
 const note=document.createElement('div');note.id='chapterLoad';note.hidden=true;document.body.append(note);
 const paths=['story-objects','story-branches','story-hotel','story-mate','story-road','story-station','story-lines','assets/tishina-voices','story-voice','assets/tishina-ambience','story-sound','ch1-finish','ch1-route','ch1-land','assets/tishina-route14','ch1-coach','ch1-bus','ch1-village','ch1-cab','ch1-actors','ch1-paths','ch1-hotel','ch1-guards','ch1-yard','ch1-gate','ch1-road','ch1-mate','ch1-mountain','ch1-drive','ch1-runtime','ch1-hud'];
 if(location.protocol==='file:')paths.splice(1,0,'assets/tishina-local');
 const url=path=>window.CHAPTER_FILES?.[path]?path+'?v='+window.CHAPTER_FILES[path][0]:path;
 let next=0;
 function load(){
  if(job)return job;
  note.hidden=false;note.textContent='Верхний Ключ  ·  Подготовка поездки';
  job=(async()=>{
   for(;next<paths.length;next++)await new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=url((paths[next].startsWith('assets/')?'':'js/')+paths[next]+'.js');s.async=false;s.onload=ok;s.onerror=()=>no(new Error(paths[next]));document.head.append(s)
   });
   if(window.CHAPTER_FILES){
    for(const path of Object.keys(window.CHAPTER_FILES)){
     if(path.startsWith('assets/story/'))STORY.images[path.split('/').pop().split('.')[0]]=url(path)
    }
    for(const row of Object.values(window.TISHINA_VOICES||{}))row[1]=url(row[1].split('?')[0])
   }
   await Promise.all([ChapterFinish.load(),CH1_COACH.load(),buildChapterMountain.prepare()]);await CH1.init();note.hidden=true;return true
  })().catch(e=>{console.error('Тишина',e);job=null;note.hidden=false;note.textContent='Не удалось открыть карту. Нажми, чтобы закрыть';note.onclick=()=>note.hidden=true;return false});
  return job
 }
 async function enterRoom(m,el){
  const turn=++serial;
  if(!await goMap(3,NET.room)||!NET.on||turn!==serial||NET.cfg.map!==3)return;
  CH1.activate();startNet(m,el)
 }
 async function begin(){
  if(pending||NET.on&&!NET.host||G.state!=='menu')return;
  if(NET.on&&NET.peers.size!==1){note.hidden=false;note.textContent=NET.peers.size?'Для кампании оставь в комнате одного напарника':'Кампания вдвоём начнётся, когда войдёт напарник';setTimeout(()=>note.hidden=true,3200);return}
  pending=true;const room=NET.on?NET.room:null;
  try{
   audioInit();if(!await goMap(3,room)||G.state!=='menu'||room!==(NET.on?NET.room:null))return;
   if(NET.on){if(!NET.host||NET.peers.size>1)return;const cfg={...NET.cfg,mode:'story',map:3,bots:0,ff:0},teams={};
    for(const id of[NET.id,...NET.list().map(p=>p.id)])teams[id]=1;
    NET.ctl({t:'cfg',cfg});NET.ctl({t:'start',m:{cfg,seed:1,teams}});return}
   CH1.activate();newMatch({mode:'story',bots:0,seed:1,team:1});start(1)
  }finally{pending=false}
 }
 return{load,start:enterRoom,begin,get walking(){return walk},get map(){return window.CH1?.active?3:MAPID}}
})();
