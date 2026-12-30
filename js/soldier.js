/* ===== СОЛДАТ: одна сетка на костях, кости ставятся по точкам скелета ===== */
const JN=['pelvis','chest','head','shL','shR','elL','elR','haL','haR','hipL','hipR','knL','knR','ftL','ftR'];
let SREST=null,SINV=null,SGEO=null,SLEG=null;const SLEN={};
const boneSet=()=>{const B={};for(const n of SOL.bones)B[n]=new T.Bone();return B};
const _bx=V3(),_by=V3(),_bz=V3(),_bm=new T.Matrix4(),_v1=V3(),_v2=V3();
function bYX(o,p,y,x){_by.copy(y).normalize();_bx.copy(x).addScaledVector(_by,-x.dot(_by)).normalize();if(_bx.lengthSq()<.5)_bx.set(1,0,0);_bz.crossVectors(_bx,_by);o.quaternion.setFromRotationMatrix(_bm.makeBasis(_bx,_by,_bz));o.position.copy(p)}
function bYF(o,p,y,f){_by.copy(y).normalize();bYX(o,p,y,V3().crossVectors(f,_by))}
// J — точки скелета; o.hands: {L:{q},R:{q}} — точная ориентация кистей, o.feet: {L:{f,u},R:...}
function setBones(B,J,o={}){const d=(a,b)=>V3().subVectors(J[b],J[a]),up=d('pelvis','chest'),rt=d('shL','shR'),rh=d('hipL','hipR');bYX(B.pel,J.pelvis,up,rh);bYX(B.chs,J.chest,up,rt);
 const hu=d('chest','head').normalize().lerp(_v1.copy(up).normalize(),.5),fw=V3().crossVectors(up,rt).normalize();const hf=o.look||fw;bYF(B.head,J.head,o.look?hu.lerp(V3(0,1,0),.5):hu,hf);const rn=rt.clone().normalize(),rhn=rh.clone().normalize();
 for(const h of['L','R']){const a=d('sh'+h,'el'+h),b=d('el'+h,'ha'+h),ax=V3().crossVectors(a,b).addScaledVector(rn,.010);bYX(B['ua'+h],J['sh'+h],a,ax);bYX(B['fa'+h],J['el'+h],b,ax);
  const H=o.hands&&o.hands[h];if(H){B['ha'+h].position.copy(J['ha'+h]);B['ha'+h].quaternion.copy(H.q)}else{B['ha'+h].position.copy(J['ha'+h]);B['ha'+h].quaternion.copy(B['fa'+h].quaternion);if(SREST)B['ha'+h].quaternion.multiply(SREST['h'+h])}
  const c=d('hip'+h,'kn'+h),e=d('kn'+h,'ft'+h),lx=V3().crossVectors(e,c).addScaledVector(rhn,.03);bYX(B['th'+h],J['hip'+h],c,lx);bYX(B['sh'+h],J['kn'+h],e,lx);
  const F=o.feet&&o.feet[h];if(F)bYF(B['ft'+h],J['ft'+h],F.u,F.f);else{const u=e.clone().negate().normalize(),ff=fw.clone();bYF(B['ft'+h],J['ft'+h],u.lerp(V3(0,.3,0).addScaledVector(fw,-.5),.35),ff)}}}
// плотность: куртка, жилет и подсумки шире и глубже, рукава и штаны объёмнее, плечи разведены
const SHX=.024,FAT={pel:[1.14,1.20],chs:[1.17,1.24],ua:1.36,fa:1.24,ha:1.05,th:1.20,sh:1.15,ft:1.07};
function bulk(p,si,sw){const R_=SOL.rest,ax={ua:['sh','el'],fa:['el','ha'],th:['hip','kn'],sh:['kn','ft']},c=V3(),a=V3(),d=V3(),o=V3(),q=V3();const B=SOL.bones.map(n=>{const h=/[LR]$/.test(n)?n.slice(-1):'',k=h?n.slice(0,-1):n;if(ax[k]){const A=V3(...R_[ax[k][0]+h]),D=V3(...R_[ax[k][1]+h]).sub(A).normalize();return{k,h,A,D}}return{k,h}});
 for(let i=0;i<p.length/3;i++){c.fromArray(p,i*3);o.set(0,0,0);for(let j=0;j<4;j++){const w=sw[i*4+j]/255;if(!w)continue;const b=B[si[i*4+j]],f=FAT[b.k];q.set(0,0,0);if(b.k==='pel'||b.k==='chs'){const t=1-sm((c.y-1.47)/.09);q.set(c.x*(f[0]-1)*t,0,(c.z-.01)*(f[1]-1)*t);if(b.k==='chs')q.x+=Math.sign(c.x)*SHX*sm((Math.abs(c.x)-.09)/.10)*t}else if(b.A){a.subVectors(c,b.A);const l=a.dot(b.D);d.copy(a).addScaledVector(b.D,-l);q.copy(d).multiplyScalar(f-1)}if(b.k==='ua'||b.k==='fa'||b.k==='ha')q.x+=(b.h==='R'?1:-1)*SHX;o.addScaledVector(q,w)}c.add(o).toArray(p,i*3)}
 for(const h of['L','R'])for(const n of['sh','el','ha'])R_[n+h][0]+=(h==='R'?1:-1)*SHX}
