// Событие создаётся только на выстреле игрока, после увеличения G.hits.
// У гостя NET.fall может быть отменён. До ответа ведущего показываем только попадание.
const SniperHit=(()=>{
 let hit=null,layer=null;
 function reset(){hit=null}
 function mark(id,target,part,range){
  if(!BoltRig.uses(id))return;
  const wait=NET.on&&(target.net||!NET.host);
  hit={at:G.t,target:target.id,part,range:Math.max(1,Math.round(range)),
       state:wait?'hit':target.st==='dead'?'dead':target.st==='down'?'down':'hit',wait}
 }
 // Уточняем уже видимую плашку, без второго появления и повторного звука.
 function confirm(target,by,part,down){
  if(!hit?.wait||hit.target!==target||G.t-hit.at>=1.08)return;
  hit.wait=false;
  if(by===NET.id&&part===hit.part)hit.state=down?'down':'dead'
 }
 function init(){
  const c=document.createElement('canvas');
  c.width=576;c.height=88;
  const ctx=c.getContext('2d');ctx.scale(2,2);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,
   depthWrite:false,toneMapped:false,fog:false});
  const quad=new T.Mesh(new T.PlaneGeometry(1,1),mat);
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,2);
  cam.position.z=1;
  const scene=new T.Scene();scene.add(quad);
  return {ctx,tex,mat,quad,cam,scene}
 }
 // При первом попадании в кадре одновременно появляются плашка и
 // снаряжение бота. Пустой магазин при падении тоже переходит из рук в мир.
 // Собираем их программы на свободном кадре меню. Геометрию и материалы
 // разделяем с настоящими объектами, в сцену ничего не добавляем.
 function prepare(){
  const warm=()=>{
   const old=R.getRenderTarget(),sh=R.shadowMap.enabled;
   try{
    const pile=new T.Group();
    pile.add(LM.plate.clone(),LM.frag.clone(),pickupModel('pistol'));
    const mag=primaryModels.awp.pickup.getObjectByName('awp_mag');
    if(mag)pile.add(mag.clone());
    R.setRenderTarget(comp.A);
    const world=R.compileAsync(pile,cam,scene);
    const l=layer||(layer=init());
    R.setRenderTarget(null);R.shadowMap.enabled=false;
    const overlay=R.compileAsync(l.scene,l.cam);
    // Общая текстура выпавших денег и пачки патронов впервые нужна
    // в момент гибели противника. Загружаем её в том же свободном кадре.
    const atlas=LM.ammo.children[0]?.material?.map;
    if(atlas)R.initTexture(atlas);
    if(!hit){paint(l,'HEADSHOT','#ffde68',9);R.initTexture(l.tex)}
    Promise.all([world,overlay]).catch(err=>console.warn('Sniper shaders',err))
   }finally{R.setRenderTarget(old);R.shadowMap.enabled=sh}
  };
  if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:600});
  else setTimeout(warm,50)
 }
 function paint({ctx:c,tex},text,color,range){
  c.clearRect(0,0,288,44);
  const font='"Share Tech Mono",Menlo,monospace';
  c.font='26px '+font;
  const line=53+Math.ceil(c.measureText(text).width);
  const bg=c.createLinearGradient(1,0,line+97,0);
  bg.addColorStop(0,'#09161deb');bg.addColorStop(.78,'#0a151cdc');bg.addColorStop(1,'#08111700');
  c.fillStyle=bg;c.fillRect(1,3,line+96,38);
  c.fillStyle=color;c.fillRect(1,3,3,38);
  c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(24,22,8,0,Math.PI*2);
  c.stroke();c.fillRect(22,20,4,4);
  c.fillRect(11,21,5,2);c.fillRect(32,21,5,2);c.fillRect(23,9,2,5);c.fillRect(23,30,2,5);
  c.fillStyle='#e8eff365';c.fillRect(line,11,1,22);
  c.fillStyle=color;c.fillText(text,44,31);
  c.fillStyle='#f4f9fb';c.font='22px '+font;
  c.fillText(range+'M',line+11,30);
  tex.needsUpdate=true
 }
 // Слой поверх финального кадра, без цветокоррекции, смаза и перекрытия мушки.
 function draw(){
  if(!hit)return;
  const age=G.t-hit.at;
  if(age<0||age>=1.08||G.state!=='play'||P.mode==='dead'||P.mode==='spec'||WATCH.on)return reset();
  const l=layer||(layer=init());
  if(hit.painted!==hit.state){
   const kill=hit.state==='dead',down=hit.state==='down',head=hit.part==='head';
   const text=down?'DOWNED':kill?(head?'HEADSHOT':'ELIMINATED'):head?'HEAD HIT':'HIT';
   paint(l,text,kill?'#ffde68':down?'#ffac71':'#9ff8f5',hit.range);hit.painted=hit.state
  }
  const enter=sm((age+.018)/.11),exit=sm((age-.76)/.32);
  l.mat.opacity=enter*(1-exit);
  const w=R.domElement.width,h=R.domElement.height,s=Math.min(w/1980,h/1180);
  l.quad.scale.set(576*s/w,88*s/h,1);
  l.quad.position.set(2*(144+61+21*(1-enter))*s/w,-2*(41-5*exit)*s/h,0);
  const ac=R.autoClear,sh=R.shadowMap.enabled;
  try{R.autoClear=false;R.shadowMap.enabled=false;R.render(l.scene,l.cam)}
  finally{R.shadowMap.enabled=sh;R.autoClear=ac}
 }
 return {mark,confirm,draw,reset,prepare}
})();
