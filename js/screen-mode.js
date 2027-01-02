// Разворачиваем весь документ игры, чтобы вместе со сценой остались HUD и меню.
// В приложении macOS это делает «Окно → Полноэкранный режим».
(()=>{
 const doc=document,root=doc.documentElement;
 if(window.tvLan)return;
 const enter=root.requestFullscreen||root.webkitRequestFullscreen;
 const leave=doc.exitFullscreen||doc.webkitExitFullscreen;
 const enabled=doc.fullscreenEnabled??doc.webkitFullscreenEnabled;
 if(!enter||!leave||enabled===false)return;
 const full=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement);
 const button=doc.createElement('button');
 button.id='fullScreen';
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>';
 doc.body.append(button);

 // В меню кнопка стоит рядом с названием игры, в паузе и после матча там же.
 new MutationObserver(()=>{
  const up=/\b(paused|end)\b/.test(doc.body.className);
  const home=up?doc.getElementById('menu'):doc.querySelector('#deck .dBrand')||doc.body;
  if(button.parentNode!==home)home.append(button)
 }).observe(doc.body,{attributes:true,attributeFilter:['class']});
 let pending=false,notice,timeout,held=false,lastEsc=-1e9;
 function sync(){
  const on=full(),label=on?'Выйти из полного экрана':'На весь экран';
  button.querySelector('path').setAttribute('d',on?
   'M2 8h6V2M16 2v6h6M22 16h-6v6M8 22v-6H2':
   'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6');
  button.querySelector('span').textContent=on?'В окно':label;
  button.setAttribute('aria-label',label);button.title=label+(on&&held?' · два раза Esc или Alt + Enter':' · Alt + Enter');
  button.setAttribute('aria-keyshortcuts','Alt+Enter');
  if(notice)notice.hidden=true
 }
 function failed(){
  if(!notice){
   notice=doc.createElement('div');notice.id='fullError';notice.setAttribute('role','status');doc.body.append(notice)
  }
  notice.textContent='Браузер не разрешил сменить режим экрана. Открой игру в отдельной вкладке или используй меню браузера.';
  notice.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>notice.hidden=true,5000)
 }
 // Chrome, Edge и Яндекс отдают Esc игре, пока она на весь экран. Safari и Firefox
 // этого не умеют: там браузер сам выходит из полного экрана с первого нажатия.
 async function holdEsc(){
  try{await navigator.keyboard.lock(['Escape']);held=full()}catch{held=false}
  sync()
 }
 async function toggle(){
  if(pending)return;
  pending=true;
  try{
   if(full())await leave.call(doc);
   else{await enter.call(root);await holdEsc()}
  }
  catch{failed()}
  finally{pending=false}
 }
 button.type='button';button.onclick=e=>{if(e.detail)button.blur();toggle()};
 for(const prefix of ['','webkit']){
  doc.addEventListener(prefix+'fullscreenchange',()=>{if(!full()&&held){held=false;navigator.keyboard.unlock()}sync()});
  doc.addEventListener(prefix+'fullscreenerror',failed)
 }
 addEventListener('keydown',e=>{
  if(!e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||!['Enter','NumpadEnter'].includes(e.code)||
    e.defaultPrevented||(typeof capt!=='undefined'&&capt)||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle()
 },true);
 // Одно нажатие открывает и закрывает паузу, два быстрых подряд выходят из полного экрана.
 addEventListener('keydown',e=>{
  if(e.code!=='Escape'||!held||!full()||(typeof capt!=='undefined'&&capt))return;
  const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(e.repeat)return stop();
  const now=performance.now(),twice=now-lastEsc<380;lastEsc=twice?-1e9:now;
  if(twice){stop();toggle();return}
  if(G.state==='play'){stop();pause();doc.exitPointerLock?.()}
  else if(G.state==='pause'&&!doc.getElementById('menu').dataset.p){stop();G.escLock=1;start();G.escLock=0}
 },true);
 sync()
})();
