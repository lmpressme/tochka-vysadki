/* ===== «ТИШИНА»: СТАНЦИЯ И СТОЯНКА =====
   S08 «Чужие вещи», S09 «Первый на связи», S10 «Дайте мне десять секунд», S11 «Дорога в один конец» до входа в S12.
   Реплики дословно из сценария. Подключать после story-road.js, до story-voice.js.

   S11 — общая сцена, как ROAD: машина, селектор, решётка и стойка гостиницы открыты сразу. Возвращаться можно в любом
   порядке и по одному, сцены от этого не переключаются, поэтому ничего не выдаётся и не звучит второй раз.
   Таймера спуска нет: сцена ждёт, пока оба сядут и решат ехать. */
(()=>{
 const node=typeof module==='object',ch=node?require('./story-ch1.js').TISHINA1:TISHINA1,next=node?require('./story-ch1.js').TISHINA_NEXT:TISHINA_NEXT;
 const HOTEL=node?require('./story-hotel.js'):TISHINA_HOTEL,MATE=node?require('./story-mate.js'):TISHINA_MATE,ROAD=node?require('./story-road.js'):TISHINA_ROAD;
 const A_='Аслан',M_='Максим',Z_='Зара',V_='Вера',I_='Рудин',GR='Грачёв',other=r=>r===A_?M_:A_;
 const sc=id=>ch.scenes.find(s=>s.id===id),seat=r=>r===A_?'seatA':'seatM',boarded=f=>!!(f.seatA&&f.seatM);
 const pending=f=>!!(f.rec&&!f.recHeard||f.gate&&!(f.gateHeard&&f.gathered));      // сделано, но разговор ещё в очереди
 next.S12='Весовая';
 {const L=sc('ROAD.out').scripts.main,i=L.findIndex(b=>b.end);L.splice(i,1,{...L[i],when:()=>!api.ready()},{goto:'S08'})}
 const was=ch.ready;ch.ready=id=>was(id)&&(!/^S(08|09|10|11)/.test(id)||api.ready());

 /* ---------- ДЕСЯТЬ СЕКУНД ----------
    Одно прослушивание на пару, время считает хозяин. line: 'on' слушаем, 'cut' ушли раньше, 'heard' дослушали.
    Прервать может тот, кто сел к селектору (lineBy). Если он вышел из игры, решает оставшийся. */
 const HOLD={id:'line',dur:10,off:f=>f.line==='cut',marks:[
  {t:3,cue:'linePipes',text:'Гудят трубы'},
  {t:6,cue:'lineKnock',snd:'knock-soft',lamp:.35,needle:.45,text:'Короткий стук'},
  {t:7,cue:'lineKnock',snd:'knock-soft',lamp:.35,needle:.45,text:'Ещё один'},
  {t:10,cue:'lineKnockLoud',snd:'knock',lamp:.8,needle:1,text:'Громкий удар'}]};
 const heard=f=>f.line==='heard',cut=f=>f.line==='cut';
 const listening=()=>[
  {set:{line:'on'}},{cue:'lineOpen'},{hold:HOLD},
  {set:f=>cut(f)?{}:{line:'heard',lineHeard:1}},
  // Ушли раньше. Запись в журнале появляется один раз.
  {cue:'lineClosed',when:cut},{who:'Журнал',text:'Свободная линия',when:f=>cut(f)&&!f.lineLog},{set:{lineLog:1},when:cut},
  {wait:1.3,when:heard},{cue:'maximAnswers',when:heard},{wait:.9,when:heard},{cue:'lineReply',when:heard},{wait:.8,when:heard},
  {who:A_,text:'Муса.',when:heard},
  {who:M_,text:'Водитель с четырнадцатого?',when:heard},
  {who:A_,text:'Его стук. Мы со всех дворов прибегали, когда он так ложкой бил. Значит, хлеб готов.',when:heard},
  {cue:'plateWiped',when:heard},{who:'Табличка',text:'Весовая',when:heard},{cue:'redBooth',when:heard},{wait:1,when:heard},
  {who:M_,text:'Вера, ты в водителях его считала?',when:heard},
  {who:V_,text:'В путёвке только пассажиры.',when:heard},
  {who:A_,text:'На выезде остановимся у красной будки.',when:heard}];
 const sit=(f,w)=>({lineBy:w.role});
 const lineProps=()=>[
  {id:'line',act:'Послушать ещё раз',sub:'Свободная линия',script:'line',once:false,when:f=>!f.lineHeard&&f.line!=='on',can:(f,w)=>!w.mate,set:sit},
  {id:'lineOff',act:'Ответить Вере',sub:'Нажать клавишу',when:f=>f.line==='on',can:(f,w)=>!w.mate&&(w.alone||f.lineBy===w.role),set:()=>({line:'cut'})}];

 ch.scenes.push(
 /* ---------- ЧУЖИЕ ВЕЩИ ----------
    Разговор мирный: охрана не стреляет, пока не пришёл сигнал yardFree. */
 {id:'S08',title:'Чужие вещи',sub:'Верхняя площадка ГЭС',stage:'station',enter:'main',scripts:{
  main:[
   {set:f=>f.gateHeld==='hand'&&!f.gate?{gateHeld:0,gateBy:null,sent:0}:{sent:0}},
   {cue:'yardTruck'},{cue:'grachevKeys'},{cue:'guardPhone'},{wait:1.6},
   {who:GR,text:'За медиками? Правильно. Я машину прогрел. Забирайте двоих и сразу наверх, у школы вас встретят.'},
   {who:M_,text:'А шестерых куда?'},
   {cue:'grachevLooks'},{wait:1.4},
   {who:V_,text:'Юра, я сейчас тебя при них спрошу. Кто сидел в автобусе, когда ты его у школы пересчитывал?'},
   {goto:'S08.empty',when:f=>!f.rec},{cue:'tapeReady'}],
  tape:[{goto:'S08.tape'}]},
  props:[{id:'tapeTv',act:'Включить запись',sub:'Фраза про телевизор',script:'tape',when:f=>!!f.rec,can:(f,w)=>!w.mate}]},
 {id:'S08.tape',title:'Чужие вещи',sub:'Запись',stage:'station',enter:'main',scripts:{main:[
  {cue:'tapeTv'},{who:'Муса, запись',text:'Я матери сейчас звонил. Зачем ты у неё телевизор забрал?'},
  {cue:'guardOut'},{wait:1.6},{cue:'guardKeysDown'},{wait:1.4},{cue:'guardSurrenders'},{wait:1.2},
  {set:{guards:2,truckGone:1}},{cue:'grachevRuns'},{wait:1},{cue:'truckLeaves'},{wait:1.6},{goto:'S08.yard'}]}},
 {id:'S08.empty',title:'Чужие вещи',sub:'Записи нет',stage:'station',enter:'main',scripts:{main:[
  {who:GR,text:'Вы б лучше спросили, кто вам путёвку подписал.'},
  {set:{guards:3,truckGone:1}},{cue:'truckDoor'},{wait:.8},{cue:'boothDark'},{cue:'truckLeaves'},{wait:1.6},{goto:'S08.yard'}]}},
 // Кто первый выбрал, тот и решил за обоих, как в гостинице.
 {id:'S08.yard',title:'Чужие вещи',sub:'Охрана во дворе',stage:'station',enter:'main',scripts:{
  main:[{cue:'veraTruck'},{cue:'yardFree'},{wait:.3}],
  wait:[{set:{stationWay:'quiet'}},{goto:'S08.wait'}],
  side:[{set:{stationWay:'side'}},{goto:'S08.side'}],
  seen:[{set:{stationWay:'fight'}},{goto:'S08.fight'}]},
  props:[
   {id:'wait',act:'Переждать',sub:'Стена проходной',script:'wait',can:(f,w)=>!w.mate},
   {id:'side',act:'Открыть боковую проходную',sub:'Ключ от гостиницы',script:'side',when:f=>!!f.gateKey,can:(f,w)=>!w.mate},
   {id:'seen',script:'seen',hidden:true}]},
 {id:'S08.wait',title:'Чужие вещи',sub:'Охрана уходит',stage:'station',enter:'main',scripts:{main:[{cue:'yardCover'},{cue:'guardsFollowTruck'},{wait:4},{goto:'S08.after'}]}},
 {id:'S08.side',title:'Чужие вещи',sub:'Боковая проходная',stage:'station',enter:'main',scripts:{main:[{cue:'sideGate'},{wait:1.4},{cue:'coverEachOther'},{wait:3},{goto:'S08.after'}]}},
 // Бой ведёт игра. Когда двор пуст, постановка зовёт TISHINA_STATION.clear().
 {id:'S08.fight',title:'Чужие вещи',sub:'Охрана заметила',stage:'station',enter:'main',scripts:{
  main:[{cue:'yardFight'}],clear:[{cue:'yardClear'},{wait:1.5},{goto:'S08.after'}]},
  props:[{id:'clear',script:'clear',hidden:true}]},
 {id:'S08.after',title:'Чужие вещи',sub:'У диспетчерской',stage:'station',enter:'main',scripts:{
  main:[{cue:'coverPeeks',when:f=>f.cover},{wait:1.6,when:f=>f.cover},{who:A_,text:'Всё. Пошли за нашими.'},{set:{yardDone:1}}],
  enter:[{goto:'S09'}]},
  props:[{id:'enter',act:'Войти',sub:'Верхняя диспетчерская',script:'enter',when:f=>!!f.yardDone,can:(f,w)=>!w.mate}]},

 /* ---------- ПЕРВЫЙ НА СВЯЗИ ---------- */
 {id:'S09',title:'Первый на связи',sub:'Старая диспетчерская',stage:'dispatch',enter:'main',scripts:{
  main:[
   {cue:'lampMed'},{cue:'lampLaundry'},{cue:'lampThird'},{cue:'rudinJacket'},{wait:1},{cue:'phoneReminder'},{who:'Напоминание',text:'Саня, день рождения'},
   {who:M_,text:'Илья, слышишь? Это Второй.'},
   {who:I_,text:'Макс? Говори ближе, у меня тут полтрубки осталось.'},
   {who:M_,text:'Где вы?'},
   {who:I_,text:'Медпункт. Сашке ногу придавило дверью, вытащил. Пульс держит. Вынесу только на носилках.'},
   {who:A_,text:'Кто стрелял?'},
   {who:I_,text:'Охрана. Мы их у автобуса застали, они за нами до станции. Мы как вниз ушли, там лестница и сложилась. А кто у вас ещё на линии?'},
   {who:M_,text:'В прачечной шестеро.'},
   {who:I_,text:'Их я слышал. Там ещё кто-то всё время вклинивается, пока мы говорим.'},
   {cue:'rumble'},{wait:1.2},{cue:'glassRattle'},{cue:'penJump'},{wait:1.6},
   {who:V_,text:'Второй, вода перевалила через завал. Верхняя дорога у вас за спиной цела. Внизу один проезд. Повторно туда машину уже не пустят.'},
   {who:M_,text:'Илюх, Сане скажи, я помню, какое сегодня число.'},
   {who:I_,text:'А он мне говорит, что ты забыл.'},
   {cue:'chairMoved'},{wait:1},{set:{dispatch:1}}],
  line:[{goto:'S10'}]},
  props:[{id:'line',act:'Сесть к селектору',sub:'«Слушать при отпущенной клавише»',script:'line',when:f=>!!f.dispatch,can:(f,w)=>!w.mate,set:sit}]},

 /* ---------- ДАЙТЕ МНЕ ДЕСЯТЬ СЕКУНД ---------- */
 {id:'S10',title:'Дайте мне десять секунд',sub:'Диспетчерская',stage:'dispatch',enter:'main',scripts:{
  main:[
   {who:M_,text:'Вера, подожди. У Ильи там в начале… Включи-ка ещё раз.'},
   {who:'Рудин, запись',text:'Вер, дай мне десять секунд тишины. Я тут не один.'},
   {cue:'keyReleased'},{cue:'mugHand'},...listening()],
  line:listening(),
  exit:[{goto:'S11'}]},
  props:[...lineProps(),{id:'exit',act:'Выйти на стоянку',sub:'Рыжая вахтовка',script:'exit',when:f=>!!f.line&&f.line!=='on',can:(f,w)=>!w.mate}]});

 /* ---------- ДОРОГА В ОДИН КОНЕЦ ---------- */
 const road=sc('ROAD'),stay=L=>L.filter(b=>!b.goto).map(b=>({...b}));
 // Все собираются у медпункта. Один раз: сразу, если решётка уже открыта, или после разговора с Зарой у решётки.
 const gather=w=>[
  {cue:'zaraCalled',when:w},{wait:1.6,when:w},{cue:'sixCross',when:w},{wait:3,when:w},{cue:'bagBack',when:w},{wait:2,when:w},
  {who:Z_,text:'Илья! Открой нам! Ну куда ты тянешь, на себя!',when:w},
  {who:I_,text:'Второй, вижу всех. Они уже здесь. Заходите слева, к медпункту.',when:w},
  {cue:'allAtMed',when:w},{set:{gathered:1},when:w}];
 const KEEP=['rec','gap','under','tag','gateKeyIn','gateHold','gateClamp','gateHook','gateRelease','sendMate','mateBack'];
 const go={goto:'S11.out',when:f=>f.descend==='go'&&boarded(f)&&!pending(f)};
 const s11={id:'S11',title:'Дорога в один конец',sub:'Стоянка ГЭС',stage:'parking',enter:'main',scripts:{
  main:[
   {cue:'glassWiped'},{cue:'twoRoads'},{cue:'whiteLine'},{wait:1.4},
   {who:V_,text:'Как только проедете весовую, за вами зальёт съезд. Через двор не срезать. Вы за один раз сколько возьмёте?'},
   {who:M_,text:'Да хоть всех. Ты скажи, как их в одно место собрать.'},
   ...gather(f=>!!f.gateHeard),
   {who:A_,text:'У нас ещё есть ключ. Пока мы наверху, можно вернуться.',when:f=>!f.gate},
   {who:V_,text:'Если не вернётесь, решать придётся у развилки. Слева Илья с Сашей. Справа шестеро в прачечной.',when:f=>!f.gate},
   {cue:'peopleMap'},{set:{parked:1}}],
  rec:stay(road.scripts.rec),stuck:stay(road.scripts.stuck),gap:road.scripts.gap,under:road.scripts.under,tag:road.scripts.tag,
  gate:[...stay(road.scripts.gate),...gather(()=>true),{cue:'peopleMap'}],
  line:listening(),
  // Последний вопрос. Пока решают, можно выйти из машины, тогда никто никуда не едет.
  drive:[{set:{descend:0}},
   {vote:{id:'descend',ask:'Внизу уже нельзя будет изменить место сбора',options:[{id:'go',text:'Спускаться'},{id:'stay',text:'Пока остаться'}]},when:boarded},go]},
  props:[
   {id:'seat',act:'Сесть в машину',sub:'Рыжая вахтовка',when:f=>!!f.parked&&!boarded(f),can:(f,w)=>!f[seat(w.role)]&&!(w.mate&&f.sent),set:(f,w)=>({[seat(w.role)]:1})},
   {id:'unseat',act:'Выйти из машины',sub:'Ещё можно вернуться',when:f=>!!(f.seatA||f.seatM),can:(f,w)=>!!f[seat(w.role)],set:(f,w)=>({[seat(w.role)]:0,descend:0})},
   {id:'drive',act:'Спускаться',sub:'Обратной дороги нет',script:'drive',once:false,when:boarded,can:(f,w)=>!w.mate},
   // Друг вернулся в игру: место в машине, которое занимал за него напарник, свободно.
   {id:'seatFree',hidden:true,when:f=>!!f.seatM,set:()=>({seatM:0,descend:0})},
   ...lineProps(),
   ...KEEP.map(id=>road.props.find(p=>p.id===id)).map(p=>p.id==='sendMate'?{...p,set:(f,w)=>({...p.set(f,w),[seat(other(w.role))]:0,descend:0})}:{...p})]};
 // Сидя в машине, ничего другого сделать нельзя: сначала выйди.
 for(const p of s11.props)if(!p.hidden&&!['seat','unseat','drive','lineOff'].includes(p.id)){const c=p.can;p.can=(f,w)=>!f[seat(w.role)]&&(!c||c(f,w))}
 ch.scenes.push(s11,{id:'S11.out',title:'Дорога в один конец',sub:'Спуск',stage:'parking',enter:'main',scripts:{main:[
  {cue:'descend'},{wait:1},
  {end:f=>({to:'S12',from:'S11',gate:!!f.gate,rec:!!f.rec,line:!!f.lineHeard,way:f.stationWay||null})}]}});
 ROAD.GATES.push('S11');
 // Разговоры в пути. Ранить могут только в бою и сразу после него.
 {const from=k=>sc('S05.after').props.find(p=>p.id===k),put=(id,k)=>{const s=sc(id);s.scripts[k]=sc('S05.after').scripts[k];s.props.push(from(k))};
  for(const k of['woundA','woundM'])for(const id of['S08.fight','S08.after'])put(id,k);for(const k of['talkAhead','talkMeet'])for(const id of['S08.after','S11'])put(id,k)}

 // Кого можно забрать при нынешнем положении решётки. Развилку выбирают уже внизу.
 const MED=[I_,'Саша Беляев'],LAUNDRY=[Z_,'ещё пять сотрудниц'];
 const pickup=f=>f.gathered||f.gate?{together:true,left:{place:'Медпункт',who:[...MED,...LAUNDRY],count:8},right:null}:
  {together:false,left:{place:'Медпункт',who:MED,count:2},right:{place:'Прачечная',who:LAUNDRY,count:6}};
 // Что уже случилось на станции: для постановки после загрузки.
 const context=f=>({way:f.stationWay||null,guards:f.guards||0,truckGone:!!f.truckGone,tape:!!(f.truckGone&&f.guards===2),line:f.line||null,lineHeard:!!f.lineHeard,lineLog:!!f.lineLog,
  seats:{[A_]:!!f.seatA,[M_]:!!f.seatM},pickup:pickup(f)});

 /* ---------- НАПАРНИК ----------
    Запись, дорогу, селектор и спуск не выбирает. Садится вслед за игроком и выходит вслед за ним. */
 const think=(s,w,R)=>{const f=s.f,role=w.role||M_;
  if(s.scene==='S08.fight')return R('fight',{zone:'post'});
  if(['S08.yard','S08.wait'].includes(s.scene))return R('hide',{zone:'post',look:'guards'});
  if(s.scene!=='S11')return null;
  const me=!!f[seat(role)],he=!!f[seat(other(role))];
  if(he&&!me&&!f.sent)return R('use',{zone:'parking',prop:'seat',quick:1});
  if(!he&&me)return R('use',{zone:'parking',prop:'unseat',quick:1});
  if(me)return R('seat',{zone:'parking',look:'player'});
  return ROAD.think({...s,scene:'ROAD'},w,R)};

 /* ---------- МЕСТА ---------- */
 const ORDER={S08:'post','S08.tape':'post','S08.empty':'post','S08.yard':'post','S08.wait':'post','S08.side':'post','S08.fight':'post','S08.after':'post',S09:'dispatch',S10:'dispatch',S11:'parking','S11.out':'parking'};
 const SCENES=Object.keys(ORDER),inStation=id=>Object.hasOwn(ORDER,id);
 const OWN={post:()=>true,dispatch:s=>!/^S08/.test(s.scene),parking:s=>/^S11/.test(s.scene)},BACK=['yard','desk','exit','gate','station'];
 const zones=s=>[...Object.keys(OWN).filter(k=>OWN[k](s)),...(s.scene==='S11'?BACK:[])];
 const list=z=>OWN[z]?api.points[z]:ROAD.list(z);
 const zoneAt=(s,x,y,z,floor)=>{let best=null,bd=7;for(const k of zones(s))for(const[a,b]of list(k)||[]){const d=Math.hypot(x-a,z-b)+Math.abs(y-floor(a,b))*2;if(d<bd){bd=d;best=k}}return best};
 const zoneFor=(s,saved)=>saved?.run===HOTEL.passage(s)&&zones(s).includes(saved.zone)?saved.zone:ORDER[s.scene];
 const pointsFor=(s,saved)=>list(zoneFor(s,saved))||null;
 // Без этих мест сцену не пройти, поэтому пока их нет, глава кончается перед станцией, как раньше.
 const NEED={S08:['tapeTv'],'S08.yard':['wait','side'],'S08.after':['enter'],S09:['line'],S10:['line','lineOff','exit'],S11:['seat','unseat','drive','line','lineOff','rec','gap','under','gateKeyIn','gateHold','gateClamp','gateHook']};
 const checkPoints=()=>{const bad=[];for(const z of Object.keys(OWN)){const L=api.points[z];if(!L||L.length<2)bad.push(z+': нужны две точки');else if(Math.hypot(L[0][0]-L[1][0],L[0][1]-L[1][1])<.8)bad.push(z+': точки ближе 0,8 м')}
  if(!node)for(const id in NEED)for(const p of NEED[id])if(!STORY.place[id].props[p])bad.push(id+': нет места предмета '+p);return bad};
 const api={SCENES,ZONES:Object.keys(OWN),HOLD,points:{},checkPoints,ready:()=>node||!checkPoints().length,zoneAt,zoneFor,pointsFor,inHotel:inStation,think,pickup,context,boarded,pending};
 MATE.extend({think,zones:api,react:{mugHand:{[M_]:'holdMug',[A_]:'holdMug'},maximAnswers:{[M_]:'knockBack'},plateWiped:{[M_]:'wipePlate'},coverPeeks:{[A_]:'packCover'},glassWiped:{[A_]:'wipeGlass'},chairMoved:{[A_]:'moveChair'}}});
 if(node){module.exports=api;return}
 window.TISHINA_STATION=api;
 const auth=()=>NET.auth(),now=()=>STORY.core?.S;
 // Постановка: охрана заметила игрока во дворе; двор пуст после боя.
 api.seen=()=>{if(auth()&&now()?.scene==='S08.yard')STORY.send({a:'use',id:'seen'})};
 api.clear=()=>{if(auth()&&now()?.scene==='S08.fight')STORY.send({a:'use',id:'clear'})};

 const saved=()=>{if(STORY.preview)return null;try{return JSON.parse(localStorage.getItem(STORY.placeKey))}catch{return null}};
 let met=null,here=null;
 const back=s=>{const first=NET.on&&!NET.host&&met!==STORY.core;met=STORY.core;return first&&s.mate?.zone?{run:HOTEL.passage(s),zone:s.mate.zone}:saved()};
 // Одно и то же место не надо задавать дважды: селектор берём из S09 и S10, решётку и стойку из ROAD.
 const FROM={S10:['S09'],S11:['S10','S09','ROAD']};
 for(const id of SCENES)STORY.place[id]={props:new Proxy({},{get:(t,k)=>{if(t[k])return t[k];for(const x of FROM[id]||[]){const a=STORY.place[x]?.props?.[k==='lineOff'&&x==='S09'?'line':k];if(a)return a}}}),
  get spawn(){const s=now();if(!s)return null;
   // К охране приходят вместе: отставшего ставим рядом. Дальше никого не переставляем.
   if(P.mode==='walk'&&here?.core===STORY.core){if(inStation(here.scene))return null;const a=api.points.post?.[0];if(a&&Math.hypot(P.p.x-a[0],P.p.z-a[1])<20)return null;return api.points.post}
   return pointsFor(s,back(s))}};
 STORY.on('scene',id=>{here={core:STORY.core,scene:id}});
 let alone=null;
 setInterval(()=>{const s=now();if(!s||MD!==MODES.story||G.state!=='play'){alone=null;return}
  if(!inStation(s.scene)||P.mode!=='walk')return;
  if(!STORY.preview){const z=zoneAt(s,P.p.x,P.p.y,P.p.z,HOTEL.floor);if(z){const v=JSON.stringify({run:HOTEL.passage(s),zone:z});try{if(localStorage.getItem(STORY.placeKey)!==v)localStorage.setItem(STORY.placeKey,v)}catch{}}}
  if(auth()){if(alone===true&&!MATE.active)STORY.send({a:'use',id:'seatFree'});alone=MATE.active}
  if(s.scene!=='S11')return;
  // Ушёл от машины, значит, вышел из неё.
  const a=STORY.place.S11.props.seat,role=MATE.role()===A_?M_:A_;if(a&&s.f[seat(role)]&&Math.hypot(P.p.x-a[0],P.p.z-a[1])>5)STORY.send({a:'use',id:'unseat'})
 },250);
})();
