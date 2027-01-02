/* ===== ДОГРУЗКА =====
   На сайте меню открывается, пока полные текстуры и звуки ещё качаются. Файлы приносит js/loader.js,
   здесь они встают на место. В приложении и по Wi-Fi всё грузится сразу, и этот код ничего не делает. */
const LATE=(()=>{
 const on=!!document.querySelector('script[type="game/late"]');
 const reg=new Map(),queue=[];let finish,isReady,busy=false;
 const done=new Promise(r=>finish=r),ready=new Promise(r=>isReady=r);
 if(!on)finish();
 const api={on,done,open:ready,sound:on,ready:()=>isReady(),
  // текстура и все её копии: у копий своя настройка повтора, но картинка общая
  track(k,t){
   const L=reg.get(k)||[];reg.set(k,L);
   const add=x=>{L.push(x);x.clone=function(){return add(T.Texture.prototype.clone.call(this))};return x};
   add(t)
  },
  tex(pack){queue.push(...Object.entries(pack));pump()},
  pano(p){Object.assign(PANORAMA,p);ready.then(()=>{for(const k in p)if(k.startsWith('aerial'))$('menu').style.setProperty('--world'+k.slice(6),'url("'+p[k]+'")')})},
  soundReady(){api.sound=false;if(AC){loadBanks();useVoice(SET.language)}},
  async end(){await ready;while(busy||queue.length)await new Promise(r=>setTimeout(r,60));note('');finish()},
  percent:0,
  progress(p){api.percent=p;note(p)}
 };
 // по одной картинке за раз: в бою видеокарта не должна спотыкаться
 async function pump(){
  if(busy)return;busy=true;await ready;
  while(queue.length){
   const[k,v]=queue.shift();
   try{
    const bm=await createImageBitmap(new Blob([b64(v)],{type:'image/jpeg'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
    for(const t of reg.get(k)||[]){t.image=bm;t.needsUpdate=true}
   }catch(e){console.warn('текстура',k,e.message)}
   await new Promise(r=>setTimeout(r,G.state==='play'?140:12))
  }
  busy=false
 }
 let el=null;
 function note(p){
  if(p===''){if(el){el.remove();el=null}return}
  if(!el){el=document.createElement('div');el.id='lateNote';el.setAttribute('role','status');el.innerHTML='<i></i><span></span>';document.body.append(el)}
  el.style.setProperty('--p',p+'%');el.lastChild.textContent='Догружаю звуки и графику · '+p+'%'
 }
 return api
})();
