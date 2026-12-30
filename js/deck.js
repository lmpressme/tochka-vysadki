/* Local profile preferences. The match remains authoritative for teams, mode and map. */
const DECK=(()=>{
 const menu=$('menu'),byClass=q=>menu.querySelectorAll(q);
 const profiles={
  aslan:{name:'Аслан',voice:'ce',kit:'swat',origin:'Чечня'},
  maxim:{name:'Максим',voice:'ru',kit:'mc',origin:'Россия'}
 };
 const masks={none:'Без маски',black:'Чёрная',olive:'Олива'};
 const faceOption=()=>SET.mask?SET.maskColor:'none';
 const lang=k=>k==='ru'?'Русский':'Чеченский';
 const outfit=k=>k==='swat'?'SWAT':'Мультикам';
 const guns={
  karst:['KARST Nightfall','Пистолет-пулемёт'],mp5:['MP5','Пистолет-пулемёт'],
  m4:['M4A1','Штурмовая винтовка'],awp:['AWP','Снайперская винтовка'],kar98:['Kar98k','Снайперская винтовка']
 };
 const main=document.createElement('div');main.id='deck';
 let stage=null,preview=null,previewId=0,screen='play',current='';
 const thumbs={};
 const icons={
  fabric:'<path d="m3 5 6-2 3 3 3-3 6 2 2 7-5 2-1-3v10H7V11l-1 3-5-2zM8 15h8M9 10h6"/>',
  mag:'<path d="M3 19V9l2-5 2 5v10zm7 0V9l2-5 2 5v10zm7 0V9l2-5 2 5v10zM3 16h4m3 0h4m3 0h4"/>',
  crest:'<path d="m12 1 9 4v8l-2 4-7 5-7-5-2-4V5zM6 8l6 4 6-4M6 12l6 4 6-4"/>',
  keys:'<rect x="1" y="5" width="22" height="14" rx="1"/><path d="M4 9h1m3 0h1m3 0h1m3 0h1m2 0h1M4 12h1m3 0h1m3 0h1m3 0h1m2 0h1M7 15h10"/>',
  wing:'<path d="M4 4H0l8 10h4L6 7h4l2 3 2-3h4l-6 7h4l8-10h-9l-3 4-3-4zM8 15l4 5 4-5h-2l-2 2-2-2z" fill="currentColor" stroke="none"/>',
  drop:'<path d="M2 11a10 9 0 0 1 20 0M2 11q2-2 5 0 2-2 5 0 3-2 5 0 3-2 5 0M7 11l3 7h4l3-7M2 11l8 7m12-7-8 7M10 18v4h4v-4M7 11Q7 5 12 2q5 3 5 9"/>',
  flag:'<path d="M3 21L15 3m-6 0 12 18M15 3l6 3-3.5 5L12 8M9 3L3 6l3.5 5L12 8"/>',
  sound:'<path d="M2 10h4l5-5v14l-5-5H2zm13-2a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  config:'<path d="M4 7h3m4 0h9M4 17h9m4 0h3"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
  right:'<path d="m9 5 7 7-7 7"/>',check:'<path d="m4 12 5 5L20 6"/>',
  squad:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20q0-6 7-6t7 6m-1-15a3 3 0 0 1 0 6m2 3q5 1 5 6"/>',
  pin:'<path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Z"/><circle cx="12" cy="9" r="2.25"/>',
  shuffle:'<path d="M2 6h3c6 0 7 12 13 12h4M2 18h3q2 0 4-3M15 9q1-3 4-3h3m-4-4 4 4-4 4m0 4 4 4-4 4"/>',
  run:'<path d="m4 6 5 6-5 6m7-12 5 6-5 6m6-12 5 6-5 6"/>',
  drag:'<path d="M9 14c-3-.3-6-1-6-3 0-4 18-4 18 0 0 2.5-4 3-7 3m2-3-3 3 3 3M12 4v14" />',
  voice:'<path d="M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-9v4"/>',
  user:'<path d="M4 21a8 7 0 0 1 16 0M7 8a5 5 0 1 0 10 0A5 5 0 1 0 7 8"/>'
 };
 const icon=(n)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+icons[n]+'</svg>';
 const arrow=icon('right'),check='<i class="yes">'+icon('check')+'</i>';
 const section=(n,txt)=>'<div class="groupTitle"><span>'+txt+'</span><i></i><small>'+n+'</small></div>';
 const b=(k,value,txt)=>'<button type="button" data-'+k+'="'+value+'">'+txt+'</button>';
 main.innerHTML=`
  <header class="dHead">
    <div class="dBrand"><strong>ТОЧКА ВЫСАДКИ</strong></div>
    <nav aria-label="Главное меню"><button id="dResume" type="button">Назад</button><kbd>Q</kbd>${b('screen','play','Играть')}${b('screen','gun','Оружие')}${b('screen','actor','Бойцы')}${b('to','net','По сети<span class="dLan">Wi-Fi</span>')}<button type="button" id="dSettings">Профиль</button>${b('to','set','Настройки')}<kbd>E</kbd></nav>
    <button class="dName" type="button" id="editCall" title="Изменить позывной">${icon('crest')}<b id="callText"></b></button>
    <div class="dStatus"><button data-to="net">${icon('squad')}<span id="dTeam"></span></button><button data-to="actor">${icon('voice')}<span id="dBank"></span></button><button data-to="set">${icon('config')}Настройки</button></div>
  </header>
  <div id="turnOperator" tabindex="0" role="group" aria-label="Повернуть бойца мышью или стрелками. Двойной щелчок возвращает исходный ракурс"></div>
  <div class="dLeft">
   <section class="dPage" data-panel="play">
    ${b('mode','br','<span><b>Королевская битва</b><small>Ищи снаряжение и уходи от зоны. Останься в живых последним.</small></span>')}
    ${b('mode','ctf','<span><b>Захват флага</b><small>Доставь флаг на базу трижды. Броня восстанавливается сама.</small></span>')}
    <div class="dMap" role="group" aria-label="Карта">${b('map','1','<b>Горный двор</b>'+check)}${b('map','2','<b>Порт</b>'+check)}</div>
    <div id="flagKit" class="flagKit" role="group" aria-label="Оружие на весь матч" hidden>${Object.keys(guns).map(k=>b('gun',k,k==='karst'?'KARST':guns[k][0])).join('')}</div>
    <label class="dBots" for="dCount"><span>Боты</span><input type="range" id="dCount" min="0" max="30" step="1"><output for="dCount" id="dValue"></output></label>
   </section>
   <section class="dPage" data-panel="gun">
    ${section('05','Выбор оружия')}
    <div id="weapList">${Object.entries(guns).map(([k,[name,kind]],i)=>b('gun',k,'<small>0'+(i+1)+'</small><span><b>'+name+'</b><small>'+kind+'</small></span>'+check)).join('')}</div>
    <p id="dNote"></p>
   </section>
   <section class="dPage" data-panel="actor">
    ${section('01','Боец')}
    <div class="dPeople">${Object.entries(profiles).map(([k,q])=>b('operator',k,'<span><b>'+q.name+'</b><small id="label'+k+'"></small></span>'+check)).join('')}</div>
    ${section('02','Экипировка')}
    <div class="split">${b('kit','swat','SWAT')}${b('kit','mc','Мультикам')}</div>
    <label class="autoMix hatRow"><input type="checkbox" id="dHelmet">Каска</label>
    ${section('03','Балаклава')}
    <div class="maskChoices" id="dMask" role="group" aria-label="Балаклава">${Object.entries(masks).map(([k,label])=>b('face',k,'<i></i>'+label)).join('')}</div>
    ${section('04','Озвучка')}
    <div class="split">${b('voice','ce','Чеченская')}${b('voice','ru','Русская')}</div>
    <button id="mixNow">${icon('shuffle')}Случайный образ</button>
    <label class="autoMix"><input type="checkbox" id="dRandom">Случайный боец каждый матч</label>
   </section>
  </div>
  <aside class="dRight">
   <button class="plate" id="dGun" data-to="gun">
    <span class="plateHead"><span><span id="dGunTitle">Оружие</span> <b id="dModel"></b></span>${arrow}</span>
    <span class="weaponArt"><canvas id="dThumb" width="640" height="190"></canvas><span class="dAmmo">${icon('mag')}<small id="dMag"></small></span></span>
   </button>
   <div class="plate" id="stats"></div>
   <div class="plate dFighter">
    <button class="dIdentity" data-to="actor">
      <span class="plateHead"><span>Боец <b id="dPerson"></b></span>${arrow}</span>
      <span class="plateLabel"><span>Экипировка <b id="dUniform"></b></span>${icon('fabric')}</span>
    </button>
    <button type="button" class="plateLabel gearCycle" id="nextMask" title="Сменить балаклаву"><span>Балаклава <b id="maskValue"></b></span>${arrow}</button>
    <button type="button" class="plateLabel gearCycle" id="nextHelmet" title="Снять или надеть каску"><span>Каска <b id="helmetValue"></b></span>${arrow}</button>
    <button class="testVoice" id="hearMe" title="Прослушать реплику"><span>Озвучка <b id="dLanguage"></b></span>${icon('sound')}</button>
   </div>
  </aside>
  <button id="deckBack" data-to="play">Вернуться в лобби ${arrow}</button>
  <footer class="dFoot">
   <div class="dPrompt"><kbd id="dShortcut">↵</kbd><span id="dAction">Начать матч</span></div>
   <div class="rotateNote">${icon('drag')}Повернуть бойца</div>
   <button class="dOptions" data-to="set">${icon('config')}Настройки</button>
   <div class="location">${icon('keys')}<span><span id="dPlace"></span><em>${freightMark} · 2.4.2</em></span></div>
  </footer>`;
 menu.append(main);
 for(let j=1;j<=2;j++)menu.style.setProperty('--world'+j,'url("'+PANORAMA['aerial'+j]+'")');
 menu.style.setProperty('--view','url("'+PANORAMA['base'+MAPID]+'")');
 const show=(name)=>{
  screen=name;main.dataset.screen=screen;
  markTab();
  byClass('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==name);
  $('dShortcut').textContent=name==='play'?'Enter':'Esc';
  $('dAction').textContent=name==='play'?'Начать матч':'Назад';
  if(stage)stage.reset();
  refresh()
 };
 const pressed=(btn,on)=>btn.setAttribute('aria-pressed',String(!!on));
 // Each operator remembers changes to their own uniform and voice.
 if(!Object.hasOwn(profiles,SET.operator))SET.operator='aslan';
 if(!SET.profiles||typeof SET.profiles!=='object'||Array.isArray(SET.profiles))SET.profiles={};
 for(const [k,p] of Object.entries(profiles)){
  const old=SET.profiles[k]||{};
  SET.profiles[k]={kit:['mc','swat'].includes(old.kit)?old.kit:p.kit,voice:['ce','ru'].includes(old.voice)?old.voice:p.voice,mask:old.mask===true,maskColor:old.maskColor==='olive'?'olive':'black',helmet:old.helmet!==false}
 }
 function loadPerson(){
  const p=SET.profiles[SET.operator];SET.kit=p.kit;SET.language=p.voice;SET.mask=!!p.mask;SET.maskColor=p.maskColor;SET.helmet=p.helmet;
  useVoice(p.voice);
  if(stage)setKit()
 }
 loadPerson();
 function select(field,value){
  stopVoice();
  if(field==='operator')SET.operator=value;
  else if(field==='face'){
   const p=SET.profiles[SET.operator];
   p.mask=value!=='none';if(p.mask)p.maskColor=value;
  }else SET.profiles[SET.operator][field]=value;
  loadPerson();saveSet();refresh();
  if(stage)stage.reset()
 }
 function shuffle(){
  const ids=Object.keys(profiles),n=ids.length*2;
  const next=ids.indexOf(SET.operator)*2+(SET.kit==='mc'?1:0);
  const i=(next+1+Math.floor((n-1)*Math.random()))%n;
  SET.operator=ids[Math.floor(i/2)];select('kit',i%2?'mc':'swat')
 }
 function stopVoice(){
  LobbyMusic.preview(false);
  if(preview){preview.onended=null;preview.stop();preview.disconnect();preview=null}
  $('hearMe').classList.remove('playing');$('listenVoice').classList.remove('playing')
 }
 const samples=['spot','reload','kill','land','jump','win'];
 function listen(){
  if(preview){stopVoice();return}
  audioInit();useVoice(SET.language);
  const src=preview=AC.createBufferSource();
  src.buffer=pickN(VO[samples[previewId++%samples.length]]);src.connect(master);
  $('hearMe').classList.add('playing');$('listenVoice').classList.add('playing');
  src.onended=()=>{if(preview===src)stopVoice()};LobbyMusic.preview(true);src.start()
 }
 function refresh(){
  const mode=NET.on&&!NET.host&&NET.cfg?NET.cfg.mode:SET.mode;
  const bots=NET.on&&!NET.host&&NET.cfg?NET.cfg.bots:SET.bots;
  const values={mode,map:MAPID,gun:SET.primary,operator:SET.operator,kit:SET.kit,voice:SET.language,face:faceOption()};
  for(const [key,v] of Object.entries(values)){
   for(const x of main.querySelectorAll('button[data-'+key+']')){
    pressed(x,String(v)===x.dataset[key]);
    if(key==='mode'||key==='map')x.disabled=NET.on&&!NET.host
   }
  }
  for(const x of byClass('[name=kit]'))x.checked=x.value===SET.kit;
  for(const x of byClass('[name=language]'))x.checked=x.value===SET.language;
  $('callText').textContent=SET.name||profiles[SET.operator].name;$('dPlace').textContent=MAPID===1?'Горный двор':'Порт';
  $('flagKit').hidden=mode!=='ctf';
  $('dGunTitle').textContent=mode==='ctf'?'На старте':'Оружие';
  $('dGun').title=mode==='ctf'?'Выбрать оружие на весь матч':'Выбрать оружие для первого кейса';
  $('dNote').textContent=mode==='ctf'?'Оружие остаётся после возрождения. Броня начнёт восстанавливаться через 5 с без урона.':'Это оружие будет в первом открытом тобой кейсе.';
  $('dCount').value=bots;$('dCount').disabled=NET.on&&!NET.host;
  $('dCount').style.setProperty('--v',bots/30*100+'%');
  $('dValue').textContent=String(bots);
  $('dAction').textContent=screen==='play'?(NET.on?'Комната':'Начать матч'):'Назад';
  if(G.state==='menu')$('go').textContent=NET.on?'В комнату':'Играть';
  $('dTeam').textContent=NET.on?'В комнате · '+(NET.list().length+1):'Комната';
  $('dBank').textContent=lang(SET.language);
  $('maskValue').textContent=masks[faceOption()];
  $('helmetValue').textContent=SET.helmet?'Надета':'Снята';
  $('dPerson').textContent=profiles[SET.operator].name;
  $('dUniform').textContent=outfit(SET.kit);
  $('dLanguage').textContent=(SET.language==='ce'?'Чеченская':'Русская')+(SET.voice?'':' · выкл.');
  $('dRandom').checked=!!SET.shuffle;$('dHelmet').checked=SET.helmet!==false;
  for(const k of Object.keys(profiles))$('label'+k).textContent=lang(SET.profiles[k].voice);
  $('dModel').textContent=guns[SET.primary][0];$('dMag').textContent=PRIMARY[SET.primary].mag+' патр.';
  if(stage&&current!==SET.primary){
   current=SET.primary;
   const g=PRIMARY[current];
   $('stats').innerHTML='<span class="plateHead">Характеристики</span>'+[['Урон',g.dmg],['Темп',g.rpm+' выстр./мин'],['Прицеливание',Math.round(g.adsT*1000)+' мс']].map(([x,y])=>'<span>'+x+'<b>'+y+'</b></span>').join('');
   portrait(current)
  }
 }
 function launch(){
  stopVoice();stage?.release();
  if(SET.shuffle){
   SET.operator=pick(Object.keys(profiles));
   loadPerson();refresh()
  }
  show('play');menu.removeAttribute('data-home')
 }
 // Orthographic portrait uses the same detailed pickup in a small offscreen buffer.
 function portrait(id){
  const c=$('dThumb').getContext('2d'),w=c.canvas.width,h=c.canvas.height;
  if(!thumbs[id]){
   const m=makePickupGun(id),s=new T.Scene();
   m.rotation.set(-.11,Math.PI*.5,.02,'YXZ');m.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(m),size=box.getSize(V3());
   m.position.sub(box.getCenter(V3()));s.add(m);
   const span=Math.max(size.x*h/w,size.y)*.55;
   const a=new T.OrthographicCamera(-span*w/h,span*w/h,span,-span,.01,5);
   a.position.z=-1.4;a.lookAt(0,0,0);
   const key=new T.DirectionalLight(0xfff7e4,4.2);key.position.set(-1,3,-2);
   const rim=new T.DirectionalLight(0xbde4ff,3.8);rim.position.set(1,4,3);
   s.add(key,rim,new T.HemisphereLight(0xffffff,0xbdcad7,1.6));
   const buf=new T.WebGLRenderTarget(w,h,{samples:2});
   buf.texture.colorSpace=T.SRGBColorSpace;
   const pix=new Uint8Array(w*h*4),old=R.getRenderTarget(),alpha=R.getClearAlpha(),icolor=R.getClearColor(new T.Color());
   R.setRenderTarget(buf);R.setClearColor(0,0);R.clear();R.render(s,a);R.setRenderTarget(old);
   R.readRenderTargetPixels(buf,0,0,w,h,pix);R.setClearColor(icolor,alpha);buf.dispose();
   const data=c.createImageData(w,h);
   for(let i=0;i<h;i++)data.data.set(pix.subarray(i*w*4,(i+1)*w*4),(h-i-1)*w*4);
   thumbs[id]=data
  }
  c.putImageData(thumbs[id],0,0)
 }
 function render(dt){
  if(!stage){stage=makeDeckStage();show('play')}
  if(!menu.hasAttribute('data-home')){menu.setAttribute('data-home','');refresh();LobbyMusic.enter()}
  stage.render(dt)
 }
 function navigate(q){
  if(q==='set'||q==='net'){stopVoice();setPage(q);return}
  if(menu.dataset.p)setPage('',0);
  show(q)
 }
 $('dResume').onclick=()=>setPage();
 function markTab(){
  const page=menu.dataset.p;
  for(const item of main.querySelectorAll('nav [data-screen],nav [data-to]')){
   if((page?item.dataset.to===page:item.dataset.screen===screen))item.setAttribute('aria-current','page');
   else item.removeAttribute('aria-current');
   if(item.dataset.screen)pressed(item,!page&&item.dataset.screen===screen)
  }
 }
 new MutationObserver(markTab).observe(menu,{attributes:true,attributeFilter:['data-p']});
 main.addEventListener('click',ev=>{
  const x=ev.target.closest('button');if(!x)return;
  const a=x.dataset;
  if(a.screen||a.to){navigate(a.screen||a.to);return}
  if(a.mode||a.map||a.gun){
   const key=a.mode?'gmode':a.map?'gmap':'primary';
   const r=menu.querySelector('input[name='+key+'][value="'+(a.mode||a.map||a.gun)+'"]');
   if(!r.checked&&!r.disabled){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}
   refresh();return
  }
  for(const k of ['operator','kit','voice','face'])if(a[k])select(k,a[k])
 });
 $('dHelmet').onchange=()=>select('helmet',$('dHelmet').checked);
 $('nextMask').onclick=()=>{
  const ids=Object.keys(masks);select('face',ids[(ids.indexOf(faceOption())+1)%ids.length])
 };
 $('nextHelmet').onclick=()=>select('helmet',!SET.helmet);
 $('dRandom').onchange=()=>{SET.shuffle=$('dRandom').checked;saveSet()};
 $('mixNow').onclick=shuffle;
 $('hearMe').onclick=$('listenVoice').onclick=listen;
 $('dSettings').onclick=()=>$('editCall').click();
 $('editCall').onclick=()=>{navigate('set');SETTINGS.show('game');$('sName').focus()};
 $('dCount').oninput=()=>{const b=$('sBots');b.value=$('dCount').value;b.dispatchEvent(new Event('input'));refresh()};
 $('dCount').onchange=()=>$('sBots').dispatchEvent(new Event('change'));
 for(const x of byClass('[name=language]'))x.onchange=()=>select('voice',x.value);
 addEventListener('keydown',ev=>{
  if(G.state!=='menu'||menu.dataset.p||ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey)return;
  if(['KeyQ','KeyE'].includes(ev.code)&&!ev.target.matches('input[type="text"],textarea')){
   const tabs=['play','gun','actor'];
   show(tabs[(tabs.indexOf(screen)+(ev.code==='KeyQ'?2:1))%3]);ev.preventDefault()
  }
  if(ev.key==='Escape'&&screen!=='play'){show('play');ev.preventDefault()}
  if(ev.key==='Enter'&&screen==='play'&&!ev.target.closest('button,select,input,textarea')){ev.preventDefault();$('go').click()}
 });
 return {render,launch,refresh,select,stopVoice,leave(){LobbyMusic.leave();menu.removeAttribute('data-home');stopVoice();stage?.release()}};
})();
