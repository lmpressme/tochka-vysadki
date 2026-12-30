/* Качество сцены и оружия. Масштаб меняет только 3D-кадр, текст остаётся чётким. */
const GRAPHICS=(()=>{
 const presets={
  fast:[75,1024,0,2,0,0,28,1,0],
  medium:[90,2048,2,4,0,1,26,1,0],
  high:[100,3072,4,8,1,1,25,1,1],
  ultra:[115,4096,4,16,1,1,24,0,1]
 };
 const fields=['scale','shadow','msaa','aniso','contact','bloom','sharp','auto','softFar'];
 const options={shadow:[1024,2048,3072,4096],msaa:[0,2,4],aniso:[2,4,8,16],contact:[0,1],bloom:[0,1],auto:[0,1],softFar:[0,1]};
 const prefs=SET.graphics&&typeof SET.graphics==='object'?SET.graphics:{};
 const cfg=SET.graphics={};
 for(const [i,k] of fields.entries()){
  // В старых профилях нет флага размытия. Сохраняем выбранный класс качества.
  const v=k==='softFar'&&prefs[k]===undefined?+(cfg.shadow>=3072):prefs[k];
  cfg[k]=Number.isInteger(v)&&(options[k]?options[k].includes(v):k==='sharp'?v>=0&&v<=60:v>=55&&v<=130)?v:presets.high[i]
 }
 let available=false,pending=0;
 const cap=R.capabilities;
 // Ограничиваем суммарное число пикселей на дисплеях высокой плотности,
 // чтобы пара HDR-буферов со сглаживанием помещалась в видеопамять.
 function ratio(){
  const px=innerWidth*innerHeight;
  const ceiling=cfg.msaa===4?5100000:cfg.msaa===2?6500000:8300000;
  return Math.min(Math.min(devicePixelRatio,1.5)*(cfg.scale*.01)*QS,Math.sqrt(ceiling/px),cap.maxTextureSize/Math.max(innerWidth,innerHeight))
 }
 function shadow(light,n){
  const S=light.shadow;n=Math.min(n,cap.maxTextureSize);
  if(S.mapSize.width===n)return;
  S.map?.dispose();S.map=null;S.mapSize.set(n,n);S.needsUpdate=true;
 }
 function sync(){
  if(!available)return;
  QS=1;qBad=0;qUp=G.t+5;qT=0;
  shadow(sun,cfg.shadow);shadow(vsun,cfg.shadow>=4096?2048:cfg.shadow>=2048?1024:512);
  for(const target of [comp.A,comp.B]){
   const n=Math.min(cfg.msaa,cap.maxSamples||4);
   if(target.samples!==n){target.dispose();target.samples=n}
  }
  const a=Math.min(cfg.aniso,cap.getMaxAnisotropy());
  const seen=new Set();
  function update(t){
   if(!t||!t.isTexture||t.isRenderTargetTexture||seen.has(t)||t.isDepthTexture||t.isDataTexture||t.isCubeTexture)return;
   seen.add(t);
   if(t.anisotropy!==a){t.anisotropy=a;t.needsUpdate=true}
  }
  for(const tex of Object.values(TX))update(tex);
  for(const s of [scene,vs])s.traverse(o=>{
   if(o.material)for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    for(const k of ['map','normalMap','bumpMap','roughnessMap','metalnessMap','aoMap'])update(mat[k])
   }
  });
  pGrade.uniforms.sharp.value=cfg.sharp*.01;
  // Глубинные эффекты читают текущие настройки при отрисовке мира.
  comp.sf=1;resize();displaySize();
 }
 function displaySize(){
  // Разрешение второй камеры ограничено размером видимой линзы, с запасом
  // на движение оружия. Перевыделяем ресурсы только при смене размера.
  const size=clamp(Math.ceil(R.domElement.height*.88/64)*64,448,1280);
  const samples=Math.min(cfg.msaa===4?2:cfg.msaa,cap.maxSamples||4);
  if(scopeRT.samples!==samples){scopeRT.dispose();scopeRT.samples=samples}
  scopeRT.setSize(size,size);
  const el=$('gfxSize');
  if(el)el.textContent=R.domElement.width+' × '+R.domElement.height;
 }
 function redraw(){
  for(const [key,v] of Object.entries(presets)){
   $('gfx-'+key).setAttribute('aria-pressed',String(fields.every((f,i)=>cfg[f]===v[i])))
  }
  for(const f of fields){
   const input=$('gfx-'+f);if(!input)continue;
   if(input.type==='checkbox')input.checked=!!cfg[f];else input.value=String(cfg[f]);
   if(f==='scale'||f==='sharp')$('gv-'+f).textContent=cfg[f]+'%';
  }
  const custom=!Object.values(presets).some(v=>fields.every((f,i)=>cfg[f]===v[i]));
  $('gfxTitle').textContent=custom?'Свои параметры':'Качество графики';
 }
 function change(soft=false){
  saveSet();redraw();clearTimeout(pending);
  if(soft)pending=setTimeout(sync,135);else sync();
 }
 function init(){
  if(!$('graphicsControls'))return;
  $('graphicsControls').innerHTML=`
    <div class="gfxCaption"><h3 id="gfxTitle">Качество графики</h3><output id="gfxSize"></output></div>
    <div class="gfxPresets" role="group" aria-label="Профиль качества">
      <button id="gfx-fast" type="button">Быстро</button><button id="gfx-medium" type="button">Баланс</button>
      <button id="gfx-high" type="button">Высокое</button><button id="gfx-ultra" type="button">Ультра</button>
    </div>
    <div class="gfxGrid">
     <label for="gfx-scale">Масштаб рендера</label><div><input id="gfx-scale" type="range" min="55" max="130" step="5"><output id="gv-scale" for="gfx-scale"></output></div>
     <label for="gfx-auto">Адаптивное разрешение</label><div><input id="gfx-auto" type="checkbox"><label for="gfx-auto">Снижать при падении FPS</label></div>
     <label for="gfx-shadow">Качество теней</label><select id="gfx-shadow"><option value="1024">Низкое · 1024</option><option value="2048">Среднее · 2048</option><option value="3072">Высокое · 3072</option><option value="4096">Ультра · 4096</option></select>
     <label for="gfx-msaa">Сглаживание краёв</label><select id="gfx-msaa"><option value="0">Выкл.</option><option value="2">MSAA ×2</option><option value="4">MSAA ×4</option></select>
     <label for="gfx-aniso">Фильтрация текстур</label><select id="gfx-aniso"><option value="2">×2</option><option value="4">×4</option><option value="8">×8</option><option value="16">×16</option></select>
     <label for="gfx-sharp">Резкость</label><div><input id="gfx-sharp" type="range" min="0" max="60"><output id="gv-sharp" for="gfx-sharp"></output></div>
     <span>Освещение</span><div class="gfxLighting"><label><input id="gfx-contact" type="checkbox">Контактные тени</label><label><input id="gfx-bloom" type="checkbox">Свечение</label></div>
     <span>Глубина резкости</span><div class="gfxLighting"><label><input id="gfx-softFar" type="checkbox">Мягкий дальний план</label></div>
    </div>`;
  for(const [key,v] of Object.entries(presets))$('gfx-'+key).onclick=()=>{fields.forEach((f,i)=>cfg[f]=v[i]);change()};
  for(const f of fields){
   const el=$('gfx-'+f);
   el.oninput=()=>{cfg[f]=el.type==='checkbox'?+el.checked:+el.value;change(el.type==='range')};
  }
  redraw();displaySize()
 }
 function ready(){available=true;sync()}
 return {cfg,ready,ratio,init,displaySize}
})();
