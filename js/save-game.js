/* ===== СКАЧАТЬ ЗАРАНЕЕ =====
   Только для сайта. Вся игра и обе карты остаются в браузере, в следующий раз качаются лишь изменившиеся файлы.
   Фоном это происходит и без кнопки. Кнопка показывает ход, проверяет, что сохранилось всё,
   и просит браузер не выбрасывать игру при нехватке места. */
const SAVE=(()=>{
 const on=!!(window.MAPV&&window.MAPB&&window.caches&&navigator.serviceWorker),NAME='tochka-vysadki';
 const full=s=>new URL(s,document.baseURI).href;
 let button,state='idle',shown=-1;
 const files=()=>{
  const other=3-MAPID,L=[...document.querySelectorAll('script[src*="?v="],link[href*="?v="],audio[src*="?v="]')].filter(x=>!x.src?.startsWith('blob:'));
  const data=new Map(L.map(x=>[x.src||x.href,+x.dataset.b||2000]));
  for(const [path,[v,n]] of Object.entries(window.CHAPTER_FILES||{}))data.set(full(path+'?v='+v),n);
  return[...Array.from(data,([u,n])=>({u,n})),{u:full(`assets/map${other}.js?v=`+MAPV[other]),n:MAPB[other]}]
 };
 const missing=async()=>{const c=await caches.open(NAME),L=files(),has=new Set((await c.keys()).map(k=>k.url));return L.filter(f=>!has.has(f.u))};
 const icon={
  idle:'M12 3v11m-4.5-4.5L12 14l4.5-4.5M4 17v4h16v-4',done:'M4 12.5l5.2 5L20 6.5'
 };
 function draw(p=0){
  if(!button)return;
  const text=state==='busy'?'Скачиваю '+p+'%':state==='done'?'Игра скачана':state==='fail'?'Не скачалось. Ещё раз':'Скачать заранее';
  button.dataset.state=state;button.style.setProperty('--p',p+'%');
  button.querySelector('path').setAttribute('d',icon[state==='done'?'done':'idle']);
  button.querySelector('span').textContent=text;button.setAttribute('aria-label',text);
  button.title=state==='done'?'Игра сохранена в этом браузере. Открывай по той же ссылке, после обновления докачаются только новые файлы.':
   state==='fail'?'Проверь интернет и свободное место. В приватном окне браузер может не сохранять игру.':
   state==='busy'?'Не закрывай вкладку, пока не дойдёт до конца.':'Сохранить всю игру в браузере, чтобы в следующий раз она открылась почти без загрузки.'
 }
 function set(s,p){if(s==='busy'&&state===s&&p===shown)return;state=s;shown=p;draw(p)}
 async function check(){if(state!=='busy'&&!(await missing()).length)set('done')}
 // Если 30 секунд ничего не происходит, перестаём ждать: кнопка предложит повторить.
 const STALL=30000,alive=p=>{let t;return Promise.race([p,new Promise((_,no)=>t=setTimeout(()=>no(Error('нет ответа')),STALL))]).finally(()=>clearTimeout(t))};
 async function fetchAll(){
  if(state==='busy'||state==='done')return;
  set('busy',0);
  try{
   navigator.storage?.persist?.().catch(()=>{});
   // Пока игра сама докачивает звуки и графику, не мешаем ей, только показываем общий ход.
   const L=files(),sum=L.reduce((a,f)=>a+f.n,0),other=L[L.length-1].n;
   let loading=true;const wait=LATE.done.then(()=>loading=false);
   const late=[...document.querySelectorAll('script[type="game/late"]')].reduce((a,x)=>a+ +x.dataset.b,0);
   let seen=-1,since=0;
   while(loading){if(LATE.percent!==seen){seen=LATE.percent;since=performance.now()}else if(seen<99&&performance.now()-since>STALL)throw Error('докачка стоит');set('busy',Math.floor((sum-other-late*(1-LATE.percent/100))/sum*100));await Promise.race([wait,new Promise(r=>setTimeout(r,250))])}
   const need=await alive(missing());let got=sum-need.reduce((a,f)=>a+f.n,0);
   const show=()=>set('busy',Math.min(99,Math.floor(got/sum*100)));show();
   const c=await alive(caches.open(NAME));
   for(const f of need){
    const r=await alive(fetch(f.u,{cache:'force-cache'}));if(!r.ok)throw Error(f.u+' '+r.status);
    const copy=r.clone(),saved=c.put(f.u,copy);saved.catch(()=>{});let n=0;
    const R=r.body.getReader();for(;;){const{done,value}=await alive(R.read());if(done)break;n+=value.length;got+=value.length;show()}
    await alive(saved);got+=f.n-n
   }
   if((await alive(missing())).length)throw Error('сохранилось не всё');
   set('done')
  }catch(e){console.warn('скачать заранее',e);set('fail')}
 }
 return{
  // Вызывается один раз, когда открылось меню.
  boot(){
   if(!on)return;
   button=document.createElement('button');button.id='saveGame';button.type='button';
   button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path/></svg><span role="status"></span>';
   button.onclick=e=>{if(e.detail)button.blur();fetchAll()};
   draw();document.querySelector('#deck .dBrand').append(button);check().catch(()=>{});
   navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.kept)check().catch(()=>{})});
   LATE.done.then(()=>navigator.serviceWorker.register('sw.js')).then(()=>navigator.serviceWorker.ready)
    .then(r=>r.active.postMessage({keep:files().map(f=>f.u)})).catch(()=>{})
  }
 }
})();
