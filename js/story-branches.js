/* ===== «ТИШИНА»: ТРИ ПРОДОЛЖЕНИЯ ПОСЛЕ S03 =====
   S04 «Куда делся чайник», FREQ «Чужой позывной», BUS «Красный огонь». Реплики дословно из сценария.
   Каждая ветка доходит до первого решения, показывает его последствие и останавливается перед S05 «Пять звёзд».
   Файл только дополняет TISHINA1, остальные файлы движка не меняются. Подключать после story.js.

   После решения сразу идёт переход в отдельную сцену: выбор сохранён, даже если игру закрыли на следующей секунде.
   Флаги финалов gate, turn, musa, rec здесь не трогаются, поэтому из любой ветки открыты все двенадцать исходов. */
(()=>{
 const node=typeof module==='object',ch=node?require('./story-ch1.js').TISHINA1:TISHINA1,next=node?require('./story-ch1.js').TISHINA_NEXT:TISHINA_NEXT;
 const CORE=()=>node?global.STORYCORE:STORYCORE;
 const A_='Аслан',M_='Максим',MAN='Мужчина',done=(from,by)=>({end:f=>({to:'S05',from,by})});
 // Вариант виден ещё на подходе. Хозяин выбирает его один раз, гость
 // узнаёт из S.f. История меняется только при фактическом переходе.
 const S03=ch.scenes.find(s=>s.id==='S03');
 S03.prepare=(f,hist,rnd)=>{
  if(!node&&!NET.auth())return;
  if(!CORE().STARTS.includes(f.nextPath))f.nextPath=CORE().opening(hist,rnd)
 };
 S03.scripts.leave=[{set:{left:1}},{goto:(f,hist)=>{hist.push(f.nextPath);return f.nextPath}}];
 next.S05='Пять звёзд';
 ch.scenes.push(
 /* ---------- ШКОЛЬНЫЙ ДВОР. Решение: осмотреть стенд или пройти мимо ---------- */
 {id:'S04',title:'Куда делся чайник',sub:'Школьный двор',stage:'school',enter:'main',scripts:{
  main:[{cue:'gymLamp'},{wait:.6}],
  photo:[
   {cue:'photo'},
   {who:M_,text:'А это что за переход? Я его снизу не видел.'},
   {who:A_,text:'Он за трубами. Из прачечной в медпункт станции. Тётя там бельё возила.'},
   {who:M_,text:'До сих пор ходят?'},
   {who:A_,text:'Спроси меня что-нибудь полегче. Я тогда из-за этой тележки не виден был.'},
   {set:{photo:1}}],
  back:[
   {who:'На обороте',text:'Кто опять увёз чайник в медпункт, верните. Зара'},
   {who:M_,text:'Зара, похоже, у них за главного.'},
   {who:A_,text:'Если она до сих пор там, то да.'},
   {set:{photoBack:1}}],
  stairs:[
   {cue:'galleryView'},{wait:1.6},
   {who:'Табличка',text:'Ключ у дежурного гостиницы'},
   {cue:'mapMark'},{wait:1},{set:{map:1}}],
  // Если стенд не осмотрен, выход спрашивает один раз. Вернуться к стенду можно сколько угодно.
  exit:[
   {vote:{id:'school',ask:'Стенд в спортзале не осмотрен',options:[{id:'look',text:'Вернуться к стенду'},{id:'go',text:'Идти к гостинице'}]},when:f=>!f.photo&&f.school!=='go'},
   {goto:'S04.out',when:f=>!!f.photo||f.school==='go'}]},
  props:[
   {id:'stand',act:'Осмотреть',sub:'Школьный стенд',item:'gallery'},
   {id:'photo',script:'photo',hidden:true},
   {id:'back',script:'back',hidden:true,when:f=>f.photo},
   {id:'stairs',act:'Выйти на лестницу',sub:'Наружная лестница за спортзалом',script:'stairs'},
   {id:'exit',act:'Идти к гостинице',sub:'Школьная дорожка',script:'exit',once:false}]},
 {id:'S04.out',title:'Куда делся чайник',sub:'Школьный двор',stage:'school',enter:'main',scripts:{
  main:[{cue:'hotelCrash'},{wait:1.4},{cue:'extinguisher'},{wait:1.8},{cue:'guardRuns'},{wait:2.2},done('S04','kitchen')]}},

 /* ---------- РЫНОК. Решение: ответить чужому голосу или промолчать ---------- */
 {id:'FREQ',title:'Чужой позывной',sub:'Рынок. Низкий туман',stage:'street',enter:'main',scripts:{main:[
  {cue:'radioOpen'},{wait:.8},
  {who:MAN,text:'Второй, я Первый. Мы у старого рынка. Вера нас не берёт. Дай коротко, где идёте.'},
  {who:M_,text:'Илья? Саня где?'},
  {who:MAN,text:'Со мной. У него руки заняты, он сейчас не может.'},
  {cue:'radioDown'},{wait:1.2},{cue:'veraCalling'},{wait:1.6},{cue:'reflection'},
  {vote:{id:'call',ask:'«Первый» ждёт ответа',options:[{id:'answer',text:'Нажать тангенту и ответить'},{id:'silent',text:'Промолчать и пройти через ряды'}]}},
  {goto:f=>f.call==='answer'?'FREQ.answer':'FREQ.silent'}]}},
 {id:'FREQ.answer',title:'Чужой позывной',sub:'Ответили',stage:'market',enter:'main',scripts:{
  main:[
   {set:{alarm:1}},
   {who:A_,text:'У рынка. Выходи, мы тебя подберём.'},
   {cue:'tentLight'},{wait:1.6},{cue:'guardsRun'},{wait:2.4},{cue:'strangerRadio'},{wait:2}],
  enterHotel:[{wait:.3},done('FREQ','market')]},
  props:[{id:'hotel',act:'Войти в гостиницу',sub:'Вход со стороны рынка',script:'enterHotel'}]},
 {id:'FREQ.silent',title:'Чужой позывной',sub:'Промолчали',stage:'market',enter:'main',scripts:{
  main:[{cue:'rows'},{wait:.6}],
  watch:[
   {cue:'hidesRadio'},{wait:2},{cue:'nuts'},{wait:1},
   {who:M_,text:'Я ему эти гайки сам красил. Чтоб в траве рацию находить.'},
   {who:A_,text:'Гайки нашёл. Теперь хозяина.'},
   {set:{nuts:1}}],
  enterHotel:[{wait:.3},done('FREQ','side')]},
  props:[
   {id:'watch',act:'Посмотреть сквозь витрину',sub:'Торговые ряды',script:'watch'},
   {id:'side',act:'Войти тихо',sub:'Боковая дверь гостиницы',script:'enterHotel',when:f=>f.nuts}]},

 /* ---------- МАЛЫЙ МОСТ. Решение: выпустить Бурана или обойти ---------- */
 {id:'BUS',title:'Красный огонь',sub:'Малый мост. Ливень',stage:'bridge',enter:'main',scripts:{main:[
  {cue:'bridgeBreak'},{wait:1.8},{cue:'brakeLights'},{wait:1.6},
  {who:M_,text:'Стой. Ты тоже видишь?'},
  {who:A_,text:'Вижу. Там кто-то под рулём.'},
  {cue:'bark'},{wait:1.4},
  {vote:{id:'dog',ask:'В автобусе заперт пёс',options:[{id:'help',text:'Открыть автобус'},{id:'around',text:'Обойти через двор'}]}},
  {goto:f=>f.dog==='help'?'BUS.help':'BUS.around'}]}},
 {id:'BUS.help',title:'Красный огонь',sub:'У автобуса',stage:'bridge',enter:'main',scripts:{
  main:[{cue:'busSides'},{wait:.4}],
  // Двое могут взяться с разных сторон одновременно: пса выпускает тот, кто успел первым.
  // Способ записан до анимации: после загрузки продолжается он же, выбрать заново нельзя.
  rear:[{set:{busWay:'rear'}},{goto:'BUS.open'}],
  door:[{set:{busWay:'door'}},{goto:'BUS.open'}]},
  props:[
   {id:'rear',act:'Пролезть внутрь',sub:'Разбитое заднее окно',script:'rear'},
   {id:'door',act:'Отпереть дверь',sub:'Передняя дверь автобуса',script:'door'}]},
 {id:'BUS.open',title:'Красный огонь',sub:'У автобуса',stage:'bridge',enter:'main',scripts:{main:[
  {cue:'busRear',when:f=>f.busWay==='rear'},{wait:2,when:f=>f.busWay==='rear'},
  {cue:'busDoor',when:f=>f.busWay==='door'},{wait:1.4,when:f=>f.busWay==='door'},{cue:'dogToMaxim',when:f=>f.busWay==='door'},{wait:1,when:f=>f.busWay==='door'},
  {goto:'BUS.free'}]}},
 {id:'BUS.free',title:'Красный огонь',sub:'Буран',stage:'bridge',enter:'main',scripts:{
  main:[
   {set:{buran:1}},
   {who:M_,text:'Ну привет. Говорили, последний автобус пустой ушёл.'},
   {who:A_,text:'Это Буран. В прошлый раз он меня за ногу цапнул.'},
   {who:M_,text:'За что?'},
   {who:A_,text:'Я через этот забор в школу лез. Он, в общем-то, на работе был.'},
   {cue:'dogLeaves'},{wait:1.6}],
  canopy:[{wait:.3},done('BUS','roof')]},
  props:[{id:'canopy',act:'Подняться по навесу',sub:'Второй этаж гостиницы',script:'canopy'}]},
 {id:'BUS.around',title:'Красный огонь',sub:'В обход',stage:'bridge',enter:'main',scripts:{
  main:[{cue:'watchman'},{wait:2}],
  canopy:[{wait:.3},done('BUS','roof')]},
  props:[{id:'canopy',act:'Подняться по навесу',sub:'Второй этаж гостиницы',script:'canopy'}]}
 );
 // Что меняется дальше. Для следующих сцен и для проверочного экрана в конце ветки.
 function effects(e,f){
  const L=[];
  if(e.from==='S04'){
   L.push('Вход в гостиницу: со стороны кухни');
   L.push(f.photoBack?'Максим вспомнит записку с оборота фотографии про чайник':'Максим спросит про синюю полоску на табличке');
   L.push(f.photoBack?'У решётки Аслан скажет про чайник':'У решётки Аслан узнает тележку по кривому колесу');
   if(f.photoBack)L.push('Имя Зары знакомо по записке ещё до разговора с ней');
   L.push(f.photo||f.map?'Галерея отмечена: напарника можно отправить к решётке':'Галерея не отмечена: сначала нужна схема с ключа')}
  if(e.from==='FREQ'){
   L.push(f.alarm?'Вход в гостиницу: с рынка, люди Грачёва уже знают о вас':'Вход в гостиницу: тихая боковая дверь, о вас не знают');
   L.push(f.nuts?'Рацию Рудина узнали по синим гайкам':'Чья это рация, осталось неизвестным');
   L.push('В диспетчерской Рудин попросит вернуть рацию')}
  if(e.from==='BUS'){
   L.push('Вход в гостиницу: через навес на второй этаж');
   L.push(f.buran?'Буран найдёт вас у районной школы':'Бурана выпустит сторож, у школы вы его не встретите')}
  return L}
 // Точки старта для сцен, которые идут без перерыва: играющих не переставляем, загрузившихся и погибших ставим.
 const stay=points=>P.mode==='walk'?null:points;
 const api={effects,stay,RESERVED:['gate','turn','musa','rec']};
 if(node){module.exports=api;return}
 window.TISHINA_BRANCHES=api;
 // Стенд — обычный осмотр предмета. Разговор начинается, когда фото взяли в руки, надпись — когда его перевернули.
 setInterval(()=>{const c=STORY.core,i=STORY.item;if(!c||MD!==MODES.story||c.S.scene!=='S04'||i?.id!=='gallery')return;
  const go=id=>{if(c.open(c.prop(id)))STORY.send({a:'use',id})};
  go('photo');if(Math.cos(i.y)*Math.cos(i.x)<-.6)go('back')},150);
})();
