/* Кейс. Основание и петля из исходной модели. Вставки, накладки и лента
   объединены по материалу в общую геометрию, переиспользуемую всеми ящиками. */
function supplyCase(){
  if(supplyCase.source)return supplyCase.source.clone();
  const q=new T.Group(),h=new T.Group(),base=G3.box_base.clone(),lid=G3.box_lid.clone();
  q.scale.set(1.28,1.13,1.17);q.name='Supply';h.name='Hinge';h.position.set(0,.30,-.21);
  base.position.set(0,0,0);lid.position.set(0,0,0);lid.rotation.set(0,Math.PI,0);
  q.add(base,h);h.add(lid);
  const shell=M.t_box.clone();shell.color.setRGB(.34,.285,.17);shell.metalness=.17;shell.roughness=.87;shell.envMapIntensity=.52;
  for(const g of [base,lid])g.traverse(o=>{if(o.isMesh)o.material=shell});
  const colors=[0x171a1c,0x34393a,0x4a5b2a,0x646466,0x242523,0x0c1012,0x956c31,0x98967f];
  const hard=std({vertexColors:true,envMapIntensity:.28,metalness:.29,roughness:.73,normalMap:TX.gmetal_n});hard.normalScale.setScalar(.21);caseSurface(shell);caseSurface(hard);
  const lights=new T.MeshBasicMaterial({color:new T.Color(3,3.1,3.25)});
  const parts=[[],[],[]];
  function block(i,x,y,z,w,d,t,k){
    const b=new T.BoxGeometry(w,d,t).translate(x,y,z);
    if(i!==2){const a=[],c=new T.Color(colors[k]);for(let n=0;n<24;n++)a.push(c.r,c.g,c.b);
      b.setAttribute('color',new T.Float32BufferAttribute(a,3))}
    parts[i].push(b);
  }
  // Глубокое ложе и ребристый вкладыш. Петля открывается наружу.
  block(0,0,.307,0,.695,.008,.37,5);
  block(1,0,-.007,.21,.69,.015,.355,5);
  for(let i=0;i<12;i++){
    block(1,-.3025+i*.055,-.016,.21,.027,.009,.316,0);
    block(0,-.3025+i*.055,.312,0,.032,.004,.303,0);
  }
  for(const s of [-1,1]){
    block(0,0,.157,s*.212,.727,.064,.006,2);
    block(0,s*.378,.157,0,.008,.064,.409,2);
    block(0,0,.289,s*.218,.754,.01,.01,0);
    block(0,0,.051,s*.213,.746,.013,.011,1);
    block(1,0,.021,.21+s*.217,.756,.032,.015,1);
    for(const u of [-1,1]){
      const x=s*.351;
      block(0,x,.159,u*.211,.043,.29,.023,0);
      block(0,x,.04,u*.211,.06,.066,.037,1);
      block(1,x,.065,.21+u*.204,.052,.088,.04,1);
      block(0,x,.258,u*.224,.014,.014,.003,3);
      block(0,x,.045,u*.232,.015,.014,.003,3);
    }
    block(1,s*.265,.109,.21,.064,.017,.416,0);
    block(1,s*.132,.107,.21,.024,.011,.357,1);
    block(1,s*.347,.106,.21,.037,.017,.422,1);
    block(0,s*.387,.193,0,.015,.026,.19,1);
    block(0,s*.399,.165,0,.015,.064,.17,0);
    block(0,s*.406,.178,0,.014,.01,.144,3);
    for(const z of [-.07,.07])block(0,s*.405,.19,z,.025,.034,.018,1);
    block(0,s*.204,.265,.225,.057,.078,.018,0);
    block(0,s*.204,.264,.235,.035,.044,.01,3);
    block(0,s*.204,.274,.244,.045,.012,.01,1);
    block(0,s*.197,.298,-.221,.105,.024,.03,1);
  }
  block(1,0,.108,.21,.22,.012,.144,0);
  for(const x of [-.302,-.11,.11,.302]){
    const w=Math.abs(x)>.25?.03:.075;
    block(1,x,.047,.437,w+.02,.03,.012,0);
    block(2,x,.047,.446,w,.008,.004);
  }
  for(const [i,parent] of [[0,q],[1,h],[2,h]]){
    const obj=new T.Mesh(T.mergeGeometries(parts[i]),i===2?lights:hard);
    obj.name=i===2?'Leds':'Fittings';parent.add(obj);
    for(const b of parts[i])b.dispose();
  }
  const sticker=canvas(512,256,(g,w,h)=>{
    g.fillStyle='#161713';g.fillRect(0,0,w,h);g.fillStyle='#c69b31';g.fillRect(9,9,494,90);
    g.fillStyle='#161713';g.font='900 74px Arial';g.textAlign='center';g.fillText(freightMark,w*.5,73,464);g.textAlign='left';
    g.fillStyle='#ded6b6';g.font='bold 34px Menlo, monospace';g.fillText('CAUTION  S / 04  762913',20,148,472);
    for(let i=0;i<95;i++)g.fillRect(20+i*5,168,1+(i*i%13)%4,65);
    g.fillStyle='#1d1f1acc';
    for(let i=0;i<380;i++){const x=(i*147)%509,y=(i*i*61)%253;g.fillRect(x,y,2+i%5,1+i%3)}
    g.fillStyle='#6449398a';for(let i=0;i<25;i++)g.fillRect(i*21,0,7+i%4,3+(i*37)%19)
  });
  const label=new T.Mesh(new T.PlaneGeometry(.105,.052),std({map:sticker}));
  label.position.set(.271,.117,.225);label.rotation.z=-.10;q.add(label);
  const top=label.clone();top.position.set(0,.116,.21);top.rotation.set(-Math.PI/2,0,0);top.scale.setScalar(1.96);h.add(top);
  const outline=new T.Mesh(new T.BoxGeometry(.762,.409,.445),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(.74,.79,.81,.225);}'
  }));
  outline.position.y=.203;outline.name='Trace';outline.visible=false;q.add(outline);
  supplyCase.source=q;
  return q.clone();
}

