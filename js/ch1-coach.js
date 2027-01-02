// Подготовленный Route 14 на основе Egyptian Microbus, Mint, CC0.
// https://mint.gg/free-3d-models/egyptian-microbus
// Модель из просмотра, один раз декодируется на всю главу, в том числе с file://.
const CH1_COACH=(()=>{
 let source;
 async function load(){
  if(source)return;
  const bytes=Uint8Array.from(atob(window.ROUTE14_GLB),c=>c.charCodeAt(0));
  const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const prefab=(await new THREE.GLTFLoader().parseAsync(raw,'')).scene;
  prefab.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(m.transparent){m.depthWrite=false;o.renderOrder=2;m.side=THREE.FrontSide}
   else o.castShadow=o.receiveShadow=true;
   if(m.map)m.map.anisotropy=6;
  });
  source=prefab;delete window.ROUTE14_GLB
 }
 // В рейсовой машине на месте двух средних рядов стоят кофры, телевизоры и машинка.
 function cargo(o){
  const geo=o.geometry,a=geo.attributes.position,idx=geo.index,keep=[];
  for(let i=0;i<idx.count;i+=3){
   const p=idx.getX(i),q=idx.getX(i+1),r=idx.getX(i+2);
   const y=(a.getY(p)+a.getY(q)+a.getY(r))/3,z=(a.getZ(p)+a.getZ(q)+a.getZ(r))/3;
   if(y>.705&&y<2.12&&z>-1.52&&z<.78)continue;
   keep.push(p,q,r)
  }
  o.geometry=geo.clone().setIndex(keep)
 }
 function build(parent,hotel=false){
  const copy=source.clone();
  copy.name=hotel?'Микроавтобус охраны':'Маршрут 14 · Хлебная';
  // У входа выцветшая зелёная эмаль. Оригинальная светлая полоса на рейсовом автобусе.
  copy.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(!hotel&&m.name.startsWith('Route14.'))cargo(o);
   if(hotel&&m.name.startsWith('Body')){
    o.material=m.clone();o.material.color.setHex(0x859377);
    o.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float stripe=smoothstep(.035,.12,diffuseColor.b-diffuseColor.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.30,.145),stripe);
    `)};
   }
  });
  copy.scale.set(-1,1,1);
  if(hotel){copy.position.set(0,0,16.6);copy.rotation.y=-Math.PI/2}
  parent.add(copy);return copy
 }
 return {load,build}
})();