function buildSoldierGeo(){const u8=k=>b64(SOL[k]),pos=new Float32Array(u8('pos').buffer),n8=new Int8Array(u8('nor').buffer),nor=new Float32Array(n8.length);for(let i=0;i<nor.length;i++)nor[i]=n8[i]/127;const idx=new Uint32Array(u8('idx').buffer),main=SOL.ni-SOL.leg;
 const sw=u8('sw');for(let i=0;i<sw.length;i+=4){let t=0,m=i;for(let j=i;j<i+4;j++){t+=sw[j];if(sw[j]>sw[m])m=j}sw[m]+=255-t} // веса ровно в сумме 1: иначе вдали от центра карты вершины уезжают
 const si=u8('si');bulk(pos,si,sw);
 // После утолщения формы наружная сторона бедра лежит ближе к центру,
 // чем жёсткая кобура. Сдвигаем только её, исключая ремни и саму штанину.
 const thigh=SOL.bones.indexOf('thR');
 for(let i=0;i<pos.length/3;i++){
  if(si[4*i]===thigh&&pos[3*i]>.253&&pos[3*i+1]>.645&&pos[3*i+1]<.916)pos[3*i]-=.043
 }
 const at={position:new T.BufferAttribute(pos,3),normal:new T.BufferAttribute(nor,3),uv:new T.BufferAttribute(new Float32Array(u8('uv').buffer),2),skinIndex:new T.BufferAttribute(si,4),skinWeight:new T.BufferAttribute(sw,4,true)};
 // ботинки чуть темнее формы, как пыльная кожа
 {const c=new Float32Array(pos.length);for(let i=0;i<c.length;i+=3){const k=lerp(.72,1,sm((pos[i+1]-.215)/.05));c[i]=c[i+1]=c[i+2]=k}at.color=new T.BufferAttribute(c,3)}
 const mk=ix=>{const g=new T.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(new T.BufferAttribute(ix,1));return g};buildPatches(pos,idx.slice(0,main),at.skinIndex.array,sw);SGEO=mk(idx.slice(0,main));SLEG=mk(idx.slice(main));
 const J={};for(const k in SOL.rest)J[k]=V3(...SOL.rest[k]);const l=(a,b)=>J[a].distanceTo(J[b]);Object.assign(SLEN,{a1:l('shR','elR'),a2:l('elR','haR'),l1:l('hipR','knR'),l2:l('knR','ftR')});
 const B=boneSet();const hands={};for(const h of['L','R'])hands[h]={q:qFD(V3().subVectors(J['ha'+h],J['el'+h]).toArray(),SOL.rest['hd'+h])};setBones(B,J,{hands,feet:{L:{f:V3(0,0,-1),u:V3(0,1,0)},R:{f:V3(0,0,-1),u:V3(0,1,0)}}});
 SINV=SOL.bones.map(n=>{B[n].updateMatrix();return B[n].matrix.clone().invert()});SREST={hL:B.faL.quaternion.clone().invert().multiply(B.haL.quaternion),hR:B.faR.quaternion.clone().invert().multiply(B.haR.quaternion)};SOL.J=J;for(const k of['pos','nor','uv','si','sw','idx'])SOL[k]=null}
/* Нашивки, стропы и стекло идут одной сеткой на том же скелете, что и боец.
   Цвет стороны относится только к лентам и эмблемам. */