// Красный канал хранит пыль, зелёный — царапины, синий — дефекты покрытия.
// Текстура общая, рисуется один раз и движется с геометрией оружия и ящика.
function fieldWear(shader,box){
 let mask=fieldWear.mask;
 if(!mask){
  mask=fieldWear.mask=canvas(768,768,(c,w,h)=>{
   let seed=204012;
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   c.fillStyle='black';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
   for(let i=0;i<580;i++){
    const x=rnd()*w,y=rnd()*h,r=3+rnd()**3*49;
    const gradient=c.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,'rgba(245,0,0,.45)');gradient.addColorStop(1,'rgba(255,0,0,0)');
    c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2);
    for(let j=0;j<17;j++){
     const k=rnd()**3;
     c.fillStyle=j%3?'rgba(230,0,0,.48)':'rgba(0,0,255,.51)';
     c.fillRect(x+(rnd()-.5)*r,y+(rnd()-.5)*r,1+k*2.7,.65+rnd()*2.3)
    }
   }
   for(let i=0;i<730;i++){
    const x=rnd()*w,y=rnd()*h,a=(rnd()-.5)*(i%4?1.23:5.9),d=2+Math.pow(rnd(),4)*76;
    c.save();c.translate(x,y);c.rotate(a);
    for(let k=0;k<(i%8?1:4);k++){
     c.translate(1+rnd()*5,1+rnd()*3);
     c.beginPath();c.moveTo(0,0);c.lineTo(d*.33,.7);c.lineTo(d,.2+rnd()*2);c.lineTo(d*.4,-rnd()*1.35);
     c.fillStyle='rgba(0,248,0,'+(.38+rnd()*.61)+')';c.fill()
    }
    c.restore()
   }
  });
  mask.wrapS=mask.wrapT=T.RepeatWrapping;mask.colorSpace=T.NoColorSpace;mask.anisotropy=4
 }
 shader.uniforms.fieldMarks={value:mask};
 shader.vertexShader='varying vec3 marksLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmarksLocal=position;');
 shader.fragmentShader='varying vec3 marksLocal; uniform sampler2D fieldMarks;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  vec2 paintUV=vec2(marksLocal.x*${box?'1.0':'0.43'}+marksLocal.z*.91,marksLocal.y+marksLocal.z*.19-marksLocal.x*.51)*${box?'2.47':'5.03'};
  vec3 scuff=texture2D(fieldMarks,paintUV).rgb;
  float rubbed=${box?'1.-smoothstep(.004,.047,min(abs(abs(marksLocal.x)-.356),abs(marksLocal.y-.048)))':'smoothstep(.025,.24,length(fwidth(normalize(vNormal))))'};
  float dirt=scuff.r*(.58+.42*rubbed);
  float chip=clamp(scuff.g*(.67+.82*rubbed)+scuff.b*(.4+rubbed),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.061,.036),dirt*.41);
  diffuseColor.rgb+=vec3(.136,.132,.114)*chip;
  roughnessFactor=clamp(roughnessFactor+.18*dirt-.25*chip,.24,1.);
 `)
}
function caseSurface(m){
 m.customProgramCacheKey=()=>'supply-surface-2';
 m.onBeforeCompile=s=>{
  fieldWear(s,true);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.22,.66,.12)))*vec3(1.06,1.04,.95),.31);
   outgoingLight+=diffuseColor.rgb*.052;
   #include <opaque_fragment>`)
 }
}
