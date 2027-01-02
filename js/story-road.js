/* ===== «ТИШИНА»: АРХИВ, ДОРОГА И РЕШЁТКА =====
   REC «Входящий в 03:36», ROAD «Синий ключ», GATE «Медпункт, второй этаж» до входа в S08. Реплики дословно из сценария.
   Подключать после story-hotel.js и story-mate.js, до story-voice.js.

   ROAD — одна общая сцена на троих: гостиница, дорога и решётка открыты сразу, поэтому один игрок может слушать
   запись у стойки, пока второй крутит ключ. Дело руками засчитывается сразу (поле set у предмета), а разговор
   встаёт в очередь, его слышат оба. Сцена GATE поэтому не отдельная: это разговор ROAD.gate.

   Флаги финала: rec записан в момент, когда носитель в руках, gate — когда колесо отошло. */
(()=>{
 const node=typeof module==='object',ch=node?require('./story-ch1.js').TISHINA1:TISHINA1,next=node?require('./story-ch1.js').TISHINA_NEXT:TISHINA_NEXT;
 const HOTEL=node?require('./story-hotel.js'):TISHINA_HOTEL,MATE=node?require('./story-mate.js'):TISHINA_MATE;
 const A_='Аслан',M_='Максим',Z_='Зара',V_='Вера',other=r=>r===A_?M_:A_;
 // Сцены, где можно работать у решётки. Стоянка добавляет сюда себя.
 const GATES=['ROAD'];
 const sc=id=>ch.scenes.find(s=>s.id===id),desk=sc('S07.desk');
 const mapped=f=>!!(f.photo||f.map);                                  // видели фотографию или схему с галереей
 const unheard=f=>!!(f.rec&&!f.recHeard||f.gate&&!f.gateHeard);       // уже сделано, но разговор ещё в очереди
 next.S08='Чужие вещи';
 (ch.playerFlags||(ch.playerFlags=[])).push('gateA','gateM');

 // Кто просит. Напарника без живого игрока ведёт хозяин, он подписывает его поступок словом mate.
 ch.whoIs=(by,as)=>{const mate=as==='mate'&&(node||!NET.on||by===NET.id&&!NET.list().length),r=node?(String(by)==='1'?A_:M_):NET.on&&by!==NET.hid?M_:A_;return{role:mate?other(r):r,mate}};

 /* ---------- ВЫХОД ИЗ ГОСТИНИЦЫ ---------- */
 const take=(f,w)=>({rec:1,recBy:w.role});
 desk.props.find(p=>p.id==='rec').set=take;
 {const L=sc('S07.out').scripts.main,i=L.findIndex(b=>b.end);
  L.splice(i,1,{...L[i],when:()=>!api.ready()},{goto:f=>f.hotelExit==='road'&&!f.rec?'ROAD':'REC'})}
 const was=ch.ready;ch.ready=id=>was(id)&&(!/^(REC|ROAD)/.test(id)||api.ready());

 /* ---------- ВХОДЯЩИЙ В 03:36 ---------- */
 const GR='Грачёв, запись',VR='Вера, запись',MU='Муса, запись';
 const recording=()=>[
  {cue:'recScreen'},{wait:1.4},{cue:'recPhone'},
  {who:GR,text:'Вер, четырнадцатый закрывай. Шесть человек у школы.'},
  {who:VR,text:'Юр, у меня там никого из приёмки. Ты сам пересчитал?'},
  {who:GR,text:'По головам. Отдавай машину больнице.'},
  {cue:'recHangup'},{wait:1.6},{cue:'recDoorMic'},{wait:1.8},
  {who:GR,text:'Муса, ещё один дом. Потом сгоняешь за своими.'},
  {who:MU,text:'Ты мне вчера сказал, что вещи люди сами до школы просили довезти.'},
  {who:GR,text:'Ну?'},
  {who:MU,text:'Я матери сейчас звонил. Зачем ты у неё телевизор забрал?'},
  {cue:'recStruggle'},{wait:2.6},{cue:'recBell'},{wait:1.4},
  {who:M_,text:'Слышала?'},
  {who:V_,text:'Да. Сохрани до конца. И мою часть тоже.'},
  {cue:'recMark'},{wait:1.2},{cue:'recPocketAslan',when:f=>f.recBy===A_},{cue:'recPocketMaxim',when:f=>f.recBy!==A_},
  {set:{recHeard:1}}];
 const clone=(s,id,extra={})=>{const p=desk.props.find(x=>x.id===id);s.scripts[p.script]=desk.scripts[p.script].map(b=>({...b}));(s.props||(s.props=[])).push({...p,...extra});return s};
 // Ключ от проходной лежит у гостиницы, пока его не подняли. Синяя связка на руке, её обратную сторону можно прочитать и по дороге.
 const keep=s=>clone(clone(s,'gateKey'),'tag',{when:f=>!mapped(f)});
 ch.scenes.push(
 // Решили забрать архив: кто-то из двоих подходит к стойке и достаёт носитель.
 keep({id:'REC',title:'Входящий в 03:36',sub:'Стойка дежурной',stage:'hotel',enter:'main',scripts:{
  main:[
   {goto:'ROAD',when:f=>f.hotelExit==='split'&&!f.rec},
   {goto:'REC.play',when:f=>!!f.rec},
   {cue:'recWaits'},{wait:.3}],
  rec:[{goto:'REC.play'}],
  // Второй мог взять носитель в ту же секунду: тогда сначала слушаем запись.
  exit:[{goto:f=>f.rec?'REC.play':'ROAD'}]},
  props:[
   {id:'rec',act:'Достать носитель',sub:'Архив звонков',script:'rec',when:f=>!f.rec,set:take},
   {id:'exit',act:'Уйти без записи',sub:'Выход из гостиницы',script:'exit',once:false,when:f=>!f.rec}]}),
 keep({id:'REC.play',title:'Входящий в 03:36',sub:'Две дорожки',stage:'hotel',enter:'main',scripts:{main:[...recording(),{goto:'ROAD'}]}}),

 /* ---------- СИНИЙ КЛЮЧ. Дорога, решётка и стойка открыты одновременно ---------- */
 clone(clone(keep({id:'ROAD',title:'Синий ключ',sub:'Между гостиницей и станцией',stage:'road',enter:'main',scripts:{
  main:[
   {cue:'rainStops'},{wait:1},{cue:'redBall'},{wait:2.6},
   {who:M_,text:'Сколько до станции?'},
   {who:A_,text:'Через рынок — минута. Если к переходу, надо обратно за школу.'},
   {who:M_,text:'Вера, у вас там кто-нибудь вниз пройти может?'},
   {who:V_,text:'У нас с той стороны дороги уже нет. У верхней диспетчерской стоит рыжая вахтовка. Места на двенадцать человек, сзади есть крепления под носилки. На ней и выезжайте.'},
   {cue:'twoAddresses'},{wait:1.2},
   // Про чайник написано только на обороте. Кто видел одну лицевую сторону, слышит разговор про крытый переход.
   {who:M_,text:'Тот самый коридор, где чайник пропал?',when:f=>f.photoBack},
   {who:A_,text:'Он. И если ты всё ещё думаешь о завтраке, я пойму.',when:f=>f.photoBack},
   {who:M_,text:'На табличке эта синяя полоска — мост?',when:f=>!f.photoBack},
   {who:A_,text:'Крытый переход. Я думал, его давно разобрали.',when:f=>!f.photoBack},
   {set:{road:1}},{cue:'roadFree'}],
  rec:[...recording(),{goto:'ROAD.out',when:f=>f.roadGo==='go'&&!unheard(f)}],
  // Если решётку открыли, пока все слушали запись, «ключ застрял» уже не показываем.
  stuck:[{cue:'gateStuck',when:f=>!f.gate},{wait:1.4,when:f=>!f.gate}],
  /* ---------- МЕДПУНКТ, ВТОРОЙ ЭТАЖ ----------
     gateA и gateM: кто из двоих стоял на посту. Второй слышит всё по рации. */
  gate:[
   {cue:'gateWheel'},{wait:1.2},
   {who:A_,text:'Макс, а чайник-то здесь.',when:f=>f.photoBack&&f.gateA},
   {who:M_,text:'Не трогай. У него дело до сих пор открыто.',when:f=>f.photoBack&&f.gateA},
   {cue:'cartHandle',when:f=>!f.photoBack&&f.gateA},
   {who:A_,text:'Точно она. У неё колесо всё так же бьёт.',when:f=>!f.photoBack&&f.gateA},
   {cue:'gateUp'},{wait:2.4},{cue:'zaraPalm'},{wait:2},
   {who:Z_,text:'Идти?'},
   {who:A_,text:'Погоди. Сначала Илью предупредим, чтоб дверь с той стороны открыл. Я скажу, когда.'},
   {who:Z_,text:'Ладно. А то я тут тебе уже чуть не крикнула, чтобы шапку надел.'},
   {cue:'hatAnswer',when:f=>f.gateA},{cue:'hatRelay',when:f=>!f.gateA},{wait:1.4},
   {who:M_,text:'Зара Исаевна, я ему с октября говорю.'},
   {cue:'gateFixed'},{set:{gateHeard:1}},
   {goto:'ROAD.out',when:f=>f.roadGo==='go'&&!unheard(f)}],
  // Какой вопрос задать, решаем один раз: пока голосуют, решётка может открыться.
  exit:[
   {set:f=>({roadGo:0,roadAsk:f.gate?'open':f.sent?'sent':'shut'})},
   {vote:{id:'roadGo',ask:'Напарник ещё у решётки',options:[{id:'stay',text:'Подождать его'},{id:'go',text:'Позвать обратно и идти на станцию'}]},when:f=>f.roadAsk==='sent'},
   {vote:{id:'roadGo',ask:'Решётка над двором закрыта',options:[{id:'stay',text:'Свернуть к школе'},{id:'go',text:'Идти на станцию'}]},when:f=>f.roadAsk==='shut'},
   {vote:{id:'roadGo',ask:'Впереди станция',options:[{id:'go',text:'Идти на станцию'},{id:'stay',text:'Остаться'}]},when:f=>f.roadAsk==='open'},
   {set:{sent:0},when:f=>f.roadGo==='go'},
   {goto:'ROAD.out',when:f=>f.roadGo==='go'&&!unheard(f)}]},
  props:[
   {id:'rec',act:'Достать носитель',sub:'Архив звонков',script:'rec',when:f=>!!f.archive&&!f.rec,set:take},
   // Ключ один. Пока с ним ушёл напарник, игрок решётку не откроет.
   {id:'gateKeyIn',act:'Вставить синий ключ',sub:'Решётка над двором',script:'stuck',when:f=>!!f.road&&!!f.blueKey&&!f.gateTry,can:(f,w)=>!f.sent||w.mate,set:(f,w)=>({gateTry:1,...at(w)})},
   {id:'gateHold',act:'Удерживать ключ',sub:'Второй оттянет колесо',when:f=>!!f.gateTry&&!f.gate&&!f.gateHeld,can:(f,w)=>!f.sent||w.mate,set:(f,w)=>({gateHeld:'hand',gateBy:w.role,...at(w)})},
   {id:'gateClamp',act:'Зафиксировать ключ скобой',sub:'Решётка над двором',when:f=>!!f.gateTry&&!f.gate&&f.gateHeld!=='clamp',can:(f,w)=>(!f.sent||w.mate)&&(!f.gateHeld||f.gateBy===w.role),set:(f,w)=>({gateHeld:'clamp',gateBy:w.role,...at(w)})},
   {id:'gateHook',act:'Оттянуть колесо крюком',sub:'Сервисная щель',script:'gate',when:f=>!!f.gateHeld&&!f.gate,can:(f,w)=>(!f.sent||w.mate)&&(f.gateHeld==='clamp'||f.gateBy!==w.role),set:(f,w)=>({gate:1,sent:0,...at(w)})},
   {id:'gateRelease',hidden:true,when:f=>f.gateHeld==='hand'&&!f.gate,can:(f,w)=>f.gateBy===w.role,set:()=>({gateHeld:0,gateBy:null})},
   {id:'sendMate',hidden:true,when:f=>!!f.road&&mapped(f)&&!f.gate&&!f.sent,set:()=>({sent:1,sentOnce:1})},
   {id:'mateBack',hidden:true,when:f=>!!f.sent,set:()=>({sent:0})},
   {id:'exit',act:'Идти на станцию',sub:'Верхняя диспетчерская',script:'exit',once:false,when:f=>!!f.road}]}),
  'gap',{when:f=>!f.recorderGap}),'under',{when:f=>!!f.recorderGap&&!f.archive}),
 {id:'ROAD.out',title:'Синий ключ',sub:'К станции',stage:'road',enter:'main',scripts:{main:[
  {set:{roadGo:0}},{cue:'roadOut'},{wait:.6},
  {end:f=>({to:'S08',from:'ROAD',gate:!!f.gate,rec:!!f.rec,side:!!f.gateKey})}]}}
 );
 function at(w){return w.role===A_?{gateA:1}:{gateM:1}}
 // Разговоры в пути звучат и здесь. Основной разговор они не перебивают.
 for(const k of HOTEL.TALKS)for(const id of['REC','ROAD'])clone(sc(id),k);

 /* ---------- НАПАРНИК ----------
    К решётке идёт только по просьбе игрока или если в гостинице выбрали «Разделиться».
    Рядом с игроком помогает, когда ключ уже повернули: один держит, другой тянет. Запись не берёт никогда. */
 const think=(s,w,R)=>{const f=s.f,role=w.role||M_;if(s.scene!=='ROAD'||f.gate)return null;
  if(f.sent)return R('use',{zone:'gate',prop:!f.gateTry?'gateKeyIn':f.gateHeld==='clamp'||f.gateHeld==='hand'&&f.gateBy!==role?'gateHook':'gateClamp'});
  // Игрок повернул ключ и ушёл: напарник идёт с ним, а не обратно к решётке.
  if(!f.gateTry||w.dist>MATE.FAR||w.zone&&w.zone!=='gate'||s.mate?.order==='wait')return null;
  if(!f.gateHeld)return R('use',{zone:'gate',prop:'gateHold'});
  return f.gateHeld!=='hand'?null:f.gateBy===role?R('hold',{zone:'gate',prop:'gateHold'}):R('use',{zone:'gate',prop:'gateHook'})};

 /* ---------- МЕСТА ---------- */
 const SCENES=['REC','REC.play','ROAD','ROAD.out'],inRoad=id=>SCENES.includes(id);
 const ZONES={yard:()=>true,desk:()=>true,exit:()=>true,gate:f=>!!f.road,station:f=>!!f.road};
 const ORDER={REC:'desk','REC.play':'desk',ROAD:'yard','ROAD.out':'station'};
 const list=z=>api.points[z]||HOTEL.points[z];
 const checkPoints=()=>{const bad=[];for(const z of['yard','gate','station']){const L=api.points[z];if(!L||L.length<2)bad.push(z+': нужны две точки');else if(Math.hypot(L[0][0]-L[1][0],L[0][1]-L[1][1])<.8)bad.push(z+': точки ближе 0,8 м')}return bad};
 const zoneAt=(s,x,y,z,floor)=>{let best=null,bd=7;for(const k in ZONES)if(ZONES[k](s.f))for(const[a,b]of list(k)||[]){const d=Math.hypot(x-a,z-b)+Math.abs(y-floor(a,b))*2;if(d<bd){bd=d;best=k}}return best};
 const zoneFor=(s,saved)=>{const z=saved?.zone;return saved?.run===HOTEL.passage(s)&&ZONES[z]?.(s.f)?z:ORDER[s.scene]};
 const pointsFor=(s,saved)=>list(zoneFor(s,saved))||null;
 const api={SCENES,ZONES:Object.keys(ZONES),points:{},checkPoints,ready:()=>node||!checkPoints().length,zoneAt,zoneFor,pointsFor,inHotel:inRoad,think,mapped,unheard,GATES,list};
 MATE.extend({think,zones:api,
  orders:{gate:{text:'Иди к решётке',use:'sendMate',when:s=>GATES.includes(s.scene)&&!!s.f.road&&mapped(s.f)&&!s.f.gate&&!s.f.sent},gateBack:{text:'Возвращайся',use:'mateBack',when:s=>GATES.includes(s.scene)&&!!s.f.sent}},
  react:{recMark:{[M_]:'markBox'},recPocketAslan:{[A_]:'pocketRecord'},recPocketMaxim:{[M_]:'pocketRecord'},cartHandle:{[A_]:'weighHandle'},hatAnswer:{[A_]:'hatAnswer'},hatRelay:{[M_]:'hatRelay'}}});
 if(node){module.exports=api;return}
 window.TISHINA_ROAD=api;

 const saved=()=>{if(STORY.preview)return null;try{return JSON.parse(localStorage.getItem(STORY.placeKey))}catch{return null}};
 // Переход между нашими сценами никого не переставляет: один у стойки, другой на дороге, оба остаются где были.
 // Место даём только после загрузки, входа в комнату и гибели.
 let met=null,here=null;
 const back=s=>{const first=NET.on&&!NET.host&&met!==STORY.core;met=STORY.core;return first&&s.mate?.zone?{run:HOTEL.passage(s),zone:s.mate.zone}:saved()};
 for(const id of SCENES)STORY.place[id]={props:{},get spawn(){const s=STORY.core?.S;if(!s)return null;
  if(P.mode==='walk'&&here?.core===STORY.core&&/^(S07|REC|ROAD)/.test(here.scene))return null;
  return pointsFor(s,back(s))}};
 STORY.on('scene',id=>{here={core:STORY.core,scene:id}});
 const at0=()=>{const p=STORY.place.ROAD.props;return p.gateHold||p.gateKeyIn||null},far=(x,z)=>{const a=at0();return a?Math.hypot(x-a[0],z-a[1]):99};
 setInterval(()=>{const s=STORY.core?.S;if(!s||MD!==MODES.story||G.state!=='play'||P.mode!=='walk'&&P.mode!=='dead'||!inRoad(s.scene)&&!GATES.includes(s.scene))return;
  const f=s.f,role=MATE.role()===A_?M_:A_,use=(id,as)=>STORY.send({a:'use',id,as}),key=r=>r===A_?'gateA':'gateM';
  if(inRoad(s.scene)&&P.mode==='walk'&&!STORY.preview){const z=zoneAt(s,P.p.x,P.p.y,P.p.z,HOTEL.floor);if(z){const v=JSON.stringify({run:HOTEL.passage(s),zone:z});try{if(localStorage.getItem(STORY.placeKey)!==v)localStorage.setItem(STORY.placeKey,v)}catch{}}}
  if(!GATES.includes(s.scene))return;
  const d=far(P.p.x,P.p.z),down=P.mode==='dead'||!!P.wound;
  // Держать ключ можно, только пока стоишь рядом.
  if(f.gateHeld==='hand'&&f.gateBy===role&&!f.gate&&(d>3.5||down))use('gateRelease');
  if(f.gateTry&&!f.gateHeard&&d<6&&!down&&!f[key(role)])STORY.send({a:'flag',id:key(role)});
  if(!NET.auth())return;
  if(!MATE.active){if(f.sent)use('mateBack');return}                    // вернулся живой друг: ключ снова общий
  const m=MATE.body?.at();if(m&&f.gateTry&&!f.gateHeard&&far(m[0],m[2])<6&&!f[key(other(role))])STORY.send({a:'flag',id:key(other(role))});
  if(s.scene==='ROAD'&&f.hotelExit==='split'&&!f.sentOnce)use('sendMate')                 // «Разделиться» в одиночку: напарник уходит к решётке сам
 },250);
})();
