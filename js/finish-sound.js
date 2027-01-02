// Позиции в кадрах анимации, 30 кадров/с. Ударные сэмплы запускаются
// чуть до контакта, чтобы с ним совпал пик, а не начало записи.
const FINSND=(()=>{
 const cues=[
  {frame:0,id:'airIn',name:'finAir',v:.19,local:true,pan:-.32},
  {frame:11,id:'grab',name:'finGrab',v:.49,max:14,standing:true},
  {frame:12.5,id:'lift',name:'finLift',v:.22,local:true,standing:true},
  {frame:27.5,id:'slam',name:'finSlam',v:.82,max:27,standing:true},
  {frame:28.7,id:'effort',name:'finEffort',v:.49,max:19,standing:true},
  {frame:30,id:'rise',name:'finRise',v:.35,local:true},
  {frame:40,id:'swing',name:'finSwing',v:.41,max:16},
  {frame:43.65,id:'punch',name:'finPunch',v:1.02,max:26},
  {frame:45.4,id:'pain',name:'finPain',v:.60,max:22},
  {frame:56,id:'death',name:'finDeath',v:.29,max:16},
  {frame:59,id:'airOut',name:'finReturn',v:.17,local:true,pan:.29}
 ];
 const playing=new Set();
 function init(){
  for(const [key,takes] of Object.entries(window.ACTION_PCM||{})){
   REAL[key]=1;
   BUF[key]=takes.map(str=>{
    const pcm=new Int16Array(b64(str).buffer);
    const b=AC.createBuffer(1,pcm.length,32000),data=b.getChannelData(0);
    for(let i=0;i<pcm.length;i++)data[i]=pcm[i]/32768;
    return b
   })
  }
  BUF.swing=BUF.finSwing;REAL.swing=1;
  delete window.ACTION_PCM
 }
 function emit(a,c){
  if(!AC||G.state!=='play'||c.local&&!a.local)return;
  const pos=a.local||a.victim?null:c.pos||a.target.j.chest;
  const pan=c.pan*(a.motion?.reverse?-1:1);
  const s=play(c.name,{v:c.v,pos,max:c.max,rv:c.local?0:.048,
    r:c.id==='airIn'&&a.targetDown?1.27:1,pan:c.pan?pan:0});
  if(!s)return;
  playing.add(s);s.action=a;
  s.onended=()=>{playing.delete(s);s.action=null}
 }
 function step(a){
  // Не проигрываем пропущенный отрезок при позднем подключении.
  // У каждого приёма свой индекс, повторный снимок не дублирует звук.
  const frame=a.t*30;
  a.sfxIndex??=0;
  while(a.sfxIndex<cues.length){
   const c=cues[a.sfxIndex],f=c.id==='airIn'?a.entry*30:c.frame;
   if(f>frame+.0001&&!(a.targetDown&&c.standing))break;
   a.sfxIndex++;
   if(a.targetDown&&c.standing||c.local&&!a.local||frame-f>3.3||G.state!=='play')continue;
   FINSND.emit(a,c)
  }
 }
 function end(a){
  for(const s of playing)if(s.action===a){hush(s);playing.delete(s)}
 }
 function pause(){
  for(const s of playing)hush(s);
  playing.clear()
 }
 return {init,step,emit,end,pause}
})();
