/* Материалы двора. Используем исходные карты из GLB, запечённый непрямой свет
   и координаты мира. Структура штукатурки, подтёки и грязь не повторяются на стыках. */
function finishWorldMaterial(m,n){
  if(!m.map||!['plaster','plasB','plasP','plasM','interior','concrete','corr','roof','wood','green','crate','door','tarp','old','gmetal','logend'].includes(n))return m;
  const wall=n.startsWith('plas'),room=n==='interior',concrete=n==='concrete';
  const prev=m.onBeforeCompile;
  const rgb={
    roof:[.56,.66,.74],corr:[.75,.76,.78],crate:[.66,.75,.89],old:[.72,.72,.72],
    wood:[.8,.92,.97],door:[.89,.91,.98],tarp:[1.1,1.12,1.21],logend:[.68,.76,.79],
    gmetal:[.76,1.23,1.18],green:[.82,.77,.74]
  }[n];
  if(rgb)m.color.setRGB(...rgb);
  if(n==='corr'){m.metalness=.25;m.normalScale.setScalar(.30)}
  if(n==='roof'){m.metalness=.05;m.normalScale.setScalar(.28)}
  if(n==='tarp'){m.normalScale.setScalar(.4);m.roughness=.83;m.envMapIntensity=.62}
  if(room||wall||concrete)m.normalScale.setScalar(room?.21:wall?.26:.19);
  if(concrete)m.roughness=.75;
  m.customProgramCacheKey=()=> 'finish2-'+n;
  m.onBeforeCompile=s=>{
    if(!wall&&!room)prev.call(m,s);
    s.uniforms.stainMap={value:NZ};
    s.vertexShader='varying vec3 wpS;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwpS=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='uniform sampler2D stainMap; varying vec3 wpS;\n'+s.fragmentShader;
    const index='#include <map_fragment>';
    let detail=`
      vec2 plan=wpS.xz+wpS.y*vec2(.63,.88);
      vec4 weather=texture2D(stainMap,plan*.069);
      float grime=weather.g*.42+weather.r*.58;
      float ss=smoothstep(.26,.74,grime);
      float ht=wpS.y;
      float lower=1.-smoothstep(.005,.48,ht+.18*(weather.b-.55));
    `;
    if(wall||room){
      detail+=`
        vec3 coat=texture2D(map,vMapUv,2.6).rgb;
        vec2 vert=vec2(wpS.x+wpS.z,ht);
        float leaks=texture2D(stainMap,vert*vec2(.44,.043)).g;
        float stripe=smoothstep(.48,.8,leaks)*(.7+.30*weather.a);
        float tone=dot(mix(coat,diffuseColor.rgb,.29),vec3(.32,.51,.17));
        float flake=smoothstep(.604,.705,.36*leaks+.38*weather.a+.26*weather.b);
        vec4 pitting=texture2D(stainMap,vert*vec2(.88,1.16));
        float cutout=.65*pitting.b+.17*pitting.a+.18*leaks;
        float fractures=smoothstep(.644,.678,cutout);
        float chippedRim=smoothstep(.606,.646,cutout)-fractures;
        float dampBase=1.-smoothstep(.23,.88,ht+.34*(weather.b-.5)+.13*(pitting.a-.5));
      `;
      if(wall)detail+=`
        vec3 pale=vec3(1.015,.957,.922)*(.415+.43*tone);
        // Сколы на высоте цоколя, осадок под карнизом и у земли.
        float foot=1.-smoothstep(.31,.82,ht+.23*(weather.b-.5));
        float chip=smoothstep(.55,.71,weather.b*.57+leaks*.25+weather.a*.18);
        vec3 splash=vec3(.284,.242,.216);
        float grit=lower*.36+foot*(.052+.22*stripe+.45*chip);
        float topstain=smoothstep(2.08,3.,ht)*stripe;
        pale=mix(pale,splash,min(.95,grit+flake*(.26+foot*.38)+.56*topstain));
        diffuseColor.rgb=diffuse*pale*(1.04-.158*ss-.125*stripe);
        diffuseColor.rgb*=1.+dampBase*(.17*chippedRim-.43*fractures-.14*stripe);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.047,.029),
          dampBase*smoothstep(.48,.77,.61*pitting.g+.39*leaks)*.34);
      `;
      if(room)detail+=`
        float base=1.-smoothstep(1.18,1.192,ht+.006*(weather.b-.5));
        vec3 ochre=vec3(.307,.277,.224)*(.66+.92*tone);
        vec3 panel=vec3(.054,.075,.078)*(.82+1.75*tone);
        diffuseColor.rgb=mix(ochre,panel,base)*(1.08-.21*ss-.12*stripe);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.038,.029),
          min(.86,.32*lower+.58*flake*(1.-base)+.23*stripe*smoothstep(2.,3.,ht)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.177,.151,.115),
          dampBase*fractures*.53);
        diffuseColor.rgb*=1.-dampBase*(.14*chippedRim+.20*stripe);
      `;
      m.lightMapIntensity=room?1.44:.99;
    }else if(concrete){
      detail+=`
        float shade=dot(texture2D(map,vMapUv,2.5).rgb,vec3(.32,.49,.19));
        vec3 stone=mix(vec3(.139,.127,.118),vec3(shade)*vec3(1.04,1.,.96),.46);
        diffuseColor.rgb=mix(stone,diffuseColor.rgb,.20)*(.83+.25*ss);
        if(wpS.y<.03)diffuseColor.rgb*=.93;
        else diffuseColor.rgb*=1.-.32*lower*smoothstep(.25,.68,weather.b);
        vec4 flecks=texture2D(stainMap,vec2(wpS.x+wpS.z,ht)*vec2(.91,1.35));
        float silt=1.-smoothstep(.08,.46,ht+.18*(flecks.a-.5));
        diffuseColor.rgb*=1.-silt*(.16*smoothstep(.32,.65,flecks.g)+
          .41*smoothstep(.61,.68,.8*flecks.b+.2*weather.r));
      `;
    }else if(n==='roof'||n==='corr'){
      detail+=`
        float flow=texture2D(stainMap,vec2(wpS.x+wpS.z,ht)*vec2(.44,.035)).g;
        float rust=smoothstep(.58,.75,flow*.46+weather.b*.25+weather.r*.29);
        vec3 clean=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.30,.55,.15))),.166);
        diffuseColor.rgb=mix(clean,vec3(.16,.062,.021),rust*.57+lower*.22)*(.87+.26*ss);
      `;
    }else{
      detail+=`
        float patina=smoothstep(.52,.81,weather.r*.43+weather.a*.23+weather.g*.34);
        diffuseColor.rgb*=(.72+.28*ss)*(1.-.39*lower);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.089,.052),.13*patina);
      `;
      if(n==='tarp')detail+=`
        float drape=wpS.x+wpS.z+.014*sin(wpS.y*3.);
        diffuseColor.rgb+=vec3(.0055,.0075,.0095)*(.91+.11*sin(drape*16.+ht*.62));
        diffuseColor.rgb*=.96+.053*sin(drape*8.+sin(drape*15.)+ht);
      `;
    }
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+detail);
    if(concrete)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=mix(.75,.47,ss);
      if(wpS.y<=.03)roughnessFactor=mix(.51,.27,ss);
    `);
  };
  return m;
}

// Потёртости привязаны к полотну в локальных координатах GLB. Исходная
// текстура повторяется по высоте, а следы от ручки должны остаться в одном месте.
function finishDoorLeaf(m){
  const wear=canvas(768,1536,(c,w,h)=>{
    let seed=14519;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.setTransform(w/1080,0,0,-h/2100,0,h);
    // Все размеры ниже в мм. Ручка крепится в двух точках на правой доске.
    function stain(x,y,rx,ry,tone){
      c.save();c.translate(x,y);c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,tone);g.addColorStop(1,'rgba(49,32,18,0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    function nick(x,y,dx,dy,depth,strength){
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
      const len=Math.hypot(dx,dy);
      c.beginPath();c.moveTo(0,0);c.lineTo(len*.22,depth*.51);
      c.lineTo(len*.65,depth*.17);c.lineTo(len,0);
      c.lineTo(len*.39,-depth*.55);c.closePath();
      c.globalAlpha=strength;c.fillStyle='#271b10';c.fill();
      c.translate(0,-depth*.54);c.fillStyle='#d3ae76';c.globalAlpha*=.88;c.fill();c.restore()
    }
    stain(947,1040,173,218,'rgba(44,32,23,.56)');
    stain(981,1052,80,137,'rgba(170,124,75,.32)');
    for(const y of [960,1140]){
      stain(960,y,44,61,'rgba(31,20,13,.88)');
      for(let i=0;i<34;i++){
        const a=rnd()*Math.PI*2,r=15+rnd()**2*57;
        nick(960+r*Math.cos(a),y+r*Math.sin(a),rnd()*19-12,rnd()*12-8,1+rnd()*3,.31+.54*rnd())
      }
    }
    for(let i=0;i<52;i++){
      const x=836+rnd()*219,y=887+rnd()*318;
      nick(x,y,4+rnd()*34,rnd()*19-14,1+rnd()*2.7,.18+rnd()*.43)
    }
    for(const y of [350,1720]){
      stain(540,y-63,620,28,'rgba(40,26,15,.44)');
      for(const x of [86,981])stain(x,y,37,58,'rgba(39,26,18,.48)')
    }
    for(let k=0;k<6;k++){
      const x=k*178+4;
      stain(x+84,32,129,178+rnd()*160,'rgba(47,37,25,.58)');
      for(let i=0;i<30;i++){
        const y=12+rnd()*2050;
        nick(x+(rnd()<.5?1:171),y,rnd()*4-2,3+rnd()**2*71,1+rnd()*4,.17+.53*rnd())
      }
    }
    for(let i=0;i<1360;i++){
      const x=6+rnd()*1060,y=9+rnd()**2*350;
      c.fillStyle=rnd()<.24?'rgba(177,143,94,.25)':'rgba(42,29,18,.39)';
      c.beginPath();c.ellipse(x,y,.65+rnd()*2.1,1+rnd()**3*6,0,0,Math.PI*2);c.fill()
    }
    for(let i=0;i<54;i++)nick(165+rnd()*827,80+rnd()*352,6+rnd()*74,4-rnd()*26,1+rnd()*4,.1+rnd()*.44)
  });
  m.customProgramCacheKey=()=> 'door-leaf-wear';
  m.onBeforeCompile=s=>{
    s.uniforms.leafWear={value:wear};
    s.vertexShader='varying vec2 leafUv;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nleafUv=position.xy/vec2(1.08,2.10);');
    s.fragmentShader='uniform sampler2D leafWear; varying vec2 leafUv;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 scuffs=texture2D(leafWear,leafUv);
        diffuseColor.rgb=mix(diffuseColor.rgb,scuffs.rgb,scuffs.a);
      `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float gripPolish=1.-smoothstep(.15,1.,length((leafUv-vec2(.889,.5))*vec2(8.,10.)));
        roughnessFactor-=.28*gripPolish;
      `);
  };
  return m
}

// Маска контактных теней под стенами, штабелями, ограждениями и стволами.
// Считается один раз, одна выборка на фрагмент земли.
const groundShadows=new WeakMap();
function groundShadow(data=WORLD,port=PORT){
  if(groundShadows.has(data))return groundShadows.get(data);
  const size=1024,span=160,scale=size/span;
  const a=new Uint8Array(size*size).fill(255);
  const mark=(x0,z0,x1,z1,r,gain)=>{
    const x1s=Math.min(size-1,Math.ceil((x1+r+80)*scale)),z1s=Math.min(size-1,Math.ceil((z1+r+80)*scale));
    for(let j=Math.max(0,Math.floor((z0-r+80)*scale));j<=z1s;j++){
      const z=(j+.5)/scale-80,dz=Math.max(0,z-z1,z0-z);
      for(let i=Math.max(0,Math.floor((x0-r+80)*scale));i<=x1s;i++){
        const x=(i+.5)/scale-80,dx=Math.max(0,x-x1,x0-x);
        const f=1-Math.min(1,Math.sqrt(dx*dx+dz*dz)/r);
        a[j*size+i]=Math.min(a[j*size+i],255*(1-gain*f*f));
      }
    }
  };
  for(const c of data.col){
    const [x,y,z]=c.a,[u,v,w]=c.b;
    if(y>.34||v<.10||c.nb&&c.m!=='fence'||u-x>12&&w-z>9)continue;
    mark(x,z,u,w,.26+Math.min(1.4,v)*.47,.50);
  }
  if(!port)for(const b of [[-7,-5,7,5],[-13.9,-4.6,-10,4.4],[10.4,-7.6,14.6,-1.2]])mark(...b,1.38,.48);
  const tex=new T.DataTexture(a,size,size,T.RedFormat);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;groundShadows.set(data,tex);return tex;
}
function finishSoil(m,data=WORLD,port=PORT){
  const {fx:FX,fz:FZ,pads:PADS=[]}=data;
  m.normalScale.setScalar(.58);
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{coverTex:{value:TX.grass},fieldTex:{value:NZ},aoTex:{value:groundShadow(data,port)}});
    s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 wP;uniform sampler2D coverTex,fieldTex,aoTex;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 w=wP.xz;
      vec4 macroN=texture2D(fieldTex,w/71.+.11), localN=texture2D(fieldTex,w/12.1+.53);
      vec4 fineN=texture2D(fieldTex,w/3.8+.33);
      vec2 duv=w*vec2(1.,-1.)/3.6;
      vec3 sand=texture2D(map,duv+.13).rgb;
      vec3 sand2=texture2D(map,mat2(.75,.64,-.64,.75)*duv*.605+.65,1.25).rgb;
      float fD=length(vViewPosition);
      float grit=smoothstep(.383,.65,macroN.g*.17+localN.r*.44+localN.g*.24+fineN.a*.15);
      vec3 grains=mix(sand2,sand,.22+.6*grit);
      float vv=dot(grains,vec3(.33,.48,.19));
      float bed=dot(sand2,vec3(.35,.48,.17));
      float heightN=clamp(.65*vv+.35*bed,.025,.42);
      float uneven=macroN.r*.43+localN.r*.24+macroN.g*.22+fineN.a*.11;
      float edge=max(abs(w.x)-${FX.toFixed(1)},abs(w.y)-${FZ.toFixed(1)});
      float cover=smoothstep(-1.,5.,edge+6.*(macroN.a-.5)+3.*(localN.a-.5));
      float track=0.,rut=0.,mid=0.,lane=0.,trail=0.;
      ${port?'':`
      float path1=abs(w.y-24.5-3.*sin(w.x*.045)),path2=abs(w.x+40.+4.*sin(w.y*.05));
      float path=min(path1,path2);
      float apron=abs(w.y-9.1-.68*sin(w.x*.175));
      float yard=min(apron,abs(w.y+8.-.4*sin(w.x*.25)));
      lane=1.-smoothstep(1.85,3.6,path+localN.r*.68);
      mid=(1.-smoothstep(.18,.63,path+.2*(localN.a-.5)))*lane;
      trail=1.-smoothstep(.34,.94,min(abs(w.y-20.6-1.1*sin(w.x*.13)),abs(w.x+36.2+.9*sin(w.y*.17))));
      float tire=min(abs(path-1.04),abs(yard-.86));
      rut=(1.-smoothstep(.0,.24,tire+.12*(fineN.r-.5)))*(.31+.68*localN.g);
      track=1.-smoothstep(.19,.63,tire);
      `}
      ${PADS.map(p=>`{vec2 q=max(vec2(${(p[0]+2).toFixed(1)},${(p[1]+2).toFixed(1)})-w,w-vec2(${(p[2]-2).toFixed(1)},${(p[3]-2).toFixed(1)}));lane=max(lane,1.-smoothstep(-1.4,2.1,max(q.x,q.y)+(uneven-.5)*3.));}`).join('')}
      cover=clamp(cover*(1.-max(lane,trail))+.74*mid,0.,1.);
      float moss=smoothstep(.48,.68,uneven+localN.g*.10)*smoothstep(-8.,.5,edge);
      cover=max(cover,moss*.52*(1.-track));
      // Тонкие влажные участки остаются в глубине колеи. Сухие обочины светлее.
      float puddle=(1.-smoothstep(.263,.302,uneven+(.135-heightN)*-.10+fineN.b*.032-rut*.042))*(1.-cover);
      float damp=(1.-smoothstep(.283,.497,uneven-.032*rut))*(1.-cover);
      float gravelBand=smoothstep(.40,.67,.46*fineN.g+.36*localN.r+.18*fineN.a);
      grit=max(grit,gravelBand*(1.-.6*track));
      vec3 dust=mix(vec3(.136,.077,.035),vec3(.328,.221,.131),smoothstep(.32,.68,macroN.g*.51+localN.a*.49));
      dust*=.8+heightN*1.47;
      vec3 stones=mix(grains,vec3(vv)*vec3(1.18,1.,.86),.47);
      vec3 dirt=mix(dust,stones,(.13+.68*grit)*(1.-track*.51));
      dirt*=mix(vec3(1.),vec3(.54,.56,.60),damp)*(1.-.30*rut);
      dirt*=1.+.17*gravelBand*(1.-track)-.09*track*localN.b;
      dirt=mix(dirt,vec3(.061,.042,.029),puddle*.70);
      dirt*=mix(vec3(1.),vec3(1.19,.85,.55),trail*.77);
      vec3 grass=texture2D(coverTex,w*.32,1.).rgb;
      float seasonal=smoothstep(.32,.7,macroN.r*.63+localN.g*.37);
      grass*=mix(vec3(.27,.39,.35),vec3(.82,.59,.51),seasonal);
      grass*=.86+.28*localN.a;
      float influence=1.-smoothstep(72.,80.,max(abs(w.x),abs(w.y)));
      float shade=mix(1.,texture2D(aoTex,w/160.+.5).r,influence);
      vec3 finalSoil=mix(dirt,grass,cover)*shade;
      ${port?`float shore=1.-smoothstep(.25,1.15,wP.y+(uneven-.5)*.9);
      finalSoil=mix(finalSoil,vec3(.44,.34,.22)*(.6+heightN*2.)*mix(.51,1.,smoothstep(-1.55,-.85,wP.y)),shore);`:''}
      float farT=smoothstep(${port?'150.,260.':'69.,135.'},length(w*vec2(.8,1.)));
      float rock=smoothstep(.28,.75,1.-abs(normalize(cross(dFdx(wP),dFdy(wP))).y)+macroN.g*.40);
      vec3 hill=mix(vec3(.019,.031,.023),vec3(.16,.093,.054),seasonal)*(.56+.84*macroN.a);
      hill=mix(hill,vec3(.155,.112,.096)*(.46+1.04*localN.g),rock);
      float snow=smoothstep(53.,98.,wP.y+28.*(macroN.a-.5)+17.*(localN.g-.5)-rock*33.);
      hill=mix(hill,vec3(.72,.81,.94)*(.64+.7*macroN.g),snow);
      diffuseColor.rgb=mix(finalSoil,hill,farT);puddle*=1.-farT;
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=mix(.96-.22*damp,.373,puddle);
    `).replace('#include <normal_fragment_maps>',`
      vec3 nm=texture2D(normalMap,duv+.13).xyz*2.-1.;
      nm.xy*=normalScale*(.20+.98*grit+.18*cover)*(1.-.91*puddle)*(1.-.84*smoothstep(10.,50.,fD))*(1.-.39*track);
      normal=normalize(tbn*nm);
    `);
  };
  return m;
}

