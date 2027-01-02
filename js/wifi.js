// Тот же протокол матча работает в браузере хозяина и в приложении.
// Поиск видит только объявления открытых игровых комнат. Роутер может их не пропускать.
const WIFI=(()=>{
 const native=window.tvLan,query=new URLSearchParams(location.search);
 const web=location.protocol==='http:'&&/^(?:localhost$|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|.*\.local$)/.test(location.hostname);
 const self=web&&/^(?:localhost|127\.0\.0\.1)$/.test(location.hostname);
 const paramsLocal=query.get('wifi')==='1';
 const nearby=new Map();
 let local=paramsLocal||web&&!query.has('p2p')||!!native&&!query.get('room'),busy=false,search=false,endpoint=null,seq=0,active=null,expiry=0;
 let label='',copyTimer=0;
 const status=text=>{clearTimeout(copyTimer);$('nErr').textContent=text};
 const validCode=c=>/^[A-Z0-9]{4,6}$/.test(c);
 function validIP(ip){
  return /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|127\.0\.0\.1$)/.test(ip)&&/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)&&ip.split('.').every(n=>+n<256);
 }
 function parse(s){
  try{
   const u=new URL(s.trim()),code=(u.searchParams.get('room')||'').toUpperCase();
   if(u.protocol!=='http:'||u.username||u.password||!validIP(u.hostname)||!validCode(code)||+u.port<1024||
     !['/','/index.html'].includes(u.pathname))return null;
   return {room:code,port:+u.port,ip:u.hostname,map:u.searchParams.get('map')==='2'?2:1};
  }catch{return null}
 }
 function save(info){
  endpoint=info;
  try{if(info)sessionStorage.setItem('tv_wifi',JSON.stringify(info));else sessionStorage.removeItem('tv_wifi')}catch{}
 }
 function restore(code){
  try{
   const x=JSON.parse(sessionStorage.getItem('tv_wifi'));
   if(x&&x.room===code&&validIP(x.ip)&&x.port>=1024&&x.port<65536)return x;
  }catch{}
  return null
 }
 function found(x){
  if(!search||!validCode(x.room)||!validIP(x.ip)||x.port<1024||x.port>65535)return;
  const k=x.ip+':'+x.port+'/'+x.room;
  if(nearby.has(k)){nearby.get(k).seen=performance.now();return}
  if(nearby.size>=12)return;
  const item=document.createElement('button');
  item.type='button';item.className='nearRoom';
  for(const s of [x.room,x.ip,'Войти →']){
   const el=document.createElement('span');el.textContent=s;item.append(el)
  }
  item.onclick=()=>join(false,x);
  nearby.set(k,{data:x,item,seen:performance.now()});$('wifiRooms').append(item);
  $('wifiEmpty').hidden=true;
 }
 function browse(){
  const want=!!native&&local&&!NET.on&&!busy&&$('menu').dataset.p==='net'&&G.state==='menu';
  if(search===want)return;
  search=want;native.browse(want);clearInterval(expiry);
  nearby.clear();$('wifiRooms').replaceChildren();$('wifiEmpty').hidden=false;
  if(want)expiry=setInterval(()=>{
   for(const [k,x] of nearby)if(performance.now()-x.seen>6800){nearby.delete(k);x.item.remove()}
   $('wifiEmpty').hidden=!!nearby.size
  },1300)
 }
 const inMatch=()=>NET.live()&&G.state!=='end'||G.state==='play'||G.state==='pause';
 // Из открытой комнаты тоже можно перейти к другому способу игры. Пустая
 // закрывается сразу, а если в ней есть друзья, нужно второе нажатие.
 let sure=0;
 function select(lan){
  if(busy)return;
  if(NET.on){
   if(local===lan||inMatch())return;
   if(NET.peers.size&&performance.now()>sure){
    sure=performance.now()+6000;
    status('В комнате есть друзья. Нажми ещё раз, чтобы '+(NET.host&&local?'закрыть её':'выйти из неё')+' и перейти '+(lan?'на Wi-Fi.':'на интернет.'));$('nErr').scrollIntoView({block:'nearest'});return
   }
   sure=0;leave()
  }
  if(local!==lan)$('nJoin').value='';
  local=lan;status('');render()
 }
 // «Назад» из комнаты без друзей возвращает к выбору Wi-Fi или интернета.
 const backToChoice=()=>NET.on&&!NET.peers.size&&!inMatch()&&G.state==='menu';
 function back(){
  if(busy)return;
  if(!backToChoice())return setPage(STORYMENU.on()&&G.state==='menu'?'camp':'');
  leave();status('');render();$('bck3').focus({preventScroll:true})
 }
 function botTrack(n){
  $('sBots').style.setProperty('--room-fill',100*n/Number($('sBots').max)+'%')
 }
 function render(){
  const inRoom=NET.on;STORYMENU.render();
  const pill=document.querySelector('#deck .dLan');
  if(pill)pill.textContent=local?'Wi-Fi':'Интернет';
  botTrack(inRoom&&!NET.host&&NET.cfg?NET.cfg.bots:SET.bots);
  $('wifiTabs').hidden=inRoom&&inMatch();
  $('bck3').textContent=inRoom&&!backToChoice()?'В главное меню':'Назад';
  $('wifiTabs').querySelectorAll('button').forEach(b=>{
   b.setAttribute('aria-pressed',String(local===(b.id==='wifiTab')));b.disabled=busy
  });
  $('wifiBadge').hidden=!inRoom;
  $('wifiBadge').textContent=local?'Wi-Fi':'Интернет';
  $('net').classList.toggle('inRoom',inRoom);
  $('net').classList.toggle('wireless',local);
  $('nNew').disabled=$('nEnt').disabled=$('nJoin').disabled=busy;
  $('wifiSearch').hidden=!native||!local;
  $('wifiHelp').hidden=!local||!!native||web;
  $('nNew').parentElement.hidden=local&&!native&&!self;
  $('nNew').textContent=local?'Создать комнату Wi-Fi':'Создать комнату';
  const short=!local||web;
  $('nJoin').maxLength=short?6:240;
  $('nJoin').placeholder=short?'Код':native?'Ссылка или код найденной комнаты':'Ссылка от хозяина';
  $('nJoin').setAttribute('aria-label',$('nJoin').placeholder);
  $('nHow').textContent=!local?'Создай комнату и отправь код другу. Для подключения нужен интернет. Игроки видят сетевые адреса друг друга.':
    native?'Комнату увидят игроки в этой сети. Друг может войти и по ссылке в браузере на компьютере.':
    self?'Создай комнату и отправь ссылку другу в той же сети Wi-Fi. Оставь окно сервера открытым до конца матча.':
    web?'Введи код комнаты от хозяина этой сети.':'Чтобы присоединиться, открой ссылку друга в браузере или вставь её ниже.';
  if(!local&&web&&!window.isSecureContext){
   $('nNew').parentElement.hidden=true;$('nJoinRow').hidden=true;
   $('nHow').textContent='Для игры через интернет открой приложение или index.html на своём компьютере.'
  }else $('nJoinRow').hidden=false;
  browse()
 }
 function channel(){
  if(!native)return new WebSocket('ws://'+location.host+'/ws');
  if(!endpoint)throw Error('Открой ссылку хозяина комнаты.');
  const n=++seq;
  const socket=active={n,readyState:0,send:s=>native.send(n,s),close(){
    if(socket.readyState===3)return;
    socket.readyState=3;native.close(n);if(active===socket)active=null;
  }};
  native.open(n,{room:endpoint.room,port:endpoint.port,ip:endpoint.ip});return socket;
 }
 native?.handlers((n,type,data)=>{
  const w=active;if(!w||w.n!==n)return;
  if(type==='open'){w.readyState=1;w.onopen?.()}
  if(type==='message')w.onmessage?.({data});
  if(type==='close'||type==='error'){
   active=null;w.readyState=3;
   if(type==='error')w.onerror?.();
   w.onclose?.();
  }
 },found);
 function connected(){
  if(local&&endpoint?.owner)native?.advertise(NET.room);
 }
 function clear(){
  if(!local)return;
  const own=endpoint?.owner;save(null);
  if(own)native?.stop().catch(()=>{});
 }
 function invite(N){
  const ep=endpoint;
  const show=local&&N.ips.length>1&&(ep?.owner||self);
  const list=$('wifiAddress');
  if(show&&list.dataset.all!==N.ips.join(',')){
   list.replaceChildren(...N.ips.filter(validIP).map(ip=>new Option(ip,ip)));
   list.dataset.all=N.ips.join(',');
  }
  list.hidden=!show;
  const serverIP=(show&&list.value)||N.ips.find(x=>!x.startsWith('127.'))||'127.0.0.1';
  const ip=ep?(ep.owner?serverIP:ep.ip):self?serverIP:location.hostname;
  const port=ep?.port||location.port;
  const address='http://'+ip+':'+port+'/?map='+N.cfg.map+'&room='+N.room+'&wifi=1';
  const value=local?address:(location.protocol==='file:'?SITE:location.origin+location.pathname.replace(/index\.html$/,''))+'?map='+N.cfg.map+'&room='+N.room+(web?'&p2p=1':'');
  if(value!==label){$('nLink').value=label=value;$('nLink').title=value;$('wifiCopy').textContent='Копировать'}
  $('nLinkLabel').textContent=local?'Ссылка для друзей в этой сети':'Ссылка для друга';
  $('wifiNote').hidden=!local;
  $('wifiNote').textContent=local&&/^127\./.test(ip)?'Подключись к Wi-Fi. Сейчас этот адрес работает только на твоём компьютере.':
    ep?.owner?'Выход из комнаты на этом Mac отключит всех игроков.':self?'Пока идёт матч, оставь сервер запущенным.':'';
  $('wifiNote').hidden=!local||!$('wifiNote').textContent;
  $('nOut').textContent=local&&ep?.owner?'Закрыть комнату':'Выйти из комнаты';
 }
 async function copy(){
  const input=$('nLink');input.select();
  let copied=false;
  try{await navigator.clipboard.writeText(input.value);copied=true}catch{try{copied=document.execCommand('copy')}catch{}}
  $('wifiCopy').textContent=copied?'Скопировано':'Копировать';
  status(copied?'':'Ссылка выделена. Скопируй её с клавиатуры.');
  copyTimer=setTimeout(()=>{$('wifiCopy').textContent='Копировать'},2200)
 }
 async function join(make=false,entry=null,resume=false,tries=8){
  if(busy||NET.on)return;
  let code=entry?.room||(make?newCode():$('nJoin').value.trim().toUpperCase());
  if(!make&&!entry&&local&&!web){
   entry=parse($('nJoin').value);
   const choices=[...nearby.values()].filter(r=>r.data.room===code);
   if(!entry&&choices.length===1)entry=choices[0].data;
   if(!entry)return status(native?'Выбери комнату из списка или вставь полную ссылку от хозяина.':'Вставь ссылку на комнату в локальной сети.');
   code=entry.room
  }
  if(!validCode(code))return status('Проверь код комнаты.');
  if(local&&!native&&!web){
   if(!entry)return status('Запусти локальный сервер через файл для своего компьютера.');
   location.href='http://'+entry.ip+':'+entry.port+'/?map='+entry.map+'&room='+code+'&wifi=1';return
  }
  busy=true;render();status(make&&local?'Создаю комнату…':resume&&!local&&P2P.wasIn(code)?'Возвращаюсь в комнату '+code+'. Если у хозяина карта ещё грузится, подожди, вход произойдёт сам…':'Подключаюсь…');
  try{
   if(!resume)audioInit();
   if(local&&native){
    const addr=make?await native.host(code):entry;
    if(!addr||addr.error)throw Error(addr?.error||'Не удалось открыть локальную комнату.');
    save(addr);
   }
   $('nJoin').blur();
   await NET.open(code,make);
   status('');
  }catch(e){
   const why=typeof e==='string'?e:e?.message||'Не удалось подключиться.';
   clear();status(why);
   // после смены карты заходим сами, пока комната нас ждёт
   if(resume&&!local&&tries&&(P2P.wasHost(code)||P2P.wasIn(code))){
    const w=NET.ws;status(why+'. Пробую ещё раз…');
    setTimeout(()=>{if(!NET.on&&NET.ws===w)join(P2P.wasHost(code),entry,true,tries-1)},3000)
   }
  }finally{busy=false;render()}
 }
 function restoreRoom(code){
  setPage('net',0);
  if(!code)return;
  if(!validCode(code)){status('Проверь код комнаты.');return}
  const ep=local&&native?restore(code):null;
  if(native&&local&&!ep){status('Вставь ссылку от хозяина комнаты заново.');return}
  if(!native||!local)$('nJoin').value=code;
  join(local?!!ep?.owner:P2P.wasHost(code),ep||{room:code},true)
 }
 function leave(){
  const w=NET.ws;TALK.leave();NET.on=false;P2P.noHost();NET.url();NET.peers.clear();
  if(w){w.onclose=null;w.close()}
  clear();NET.play=null;$('nJoin').value='';lobby('')
 }
 function init(){
  // Группируем общие настройки матча, оставляя исходные поля и события.
  const options=document.createElement('section');
  options.id='roomOptions';
  const title=document.createElement('h3');
  title.textContent='Параметры матча';
  options.append(title,$('nCfg'),$('nFf'),$('nGm'),$('nQ'));
  $('nTk').after(options);
  $('sBots').addEventListener('input',event=>botTrack(event.target.value));
  $('wifiTab').onclick=()=>select(true);$('internetTab').onclick=()=>select(false);
  $('nNew').onclick=()=>join(true);$('nEnt').onclick=()=>join();
  $('nJoin').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();join()}};
  $('wifiAddress').onchange=()=>invite(NET);
  $('nLink').onclick=$('wifiCopy').onclick=copy;
  $('nOut').onclick=leave;render();
 }
 return {init,render,back,browse,channel,connected,clear,invite,restoreRoom,local:()=>local,
  boot(){const c=query.get('room');if(c||paramsLocal)restoreRoom(c?.toUpperCase())},
  sync(q,room){if(room&&local)q.set('wifi','1');else q.delete('wifi');if(room&&!local&&web)q.set('p2p','1');else q.delete('p2p')}
 };
})();