const PATCH={},SKINS=[],KIT_ATLAS=[];
const PUV={
 shoulder:[6,6,334,222],tape:[8,240,502,378],swat:[522,240,1016,378],
 band:[8,403,1016,493],web:[12,519,212,732],edge:[230,520,327,730],
 rubber:[350,520,428,725],metal:[455,520,520,730],cloth:[538,522,661,728],
 dark:[680,520,772,728],sand:[792,520,882,728],trim:[902,522,1006,728],
 lens:[16,774,500,994],pack:[555,780,1010,995],tag:[360,14,626,212],wire:[679,14,807,212]
};
function patchTex(team){
 const accent=['#99957d','#345e80','#933c32'][team];
 return canvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#171b1a';c.fillRect(0,0,w,h);
  const box=(area,col)=>{
   const [x,y,r,b]=area;c.fillStyle=col;c.fillRect(x-4,y-4,r-x+8,b-y+8)
  };
  const edge=(area,col='#655f50')=>{
   const [x,y,r,b]=area;c.strokeStyle='#090b0c';c.lineWidth=7;c.strokeRect(x+5,y+5,r-x-10,b-y-10);
   c.lineWidth=3;c.strokeStyle=col;c.setLineDash([6,5]);c.strokeRect(x+11,y+11,r-x-22,b-y-22);c.setLineDash([])
  };
  const glyph=(x,y,r,ink)=>{
   c.save();c.fillStyle=ink;c.translate(x,y);c.scale(r,r);
   if(team===2){
    c.rotate(Math.PI*.25);c.fillRect(-.68,-.68,1.36,1.36);c.fillStyle=accent;c.fillRect(-.40,-.40,.8,.8);c.fillStyle=ink;c.fillRect(-.13,-.13,.26,.26)
   }else{
    c.beginPath();
    for(let i=0;i<3;i++){
     let y=-.44+i*.52;
     c.moveTo(-.86,y);c.lineTo(0,y-.47);c.lineTo(.86,y);c.lineTo(.86,y+.31);c.lineTo(0,y-.16);c.lineTo(-.86,y+.31);c.closePath()
    }c.fill()
   }
   c.restore()
  };
  c.textAlign='center';c.textBaseline='middle';
  for(const [region,name,bg,ink] of [[PUV.tape,freightMark,'#514f3d','#dbd2ae'],[PUV.swat,'SWAT','#202423','#c0bfb4']]){
   box(region,bg);edge(region,'#807e6d');const x=region[0];
   c.fillStyle=accent;c.fillRect(x+18,257,91,103);glyph(x+63,306,37,team?'#dfdbcb':bg);
   c.fillStyle=ink;c.font=name===freightMark?'900 74px Arial':'900 104px "Arial Black",Arial';c.fillText(name,x+295,313,337);
   c.fillStyle=bg;c.fillRect(x+120,301,344,3)
  }
  box(PUV.shoulder,team?accent:'#333833');edge(PUV.shoulder,'#999784');
  c.fillStyle='#151914';c.fillRect(26,23,289,130);
  if(team) glyph(170,85,55,'#e3e0d2');
  else{
   c.fillStyle='#aca891';c.beginPath();c.moveTo(38,136);c.lineTo(117,61);c.lineTo(144,85);c.lineTo(210,36);c.lineTo(304,136);c.fill();
   c.fillStyle='#222722';c.beginPath();c.moveTo(70,136);c.lineTo(117,74);c.lineTo(99,117);c.lineTo(196,66);c.lineTo(164,116);c.lineTo(211,56);c.lineTo(273,136);c.fill()
  }
  c.font='900 42px "Arial Black",Arial';c.fillStyle='#c6c2ac';c.fillText([freightMark,'A L P H A','B R A V O'][team],170,181,268);
  box(PUV.band,accent);
  for(const y of [408,485]){c.fillStyle='#1c243250';c.fillRect(0,y-4,1024,8);c.strokeStyle='#dbd7bd77';c.setLineDash([5,4]);c.lineWidth=1.8;c.beginPath();c.moveTo(0,y);c.lineTo(1024,y);c.stroke();c.setLineDash([])}
  for(const x of [106,358,610,862])glyph(x,446,27,'#c2bead');
  box(PUV.web,'#3d3e32');edge(PUV.web,'#8a8571');box(PUV.edge,'#343632');edge(PUV.edge,'#626154');
  box(PUV.rubber,'#191c1c');box(PUV.metal,'#666860');box(PUV.cloth,'#3a3b36');
  box(PUV.dark,'#101310');box(PUV.sand,'#72694c');box(PUV.trim,'#565642');
  box(PUV.wire,'#282a26');box(PUV.pack,'#383a31');edge(PUV.pack);
  c.fillStyle='#8c8976';c.font='bold 38px monospace';c.fillText(freightMark,779,829,395);
  for(let x=588;x<976;){const wd=2+(x*53%9);c.fillRect(x,861,wd,78);x+=wd+3+(x%7)}
  c.font='bold 26px monospace';c.fillText('LOT  19 – 024',780,963);
  box(PUV.tag,'#353732');edge(PUV.tag);c.fillStyle='#b0ac93';c.font='bold 112px monospace';c.fillText('07',493,99);
  c.fillStyle='#131718';for(let i=0;i<8;i++)c.fillRect(392+26*i,160,16,17);
  const tex=c.getImageData(0,0,w,h),a=tex.data;let seed=8077;
  for(let i=0;i<a.length;i+=4){
   const x=i/4%w,y=i/4/w|0;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const k=.975+(.25*(seed/4294967296-.5))+.042*((x+y*2)%4===0?1:-1)+.08*(y%4===0?1:0);
   for(let j=i;j<i+3;j++)a[j]*=k
  }c.putImageData(tex,0,0);box(PUV.lens,'#252727')
 })
}
// Цвет линзы задаётся отдельно от команды, в том числе на модели в меню.
const visorBackdrop={value:null};
function setOperatorLens(mesh,style,backdrop){
 if(backdrop)visorBackdrop.value=backdrop;
 const m=mesh.userData.patch?.material;if(!m)return;
 m.userData.visor.value.setHex(style==='smoke'?0x3d464c:style==='amber'?0xca8950:0x81adbf);
 mesh.userData.lens=style
}
function operatorTrim(m){
 m.userData.visor={value:new T.Color(0x81adbf)};
 m.customProgramCacheKey=()=> 'operator-trim-24';
 m.onBeforeCompile=s=>{
  s.uniforms.visor=m.userData.visor;s.uniforms.visorBackdrop=visorBackdrop;
  s.fragmentShader='uniform vec3 visor;uniform sampler2D visorBackdrop;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>', `
   #include <roughnessmap_fragment>
   bool isLens=vMapUv.x<.51 && vMapUv.y<.26;
   if(isLens){roughnessFactor=.22;diffuseColor.rgb=visor*.023;}
  `).replace('#include <opaque_fragment>',`
   if(isLens){
    vec3 viewDir=normalize(vViewPosition);
    vec3 r=reflect(-viewDir,normal);
    float edge=1.-clamp(dot(viewDir,normal),0.,1.);
    float sun=pow(max(dot(r,normalize(vec3(-.39,.32,.86))),0.),62.);
    // Сдвиг панорамы определяется направлением отражённого луча.
    vec2 p=vec2(.46+.41*r.x,.43+.51*r.y+.08*r.x);
    vec3 reflected=texture2D(visorBackdrop,p,1.5).rgb;
    float photo=dot(reflected,vec3(.27,.63,.10));
    float horizon=r.y+.08*r.x+.04*sin(r.x*17.)+.025*cos(r.x*31.);
    float sky=smoothstep(-.025,.073,horizon);
    float contrast=.018+sky*.085+.51*photo*photo;
    float seam=smoothstep(.001,.024,horizon)*(1.-smoothstep(.024,.046,horizon));
    vec3 mirror=visor*(contrast+seam*.034+.24*edge*edge)+reflected*reflected*.085;
    float daylight=1.;
    #ifdef USE_ENVMAP
      daylight=clamp(envMapIntensity,.19,1.);
    #endif
    outgoingLight=outgoingLight*.37+daylight*(mirror+sun*vec3(.39,.45,.51));
   }else{
    // Нижний ряд атласа — брезент и пластик. Здесь яркий синий свет
    // неба не должен заглушать цвет ткани. Шевроны находятся выше.
    float luma=dot(outgoingLight,vec3(.28,.61,.11));
    float cool=smoothstep(.04,.33,(outgoingLight.b-outgoingLight.r)/max(.008,luma));
    float gear=max(1.-step(.50,vMapUv.y),step(.65,vMapUv.x)*step(.79,vMapUv.y));
    outgoingLight=mix(outgoingLight,luma*vec3(1.045,1.,.94),gear*(.21+.76*cool));
    outgoingLight*=mix(.93,.86-.25*cool,gear);
   }
   #include <opaque_fragment>`)
 }
}
function buildPatches(pos,idx,si,sw){
 for(let i=0;i<3;i++)KIT_ATLAS[i]=patchTex(i);
 M.patch=std({map:KIT_ATLAS[0],roughness:.86});
 // Один раз обводим рукав лучами изнутри. Веса на стыке с плечом
 // интерполируются по треугольнику, поэтому лента не плавает на сгибе.
 const bones=SOL.bones,J=SOL.rest;
 function sleeve(h){
  const sign=h==='R'?1:-1,start=V3(...J['sh'+h]),end=V3(...J['el'+h]);
  const up=start.clone().sub(end).normalize(),n=V3(sign,0,0).addScaledVector(up,-up.x*sign).normalize(),u=V3().crossVectors(up,n);
  const A=V3(),B=V3(),C=V3(),hit=V3(),bary=V3(),t=new T.Triangle(A,B,C),ray=new T.Ray(),tris=[];
  const ua=bones.indexOf('ua'+h);
  for(let i=0;i<idx.length;i+=3){
   let found=false;
   for(let k=0;k<3&&!found;k++)for(let j=0;j<4;j++){
    const a=idx[i+k]*4+j;
    if(si[a]===ua&&sw[a]>42){found=true;break}
   }
   if(found)tris.push(i)
  }
  return (q,f,raise)=>{
   const at=start.clone().lerp(end,f),dir=n.clone().multiplyScalar(Math.cos(q)).addScaledVector(u,Math.sin(q));
   ray.set(at,dir);let radius=.175,weights=null;
   for(const k of tris){
    A.fromArray(pos,idx[k]*3);B.fromArray(pos,idx[k+1]*3);C.fromArray(pos,idx[k+2]*3);
    if(!ray.intersectTriangle(A,B,C,false,hit))continue;
    const d=hit.distanceTo(at);if(d>=radius||d<.028)continue;
    if(!t.getBarycoord(hit,bary))continue;
    radius=d;const wt={};
    for(let r=0;r<3;r++)for(let i=0;i<4;i++){
     const v=idx[k+r]*4+i,j=si[v];
     if(sw[v])wt[j]=(wt[j]||0)+sw[v]*bary.getComponent(r)
    }
    weights=Object.entries(wt).sort((a,b)=>b[1]-a[1]).slice(0,4)
   }
   return {p:at.addScaledVector(dir,weights?radius+raise:.095),weights:weights||[[ua,255]]}
  }
 }
 const cuffs=['L','R'].map(sleeve);
 function join(sw,ctf){
  const p=[],uv=[],ix=[],I=[],Wt=[];
  function vertex(v,x,y,region,bone,weights){
   const [l,t,r,b]=region;
   p.push(v.x,v.y,v.z);uv.push(lerp(l,r,x)/1024,1-lerp(b,t,y)/1024);
   if(!weights){I.push(bones.indexOf(bone),0,0,0);Wt.push(255,0,0,0);return}
   let total=0;
   for(let k=0;k<4;k++){const w=weights[k]?Math.round(weights[k][1]):0;I.push(weights[k]?+weights[k][0]:0);Wt.push(w);total+=w}
   Wt[Wt.length-4]+=255-total
  }
  function grid(region,bone,nx,ny,fn){
   const base=p.length/3;
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=i/nx,y=j/ny,v=fn(x,y);
    vertex(v.p||v,x,y,region,bone,v.weights);
    if(j&&i){const k=base+j*(nx+1)+i;ix.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
   }
  }
  // Детали из статических примитивов объединяются с лентами до создания скелета.
  function add(g,bone,region){
   const off=p.length/3,a=g.attributes;
   for(let i=0;i<a.position.count;i++)vertex(V3().fromBufferAttribute(a.position,i),a.uv.getX(i),a.uv.getY(i),region,bone);
   if(g.index)for(const k of g.index.array)ix.push(k+off);
   else for(let i=0;i<a.position.count;i++)ix.push(i+off);
   g.dispose()
  }
  const tube=(region,bone,points,r=.003,segments=12,radial=6)=>{
   const curve=new T.CatmullRomCurve3(points.map(q=>V3(...q)));
   add(new T.TubeGeometry(curve,segments,r,radial,false),bone,region)
  };
  const box=(region,bone,x,y,z,w,h,d,ry=0,rx=0)=>add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).translate(x,y,z),bone,region);
  const H='head',C='chs',A=PUV,col=sw?A.cloth:A.sand;
  // Внешняя сторона рукава. Контур повязки замыкается под рукой.
  for(const fit of cuffs){
   grid(A.shoulder,null,12,7,(x,y)=>fit((x-.5)*1.20,lerp(.45,.185,y),.0042));
   if(ctf)grid(A.band,null,32,4,(x,y)=>fit((x-.5)*Math.PI*2,lerp(.707,.525,y),.0067))
  }
  // Манжета закрывает кромку полого рукава. Конец следует за кистью,
  // широкая часть сохраняет направление предплечья при повороте оружия.
  for(const side of ['L','R']){
   const wrist=V3(...J['ha'+side]),d=wrist.clone().sub(V3(...J['el'+side])).normalize();
   const n=V3(1,0,0).addScaledVector(d,-d.x).normalize(),u=V3().crossVectors(d,n);
   const fa=bones.indexOf('fa'+side),ha=bones.indexOf('ha'+side);
   const profile=[[-.080,.048,0],[-.064,.058,0],[-.055,.057,0],[-.044,.055,.02],[-.028,.049,.10],[-.011,.045,.21],[.006,.041,.36],[.019,.035,.65],[.030,.032,.9],[.028,.002,1]];
   grid(sw?A.wire:A.cloth,null,16,profile.length-1,(x,y)=>{
    const [z,r,t]=profile[Math.round(y*(profile.length-1))],a=x*2*Math.PI;
    const p=wrist.clone().addScaledVector(d,z).addScaledVector(n,r*Math.cos(a)).addScaledVector(u,r*Math.sin(a));
    return {p,weights:[[fa,255*(1-t)],[ha,255*t]]}
   });
   add(new T.SphereGeometry(.037,12,7).translate(wrist.x,wrist.y,wrist.z),'ha'+side,sw?A.rubber:A.trim)
  }
  // Узкая нашивка на свободной полосе между подсумками, без пересечения с рацией.
  grid(sw?A.swat:A.tape,C,10,3,(x,y)=>V3((.5-x)*.139+.027,1.357+.043*y,-.243+.020*y+.002*Math.cos(x*6.283)));
  grid(sw?A.swat:A.tape,C,5,2,(x,y)=>V3((x-.5)*.190,1.328+.054*y,.351));
  grid(A.pack,C,2,2,(x,y)=>V3((x-.5)*.068,1.245+.032*y,.404));
  for(const s of [-1,1]){
   box(sw?A.edge:A.web,C,.098*s,1.231,.396,.029,.167,.015);
   box(A.rubber,C,.098*s,1.252,.408,.040,.037,.011);
   box(A.cloth,C,.098*s,1.253,.415,.031,.021,.005);
   box(col,C,.098*s,1.252,.418,.022,.012,.004);
   grid(sw?A.edge:A.web,C,3,8,(x,y)=>V3(.133*s+(.5-x)*.048,1.411+.088*y,-.182+.091*y-.013*Math.sin(Math.PI*y)));
   box(A.rubber,C,.135*s,1.428,-.179,.058,.031,.013,0,.66);
   box(A.cloth,C,.135*s,1.432,-.187,.042,.015,.006,0,.66);
   box(A.dark,C,.135*s,1.433,-.190,.022,.006,.004,0,.66);
   box(A.wire,C,.135*s,1.411,-.192,.044,.032,.014,0,.66)
  }
  // Широкая основа под подсумками. Подвес кобуры натягивается
  // между поясом и лямкой на бедре, когда персонаж шагает.
  grid(sw?A.edge:A.web,'pel',40,3,(x,y)=>{
   const a=x*Math.PI*2,rad=.237+.006*(1-y);
   return V3(Math.cos(a)*rad,.958+.066*y,-.018-.173*Math.sin(a))
  });
  const th=bones.indexOf('thR'),pel=bones.indexOf('pel');
  grid(sw?A.edge:A.web,null,4,12,(x,y)=>{
   const k=sm((y-.35)/.65);
   return {p:V3(.238+.011*Math.sin(Math.PI*y),.747+.241*y,-.014+(.5-x)*.105),weights:[[th,255*(1-k)],[pel,255*k]]}
  });
  box(sw?A.cloth:A.trim,'thR',.222,.771,0,.050,.197,.085);
  box(A.wire,'thR',.238,.851,-.002,.063,.042,.073);
  for(const s of [-1,1]){
   box(A.rubber,'pel',s*.096,.993,-.176,.027,.075,.021,-s*.31);
   box(A.cloth,'pel',s*.096,.994,-.188,.018,.057,.006,-s*.31)
  }
  box(A.dark,'pel',0,.986,-.192,.087,.049,.013);
  box(A.cloth,'pel',0,.986,-.201,.068,.03,.009);
  box(A.rubber,'pel',.008,.987,-.207,.035,.012,.004);
  box(A.rubber,'thR',.272,.749,-.004,.023,.043,.084);
  box(A.wire,'thR',.286,.749,-.004,.009,.034,.047);
  box(A.metal,'thR',.292,.749,-.004,.004,.018,.023);
  // Бафф закрывает зазор у горла при повороте головы.
  const fold=(a,y)=>{
   const f=.5+.5*Math.cos(y*18+1.5*Math.sin(2*a+y*4)+.78*Math.cos(5*a));
   const r=.081+.032*(1-y)+.006*f+.003*Math.cos(6*a+y*3);
   return V3(r*Math.cos(a),1.479+y*.087+.008*Math.cos(3*a+y)-.004*Math.cos(2*a-y),r*Math.sin(a)-.020-.010*y)
  };
  grid(sw?A.wire:A.trim,C,32,14,(x,y)=>fold(-x*6.2831853,y));
  for(const t of [.5,.87]){
   const pts=Array.from({length:21},(_,k)=>fold(k*Math.PI*.1,t+.058*Math.cos(k*Math.PI*.3)).toArray());
   tube(sw?A.rubber:A.wire,C,pts,.002,28)
  }
  const visorStart=ix.length;
  // Изогнутый щиток с посадкой под переносицу, резиновая окантовка и петли.
  function shield(x,y){
   const a=(x-.5)*2,notch=Math.exp(-a*a*59),top=1.719-.013*Math.pow(a,6),bot=1.644+.019*notch+.014*Math.pow(a,6);
   return V3(-a*.106,lerp(bot,top,y),-.188+.072*a*a+.016*Math.pow(a,6)+.016*(y-.51)**2)
  }
  grid(A.lens,H,32,7,shield);
  for(const k of [0,1]){
   const pts=Array.from({length:23},(_,i)=>shield(i/22,k).toArray());
   tube(A.rubber,H,pts,k?.007:.0055,28,8);
   tube(A.wire,H,pts.map(([x,y,z])=>[x,y+(k?.005:-.004),z+.004]),.0034,24)
  }
  for(const s of [-1,1]){
   const sx=s>0?0:1;
   tube(A.dark,H,[shield(sx,0).toArray(),shield(sx,.5).toArray(),shield(sx,1).toArray()],.007,6);
   box(A.rubber,H,s*.104,1.684,-.085,.016,.049,.047,-.24*s);
   box(col,H,s*.113,1.684,-.080,.007,.026,.027,-.24*s);
   box(A.dark,H,s*.118,1.685,-.081,.005,.009,.022,-.24*s);
   box(A.edge,H,s*.106,1.689,-.046,.012,.030,.046,-.07*s);
   tube(A.rubber,H,[[s*.105,1.69,-.052],[s*.098,1.687,-.005],[s*.084,1.668,.018],[s*.071,1.654,.016]],.0054,10);
  }
  // Отдельный диапазон индексов для всех деталей, снимаемых с каской.
  const mirrorEnd=ix.length;
  // Очки с раздельными дымчатыми линзами. Геометрия и крепления
  // следуют за костью головы даже при снятой каске.
  for(const s of [-1,1]){
   const pane=(u,v)=>{
    const corner=Math.pow(Math.abs(2*u-1),9);
    const upper=1.711+.003*Math.sin(Math.PI*u)+.002*u-.006*corner;
    const lower=1.646+.006*u+.022*(1-u)**5+.008*corner;
    const x=.008+.079*u+.006*(1-v)*(1-2*u);
    const z=-.174+.049*(x/.087)**2+.009*(v-.51)**2
     -.014*sm((v-.27)/.73)*(1-.7*(x/.087)**4);
    return V3(x*s,lerp(lower,upper,v),z)
   };
   grid(A.lens,H,23,9,(u,v)=>pane(s===1?1-u:u,v));
   const rim=(v)=>Array.from({length:22},(_,i)=>pane(i/21,v).toArray());
   tube(A.dark,H,rim(1),.0055,24,8);
   tube(A.rubber,H,rim(0),.0022,24,7);
   for(const side of [0,1]){
    const edges=[0,.25,.50,.75,1].map(v=>pane(side,v).toArray());
    tube(A.rubber,H,edges,side?.0038:.0032,10,8)
   }
   // Тонкая дужка со вставкой и винтом у шарнира.
   const temple=[[.084,1.698,-.139],[.091,1.700,-.112],[.095,1.700,-.078],
    [.094,1.699,-.046],[.091,1.693,-.022],[.085,1.670,.002]];
   tube(A.dark,H,temple.map(([x,y,z])=>[s*x,y,z]),.0049,16,9);
   box(A.rubber,H,s*.09,1.699,-.114,.011,.018,.034,.32*s);
   box(A.edge,H,s*.097,1.699,-.109,.0018,.006,.020,.32*s);
   add(new T.CylinderGeometry(.0024,.0024,.003,10).rotateZ(Math.PI/2).translate(s*.096,1.699,-.121),H,A.metal);
   tube(A.rubber,H,[[s*.008,1.695,-.181],[s*.013,1.68,-.168],[s*.016,1.67,-.156]],.005,8,8)
  }
  tube(A.dark,H,[[-.024,1.713,-.182],[-.011,1.708,-.187],[0,1.707,-.189],[.011,1.708,-.187],[.024,1.713,-.182]],.0047,14,9);
  tube(A.rubber,H,[[-.012,1.687,-.177],[0,1.696,-.181],[.012,1.687,-.177]],.0035,9,8);
  const visorEnd=ix.length;
  for(const s of [-1,1]){
   // Кабель от крепления и прижим наушников.
   tube(A.wire,H,[[s*.125,1.754,-.060],[s*.131,1.745,-.015],[s*.138,1.726,-.001],[s*.137,1.687,-.004]],.0031,10);
   box(A.cloth,H,s*.131,1.752,-.032,.009,.020,.103);
   for(let i=-2;i<=2;i++)box(A.dark,H,s*.136,1.752,-.032+i*.018,.004,.009,.010);
   add(new T.CylinderGeometry(.018,.019,.006,16).rotateZ(Math.PI*.5).translate(s*.139,1.691,-.022),H,A.rubber);
   add(new T.CylinderGeometry(.009,.010,.007,12).rotateZ(Math.PI*.5).translate(s*.142,1.691,-.022),H,A.metal);
   box(A.dark,H,s*.146,1.691,-.022,.002,.012,.003);
   for(const off of [-1,1]){
    const pts=[[s*.017,1.774,-.175],[s*.053,1.77,-.147],[s*.099,1.768,-.091],[s*.117,1.758,-.054]];
    tube(sw?A.wire:A.trim,H,pts.map(([x,y,z])=>[x,y+off*.003,z]),.0021)
   }
  }
  // Подложка крепления доходит до поверхности каски.
  box(A.wire,H,0,1.781,-.157,.051,.041,.041,0,.29);
  box(A.rubber,H,0,1.786,-.187,.041,.040,.011);
  box(col,H,0,1.785,-.193,.030,.024,.005);
  box(A.dark,H,0,1.786,-.196,.020,.014,.003);
  for(let s of [-1,1])for(let t of [-1,1]){
   add(new T.CylinderGeometry(.0017,.0017,.003,8).rotateX(Math.PI*.5).translate(.016*s,1.786+.016*t,-.194),H,A.metal)
  }
  // Табельная лента на шлеме, отдельная форма скоб у двух комплектов.
  if(sw){
   grid(A.tag,H,6,2,(x,y)=>V3(.052+(.5-x)*.035,1.772+.025*y,-.147+(x-.5)*-.020+.022*y))
  }else{
   for(let j=-1;j<=1;j++)box(A.trim,H,j*.016,1.822,-.090,.011,.006,.048,0,-.38)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(I),4));
  g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(Wt),4,true));
  // Общие атрибуты и веса. Снимаем очки и каску независимо друг от друга.
  g.setIndex(ix);g.computeVertexNormals();
  const key=(sw?'swat':'mc')+(ctf?'Team':'');
  for(const [style,start,end]of [['mirror',visorStart,mirrorEnd],['none',visorStart,visorStart],['smoke',mirrorEnd,visorEnd]]){
   const geo=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(g.attributes))geo.setAttribute(name,attr);
   geo.userData.visorEnd=visorStart+(end-start);
   geo.userData.eyewear=style;
   geo.setIndex(ix.slice(0,visorStart).concat(ix.slice(start,end),ix.slice(visorEnd)));
   PATCH[key+(style==='mirror'?'':style)]=geo
  }
 }
 for(const kit of ['swat','mc']){
  join(kit==='swat',false);join(kit==='swat',true)
 }
}
// Рельеф уже запечён в модели. Нить проявляется только вблизи, синяя
// засветка от неба ослабляется, не перекрашивая всё снаряжение одним цветом.
function finishUniform(mat){
 mat.customProgramCacheKey=()=> 'operator-cloth-24';
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 st=vMapUv*vec2(655.,737.);
   float fade=1.-smoothstep(.21,.61,max(fwidth(st).x,fwidth(st).y));
   float yarn=cos(st.y*6.283)*sin(st.x*6.283+cos(st.y*3.14));
   float grain=sin(st.y*1.35+st.x*.52)*cos(st.x*.996-st.y*.15);
   outgoingLight*=1.+fade*(.16*yarn+.04*grain);
   float value=dot(outgoingLight,vec3(.247,.622,.131));
   float cool=smoothstep(.0,.4,(outgoingLight.b-outgoingLight.r)/max(.012,value));
   outgoingLight=mix(outgoingLight,value*vec3(1.035,1.003,.94),.12+.58*cool);
   #include <opaque_fragment>`)
 }
}
const kitMap=(kit=SET.kit)=>kit==='swat'&&TX.t_sol_swat||TX.t_sol;
function kitOn(m,kit=SET.kit,team=0,eyewear='mirror'){
 const sw=kit==='swat',q=m.userData.patch;
 m.material.map=kitMap(kit);
 m.material.normalScale.setScalar(sw?1.17:.94);
 m.material.color.setRGB(...(sw?[1.15,1.10,.98]:[.54,.59,.46]));
 if(q){
  q.geometry=PATCH[(sw?'swat':'mc')+(team?'Team':'')+(eyewear==='none'||eyewear==='smoke'?eyewear:'')];
  q.material.map=KIT_ATLAS[team]||KIT_ATLAS[0];
  if(!m.userData.lens)setOperatorLens(m,sw?'ice':'amber')
 }
}
// У всех участников матча одинаковые seed и номера ботов (от 1000).
// Состав и порядок появления бойцов, настройки игрока и игровой ГСЧ не нужны.
function botAppearance(seed,id){
 const roll=rng(seed^0x4f555446),i=Math.abs(id-1000);
 // У соседей в каждой паре разные бойцы, форма и каска. За восемь
 // номеров встречаются все сочетания этих трёх признаков.
 const bits=(roll()*8|0)^(i&6)^(i&1?7:0);
 function option(index,none,a,b){
  const variants=roll()<.5?[none,a,b]:[none,b,a];
  if(roll()<.5)[variants[0],variants[1]]=[variants[1],variants[0]];
  return variants[index%3]
 }
 // Первый дуэт уже показывает варианты с аксессуаром и без него.
 // Сдвиг очков раз в три номера даёт все девять сочетаний с маской.
 return {
  operator:bits&1?'aslan':'maxim',kit:bits&2?'swat':'mc',helmet:!!(bits&4),
  mask:option(i,false,true,'olive'),
  eyewear:option(i+Math.floor(i/3),'none','smoke','mirror')
 }
}
function kitTint(e){
 const team=e.team===1||e.team===2?e.team:0;
 const dressed=e.net||e.botLook;
 const kit=dressed&&(e.kit==='swat'||e.kit==='mc')?e.kit:team?(team===1?'swat':'mc'):SET.kit;
 const op=dressed&&e.operator,eyewear=op?e.eyewear:'mirror';
 kitOn(e.sm,kit,team,eyewear);
 setOperatorLens(e.sm,eyewear==='smoke'?'smoke':(op?op==='aslan':kit==='swat')?'ice':'amber');
 // Body slots can be reused for AI. Return an old slot to its base mesh as well.
 if(op||e.hadCostume){
  const actor={mesh:e.sm,B:e.B};
  dressFace(actor,op,e.mask,eyewear);fitCover(actor,op?kit:null,e.helmet!==false);
  fitHair(actor,op,e.helmet!==false,e.mask);
  e.hadCostume=!!op
 }
 const shade=e.botLook?e.id:e.i;
 e.sm.material.color.multiplyScalar([1,.94,1.05,.98,.90][shade%5]||1)
}
function setKit(){
 for(const s of SKINS)if(!s.m.userData.stage)kitOn(s.m);
 if(typeof EN!=='undefined')for(const e of EN)kitTint(e);
 if(!M.arm_sleeve)return;
 const sw=SET.kit==='swat';
 if(sw&&!TX.swatc){
  const t=TX.swatc=canvas(512,512,(ctx,w,h)=>{
   const px=ctx.createImageData(w,h);let seed=273;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(x+y*w)*4;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=50+(seed/4294967296-.5)*11+1.6*Math.sin(x*.0491+y*.0736)+1.4*Math.sin(x*.0368-y*.0614)+(x%16===0||y%16===0?3:0);
    px.data[i]=v+2;px.data[i+1]=v;px.data[i+2]=v+6;px.data[i+3]=255
   }
   ctx.putImageData(px,0,0)
  });
  t.flipY=TX.camo.flipY;t.wrapS=t.wrapT=T.RepeatWrapping
 }
 M.arm_sleeve.map=sw?TX.swatc:TX.camo;
 M.arm_sleeve.color.setRGB(...(sw?[.79,.80,.69]:[.47,.64,.50]));
 M.arm_glove.color.setRGB(...(sw?[.62,.62,.66]:[1.16,1.19,1.11]))
}
function mkSoldierMesh(leg){
 if(!SGEO)buildSoldierGeo();
 const B=boneSet(),mat=M.sol.clone();mat.vertexColors=true;finishUniform(mat);
 const m=new T.SkinnedMesh(leg?SLEG:SGEO,mat),list=SOL.bones.map(n=>B[n]);
 for(const b of list)m.add(b);
 m.bind(new T.Skeleton(list,SINV.map(x=>x.clone())),new T.Matrix4());
 m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
 let pm=null;
 if(!leg){
  pm=M.patch.clone();operatorTrim(pm);
  const q=new T.SkinnedMesh(PATCH[SET.kit]||PATCH.mc,pm);
  q.bind(m.skeleton,m.bindMatrix);q.frustumCulled=false;q.receiveShadow=true;
  m.add(q);m.userData.patch=q
 }
 SKINS.push({m,leg});kitOn(m);return{mesh:m,B,mat,pm}
}
function ik(a,b,l1,l2,pole){const d=V3().subVectors(b,a);let l=d.length();const m=l1+l2-.004;if(l>m){b.copy(a).addScaledVector(d,m/l);l=m}d.normalize();const x=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return a.clone().addScaledVector(d,x).addScaledVector(p,h)}
// подкат: левая нога выстреливает вперёд из-под корпуса, едет на пятке, пружинит на кочках и отстаёт от поворота камеры;
// в конце колено сгибается, пятка упирается, и нога уходит под себя
const LGS={p:V3(),v:V3(),n:0,tp:0,tv:0,rl:0,rv:0,yw:0,yv:0,k:0,was:0};
function slideLeg(k,dt=.016){const f0=fwd(),r0=right(),L=LGS,on=P.slide>0,ps=on?clamp(1-P.slide/(P.slideT||.88),0,1):1,s=clamp(Math.hypot(P.v.x,P.v.z)/9,0,1);
 if(on&&!L.was){L.p.set(.05,-.42,-.50);L.v.set(-.5,2.6,6.4);L.tp=.70;L.tv=-5;L.rl=-.35;L.rv=2.6;L.yw=0;L.yv=0;L.n=.10}L.was=on;
 // кочки: удар в пятку подбрасывает стопу, подгибает колено и качает носок
 L.n-=dt;if(on&&L.n<=0){L.n=rand(.055,.135);const q=s*rand(.5,1.25);L.v.y+=q*.80;L.v.z-=q*.75;if(ps<.75)jolt([rand(-.10,.10)*q,rand(.12,.42)*q,0],[rand(-.16,.05)*q,rand(-.05,.05)*q,rand(-.20,.20)*q]);L.v.x+=rand(-.28,.28)*q;L.tv+=rand(2,6)*q*(Math.random()<.7?-1:1);L.rv+=rand(-4.5,4.5)*q}
 // нога едет туда, куда несёт тело, а не туда, куда смотрит камера
 const a=clamp(Math.atan2(P.slideD.dot(r0),P.slideD.dot(f0)),-1,1)*.62,pull=sm((ps-.62)/.38);
 const tx=.02-.05*pull,ty=.03-.04*ps-.40*pull,tz=.03-.06*ps-.22*pull;const n=dt>.012?2:1,h=dt/n;
 for(let i=0;i<n;i++){L.v.x+=((tx-L.p.x)*240-L.v.x*13)*h;L.v.y+=((ty-L.p.y)*300-L.v.y*15)*h;L.v.z+=((tz-L.p.z)*230-L.v.z*17)*h;L.p.addScaledVector(L.v,h);L.tv+=((-.05+.38*pull-L.tp)*280-L.tv*11)*h;L.tp+=L.tv*h;L.rv+=((.04-L.rl)*220-L.rv*11)*h;L.rl+=L.rv*h;L.yv+=((a-L.yw)*150-L.yv*14)*h;L.yw+=L.yv*h}
 const c=Math.cos(L.yw),q=Math.sin(L.yw),f=f0.clone().multiplyScalar(c).addScaledVector(r0,q),r=r0.clone().multiplyScalar(c).addScaledVector(f0,-q),dn=(1-sm(k))*.30,at=(x,y,z)=>V3(0,y-dn,0).addScaledVector(r,x).addScaledVector(f,z),J={},sw=L.p.x*.25;
 J.pelvis=at(0,-.66,.02);J.chest=at(0,-.38,-.30);J.head=at(0,-.1,-.4);J.shL=at(-.19,-.5,-.36);J.shR=at(.19,-.5,-.36);J.elL=at(-.3,-.7,-.2);J.elR=at(.3,-.7,-.2);J.haL=at(-.3,-.8,0);J.haR=at(.3,-.8,0);
 // нога согнута: бедро уходит под нижний край кадра, в кадре колено, за ним голень и ботинок; взгляд вниз опускает её, чтобы край штанины не попал в кадр
 const lo=sm((-P.pitch-.18)/.55)*.20;J.hipL=at(-.15+sw,-.475+L.p.y*.32-.16*pull-lo,-.06);J.ftL=at(-.095+L.p.x,-.40+L.p.y-lo,.775+L.p.z);J.knL=ik(J.hipL,J.ftL,SLEN.l1,SLEN.l2,V3(0,1,0).addScaledVector(r,-.16-L.rl*.8));J.hipR=at(.16,-.80,-.05);J.ftR=at(.10,-1.02,.10);J.knR=ik(J.hipR,J.ftR,SLEN.l1,SLEN.l2,V3(0,-.2,0).addScaledVector(r,1).addScaledVector(f,.4));
 const an=.92-L.tp,cs=Math.cos(an),sn=Math.sin(an),rr=.20+L.rl;const u=V3(0,cs,0).addScaledVector(f,-sn).addScaledVector(r,-.14-L.rl*.7),ff=V3(0,sn,0).addScaledVector(f,cs).addScaledVector(r,rr);setBones(LEG.B,J,{feet:{L:{f:ff,u},R:{f:f.clone(),u:V3(0,1,0)}}})}
