/* Загрузка с процентами для сайта и для гостей по Wi-Fi: части игры качаются сразу все, а запускаются строго по порядку.
   Части с типом game/late меню не держат: они докачиваются уже после его открытия, см. js/late.js */
(async()=>{const sub=document.getElementById('sub'),L=[...document.querySelectorAll('script[type="game/part"]')],Q=[...document.querySelectorAll('script[type="game/late"]')];
 const size=A=>A.reduce((a,s)=>a+ +s.dataset.b,0),code=new URLSearchParams(location.search).get('room');
 const bar=document.createElement('div');bar.id='bootBar';bar.innerHTML='<b></b><div role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><span></span>';
 bar.firstChild.textContent=code?'Тебя ждут в комнате '+code.replace(/[^\w-]/g,'').slice(0,12).toUpperCase():'';document.body.append(bar);
 const all=size(L),t0=performance.now();let got=0,shown=-1;
 const show=()=>{const p=Math.min(99,Math.floor(got/all*100));if(p<=shown)return;shown=p;sub.textContent='Загрузка… '+p+'%';
  const d=(performance.now()-t0)/1000,left=Math.ceil(d*(all-got)/Math.max(1,got));bar.style.setProperty('--p',p+'%');bar.children[1].setAttribute('aria-valuenow',p);
  bar.lastChild.textContent='Загрузка '+p+'%'+(d>2&&p>2&&left>1?' · примерно '+(left<90?left+' с':Math.round(left/60)+' мин'):'')};show();
 const get=async(s,add)=>{const need=+s.dataset.b;for(let k=0;;k++){let n=0;try{const r=await fetch(s.src);if(!r.ok)throw Error(r.status);
   const R=r.body.getReader(),P=[];for(;;){const{done,value}=await R.read();if(done)break;P.push(value);n+=value.length;add(value.length)}
   add(need-n);return URL.createObjectURL(new Blob(P,{type:'text/javascript'}))}catch(e){add(-n);if(k>3)throw e;await new Promise(r=>setTimeout(r,800*(k+1)))}}};
 const run=u=>new Promise(r=>{const t=document.createElement('script');t.async=false;t.onload=t.onerror=()=>{URL.revokeObjectURL(u);r()};t.src=u;document.body.append(t)});
 try{const U=await Promise.all(L.map(s=>get(s,n=>{got+=n;show()})));sub.textContent='Загрузка… 100%';bar.style.setProperty('--p','100%');bar.lastChild.textContent='Открываю игру…';await new Promise(r=>setTimeout(r,30));
  const started=Promise.all(U.map(run));
  started.then(async()=>{new MutationObserver(()=>{bar.lastChild.textContent=sub.textContent}).observe(sub,{childList:true,characterData:true,subtree:true});await LATE.open;bar.remove()});
  if(!Q.length)return;
  // сначала звуки, потом картинки: группы идут по очереди, внутри группы файлы качаются вместе
  const sum=size(Q);let g=0,last=-1;const step=n=>{g+=n;const p=Math.min(99,Math.floor(g/sum*100));if(p!==last){last=p;if(window.LATE_UI)window.LATE_UI(p)}};
  started.then(async()=>{await LATE.open;if(last<99||!window.LATE_END){window.LATE_UI=p=>LATE.progress(p);LATE.progress(Math.max(0,last))}});
  const groups=[...new Set(Q.map(s=>s.dataset.g))];
  for(const q of groups){const A=Q.filter(s=>s.dataset.g===q),W=await Promise.all(A.map(s=>get(s,step).catch(e=>{console.warn('догрузка',s.src,e);return null})));await started;for(const u of W)if(u)await run(u);if(q==='sound')LATE.soundReady()}
  window.LATE_END=1;LATE.end()
 }catch(e){console.error(e);sub.textContent=bar.lastChild.textContent='Не удалось скачать игру. Проверь интернет и обнови страницу'}})();
