/* One media element follows the lobby, including loadout, settings and rooms.
   Its volume is independent of the game mix, voice chat and effects. */
const LobbyMusic=(()=>{
 const song=$('lobbyMusic');
 if(!Number.isFinite(SET.music))SET.music=.45;
 SET.music=Math.max(0,Math.min(1,SET.music));
 let active=false,ducked=false,timer=0,pending=false;
 song.volume=0;
 function target(){
  return active&&!document.hidden?SET.music*(ducked?.2:1):0
 }
 function fade(duration){
  clearInterval(timer);
  const from=song.volume,to=target(),t0=performance.now();
  const apply=()=>{
   const u=Math.min(1,(performance.now()-t0)/duration);
   song.volume=from+(to-from)*(.5-.5*Math.cos(Math.PI*u));
   if(u>=1){
    clearInterval(timer);song.volume=to;
    if(!to)song.pause()
   }
  };
  timer=setInterval(apply,20);apply()
 }
 function play(){
  if(!target()||!song.paused||pending)return;
  pending=true;
  song.play().then(()=>{if(!target())song.pause()}).catch(err=>{
   // Browsers may wait for a trusted user gesture. A blocked attempt is silent.
   if(err.name!=='NotAllowedError'&&err.name!=='AbortError')console.warn('Музыка лобби',err.message)
  }).finally(()=>{pending=false})
 }
 function sync(ms=160){
  play();fade(ms)
 }
 function unlock(){if(active&&song.paused&&target())sync(460)}
 for(const event of ['pointerdown','keydown','click'])addEventListener(event,unlock,true);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearInterval(timer);song.volume=0;song.pause()}
  else if(active)sync(380)
 });
 addEventListener('pagehide',()=>{clearInterval(timer);song.pause()});
 addEventListener('pageshow',unlock);
 return {
  enter(){active=true;sync(700)},
  leave(){active=false;ducked=false;fade(420)},
  preview(v){if(v===ducked)return;ducked=v;if(active)sync(v?100:430)},
  volume(){if(active)sync(85)}
 }
})();
