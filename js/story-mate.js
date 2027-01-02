/* ===== «ТИШИНА»: НАПАРНИК БЕЗ ЖИВОГО ИГРОКА =====
   Работает в одиночной игре и когда друг вышел. Здесь только решения: куда идти, что делать, на кого смотреть,
   когда говорить. Тело, ходьбу и анимации показывает постановка.

   Правила из сценария: сам отвечает на свою часть разговора, помогает, подаёт голос, если потерял тебя.
   Не забирает запись и не выбирает дорогу. Поэтому он никогда не голосует и не трогает двери, ведущие дальше.

   Постановке:
     TISHINA_MATE.body={at:()=>[x,y,z],down:()=>false}     где стоит тело напарника
     TISHINA_MATE.on('place',p=>…)    напарник вступил в дело (игра загружена или друг вышел): поставить тело в p.zone
     TISHINA_MATE.on('intent',i=>…)   новое намерение: {do,zone,prop,look,via}
     TISHINA_MATE.on('react',r=>…)    короткая реакция: {role,pose}
     TISHINA_MATE.on('call',()=>…)    напарник потерял игрока из виду (слов в сценарии нет)
     TISHINA_MATE.orders() / .order(id)   о чём сейчас можно попросить */
(()=>{
 const node=typeof module==='object',HOTEL=node?require('./story-hotel.js'):TISHINA_HOTEL,A_='Аслан',M_='Максим';
 const FAR=14,LOST=28,IDLE=45;
 // Ближайшее общее дело. Дорогу и архив не подсказывает: это решение игрока.
 const NEXT={'S05.after':f=>'pantry','S05.pantry':f=>'handset',S06:f=>f.zara?'ledger':null,'S07.desk':f=>!f.recorderGap?'gap':null};
 const HOME={S05:'entry','S05.desk':'entry','S05.hide':'entry','S05.fight':'entry'};
 const ORDERS={
  wait:{text:'Подожди',when:s=>!HOME[s.scene]},
  follow:{text:'За мной',when:s=>!!s.mate?.order},
  gallery:{text:'Осмотри переход',when:s=>s.scene==='S04'&&!s.f.map&&!s.q.includes('stairs')&&s.run?.k!=='stairs'}};
 const EXT=[];
 // Следующие сцены добавляют свои просьбы, решения, реакции и места, не меняя этот файл.
 const extend=x=>{EXT.push(x);Object.assign(ORDERS,x.orders);Object.assign(REACT,x.react)};
 const orders=s=>s.end?[]:Object.keys(ORDERS).filter(k=>ORDERS[k].when(s)).map(id=>({id,text:ORDERS[id].text}));
 /* Решение зависит только от состояния истории и от того, что видно сейчас, поэтому после загрузки оно то же.
    w={role, dist, zone, mateZone, mateDown, playerDown, idle, beat, lock} */
 function think(s,w){
  const f=s.f,sc=s.scene,role=w.role||M_,b=w.beat,via=w.dist>FAR||w.zone&&w.mateZone&&w.zone!==w.mateZone?'radio':'near';
  const R=(what,x={})=>({do:what,zone:null,prop:null,look:null,via,...x});
  if(s.end)return R('idle');
  if(w.lock)return R('seat');
  if(w.mateDown)return R('down');
  if(w.playerDown)return R('help',{look:'player'});
  if(sc==='S05.fight')return R('fight',{zone:w.mateZone||'entry'});
  if(HOME[sc])return R('hide',{zone:'entry',look:'guards'});
  if(sc==='S05.pass')return R('hide',{zone:f.hotelUp?'upstairs':'entry',look:'guards'});
  // Просьба осмотреть галерею выполняется и тогда, когда игрок занят другим.
  if(s.mate?.order==='gallery'&&sc==='S04'&&!f.map)return R('use',{prop:'stairs'});
  for(const x of EXT){const i=x.think?.(s,w,R);if(i)return i}
  if(b?.vote)return R('wait',{look:'player'});
  if(s.mate?.order==='wait')return R('stay',{zone:s.mate.zone||null,look:b?.text?'player':null});
  // «Подними. Я провод подержу»: трубку берёт Максим, провод держит Аслан.
  if(sc==='S05.pantry'&&s.done['S05.pantry.main']&&w.dist<=FAR)return role===M_?R('use',{zone:'pantry',prop:'handset'}):R('hold',{zone:'pantry',prop:'handset'});
  if(w.dist>LOST)return R('rejoin',{zone:w.zone||null});
  if(b?.text)return w.dist>6?R('follow',{look:'player'}):R('talk',{look:b.who===role?'player':b.who===A_||b.who===M_?'player':'speaker'});
  if(w.dist>4)return R('follow');
  const next=w.idle>=IDLE&&!s.run&&NEXT[sc]?.(f);
  if(next&&!s.done[sc+'.'+next])return R('hint',{prop:next,look:'prop'});
  return R('idle',{look:w.idle<6?null:'around'})
 }
 // Реакции, описанные в сценарии. Ключ: сигнал сцены и кто из двоих напарник.
 const REACT={mug:{[M_]:'holdMug'},knockDemo:{[M_]:'tryKnock'},cover:{[A_]:'packCover'},photo:{[M_]:'pointGallery'},mapMark:{[A_]:'markMap',[M_]:'markMap'},
  radioDown:{[M_]:'lowerRadio'},dogToMaxim:{[M_]:'crumbs'},ladle:{[A_]:'holdWire'},handset:{[M_]:'takeHandset',[A_]:'holdWire'},maximLooks:{[M_]:'lookShoulders'},
  radioToSpeaker:{[M_]:'radioToSpeaker'},blueKey:{[A_]:'keyOnWrist'},archiveLamp:{[M_]:'noticeLamp'},guardsListen:{[A_]:'freeze',[M_]:'freeze'}};
 const react=(cue,role)=>REACT[cue]?.[role]||null;
 // Кто убежал и кто вернулся. Возвращает 'ahead' или 'meet' один раз в момент встречи.
 function tracker(){let t=0,max=0,ga=0,gm=0,a0=null,m0=null;
  return(dt,a,m,waited)=>{const d=Math.hypot(a[0]-m[0],a[1]-m[1]),go=(p,q)=>q?Math.hypot(p[0]-q[0],p[1]-q[1]):0;
   if(d>15){t+=dt;if(d>max){max=d;ga=gm=0}}
   if(t){ga+=go(a,a0);gm+=go(m,m0)}a0=a.slice();m0=m.slice();
   if(t&&d<4){const r=t>=25||waited&&t>=8?'meet':t>=3&&ga>gm*2?'ahead':null;t=max=ga=gm=0;return r}return null}}
 const api={think,orders,react,tracker,extend,FAR,LOST,IDLE};
 if(node){module.exports=api;return}
 const hooks={},fire=(k,x)=>{for(const f of hooks[k]||[])try{f(x)}catch(e){console.warn('напарник',k,e)}};
 const story=()=>MD===MODES.story&&G.state==='play'&&STORY.core&&STORY.core.S.scene?STORY.core:null;
 const myRole=()=>NET.on&&!NET.host?M_:A_,role=()=>myRole()===A_?M_:A_,alone=()=>!NET.on&&!STORY.duo;
 let was='',still=0,idle=0,at0=null,trk=tracker(),stage='',lost=false,boxes=0;
 const peer=()=>{const c=NET.list()[0]?.chapter;return c&&c[0]===STORY.core.S.scene?[c[1],c[2],c[3]]:null};
 const mateAt=()=>alone()?api.body?api.body.at():null:peer();
 const downMe=()=>P.mode==='dead'||!!P.wound;
 Object.defineProperties(api,{intent:{get:()=>was?JSON.parse(was):null},active:{get:()=>!!story()&&alone()}});
 Object.assign(api,{body:null,on:(k,f)=>{(hooks[k]||(hooks[k]=[])).push(f)},role,
  orders:()=>api.active?orders(STORY.core.S):[],
  order(id){const c=story();if(!c||!alone()||!orders(c.S).some(o=>o.id===id))return false;const use=ORDERS[id].use;c.setMate({...c.S.mate,on:1,order:use||id==='follow'?null:id});if(use)STORY.send({a:'use',id:use});return true},
  // Шкаф открыт. false: игрок занялся чем-то другим, счёт сначала. Разговор начинается на четвёртом подряд у Максима.
  cabinet(opened=true){if(!opened){boxes=0;return}if(myRole()===M_&&++boxes>=4){boxes=0;STORY.send({a:'use',id:'talkSocks'})}},
  // Максим задержался в пустом номере.
  room(){STORY.send({a:'use',id:'talkRoom'})},
  // Как слышно героя: рядом или по рации.
  channel(who){const m=STORY.core&&mateAt(),mine=who===myRole();if(!m||mine||who!==A_&&who!==M_)return'near';return Math.hypot(m[0]-P.p.x,m[2]-P.p.z)>FAR||Math.abs(m[1]-P.p.y)>2.4?'radio':'near'}});
 STORY.on('cue',c=>{if(story()&&alone()){const pose=react(c,role());if(pose)fire('react',{role:role(),pose})}});
 setInterval(()=>{const c=story();if(!c||CH1.held()){was='';return}
  const s=c.S,dt=.25,m=mateAt(),H=EXT.map(x=>x.zones).find(z=>z?.inHotel(s.scene))||TISHINA_HOTEL,inH=H.inHotel(s.scene);if(s.lock||s.end){if(alone())say(think(s,{lock:s.lock,role:role()}));return}
  if(downMe())STORY.send({a:'use',id:myRole()===A_?'woundA':'woundM'});
  if(!NET.auth())return;
  const zone=inH?H.zoneAt(s,P.p.x,P.p.y,P.p.z,TISHINA_HOTEL.floor):null,mz=m&&inH?H.zoneAt(s,m[0],m[1],m[2],TISHINA_HOTEL.floor):null,st=s.scene.split('.')[0].replace(/^S0[567]$/,'hotel');
  if(st!==stage){stage=st;trk=tracker()}
  if(m){const me=[P.p.x,P.p.z],he=[m[0],m[2]],r=trk(dt,myRole()===A_?me:he,myRole()===A_?he:me,s.mate?.order==='wait');if(r)STORY.send({a:'use',id:r==='meet'?'talkMeet':'talkAhead'})}
  if(!alone()){was='';if(mz&&(s.mate?.zone!==mz||s.mate.on))c.setMate({on:0,zone:mz,order:null});return}
  const keep=mz||(!m?zone:null)||s.mate?.zone||null,over=s.mate?.order==='gallery'&&(s.scene!=='S04'||s.f.map)?null:s.mate?.order||null;
  // просьба подождать запоминает место, где она прозвучала
  const z=s.mate?.order==='wait'?s.mate.zone||keep:keep;if(!s.mate?.on)fire('place',{zone:s.mate?.zone||z});if(!s.mate?.on||s.mate.zone!==z||(s.mate.order||null)!==over)c.setMate({on:1,zone:z,order:over});
  idle=at0&&Math.hypot(P.p.x-at0[0],P.p.z-at0[1])<.4&&!STORY.item&&!s.run?idle+dt:0;if(!idle)at0=[P.p.x,P.p.z];
  const dist=m?Math.hypot(m[0]-P.p.x,m[2]-P.p.z):0,i=think(s,{role:role(),dist,zone,mateZone:mz,mateDown:!!api.body?.down?.(),playerDown:downMe(),idle,beat:c.beat()});
  if(api.body?.down?.())STORY.send({a:'use',id:role()===A_?'woundA':'woundM'});
  const gone=dist>LOST&&s.mate?.order!=='wait';if(gone&&!lost)fire('call');lost=gone;
  say(i);still+=dt;
  // Делает сам, когда дошёл: даёт игроку пять секунд успеть первым.
  if(i.do==='use'&&(i.quick||!s.run)&&still>=(i.quick?1:5)){const a=STORY.place[s.scene]?.props?.[i.prop];if(!m||!a||Math.hypot(m[0]-a[0],m[2]-a[1])<2.6){still=0;STORY.send({a:'use',id:i.prop,as:'mate'})}}
 },250);
 function say(i){const k=JSON.stringify(i);if(k===was)return;if(!was||JSON.parse(was).do!==i.do||JSON.parse(was).prop!==i.prop)still=0;was=k;fire('intent',i)}
 window.TISHINA_MATE=api;
})();
