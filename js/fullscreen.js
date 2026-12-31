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
 const button=doc.createElement('button'),paused=doc.createElement('button');
 button.id='fullScreen';paused.id='fullPause';
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path/></svg><span></span>';
 doc.body.append(button);
 doc.getElementById('ops').after(paused);
 let pending=false,notice,timeout;
 function sync(){
  const on=full(),label=on?'Выйти из полного экрана':'На весь экран';
  button.querySelector('path').setAttribute('d',on?
   'M2 8h6V2M16 2v6h6M22 16h-6v6M8 22v-6H2':
   'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6');
  paused.textContent=button.querySelector('span').textContent=on?'В окно':label;
  for(const b of [button,paused]){
   b.setAttribute('aria-label',label);b.title=label+' · Alt + Enter';
   b.setAttribute('aria-keyshortcuts','Alt+Enter')
  }
  if(notice)notice.hidden=true
 }
 function failed(){
  if(!notice){
   notice=doc.createElement('div');notice.id='fullError';notice.setAttribute('role','status');doc.body.append(notice)
  }
  notice.textContent='Браузер не разрешил сменить режим экрана. Открой игру в отдельной вкладке или используй меню браузера.';
  notice.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>notice.hidden=true,5000)
 }
 async function toggle(){
  if(pending)return;
  pending=true;
  try{if(full())await leave.call(doc);else await enter.call(root)}
  catch{failed()}
  finally{pending=false}
 }
 for(const b of [button,paused]){
  b.type='button';b.onclick=e=>{if(e.detail)b.blur();toggle()}
 }
 for(const prefix of ['','webkit']){
  doc.addEventListener(prefix+'fullscreenchange',sync);
  doc.addEventListener(prefix+'fullscreenerror',failed)
 }
 addEventListener('keydown',e=>{
  if(!e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||!['Enter','NumpadEnter'].includes(e.code)||
    e.defaultPrevented||(typeof capt!=='undefined'&&capt)||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle()
 },true);
 sync()
})();
