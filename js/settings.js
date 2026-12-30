/* Вкладки используют одну страницу меню в лобби и на паузе. */
const SETTINGS=(()=>{
 const box=$('set'),panels=$('settingsPanels');
 const tabs=Array.from($('settingsTabs').querySelectorAll('[role=tab]'));
 $('klist').style.setProperty('--key-rows',Math.ceil(ACTS.length/2));
 // Read the range values after the graphics preset or setting has been applied.
 function fill(){
  for(const input of panels.querySelectorAll('input[type=range]')){
   const fraction=(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min));
   input.style.setProperty('--fill',100*fraction+'%')
  }
 }
 panels.addEventListener('input',fill);
 panels.addEventListener('click',ev=>{if(ev.target.closest('.gfxPresets'))fill()});
 // Overlay scrollbars on macOS disappear when idle. Show a hint only when needed.
 function more(){
  box.toggleAttribute('data-more',panels.scrollTop+panels.clientHeight<panels.scrollHeight-1);
 }
 panels.addEventListener('scroll',more,{passive:true});
 const resize=new ResizeObserver(more);
 resize.observe(panels);
 for(const page of panels.children)resize.observe(page);
 const horizontal=matchMedia('(max-width:735px),(max-aspect-ratio:1/1)');
 const align=()=>$('settingsTabs').setAttribute('aria-orientation',horizontal.matches?'horizontal':'vertical');
 align();horizontal.addEventListener('change',align);
 function show(name=box.dataset.tab,focus=true){
  const active=tabs.find(t=>t.dataset.tab===name)||tabs[0];
  if(capt)captEnd();
  box.dataset.tab=active.dataset.tab;
  for(const tab of tabs){
   const selected=tab===active;
   tab.setAttribute('aria-selected',String(selected));
   tab.tabIndex=selected?0:-1;
   $(tab.getAttribute('aria-controls')).hidden=!selected;
  }
  fill();panels.scrollTop=0;
  $('kmsg').textContent='';
  if(focus)active.focus({preventScroll:true});
 }
 for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>show(tab.dataset.tab);
  tab.onkeydown=e=>{
   const next={Home:0,End:tabs.length-1,ArrowDown:(i+1)%tabs.length,ArrowUp:(i+tabs.length-1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length}[e.key];
   if(next===undefined)return;
   e.preventDefault();
   show(tabs[next].dataset.tab);
  };
 }
 return {show};
})();