// Камни и щепки у кромок. Площадь и цвет распределены пятнами, повторяемых рядов нет.
function gravel(){
  if(PORT)return;
  const rand=rng(12783),pts=[],cols=[],ind=[];
  const h=N=>{
    const a=NZ.image.data,u=Math.floor(N.x*256/12.1+135.68)&255,v=Math.floor(N.z*256/12.1+135.68)&255;
    return a[(v*256+u)*4]/255;
  };
  for(let i=0;i<9100;i++){
    const x=rand()*72-36,z=rand()*38-19;
    if(Math.abs(x)<7.23&&Math.abs(z)<5.4||h({x,z})<.48+rand()*.18)continue;
    const r=.014+Math.pow(rand(),3)*.068,az=rand()*6.28;
    const base=pts.length/3, c=new T.Color().setHSL(.069+rand()*.04,.09+rand()*.24,.16+.32*rand());
    for(let j=0;j<6;j++){
      const a=az+j*1.0472,d=r*(.68+rand()*.42);
      pts.push(x+Math.cos(a)*d,-.001,z+Math.sin(a)*d*.75);
      cols.push(c.r*.36,c.g*.31,c.b*.27);ind.push(base+6,base+(j+1)%6,base+j);
    }
    pts.push(x+Math.sin(az)*r*.22,r*(.17+rand()*.34),z+Math.cos(az)*r*.15);cols.push(c.r,c.g,c.b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(ind);g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh);
}
