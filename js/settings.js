/* Вкладки используют одну страницу меню в лобби и на паузе. */
const SETTINGS=(()=>{
 const box=$('set'),panels=$('settingsPanels');
 const tabs=Array.from($('settingsTabs').querySelectorAll('[role=tab]'));
 $('klist').style.setProperty('--key-rows',Math.ceil(ACTS.length/2));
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
  panels.scrollTop=0;
  $('kmsg').textContent='';
  if(focus)active.focus({preventScroll:true});
 }
 for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>show(tab.dataset.tab);
  tab.onkeydown=e=>{
   const next={Home:0,End:tabs.length-1,ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length}[e.key];
   if(next===undefined)return;
   e.preventDefault();
   show(tabs[next].dataset.tab);
  };
 }
 return {show};
})();
