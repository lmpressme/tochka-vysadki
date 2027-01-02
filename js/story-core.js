/* ===== СЮЖЕТ: ЯДРО =====
   Чистая логика без экрана и без сети: сцены, реплики, улики, голосования, сохранение.
   Считает только хозяин (или одиночный игрок). Всё состояние лежит в S, его целиком получает гость,
   поэтому опоздавший или вернувшийся игрок сразу видит то же, что и все. */
const STORYCORE=(()=>{
 const VERSION=1,cl=(x,a,b)=>x<a?a:x>b?b:x;
 const readTime=s=>cl(1.1+s.length*.058,1.6,7);
 // Сколько держится шаг без озвучки. null: ждём игроков.
 // hold — прослушивание: держится ровно dur секунд или пока его не прервали (off).
 const base=b=>b.vote?null:b.hold?b.hold.dur:b.rec?b.rec.dur:b.wait??(b.text?b.dur??readTime(b.text):0);
 // Озвучка: voice.dur(шаг) возвращает длину записи в секундах или 0. Реплика держится, пока её не договорят.
 // Поездка в машине идёт по своим секундам, поэтому там реплики растягиваются, только если дорога это умеет (voice.cab).
 const voice={dur:()=>0,cab:false};
 const lasts=b=>{const d=base(b);if(!b.text)return d;const v=voice.dur(b);return!v?d:b.cab?voice.cab?Math.max(d,v+.25):d:Math.max(1.2,v+.35)};
 // Во сколько раз дорога должна идти медленнее обычного на этом шаге.
 const pace=b=>{const a=b&&base(b),l=b&&lasts(b);return a&&l?a/l:1};

 function create(chapter,{save=()=>{},from=null,rnd=Math.random,players=()=>['me']}={}){
  const scenes=Object.fromEntries(chapter.scenes.map(s=>[s.id,s]));
  const fresh=()=>({v:VERSION,ch:chapter.id,rev:0,scene:null,f:{},done:{},run:null,t:0,q:[],votes:null,lock:false,show:null,end:null,hist:[],mate:null,
   cut:0,skip:null,jump:0,signals:[],signalNo:0,mutedThrough:0});
  let S=fresh(),synced=false,resumed=null,batching=false;
  const scene=()=>scenes[S.scene],beat=()=>S.run&&scene()?.scripts[S.run.k]?.[S.run.i]||null;
  const passes=b=>!b.when||!!b.when(S.f);
  const touch=()=>{S.rev++};
  // at: на какой реплике остановились, q: что ещё ждёт очереди, mate: чем занят напарник без живого игрока.
  const snapshot=()=>({v:VERSION,ch:chapter.id,scene:S.scene,f:{...S.f},done:{...S.done},hist:S.hist.slice(),end:S.end,
   at:S.run?{k:S.run.k,i:S.run.i,n:scene().scripts[S.run.k].length}:null,q:S.q.slice(),mate:S.mate&&{...S.mate}});
  const keep=()=>{if(!batching)save(snapshot())};
  // cut отличает даже два запуска одного разговора. Старое нажатие не может принять следующий.
  function boundary(){S.cut++;S.skip=null}
  function canSkip(){
   const b=beat();
   if(!b||b.vote||b.hold||S.end)return false;
   return !!(b.text||b.rec||b.wait>=1||scene().cut||scene().scripts[S.run.k].some(x=>x.text))
  }
  // Короткий журнал нужен обоим экранам. За один кадр может закончиться целый
  // разговор и смениться место, а сигналы дверей, охраны и предметов всё равно нужны.
  function signal(name,fast){
   S.signalNo++;S.signals.push(name);if(S.signals.length>24)S.signals.shift();
   if(fast)S.mutedThrough=S.signalNo
  }
  function enter(id){
   if(!scenes[id])throw Error('Нет сцены '+id);
   if(!scenes[id].cut||scenes[id].cut!==scene()?.cut)boundary();
   // Подобранный посреди разговора общий предмет (carry) не теряется, если сцена сменилась.
   const carry=S.q.filter(k=>scenes[id].props?.some(p=>p.carry&&p.script===k&&(!p.when||p.when(S.f))));
   S.scene=id;S.run=null;S.q=[];S.votes=null;S.t=0;S.show=null;S.lock=!!scenes[id].lock;
   // До первой записи и первого снимка для гостя, в том числе при загрузке
   // посреди разговора, когда начальный сценарий этого места уже сыгран.
   scenes[id].prepare?.(S.f,S.hist,rnd);
   const k=scenes[id].enter;if(k&&!S.done[id+'.'+k])S.q.push(k);
   S.q.push(...carry);
   touch();keep()
  }
  function next(){
   const {k,i}=S.run;S.t=0;S.votes=null;
   if(i+1<scene().scripts[k].length)S.run={k,i:i+1};
   else{S.done[S.scene+'.'+k]=1;S.run=null;boundary();keep()}
   touch()
  }
  // Мгновенные шаги выполняются подряд, остальные ждут своего времени.
  function settle(fastCut=-1){
   for(let n=0;n<400;n++){
    if(S.end)return;
    if(!S.run){if(!S.q.length)return;S.run={k:S.q.shift(),i:0};S.t=0;touch();continue}
    const b=beat();
    if(!b||!passes(b)){next();continue}
    if(!S.run.in){
     S.run.in=1;touch();
     if(b.set){Object.assign(S.f,typeof b.set==='function'?b.set(S.f):b.set);keep()}
     if(b.lock!==undefined)S.lock=b.lock;
     if(b.cue)signal(b.cue,fastCut===S.cut);
     if(b.vote||b.hold)boundary();
     if(b.vote)S.votes={id:b.vote.id,by:{}};
     if(b.text||b.vote||b.rec||b.hold||b.wait)keep();
     if(b.goto){const id=typeof b.goto==='function'?b.goto(S.f,S.hist,rnd):b.goto;S.done[S.scene+'.'+S.run.k]=1;enter(id);continue}
     if(b.end){const o=typeof b.end==='function'?b.end(S.f,S.hist,rnd):b.end;S.done[S.scene+'.'+S.run.k]=1;S.end=o;S.run=null;S.lock=false;boundary();touch();keep();return}
    }
    if(b.hold?.off?.(S.f)){next();continue}
    // При пропуске ускоряем только время. Условия, сценарные действия и переходы те же.
    if(fastCut===S.cut){
     if(b.rec)for(const c of b.rec.cues)if(c.cue&&c.t>S.t)signal(c.cue,true)
    }else{
     const d=lasts(b);if(d===null||S.t<d)return
    }
    next()
   }
   throw Error('Сюжет зациклился в сцене '+S.scene)
  }
  function poll(){
   const b=beat();if(!b?.vote||!S.votes)return;
   const ids=players(),v=ids.map(p=>S.votes.by[p]);
   // Ушедший игрок не держит голосование. Пока мнения разные, машина стоит.
   if(!ids.length||v.some(x=>!x)||new Set(v).size>1)return;
   S.f[b.vote.id]=v[0];keep();next()
  }
  const prop=id=>scene()?.props?.find(p=>p.id===id);
  // Предмету могут быть нужны руки определённого игрока (can). Дело руками (set) засчитывается сразу, даже посреди разговора.
  const who=(by,as)=>({...(chapter.whoIs?.(by,as)||{role:null,mate:false}),alone:players().length<2});
  const open=(p,by,as)=>!!p&&(!p.when||p.when(S.f))&&(!p.can||by===undefined||p.can(S.f,who(by,as)))&&
   (!p.script||!(p.once!==false&&S.done[S.scene+'.'+p.script])&&!S.q.includes(p.script)&&S.run?.k!==p.script);
  return{
   get S(){return S},get resumed(){return resumed},beat,prop,open,snapshot,canSkip,
   // Напарника ведёт только компьютер хозяина, поэтому это не поступок игрока и по сети его не просят.
   setMate(m){S.mate=m;touch();keep()},
   start(save){
    S=fresh();synced=false;resumed=null;
    // Глава выросла: сохранение, которое кончалось на границе готовой части, продолжается со следующей сцены.
    const on=save?.end&&scenes[save.end.to]&&(!chapter.ready||chapter.ready(save.end.to));
    if(save&&save.v===VERSION&&save.ch===chapter.id&&scenes[save.scene]&&(!save.end||on)){
     S.f={...save.f};S.done={...save.done};S.hist=(save.hist||[]).slice();S.mate=save.mate?{...save.mate}:null;
     if(on){Object.assign(S.f,chapter.onward?.(save.end));enter(save.end.to)}
     else{
      const a=save.at,L=scenes[save.scene].scripts,q=(save.q||[]).filter(k=>L[k]);enter(save.scene);
      // Разговор продолжается с той же реплики. Если сцену с тех пор переписали, он начнётся сначала.
      if(a&&L[a.k]?.length===a.n&&a.i<a.n){S.q=S.q.filter(k=>k!==a.k);S.run={k:a.k,i:a.i};resumed=a.i?{k:a.k,i:a.i}:null}
      for(const k of q)if(!S.q.includes(k)&&S.run?.k!==k)S.q.push(k);
      touch();keep()}
    }else{S.hist=(save?.hist||[]).slice();enter(chapter.first)}
    settle()
   },
   // Первое состояние хозяина берём всегда: у гостя из своего сохранения мог случайно совпасть номер.
   load(s){if(s&&s.ch===chapter.id&&(!synced||s.scene!==S.scene||s.rev!==S.rev||s.run?.k!==S.run?.k)){synced=true;S=s;return true}if(s)S.t=s.t;return false},
   step(dt){if(S.end)return;S.t+=dt;poll();settle()},
   // Поступок игрока by. Возвращает true, если он что-то изменил.
   act(by,a){
    if(!a||S.end)return false;
    if(a.a==='use'){const p=prop(a.id);if(!p||!p.script&&!p.set||!open(p,by,a.as)||p.quiet&&(S.run||S.q.length))return false;
     if(p.set)Object.assign(S.f,p.set(S.f,who(by,a.as)));if(p.script)S.q.push(p.script);touch();if(p.set)keep();settle();return true}
    if(a.a==='skip'){
     const ids=players();
     if(!canSkip()||!ids.includes(by)||(a.cut!==undefined&&a.cut!==S.cut)||S.skip?.by[by])return false;
     (S.skip??={by:{}}).by[by]=true;touch();
     if(ids.every(id=>S.skip.by[id])){
      S.jump=S.rev;S.mutedThrough=S.signalNo;batching=true;
      try{settle(S.cut)}finally{batching=false}
      keep()
     }
     return true
    }
    if(a.a==='vote'){const b=beat();if(!b?.vote||!b.vote.options.some(o=>o.id===a.id))return false;S.votes.by[by]=a.id;touch();poll();settle();return true}
    if(a.a==='flag'){if(!chapter.playerFlags?.includes(a.id)||S.f[a.id])return false;S.f[a.id]=1;touch();keep();return true}
    if(a.a==='show'){S.show={by,id:String(a.id),n:(S.show?.n||0)+1};touch();return true}
    return false
   }
  }
 }
 // Двенадцать исходов из сценария: решётка, поворот, Муса и запись.
 function outcome(f){
  const end=(f.gate?'C':f.turn==='west'?'W':'E')+(f.musa?1:0),tape=f.rec?'TAPE':'MUTE';
  return{end,tape,coda:end==='C1'&&tape==='TAPE'}
 }
 // Первый, второй и третий заезд идут по порядку, дальше случайно и без повтора подряд.
 const STARTS=['S04','FREQ','BUS'];
 function opening(hist,rnd=Math.random){
  if(hist.length<3)return STARTS[hist.length];
  const L=STARTS.filter(x=>x!==hist[hist.length-1]);return L[Math.min(L.length-1,rnd()*L.length|0)]
 }
 // Условный стук: два удара, пауза, третий.
 function knock(T){
  if(T.length<3)return false;
  const[a,b,c]=T.slice(-3),x=b-a,y=c-b;return x>.08&&x<.85&&y>.85&&y<3.2&&y>x*1.5
 }
 return{create,outcome,opening,knock,lasts,base,pace,voice,readTime,STARTS}
})();
if(typeof module==='object')module.exports=STORYCORE;
