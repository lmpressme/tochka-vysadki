/* ===== «ТИШИНА»: ГОСТИНИЦА «ВЫСОТА» =====
   S05 «Пять звёзд», S06 «Шесть подписей», S07 «Под стойкой» до выхода из S07. Реплики дословно из сценария.
   Подключать после story-branches.js. Файл только дополняет главу, другие файлы не меняет.

   Каждое решение сначала записывается, потом показывается: после него сразу идёт переход в отдельную сцену.
   Поэтому закрыть игру и выбрать заново нельзя. Сцены меняются для всей пары, но никого не переставляют:
   второй игрок остаётся где был и слышит разговор по рации.
   Флаги финалов gate, turn, musa, rec здесь не трогаются. */
(()=>{
 const node=typeof module==='object',ch=node?require('./story-ch1.js').TISHINA1:TISHINA1,next=node?require('./story-ch1.js').TISHINA_NEXT:TISHINA_NEXT;
 if(node)require('./story-branches.js');
 const A_='Аслан',M_='Максим',Z_='Зара',V_='Вера',G_='Грачёв',O_='Охранник';
 const ENTRIES=['kitchen','market','side','roof'];
 // Конец каждой ветки становится входом в гостиницу. Откуда пришли и через какую дверь, остаётся в общих флагах.
 for(const s of ch.scenes)for(const k in s.scripts){
  const L=s.scripts[k],i=L.findIndex(b=>typeof b.end==='function'&&/^(S04|FREQ|BUS)/.test(s.id));if(i<0)continue;
  // Пока на карте нет мест гостиницы, ветка кончается как раньше, а не запирает игроков в пустоте.
  const stop=L[i].end,{from,by}=stop({});L.splice(i,1,{end:stop,when:()=>!api.ready()},{set:{from,entry:by}},{goto:'S05'})}
 next.REC='Входящий в 03:36';next.ROAD='Синий ключ';
 (ch.playerFlags||(ch.playerFlags=[])).push('hotelSeen');
 // Сохранение, сделанное на границе «дальше гостиница», продолжается с гостиницы через ту же дверь.
 ch.ready=id=>!/^S0[567]/.test(id)||api.ready();
 ch.onward=e=>e.to==='S05'?{from:e.from,entry:e.by}:{};
 // Ключ от проходной лежит, пока его не подняли, в какой бы сцене гостиницы ни были игроки.
 const key={props:{id:'gateKey',act:'Подобрать',sub:'Ключ от проходной ГЭС',script:'gateKey',carry:true,when:f=>!f.gateKey},script:[{set:{gateKey:1}},{cue:'gateKeyTaken'}]};
 const free=s=>{s.scripts.gateKey=key.script;(s.props||(s.props=[])).push(key.props);return s};
 const mapped=f=>!!(f.photo||f.map);
 ch.scenes.push(
 /* ---------- ПЯТЬ ЗВЁЗД ---------- */
 {id:'S05',title:'Пять звёзд',sub:'Гостиница «Высота»',stage:'hotel',enter:'main',scripts:{main:[
  {cue:'enterKitchen',when:f=>f.entry==='kitchen'},{cue:'enterMarket',when:f=>f.entry==='market'},
  {cue:'enterSide',when:f=>f.entry==='side'},{cue:'enterRoof',when:f=>f.entry==='roof'},{wait:1.2},
  {who:M_,text:'Пять звёзд, говорили.'},
  {who:A_,text:'Ты ещё завтрак не видел.'},
  {goto:'S05.desk'}]}},
 {id:'S05.desk',title:'Пять звёзд',sub:'Двое у стойки',stage:'hotel',enter:'main',scripts:{main:[
  {cue:'deskTalk'},{cue:'guardsWarned',when:f=>f.alarm},{wait:.8},
  {who:O_,text:'Юр, автобус мы на повороте бросили. Рулевую разбили. А Муса где?'},
  {who:G_,text:'Машина меня сейчас меньше всего волнует. Найди, куда она пишет звонки.'},
  {who:O_,text:'Вроде под стойкой…'},
  {cue:'oldSpeaker'},{wait:1},
  {who:'Женский голос',text:'Алло? Девочки, отойдите, я не слышу. Алло!'},
  {cue:'cablePulled'},{wait:1.2},
  {goto:f=>f.hotelSeen?'S05.fight':'S05.hide'}]}},
 // Охрана ещё в холле. Кто первый укрылся или попался на глаза, тот и решил за обоих.
 {id:'S05.hide',title:'Пять звёзд',sub:'Охрана в холле',stage:'hotel',enter:'main',scripts:{
  main:[{cue:'guardsListen'},{wait:.4}],
  cover:[{goto:f=>f.hotelSeen?'S05.fight':'S05.pass'}],
  upstairs:[{set:{hotelUp:1}},{goto:f=>f.hotelSeen?'S05.fight':'S05.pass'}],
  seen:[{goto:'S05.fight'}]},
  props:[
   {id:'upstairs',act:'Увести напарника наверх',sub:'Лестница из кухни',script:'upstairs',when:f=>f.entry==='kitchen'},
   {id:'cover',act:'Пропустить охрану',sub:'Укрытие у входа',script:'cover'},
   {id:'seen',script:'seen',hidden:true,when:f=>f.hotelSeen}]},
 {id:'S05.pass',title:'Пять звёзд',sub:'Охрана уходит',stage:'hotel',enter:'main',scripts:{main:[
  {set:{hotelWay:'quiet'}},{cue:'coverUpstairs',when:f=>f.hotelUp},{cue:'guardsLeave'},{wait:4},{goto:'S05.after'}]}},
 // Бой ведёт игра. Когда охрана отступила, постановка зовёт TISHINA_HOTEL.clear().
 {id:'S05.fight',title:'Пять звёзд',sub:'Охрана заметила',stage:'hotel',enter:'main',scripts:{
  main:[{set:{hotelWay:'fight'}},{cue:'hotelFight'}],
  clear:[{cue:'guardsRetreat'},{wait:2},{goto:'S05.after'}]},
  props:[{id:'clear',script:'clear',hidden:true}]},
 free({id:'S05.after',title:'Пять звёзд',sub:'В холле тихо',stage:'hotel',enter:'main',scripts:{
  main:[{cue:'gateKeyDrop'},{wait:1.2},{cue:'pantryKnock'},{wait:1}],
  pantry:[{goto:'S05.pantry'}]},
  props:[{id:'pantry',act:'Открыть',sub:'Кладовая',script:'pantry'}]}),
 free({id:'S05.pantry',title:'Пять звёзд',sub:'Кладовая',stage:'hotel',enter:'main',scripts:{
  main:[{cue:'ladle'},{wait:1.4},
   {who:M_,text:'Вот тебе и пустая гостиница.'},
   {who:A_,text:'Подними. Я провод подержу.'}],
  handset:[{cue:'handset'},{goto:'S06'}]},
  props:[{id:'handset',act:'Поднять трубку',sub:'Вторая трубка селектора',script:'handset'}]}),
 /* ---------- ШЕСТЬ ПОДПИСЕЙ ---------- */
 free({id:'S06',title:'Шесть подписей',sub:'Стойка дежурной',stage:'hotel',enter:'main',scripts:{
  main:[
   {who:M_,text:'Я вас слышу. Где вы?'},
   {who:Z_,text:'Наконец-то. Я уже этой железкой весь стол испортила. Мы внизу, в прачечной. Нас шестеро. У нас вода под дверью.'},
   {who:A_,text:'Зара Исаевна?'},
   {who:Z_,text:'Да.'},
   {who:A_,text:'Это Аслан. Зайнин племянник.'},
   {who:Z_,text:'Асланчик? Господи, ты большой уже?'},
   {cue:'maximLooks'},{wait:1.4},
   {who:M_,text:'Зара Исаевна, он в дверь уже боком проходит.'},
   {who:A_,text:'Зара Исаевна, от вас есть выход?'},
   {who:Z_,text:'Через двор уже по пояс. Муса довёл нас до лестницы и ушёл наверх за машиной. Я думала, это он звонит.'},
   {set:{zara:1}},{cue:'ledgerLight'}],
  ledger:[{goto:'S06.list'}]},
  props:[{id:'ledger',act:'Прочитать',sub:'Ведомость «Рейс 14»',script:'ledger',when:f=>f.zara}]}),
 free({id:'S06.list',title:'Шесть подписей',sub:'Рейс 14',stage:'hotel',enter:'main',scripts:{main:[
  {cue:'ledger'},{wait:1.6},
  {who:M_,text:'База, кого ты приняла по четырнадцатому?'},
  {who:V_,text:'Ночная смена «Высоты». Зара Исаевна и ещё пять человек.'},
  {who:M_,text:'Передаю тебе одну из прибывших.'},
  {cue:'radioToSpeaker'},{wait:1},
  {who:Z_,text:'Доченька, у вас там в школе полотенца есть? Мы тут всё своё на двери извели.'},
  {cue:'veraPages'},{wait:2.4},
  {who:V_,text:'Не отключайте её. Пожалуйста.'},
  {cue:'ledgerNote'},{wait:1},{set:{ledger:1}},{goto:'S07'}]}}),
 /* ---------- ПОД СТОЙКОЙ ---------- */
 free({id:'S07',title:'Под стойкой',sub:'Гостиница',stage:'hotel',enter:'main',scripts:{
  main:[
   {who:V_,text:'У меня были две машины. Одну просила больница. Юра Грачёв из охраны сказал, что лично высадил всех шестерых у районной школы. Я отпустила вторую.'},
   {who:M_,text:'Ты их видела?'},
   {who:V_,text:'Я тогда у больницы была, Макс. Я ему поверила.'},
   {set:{blueKey:1}},{cue:'blueKey'},{wait:1.6},
   {who:Z_,text:'У вас ключи дежурной? Там ещё синий есть. Если дойдёте до лестницы у школы, откройте нам переход.'},
   {who:A_,text:'Ходить все можете?'},
   {who:Z_,text:'По ровному дойдём. Раю под руки возьмём, она после операции. А по лестнице ей никак.'},
   {cue:'zaraExplains'},{wait:2},{cue:'archiveLamp'},{wait:.8},{goto:'S07.desk'}]}}),
 // Игроки расходятся свободно: один у архива, второй у выхода. Уходят только вместе решив, как.
 free({id:'S07.desk',title:'Под стойкой',sub:'Стойка дежурной',stage:'hotel',enter:'main',scripts:{
  main:[{cue:'deskFree'},{wait:.3}],
  tag:[{cue:'blueTag'},{who:'Бирка',text:'Галерея'},{who:'На обороте',text:'Лифт не работает'},{cue:'mapMark',when:f=>!mapped(f)},{cue:'mapKnown',when:f=>mapped(f)},{set:{map:1}}],
  gap:[{cue:'emptyRecorder'},{wait:1},{set:{recorderGap:1}}],
  under:[{cue:'archiveBox'},{who:'Надпись',text:'Архив звонков'},{cue:'archiveWire'},{wait:1},{set:{archive:1}}],
  rec:[{set:{hotelExit:'rec'}},{goto:'S07.out'}],
  exit:[
   {vote:{id:'hotelLook',ask:'Под стойкой мигает красный огонёк',options:[{id:'look',text:'Вернуться к стойке'},{id:'go',text:'Уходить сразу'}]},when:f=>!f.archive},
   {vote:{id:'hotelPlan',ask:'Архив звонков ещё под стойкой',options:[{id:'rec',text:'Достать носитель'},{id:'road',text:'Уходить сразу'}]},when:f=>f.archive&&!mapped(f)},
   {vote:{id:'hotelPlan',ask:'Архив звонков ещё под стойкой',options:[{id:'rec',text:'Достать носитель'},{id:'road',text:'Уходить сразу'},{id:'split',text:'Разделиться: один к архиву, второй к решётке'}]},when:f=>f.archive&&mapped(f)},
   {set:f=>({hotelExit:f.archive?f.hotelPlan:'road'}),when:f=>f.archive||f.hotelLook==='go'},
   {goto:'S07.out',when:f=>f.archive||f.hotelLook==='go'}]},
  props:[
   {id:'tag',act:'Осмотреть',sub:'Синяя бирка на связке',script:'tag'},
   {id:'gap',act:'Осмотреть',sub:'Стойка дежурной',script:'gap'},
   {id:'under',act:'Заглянуть под стойку',sub:'Красный огонёк',script:'under',when:f=>f.recorderGap},
   {id:'rec',act:'Достать носитель',sub:'Архив звонков',script:'rec',when:f=>f.archive},
   {id:'exit',act:'Выйти из гостиницы',sub:'Синяя связка у вас',script:'exit',once:false}]}),
 {id:'S07.out',title:'Под стойкой',sub:'Выход',stage:'hotel',enter:'main',scripts:{main:[
  {cue:'hotelOut'},{wait:.6},
  {end:f=>({to:f.hotelExit==='road'?'ROAD':'REC',from:'S07',by:f.entry,split:f.hotelExit==='split'})}]}}
 );

 /* ---------- РАЗГОВОРЫ В ПУТИ ----------
    «Пока никто не стреляет» из сценария. Каждый звучит один раз за прохождение, только когда основной
    разговор закончен. Игру не держат: поступок игрока встаёт в очередь сразу за ними. */
 const wound=(hurt,mate)=>[{set:{talkWound:1}},
  {who:hurt,text:'Я трёхсотый. Слышишь меня?'},{who:mate,text:'Слышу. Ты со мной говори.'},{who:hurt,text:'О чём?'},
  ...(hurt===M_?[{who:mate,text:'Да хоть про носки твои.',when:f=>f.talkSocks}]:[]),
  {who:mate,text:'Скажи, у тебя чай ещё остался?',when:f=>!(f.talkSocks&&hurt===M_)}];
 const TALKS={
  talkRoom:[{set:{talkRoom:1}},{who:A_,text:'Ты там квартиру присматриваешь?'},{who:M_,text:'Вид на горы. Хозяев нет.'},{who:A_,text:'Сантехника вся перед тобой. С потолка течёт. Пошли давай.'}],
  talkSocks:[{set:{talkSocks:1}},{who:A_,text:'Что ищешь?'},{who:M_,text:'Сухие носки. На твоём месте я бы тоже поискал.'}],
  talkAhead:[{set:{talkAhead:1}},{who:M_,text:'Ты лето проводил здесь или на областных по бегу?'},{who:A_,text:'Я каждый раз домой бежал, пока тётя не увидела, где я был.'}],
  talkMeet:[{set:{talkMeet:1}},{who:M_,text:'Ты чего такой довольный?'},{who:A_,text:'Ты первый раз сказал «подожди» и правда подождал.'}],
  woundA:wound(A_,M_),woundM:wound(M_,A_)};
 const WALK=['S03','S04','FREQ.answer','FREQ.silent','BUS.help','BUS.free','BUS.around','S05.after','S05.pantry','S06','S07.desk'],INSIDE=['S05.after','S05.pantry','S06','S07.desk'];
 const where={talkRoom:INSIDE,talkSocks:INSIDE,talkAhead:WALK,talkMeet:WALK,woundA:[...WALK,'S05.fight'],woundM:[...WALK,'S05.fight']};
 for(const k in TALKS)for(const id of where[k]){const s=ch.scenes.find(x=>x.id===id),once=k.startsWith('wound')?'talkWound':k;
  s.scripts[k]=TALKS[k];(s.props||(s.props=[])).push({id:k,script:k,hidden:true,quiet:true,when:f=>!f[once]})}
 // Что группа уже знает и сделала. Один ответ для постановки, напарника и следующих сцен.
 const context=f=>({door:f.entry||null,guards:f.hotelWay==='fight'?'fought':f.alarm?'warned':'unaware',zaraName:!!f.photoBack,gallery:mapped(f),
  strangerVoice:f.from==='FREQ',rudinRadio:!!f.nuts,buran:!!f.buran,knock:!!(f.spoon||f.knocked),knockDone:!!f.knocked,upstairs:!!f.hotelUp,sideGate:!!f.gateKey,blueKey:!!f.blueKey});

 /* ---------- ГДЕ СТОИТ КАЖДЫЙ ИГРОК ----------
    Сюжет общий, а место у каждого своё. Его помнит компьютер самого игрока, поэтому смена хозяина
    комнаты или повторный вход друга не меняют людей местами. */
 const ZONES={entry:()=>true,upstairs:f=>!!f.hotelUp||f.entry==='roof'||cleared(f),lobby:f=>cleared(f),pantry:(f,d)=>!!d['S05.after.pantry'],desk:f=>cleared(f),exit:f=>!!f.blueKey};
 const cleared=f=>!!f.hotelWay;
 const ORDER={S05:'entry','S05.desk':'entry','S05.hide':'entry','S05.pass':'entry','S05.fight':'entry','S05.after':'lobby','S05.pantry':'pantry',S06:'pantry','S06.list':'desk',S07:'desk','S07.desk':'desk','S07.out':'exit'};
 const passage=s=>s.hist.length+'.'+(s.f.entry||'');
 // saved: {run,zone}, последнее место этого игрока. Чужой заезд и место, куда по сюжету ещё нельзя, не годятся.
 const zoneFor=(s,saved)=>{const z=saved?.zone;
  if(saved?.run===passage(s)&&ZONES[z]&&ZONES[z](s.f,s.done))return z;
  const d=ORDER[s.scene]||'entry';return d!=='entry'&&!ZONES[d](s.f,s.done)?'entry':d};
 const pointsFor=(s,saved,points)=>{const z=zoneFor(s,saved);return(z==='entry'?points.entry?.[s.f.entry]:points[z])||points.entry?.[s.f.entry]||null};
 const inHotel=id=>Object.hasOwn(ORDER,id);
 // Проверка расстановки: у каждой зоны две разные точки.
 const checkPoints=points=>{const bad=[],see=(n,L)=>{if(!L||L.length<2)bad.push(n+': нужны две точки');else if(Math.hypot(L[0][0]-L[1][0],L[0][1]-L[1][1])<.8)bad.push(n+': точки ближе 0,8 м')};
  for(const e of ENTRIES)see('entry.'+e,points.entry?.[e]);for(const z of['upstairs','lobby','pantry','desk','exit'])see(z,points[z]);return bad};
 // В какой части гостиницы стоит человек. Туда, куда по сюжету ещё нельзя, не относим.
 const zoneAt=(s,x,y,z,floor)=>{let best=null,bd=7;const near=(k,L)=>{if(ZONES[k](s.f,s.done))for(const[a,b]of L||[]){const d=Math.hypot(x-a,z-b)+Math.abs(y-floor(a,b))*2;if(d<bd){bd=d;best=k}}};
  near('entry',api.points.entry?.[s.f.entry]);for(const k of Object.keys(ZONES))if(k!=='entry')near(k,api.points[k]);return best};
 const api={ENTRIES,TALKS:Object.keys(TALKS),context,zoneAt,inHotel,ready:()=>node||!checkPoints(api.points).length,SCENES:Object.keys(ORDER),ZONES:Object.keys(ZONES),RESERVED:['gate','turn','musa','rec'],passage,zoneFor,pointsFor,checkPoints,points:{entry:{}}};
 if(node){module.exports=api;return}
 const floor=(x,z)=>window.CH1?.active?CH1.height(x,z):gY(x,z);api.here=s=>zoneAt(s,P.p.x,P.p.y,P.p.z,floor);api.floor=floor;
 const saved=()=>{if(STORY.preview)return null;try{return JSON.parse(localStorage.getItem(STORY.placeKey))}catch{return null}};
 // Постановка: игрока увидели, пока охрана в холле; охрана отступила после боя.
 api.seen=()=>{const s=STORY.core?.S;if(!s||!['S05.desk','S05.hide'].includes(s.scene))return;STORY.send({a:'flag',id:'hotelSeen'});STORY.send({a:'use',id:'seen'})};
 api.clear=()=>{if(STORY.core?.S.scene==='S05.fight')STORY.send({a:'use',id:'clear'})};
 // Вернувшийся друг встаёт туда, где его заменял напарник. Дальше помнит своё место сам.
 let met=null;const back=s=>{const first=NET.on&&!NET.host&&met!==STORY.core;met=STORY.core;return first&&s.mate?.zone?{run:passage(s),zone:s.mate.zone}:saved()};
 // Места сцен. Точки задаёт карта: TISHINA_HOTEL.points и STORY.place[сцена].props.
 for(const id of api.SCENES)STORY.place[id]={props:{},get spawn(){const s=STORY.core?.S;if(!s)return null;
  // Переход из любой ветки меняет площадку, даже когда игрок уже стоит на ногах.
  if(P.mode==='walk'&&Math.abs(P.p.x-1200)<=30&&P.p.z>=-1010&&P.p.z<=-945)return null;
  return pointsFor(s,back(s),api.points)}};
 window.TISHINA_HOTEL=api;
 // Запоминаем, в какой части гостиницы стоит игрок. Место, куда по сюжету ещё нельзя, не записываем.
 setInterval(()=>{const s=STORY.core?.S;if(!s||STORY.preview||MD!==MODES.story||G.state!=='play'||P.mode!=='walk'||!inHotel(s.scene))return;
  const best=api.here(s);
  if(best){const v=JSON.stringify({run:passage(s),zone:best});try{if(localStorage.getItem(STORY.placeKey)!==v)localStorage.setItem(STORY.placeKey,v)}catch{}}},500);
})();
