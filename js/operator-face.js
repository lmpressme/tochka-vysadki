/* Лицо в лобби и в сетевом матче. В исходном атласе CC0 нижняя часть головы окрашена
   как ткань. Выделяем её исходную сетку для двух выбираемых бойцов.
   Положение и размеры ниже в мм в позе покоя. */
const dressFace=(()=>{
 const first=24817,last=26288,oldGlass=29750,endGlass=30402;
 const glasses=new WeakMap(),heads=new WeakMap(),skinPixels=new WeakMap(),shared={};
 const sat=a=>Math.max(0,Math.min(1,a)),fade=(a,b,x)=>sm((x-a)/(b-a));
 const spot=(x,y,rx,ry)=>Math.exp(-x*x/(rx*rx)-y*y/(ry*ry));
  // Fullness only at the deltoid and upper arm, without widening the torso.
  function deltoid(i,src,straps){
   const x=src.getX(i),y=src.getY(i),z=src.getZ(i),u=Math.abs(x);
   const muscle=fade(.165,.245,u)*fade(.41,.32,u)*fade(1.22,1.37,y)*fade(1.54,1.465,y);
   if(muscle>0&&Math.abs(z)<.146){
    straps.setX(i,x+Math.sign(x)*muscle*.011);
    straps.setZ(i,z+muscle*(z-.018)*.093);
    straps.setY(i,y+.010*muscle*fade(1.367,1.43,y))
   }
  }
 function trim(g){
  if(glasses.has(g))return glasses.get(g);
  const q=g.clone(),p=q.attributes.position,b=q.attributes.skinIndex;
  for(let i=0;i<p.count;i++){
   if(SOL.bones[b.getX(i)]!=='head'){
    deltoid(i,g.attributes.position,p);
    continue
   }
   const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
   if(y>1.635&&y<1.732&&z<-.057){
    p.setY(i,1.686+(y-1.682)*.725);
    p.setZ(i,z+.019*fade(1.680,1.722,y)*fade(.077,.126,-z));
    p.setX(i,x*.972)
   }
  }
  q.computeVertexNormals();glasses.set(g,q);glasses.set(q,q);return q
 }
 function parts(base){
  const idx=base.index.array,src=base.attributes.position;
  const body=new T.BufferGeometry(),rest=[],pos=[],weld=new Map();
  for(const [name,attr] of Object.entries(base.attributes))body.setAttribute(name,attr);
  function vertex(i){
   const p=V3().fromBufferAttribute(src,i).multiplyScalar(1000);
   const key=p.toArray().map(a=>Math.round(a*100)).join(',');
   if(!weld.has(key)){weld.set(key,pos.length);pos.push(p)}
   return weld.get(key)
  }
  let tris=[];
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2];
   if(a>=first&&a<=last)tris.push(vertex(a),vertex(b),vertex(c));
   else if(a<oldGlass||a>endGlass)rest.push(a,b,c)
  }
  body.setIndex(rest);
  // Лента у щеки выходит за рельеф головы и уходит под угол челюсти.
  // Общую геометрию персонажей на карте не меняем.
  const straps=src.clone();
  for(let i=0;i<src.count;i++){
   deltoid(i,src,straps);
   const u=Math.abs(src.getX(i)),y=src.getY(i),z=src.getZ(i);
   if(y>1.62&&z>.05&&u<.141)straps.setZ(i,z-.026*fade(.05,.121,z))
  }
  for(let i=28625;i<=29534;i++){
   const y=src.getY(i),z=src.getZ(i);
   if(y>1.626||y<1.565||z>-.063)continue;
   const k=fade(1.626,1.591,y);
   straps.setZ(i,z-.012*k);straps.setX(i,src.getX(i)*(1+.07*k))
  }
  body.setAttribute('position',straps);
  // Два прохода сглаживания контура скул, носа и губ. Общие рёбра
  // остаются непрерывны даже по старым швам карты текстур.
  for(let pass=0;pass<2;pass++){
   const count=pos.length,edges=new Map(),out=[],sum=pos.map(()=>V3()),n=new Uint16Array(count);
   function split(i,j){
    const key=i<j?i*count+j:j*count+i;
    if(!edges.has(key)){
     sum[i].add(pos[j]);sum[j].add(pos[i]);n[i]++;n[j]++;
     edges.set(key,pos.length);pos.push(pos[i].clone().lerp(pos[j],.5))
    }
    return edges.get(key)
   }
   for(let i=0;i<tris.length;i+=3){
    const a=tris[i],b=tris[i+1],c=tris[i+2],ab=split(a,b),bc=split(b,c),ac=split(a,c);
    out.push(a,ab,ac,ab,b,bc,ac,bc,c,ab,bc,ac)
   }
   for(let i=0;i<count;i++)if(n[i])pos[i].lerp(sum[i].divideScalar(n[i]),.28);
   tris=out
  }
  return {body,pos,tris}
 }
 function beard(x,y){
  const side=fade(0,1,(1599+.0109*x*x+2.1*Math.sin(.13*x)-y)/10);
  const chin=fade(0,1,(1599-y)/4)*fade(0,1,(11-x)/4);
  const moustache=fade(0,1,(1626-.018*x*x-y)/3)*fade(0,1,(y-1615+.008*x*x)/3)*fade(34,23,x);
  const frame=spot(x-27,y-1604,5,10)+spot(x-18,y-1595,8,6);
  return sat(Math.max(side,chin,moustache,frame))*fade(1661,1645,y)*fade(1531,1545,y)
 }
 // Размеры в миллиметрах в локальных координатах головы. Край ткани
 // приподнят над переносицей и обходит скулы без углов у висков.
 function opening(x,y){
  const nose=spot(x,0,16,1),v=y-1681-4*nose;
  return 21*(Math.pow((x/64)**4+(v/(21-2*nose))**4,.25)-1)
 }
 const brow=(x,aslan)=>1690.6+(aslan?1.4:0)+3.9*Math.sin((x-13)*.063)-.0045*(x-37)**2;
 // Рассеянный свет под козырьком. Веко и лицо делят одни координаты кожи.
 function bounce(shader,face=false){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 eyeMm=(vMapUv-vec2(.5,146./224.))*224.;
   vec2 extent=vec2(eyeMm.x/86.,(eyeMm.y+14.)/86.);
   float incident=outgoingLight.r/max(.035,diffuseColor.r);
   float fill=min(.29,incident*.55)*(1.-smoothstep(.35,1.45,incident));
   float skinTone=smoothstep(.012,.065,diffuseColor.r-diffuseColor.b);
   outgoingLight+=diffuseColor.rgb*fill*skinTone*(1.-smoothstep(.54,1.12,length(extent)))${face?'*zone.x':''};
   #include <opaque_fragment>`)
 }
 function orbit(x,y){
  const u=x-32,v=y-1680;
  // Продолжение контура скул до брови. Веки используют эту же поверхность.
  const bone=147.6-.238*u-.0064*u*u;
  const bridge=(6.7+6*fade(0,-20,v))*spot(x,0,11,1);
  return bone+bridge+4.7*fade(3,21,v)+2.15*spot(u-6,v+31,32,20)
 }
 // На стыке века и скулы направление света должно меняться непрерывно.
 // У края накладки берём нормаль общей поверхности лица в той же точке.
 const cheekNormal=V3(),surfaceNormal=V3();
 function joinOrbit(g,i,x,y,amount){
  if(amount<=0)return;
  const u=Math.abs(x),normals=g.attributes.normal;
  cheekNormal.set(Math.sign(x)*(orbit(u-.5,y)-orbit(u+.5,y)),orbit(u,y-.5)-orbit(u,y+.5),-1).normalize();
  surfaceNormal.fromBufferAttribute(normals,i).lerp(cheekNormal,amount).normalize();
  normals.setXYZ(i,surfaceNormal.x,surfaceNormal.y,surfaceNormal.z)
 }
 function skinMap(dark,open=false,guard=false){
  let seed=dark?45513:7801;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tex=canvas(512,512,(ctx,w,h)=>{
   const px=ctx.createImageData(w,h),d=px.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i-w/2)*224/w,x=Math.abs(u),y=1758-j*224/h,k=4*(j*w+i);
    const grain=rand()+rand()+rand()-1.5;
    const flush=spot(x-44,y-1635,25,17)+.75*spot(x,y-1642,14,10);
    const fold=spot(x-(22+.49*(1630-y)),y-1617,2.5,16);
    const ao=(open?.115:.36)*spot(x-31,y-1675,28,23)+.27*spot(x,y-1631,21,5)+.24*spot(x,y-1597,17,4)+fold*.17;
    const f=(1-ao)*(.74+.26*fade(1558,1608,y))*(1-.16*fade(53,95,x));
    const n=grain*14+Math.sin(x*.5+y*.37)*1.9+Math.cos(u*.23-y*.1)*2.3;
    let r=((dark?183:211)+flush*11+n)*f,g=((dark?122:148)-flush*6+n)*f,b=((dark?85:111)-flush*3+n)*f;
    function tint(a,R,G,B){r+=(R-r)*a;g+=(G-g)*a;b+=(B-b)*a}
    if(open){
     const arc=brow(x,dark),v=y-1680;
     tint(.51*spot(x-30,y-arc-grain*.76,22,3.1),dark?34:61,33,24);
     tint(.10*spot(x-31,v-8,20,5)+.075*spot(x-15,v,6,11),64,34,27);
     tint(.14*spot(x-32,v+10-.012*(x-33)**2,14,.91),103,55,39);
     tint(.13*spot(x-49,v+2+.16*(x-49),8,.59),88,54,33);
     tint(.11*spot(x-33,v+7,15,3),154,89,72);
     if(guard){
      const u=x-32;
      tint(.19*spot(u,v-6,19,5)+.19*spot(u,v-8.6+.022*u*u,.93*15,.73),87,55,47);
      tint(.16*spot(u-2,v+8.3-.012*u*u,14,1.25),118,73,54);
      tint(.12*spot(u,v+6.7-.011*u*u,13,.8),239,182,137);
      tint(.10*spot(u-16,v+1.4-.21*(u-16),7,.64),90,52,39)
     }
    }else{
     const arc=1703+3.2*Math.sin(.065*x)-.007*(x-26)*(x-26);
     tint(.82*spot(x-31,y-arc-grain*.85,24,4),53,37,27)
    }
    const hairline=fade(0,1,(y-1743+.37*x+grain*1.4)/6)*fade(40,76,x);
    tint(hairline*.9,42+n,32+n,27+n);
    const lip=y-1608.7+.003*x*x+.75*Math.cos(u*.29);
    const size=Math.sqrt(sat(1-x*x/(26*26))),mouth=fade(30,23,x);
    tint(mouth*fade(1,0,Math.abs(lip/7)-size+.48),lip>0?120:169,lip>0?61:87,lip>0?48:73);
    tint(mouth*spot(x,lip,25,1.8),39,19,15);
    tint(.92*spot(x-11,y-1636+.14*(x-11),4.2,2.1),37,17,14);
    const hairs=beard(x,y+grain*1.4),stubble=dark?.95:.36;
    const fibre=(rand()-.5)*27+Math.sin(i*1.27+j*.081)*5;
    tint(sat(hairs*stubble+spot(x-33,y-1593,23,16)*.08),38+fibre,29+fibre,24+fibre);
    d[k]=r;d[k+1]=g;d[k+2]=b;d[k+3]=255
   }
   ctx.putImageData(px,0,0);
   if(open){
    ctx.translate(w*.5,0);ctx.scale(w/224,h/224);ctx.lineCap='round';
    // Волоски у переносицы направлены вверх, ближе к виску ложатся по дуге.
    for(const side of [-1,1])for(let i=0;i<320;i++){
     const x=11+rand()*42,k=(x-11)/42,dx=1.4+4*k+rand()*2;
     const y=brow(x,dark)+(rand()+rand()-1)*4.9*(1-.64*k)-1;
     const end=brow(x+dx,dark)+(y-brow(x,dark))*.72+2.1*(1-k)+rand()*1.2;
     ctx.strokeStyle=dark?'rgba(34,19,13,.49)':'rgba(68,42,29,.39)';
     ctx.lineWidth=.15+.33*rand();ctx.beginPath();ctx.moveTo(side*x,1758-y);
     ctx.quadraticCurveTo(side*(x+dx*.35),1758-y-1.9,side*(x+dx),1758-end);ctx.stroke()
    }
   }
  });
  tex.flipY=true;tex.anisotropy=4;return tex
 }
 // Плотная вязка по бокам, накладка из сетки и двойные строчки вокруг дыхательной панели.
 function weave(olive,skin){
  const sw=skin?.image.width;
  if(skin&&!skinPixels.has(skin))skinPixels.set(skin,skin.image.getContext('2d').getImageData(0,0,sw,sw).data);
  const faceMap=skinPixels.get(skin);
  const tex=canvas(768,768,(ctx,w,h)=>{
   const px=ctx.createImageData(w,h),d=px.data;
   let seed=3104;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i-w/2)*224/w,x=Math.abs(u),y=1758-j*224/h,k=4*(j*w+i);
    const noise=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
    const face=y-1607,rad=Math.pow((x/42)**3+Math.pow(Math.abs(face)/31,3),1/3);
    const line=y-1657+13*Math.sin(x*.042)+.12*x;
    const wrinkle=y-.33*x+3*Math.cos(x*.08+y*.032);
    let value=86+noise*26+16*Math.cos(u*2.14+wrinkle*.46)*Math.sin(wrinkle*1.97-u*.5)+11*Math.cos(wrinkle*.5);
    value+=fade(31,66,x)*(10*Math.cos(wrinkle*.35)+6*Math.cos(wrinkle*.73));
    if(rad<1.05){
     value=97+noise*23+7*Math.sin(i*.59-j*.27);
     const row=Math.round(face/5.3),dx=u-((row%2)*3.1);
     const r=Math.hypot(dx-6.2*Math.round(dx/6.2),face-row*5.3);
     if(rad<.9)value+=(r<1.85?-81:r<2.36?41:-5)
    }
    for(const [dist,t]of [[(rad-1.04)*36,Math.atan2(face,u)*69],[line+1,1.9*x],[x-65+.046*face,.9*face]]){
     if(Math.abs(dist)<4.3){
      value+=dist<-.9?-15:dist<.7?18:dist<2.4?-27:10;
      if(Math.abs(dist+2.35)<.71&&Math.cos(t*2)>.04)value+=76
     }
    }
    value*=.83+.17*fade(1565,1600,y);
    d[k]=value*(olive?1.27:.83);d[k+1]=value*(olive?1.26:.895);d[k+2]=value*.93;d[k+3]=255;
    if(faceMap&&x<73&&y>1650&&y<1716){
     const edge=opening(x,y),inner=fade(.23,-.23,edge),t=4*(Math.floor(j*sw/h)*sw+Math.floor(i*sw/w));
     const hem=1-.42*spot(edge-.23,0,.5,1)+.37*spot(edge-1.27,0,.8,1)-.41*spot(edge-2.95,0,.48,1);
     const thread=Math.abs(edge-3.77)<.26&&Math.cos((x+.7*y)*2.51)>-.3?42:0;
     const ao=.58+.42*fade(0,4,-edge);
     for(let c=0;c<3;c++)d[k+c]=lerp(d[k+c]*hem+thread,faceMap[t+c]*ao,inner)
    }
   }
   ctx.putImageData(px,0,0)
  });
  tex.anisotropy=4;return tex
 }
 // Влажная поверхность глаза с мягкой тенью верхнего века. Две половины
 // атласа раздельные, поэтому волокна радужки и капилляры не зеркальны.
 function irisMap(dark,guard=false){
  const tex=canvas(768,192,(ctx,w,h)=>{
   const px=ctx.createImageData(w,h),d=px.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const side=i<w/2?-1:1,u=(i%(w/2))*64/w-16,x=u+.69,y=8-16*j/h-(guard?1.03:.53);
    const r=Math.hypot(x,y)/(dark?1.135:1),a=Math.atan2(y,x),q=a+side*2.48;
    const rays=.13*Math.sin(49*q+.45*r)+.15*Math.sin(137*q+1.2*r)+.13*Math.cos(77*q-r*.2)+.1*Math.cos(21*q+r);
    const rim=fade(6.44,5.17,r)*fade(2.54,3.26,r);
    const depth=.62-.26*y/6+.20*Math.sin(r*2.7+Math.cos(19*q))+rays;
    const haze=spot(r-3.16,0,.94,1),fill=fade(6.78,5.94,r);
    const light=guard?.69+.31*fade(5,-1,y):fade(2.85,-2.6,y)*.47+.53;
    const iris=guard?[34,18,11]:dark?[28,20,16]:[75,112,119];
    const corner=fade(5,14,Math.abs(u));
    const sclera=guard?[205-79*corner,197-103*corner,186-92*corner]:[161-59*corner,151-83*corner,139-76*corner];
    // Точечное отражение источника света на выпуклой роговице.
    const glint=spot(x-1.92*side,y-1.25,.68,.43)+.44*spot(x+2.81*side,y-.51,.27,.46);
    const fog=spot(x-1.05*side,y-2.52,3.86,1.25);
    const k=(j*w+i)*4;
    // У охраны открытый взгляд. Тёмный лимб, живой тёплый ободок
    // вокруг зрачка, отражение окна и мягкий свет на белке.
    if(guard){
     const pupil=fade(2.37,2.69,r),ring=fade(6.19,5.37,r);
     const gl=spot(x-1.94*side,y-1.76,.89,.72)+.56*spot(x+2.81*side,y-.51,.36,.41);
     const gl2=spot(x-1.3*side,y-2.39,3.2,.99);
     const fibres=rays+.12*Math.sin(99*q+.93*r+Math.cos(q*19));
     const tear=spot(u+13,y+.38,2.4,2.5);
     for(let c=0;c<3;c++){
      const pigment=9+(.41+.42*ring)*pupil*(10+ring*(iris[c]*(.91-.061*y+fibres)+haze*[15,7,3][c]));
      const white=sclera[c]-(c===0?0:29)*tear;
      d[k+c]=lerp(white,pigment,fade(6.72,6.1,r))*light+gl*290+gl2*(20+3*c)
     }
     d[k+3]=255;continue
    }
    for(let c=0;c<3;c++){
     const pigment=dark?(r<2.7?5:11)+rim*(iris[c]*depth+5*haze)
                         :(r<2.4?10:26)+rim*(iris[c]*depth+(c===0?34:14)*haze);
     d[k+c]=lerp(sclera[c],pigment,fill)*light+glint*360+fog*(30+c*10)
    }
    d[k+3]=255
   }
   ctx.putImageData(px,0,0)
  });
  return tex
 }
 function eyes(actor,dark,skin,guard=false,narrow=false){
  const pos=[],col=[],uv=[],idx=[],blend=[],shut=[],geo=new T.BufferGeometry();
  const steps=64;
  function ring(side,lid,r,start){
   for(let i=0;i<steps;i++){
    const angle=i*2*Math.PI/steps,c=Math.cos(angle),s=Math.sin(angle),t=Math.abs(s);
    const dx=(guard&&!narrow?15.8:dark?15.6:13.7)*c;
    const dy=guard&&!narrow?.65*c+s*(s>0?5.87-1.04*c:4.81+.56*c)*(.66+.34*t)
                 :dark?1.38*c+s*(s>0?4.74-.89*c:4.2+.54*c)*(.48+.52*t)
                 :1.14*c+s*(s>0?2.98-.77*c:3.27+.61*c)*(.36+.64*t);
    const u=lid?dx+c*r:r*dx,v=lid?dy+s*r:r*dy,x=32+u,y=1680+v;
    const cornea=(a,b)=>(guard?150.24:149.5)-.218*a-.0235*a*a-.031*b*b+.72*spot(a,b,7,7);
    let z,k;
    if(lid){
     const crease=guard?3.71:s>0?2.95:3.48;
     const arc=(s>0?.44:.26)*spot(r-.84,0,.89,1)-(s>0?.32:.09)*spot(r-crease,0,.98,1);
     z=lerp(cornea(dx,dy)+.12+arc,orbit(x,y)+.18,fade(.22,7.8,r))-.74*fade(8.1,13,r);
     k=1-(s>0?.91:.35)*spot(r-.19,0,.71,1)-(s>0?.21:.13)*t*spot(r-crease,0,.83,1);
     if(guard){
      if(s>0)k*=1-.6*spot(r-.27,0,.84,1);
      else k*=1+.18*spot(r-.81,0,.32,1)
     }
     uv.push(.5+side*x/224,(y-1534)/224)
    }else{
     z=cornea(u,v);k=1-(guard?.31:.47)*fade(.66,1,r)*(s>0?1:.56);
     uv.push((side<0?.25:.75)+u/64,.5+v/16)
    }
    // Веко скользит по роговице. Радужка не сплющивается при закрытии.
    if(guard){
     const shutY=narrow?1.14*c-1.28*t*t:.65*c-2.34*t*t;
     const shift=lid?(shutY-dy)*fade(11.8,0,r):0;
     const lift=lid?Math.max(0,cornea(u,v+shift)+.48-z)*t*fade(8,4,r):0;
     shut.push(0,shift*.001,-lift*.001)
    }
    blend.push(lid?fade(1.8,5.8,r):0);
    pos.push(.001*side*x,.001*y,-.001*z);col.push(k,k*(lid?1-.19*fade(1.2,0,r):1),k);
    if(!start){
     const a=pos.length/3-1,b=a+(i===steps-1?1-steps:1);
     if(side<0)idx.push(a-steps,a,b,a-steps,b,b-steps);
     else idx.push(a-steps,b,a,a-steps,b-steps,b)
    }
   }
  }
  for(const side of [-1,1])for(let i=0;i<=10;i++)ring(side,false,i/10,i===0);
  const cut=idx.length;
  for(const side of [-1,1])for(const r of [0,.24,.48,.76,1.1,1.6,2,2.6,3,3.5,4,4.8,5.8,7,8,9.5,10.5,11.8,13])ring(side,true,r,r===0);
  geo.setIndex(idx);geo.addGroup(0,cut,0);geo.addGroup(cut,idx.length-cut,1);
  const bone=new Uint8Array(4*pos.length/3),wt=new Uint8Array(bone.length);
  for(let i=0;i<bone.length;i+=4){bone[i]=SOL.bones.indexOf('head');wt[i]=255}
  geo.setAttribute('skinIndex',new T.BufferAttribute(bone,4));geo.setAttribute('skinWeight',new T.BufferAttribute(wt,4,true));
  for(const [name,arr,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  geo.computeVertexNormals();
  for(let i=0;i<blend.length;i++)if(blend[i])joinOrbit(geo,i,pos[i*3]*1000,pos[i*3+1]*1000,blend[i]);
  if(guard){
   geo.morphTargetsRelative=true;
   geo.morphAttributes.position=[new T.Float32BufferAttribute(shut,3)]
  }
  const iris=shared[guard?'irisGuard':'iris'+dark]??=irisMap(dark,guard);
  const globe=new T.MeshStandardMaterial({map:iris,emissiveMap:iris,emissive:new T.Color(.17,.17,.17),roughness:.79,vertexColors:true});
  if(guard){globe.roughness=.29;globe.envMapIntensity=.14;globe.emissive.setRGB(.24,.23,.22)}
  const lids=new T.MeshStandardMaterial({map:skin,roughness:.74,vertexColors:true,emissive:new T.Color(.010,.005,.002)});
  lids.onBeforeCompile=shader=>bounce(shader);
  lids.customProgramCacheKey=()=>'operator-eyelid';
  const m=new T.SkinnedMesh(geo,[globe,lids]);m.name='Eyes';m.frustumCulled=false;m.receiveShadow=true;
  m.bind(actor.mesh.skeleton,actor.mesh.bindMatrix);
  return m
 }
 function model(actor,data,dark,mask,visibleEyes){
  const geo=new T.BufferGeometry(),n=data.pos.length;
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3);
  const bone=new Uint8Array(n*4),wt=new Uint8Array(n*4);
  const regions=new Float32Array(n*3);
  const hd=SOL.bones.indexOf('head'),ch=SOL.bones.indexOf('chs');
  for(let i=0;i<n;i++){
   const v=data.pos[i],y=v.y,x=Math.abs(v.x),f=-v.z;
   const front=fade(97,139,f),hair=dark?beard(x,y)*fade(46,106,f):0;
   const lip=y-1608.7+.003*x*x+.75*Math.cos(v.x*.29);
   const cheeks=spot(x-45,y-1639,22,18);
   let depth=front*(
     (dark?9:6)*spot(x,y-1645,12,14)+3*spot(x-12,y-1639,6,6)
     -3*spot(x-11,y-1636,4,2)+3.7*cheeks
     -3*spot(x-45,y-1608,12,15)-1.9*spot(x-22,y-1625,4,9)
     -1.3*spot(x,y-1621,2,7)+2.4*spot(x,lip-4,19,4)
     +2.1*spot(x,lip+4,15,3)-2*spot(x,lip,20,1.9)
     +2.3*spot(x,y-1580,20,12)-2.5*spot(x,y-1595,17,5));
   if(mask){
    const drape=y-.33*x+3*Math.cos(x*.08+y*.032);
    const folds=1.8*Math.sin(.35*drape)+.75*Math.sin(.73*drape);
    const panel=spot(x,y-1607,43,33);
    depth=front*(3+4.6*spot(x,y-1645,15,12)+5*panel+folds*(1-panel));
    // Сетчатая вставка натянута поверх губ, поэтому она сохраняет выпуклую форму.
    const cover=fade(120,146,f)*fade(54,32,x)*fade(1565,1589,y)*fade(1645,1620,y);
    depth=lerp(depth,176+.165*(y-1608)-.007*x*x-f,cover)
   }
   // У Аслана зауживаем спинку и крылья носа во всех вариантах без ткани.
   // Черты лица при смене визора должны оставаться на месте.
   const nose=dark?front*spot(x,y-1648,32,20):0;
   depth-=nose*(4.9+1.1*spot(x-15,y-1644,8,8));
   let socket=0;
   if(visibleEyes&&f>84&&y>1635&&y<1725&&x<74){
    const edge=opening(x,y),open=fade(3,-3,edge);
    const u=x-32,v=y-1680;
    socket=fade(86,112,f)*Math.max(fade(5,17,x),fade(-15,-4,v))*fade(72,51,x)*fade(mask?1650:1636,1667,y)*fade(1723,1708,y);
    if(mask)depth=depth*(1-open)+1.7*spot(edge-1,0,2,1);
    const aslan=visibleEyes==='aslan',guard=visibleEyes==='guard';
    const hollow=6.75*fade(1.32,.79,Math.hypot(u/(guard?18:aslan?17.5:15),v/(guard?8.35:aslan?7.15:5.4)));
    depth=lerp(depth,orbit(x,y)-hollow-f,socket)
   }
   const tuft=hair*fade(1613,1570,y),width=lerp(mask?1.028:(dark?1.017:1+.047*spot(x-57,y-1596,23,32))+.075*tuft,1,socket);
   const neck=fade(1602,1562,y)*fade(130,80,f);
   xyz[i*3]=v.x*width*.001*(1+.112*neck-.235*nose);
   xyz[i*3+1]=(y-tuft*11)*.001;
   xyz[i*3+2]=(v.z-depth-5*tuft-1.4*hair+(v.z+27)*.105*neck)*.001;
   // Separate the back of the head and neck from the facial projection.
   // Interpolate the material blend, never interpolate the front UV through the nape.
   regions[3*i]=fade(81,128,f)*fade(1544,1580,y);
   // The cropped hairline passes behind the ear, exposed when the headset is off.
   const ear=fade(78,85,x)*fade(3,14,f)*fade(64,51,f)*fade(1706,1691,y);
   regions[3*i+1]=(1-ear)*fade(1603+Math.max(0,f)*.53,1627+Math.max(0,f)*.53,y);
   regions[3*i+2]=y;
   uv[i*2]=.5+v.x/224;uv[i*2+1]=(y-1534)/224;
   
   const exposure=.68+.32*fade(1520,1605,y);
   col[i*3]=col[i*3+1]=col[i*3+2]=exposure;
   // Only the neck bends into the collar. Keep the mandible on the same
   // rigid transform as the jaw straps, lips and beard during head turns.
   const throat=fade(1600,1500,y)*(1-fade(65,121,f)*fade(1518,1566,y));
   bone[4*i]=hd;bone[4*i+1]=ch;wt[4*i+1]=Math.round(204*throat);wt[4*i]=255-wt[4*i+1]
  }
  for(const [name,a,k]of [['position',xyz,3],['uv',uv,2],['color',col,3],['skinIndex',bone,4],['skinWeight',wt,4]])
   geo.setAttribute(name,new T.BufferAttribute(a,k,name==='skinWeight'));
  geo.setIndex(data.tris);geo.setAttribute('region',new T.BufferAttribute(regions,3));geo.computeVertexNormals();
  if(visibleEyes)for(let i=0;i<n;i++){
   const x=xyz[3*i]*1000,y=xyz[3*i+1]*1000;
   const edge=mask?fade(0,-3,opening(Math.abs(x),y)):1;
   const area=fade(1.20,.69,Math.hypot((Math.abs(x)-32)/29,(y-1680)/21));
   if(area&&edge&&xyz[i*3+2]<-.102)joinOrbit(geo,i,x,y,area*edge)
  }
  const skin=visibleEyes?(shared['skin'+visibleEyes]??=skinMap(visibleEyes==='aslan',true,visibleEyes==='guard'||visibleEyes==='squint')):null;
  const map=mask?weave(mask==='olive',skin):skin||skinMap(dark);
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:mask?.91:.74,metalness:0,
   emissive:mask?new T.Color(.008,.009,.011):new T.Color(.010,.005,.002)});
  mat.customProgramCacheKey=()=>(mask==='olive'?'cloth-olive':mask?'cloth-neck':dark?'face-a':'face-m')+(visibleEyes?'-open':'');
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 region;varying vec3 zone; varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n zone=region;localPoint=position*1000.;');
   shader.fragmentShader='varying vec3 zone; varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float noise=fract(sin(dot(floor(localPoint*1.7),vec3(14.3,27.3,55.6)))*4375.2);
    vec3 nape=${mask?(mask==='olive'?'vec3(.134,.132,.072)':'vec3(.057,.067,.075)')+'*(.88+.18*cos(zone.z*.59+localPoint.x*.06)+.18*noise)':"mix("+(dark?"vec3(.41,.185,.094)":"vec3(.58,.302,.164)")+",vec3(.023,.017,.013),smoothstep(.14,.95,zone.y+noise*.075))*(.89+.18*noise)"};
    diffuseColor.rgb=mix(nape,diffuseColor.rgb,zone.x);
    ${dark?`
    // Fade short growth from the cheek into the longer strands, only in
    // front of the ear. Keep both the neck and the nape clean.
    float side=abs(localPoint.x);
    float sideburn=smoothstep(32.,76.,side)*smoothstep(60.,98.,-localPoint.z);
    float edge=1605.+side*side*.010+9.*(noise-.5);
    float fall=(1.-smoothstep(edge-15.,edge+8.,localPoint.y))*smoothstep(1540.,1577.,localPoint.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.016,.010)*(.4+1.3*noise),sideburn*fall*(.58+.36*noise));`:''}
   `);
   if(visibleEyes)bounce(shader,true)
  };
  const m=new T.SkinnedMesh(geo,mat);m.bind(actor.mesh.skeleton,actor.mesh.bindMatrix);
  m.name=mask?'Balaclava':dark?'Aslan':'Maxim';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  actor.mesh.add(m);
  if(dark)m.add(beardEdge(actor,data,geo));
  if(visibleEyes)m.add(eyes(actor,visibleEyes==='aslan',skin,visibleEyes==='guard'||visibleEyes==='squint',visibleEyes==='squint'));
  return m
 }
 // К корням применяется только поворот головы. Свободный край ниже
 // челюсти может ложиться вдоль натянутой лямки и приподнятого рукава.
 function beardEdge(actor,data,face){
  const p=[],color=[],idx=[];let seed=95601;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const vertex=(x,y,f,k)=>{
   p.push(.001*x,.001*y,-.001*f);color.push(.94*k,.686*k,.514*k)
  };
  const lock=(u,v)=>{
   const s=Math.abs(u),a=u*1.472;
   const top=1589+44*Math.pow(s,1.6)+2*Math.sin(11*s);
   const bottom=1486+38*s*s+59*Math.pow(s,4);
   const drop=bottom-top;
   const a1=Math.sin(v*Math.PI);
   const wave=1.5*Math.sin(23*u+v*4)+.7*Math.cos(39*u+v*5);
   const y=top+v*drop+wave*v;
   const x=(71+5*a1-7*v)*Math.sin(a)+wave*.6;
   const z=85+78*Math.cos(a)-6*Math.pow(s,3)*(1-v)+a1*(10+5*(1-s))+v*(24+8*(1-s)-13*s*s)+wave;
   return [x,y,z]
  };
  const N=80,M=17;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   const u=2*i/N-1,v=j/M,[x,y,z]=lock(u,v);
   vertex(x,y,z,.009+rnd()*.009);
   if(i&&j){const b=j*(N+1)+i;idx.push(b-N-2,b-N-1,b,b,b-1,b-N-2)}
  }
  // Round off the bottom and return only as far as the underside of the chin.
  const start=p.length/3;
  for(let j=0;j<=8;j++)for(let i=0;i<=N;i++){
   const u=2*i/N-1,v=j/8,[x,y,z]=lock(u,1);
   vertex(x*(1-v*.29),y-5*Math.sin(v*Math.PI)+v*v*(71-31*Math.abs(u)),z-v*(44-24*Math.abs(u)),.008+rnd()*.006);
   if(i&&j){const b=start+j*(N+1)+i;idx.push(b-N-2,b-N-1,b,b,b-1,b-N-2)}
  }
  // Staggered tapered tufts at different depths soften the silhouette.
  for(let j=0;j<4800;j++){
   const u=rnd()*2-1, v=rnd()*.965;
   const length=.064+.15*rnd(),width=.4+.81*rnd(),r=.010+Math.pow(rnd(),3)*.047;
   const offset=1+rnd()*2.3,curve=rnd()*2-1;
   const off=p.length/3;
   for(let n=0;n<=3;n++){
    const q=n/3,w=Math.min(1.077,v+length*q);
    const [x,y,z]=lock(u*(1-q*.02)+.009*curve*q,w);
    for(const sign of [-1,1]){
     const rad=width*(1-.96*q)*sign;
     vertex(x+Math.sin(u*1.5)*offset+rad*Math.cos(u*1.5),y-.6*q,z+Math.cos(u*1.5)*offset-rad*Math.sin(u*1.5),r*(.7+.6*q))
    }
    const b=off+2*n;if(n)idx.push(b-2,b-1,b,b,b-1,b+1)
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const bones=new Uint8Array(4*p.length/3),wt=new Uint8Array(bones.length);
  for(let i=0;i<bones.length;i+=4){bones[i]=SOL.bones.indexOf('head');wt[i]=255}
  geo.setAttribute('skinIndex',new T.BufferAttribute(bones,4));geo.setAttribute('skinWeight',new T.BufferAttribute(wt,4,true));
  geo.setIndex(idx);geo.computeVertexNormals();
  const strands=new T.SkinnedMesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  strands.bind(actor.mesh.skeleton,actor.mesh.bindMatrix);strands.frustumCulled=false;strands.receiveShadow=true;
  return strands
 }
 function fitBeard(strands,B){
  // Лобби использует свою позу рук. Копируем только описание сетки, чтобы
  // общая модель игроков на карте не наследовала деформацию и её расходы.
  const base=strands.geometry,g=new T.BufferGeometry(),p=base.attributes.position;
  for(const [name,attr] of Object.entries(base.attributes))g.setAttribute(name,attr);
  g.setIndex(base.index);g.morphTargetsRelative=true;
  const sleeve=new Float32Array(p.count*3),strap=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),left=fade(.064,-.052,x);
   const free=fade(1.570+.046*left,1.483+.012*left,y);
   const bend=free*(.19+.81*left);
   sleeve[3*i]=.033*bend;sleeve[3*i+1]=.012*bend;sleeve[3*i+2]=-.016*bend;
   strap[3*i]=.013*bend;strap[3*i+1]=.012*bend;strap[3*i+2]=-.026*bend
  }
  g.morphAttributes.position=[new T.BufferAttribute(sleeve,3),new T.BufferAttribute(strap,3)];
  strands.geometry=g;strands.updateMorphTargets();
  const sample=V3(),head=SINV[SOL.bones.indexOf('head')];
  strands.onBeforeRender=()=>{
   const chest=B.chs.position,raised=fade(.067,.138,chest.z-B.uaL.position.z);
   // Аппроксимация двух контактных плоскостей в системе корпуса. При
   // переносе кисти вперёд рукав поднимается, меняется наклон лямки.
   const tip=sample.set(-.049,1.493,-.162).applyMatrix4(head).applyMatrix4(B.head.matrix).sub(chest);
   const arm=raised*sat((.09-1.3*tip.x-.7*tip.y+tip.z)/.093);
   const side=sample.set(-.055,1.513,-.137).applyMatrix4(head).applyMatrix4(B.head.matrix).sub(chest);
   const depth=lerp(.154-.13*side.x,.171-.33*side.x,raised)-.58*side.y+side.z;
   const belt=sat((depth-.049*arm+.011)/.047)*1.29;
   strands.morphTargetInfluences[0]=arm;strands.morphTargetInfluences[1]=belt
  }
 }
 return function dressFace(actor,person,mask=false,eyewear='mirror',eyeStyle=person){
  const mesh=actor.mesh,patch=mesh.userData.patch;
  let d=heads.get(mesh);
  if(d?.shown)d.shown.visible=false;
  if(!person){if(d)mesh.geometry=d.source;return}
  if(!d){
   shared.shape??=parts(mesh.geometry);
   d={source:mesh.geometry,variants:{}};heads.set(mesh,d)
  }
  mesh.geometry=shared.shape.body;
  patch.geometry=trim(patch.geometry);
  const visibleEyes=eyewear==='none'?eyeStyle:null;
  const base=mask==='olive'?'olive':mask?'mask':person;
  const key=visibleEyes?base+'-eyes-'+visibleEyes:base;
  if(!d.variants[key]){
   // Geometry and textures are shared, but each animated mesh uses its own bones.
   let copy;
   if(!shared[key])copy=shared[key]=model(actor,shared.shape,base==='aslan',mask,visibleEyes);
   else{
    copy=shared[key].clone();
    copy.traverse(part=>{if(part.isSkinnedMesh)part.bind(mesh.skeleton,mesh.bindMatrix)});
    mesh.add(copy)
   }
   if(base==='aslan'&&mesh.userData.stage){
    // Оставляем исходную сетку без изгиба для сетевых игроков.
    if(shared[key]===copy)shared[key]=copy.clone();
    fitBeard(copy.children[0],actor.B)
   }
   d.variants[key]=copy
  }
  d.shown=d.variants[key];d.shown.visible=true
 }
})();
