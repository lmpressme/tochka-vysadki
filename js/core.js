/* ===== ЯДРО: рендер, материалы, мир, коллизии, частицы ===== */
const T=THREE,V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},pick=a=>a[Math.random()*a.length|0];
const $=id=>document.getElementById(id);
const FX=WORLD.fx,FZ=WORLD.fz,EX=WORLD.ex,EZ=WORLD.ez,NWX=WORLD.nx,NWZ=WORLD.nz,GZ1=WORLD.gz1??EZ,PADS=WORLD.pads||[],PORT=window.MAPID===2,SEA=-1.5; // двор, запечённая земля, область навигации
const SUN=V3(-.62,.50,.56).normalize(),SUN_C=new T.Color(1,.92,.78),SUN_I=7;
// запечённый свет: декодирование sqrt/2 и отключение двойного рассеянного света от окружения
{const C=T.ShaderChunk;
 C.lights_fragment_begin=C.lights_fragment_begin.replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', `
    #ifdef USE_LIGHTMAP
    irradiance += .31 * getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
    #else
    irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
    #endif
 `);
C.lights_fragment_maps=C.lights_fragment_maps.replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;','vec3 lmL=lightMapTexel.rgb*lightMapTexel.rgb*2.0;float lmY=dot(lmL,vec3(.30,.55,.15));lmL=mix(vec3(lmY),lmL,mix(.22,.52,smoothstep(.02,.22,lmY)))*vec3(1.05,1.,.95)*(1.+1.83*exp(-lmY*14.))+vec3(.016,.018,.019)*exp(-lmY*12.);vec3 lightMapIrradiance = lmL*PI*lightMapIntensity;')
 .replace('iblIrradiance += getIBLIrradiance( geometryNormal );','\n#ifndef USE_LIGHTMAP\niblIrradiance += getIBLIrradiance( geometryNormal );\n#endif\n')
 .replace(/radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/,'vec3 rfl=getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );\n#ifdef USE_LIGHTMAP\nfloat lmA=dot(lmL,vec3(.33)),lmO=smoothstep(.05,.50,lmA);rfl=mix(vec3(dot(rfl,vec3(.30,.55,.15)))*vec3(1.05,1.,.94),rfl,lmO)*mix(.10,1.,lmO);\n#endif\nradiance+=rfl;');}
const R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.98;$('view').appendChild(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.06,900);cam.rotation.order='YXZ';scene.fog=new T.FogExp2(0x7fc6dc,.0017);
const vs=new T.Scene(),vcam=new T.PerspectiveCamera(52,1,.012,6);
const sun=new T.DirectionalLight(SUN_C,SUN_I);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.00025;sun.shadow.normalBias=.03;sun.shadow.radius=1.6;Object.assign(sun.shadow.camera,{left:-36,right:36,top:32,bottom:-32,near:1,far:150});sun.position.copy(SUN).multiplyScalar(60);scene.add(sun,sun.target);
const vsun=new T.DirectionalLight(SUN_C,SUN_I);vsun.castShadow=true;vsun.shadow.mapSize.set(1024,1024);vsun.shadow.bias=-.0006;vsun.shadow.normalBias=.002;Object.assign(vsun.shadow.camera,{left:-.6,right:.6,top:.6,bottom:-.6,near:.1,far:4});vsun.position.copy(SUN).multiplyScalar(2);vs.add(vsun,vsun.target);
const flash=new T.PointLight(0xffb066,0,14,1.7);scene.add(flash);const vflash=new T.PointLight(0xffb066,0,3,1.5);vs.add(vflash);
/* --- небо с облаками, запекается один раз в кубмапу --- */
const skyRT=new T.WebGLCubeRenderTarget(768,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});let ENV;
{const s=new T.Scene(),m=new T.ShaderMaterial({side:T.BackSide,uniforms:{s:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 s;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float a=.5,r=0.;for(int i=0;i<7;i++){r+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return r;}
// Слоистая облачность. Карту неба и освещение считаем один раз при старте.
void main(){
 vec3 v=normalize(d);float y=max(v.y,.0);
 vec3 c=mix(vec3(.014,1.62,1.92),vec3(.034,.286,1.10),smoothstep(.10,.49,y));
 c=mix(c,vec3(.026,.127,.55),smoothstep(.36,.95,y));
 float sd=max(dot(v,s),0.);
 c+=vec3(1.,.85,.67)*(pow(sd,900.)*10.+pow(sd,70.)*.34+pow(sd,6.)*.115);
 if(v.y>-.01){
   vec2 p=v.xz/(y+.26)*1.49+vec2(3.71,1.86);
   float haze=F(p*.66+7.);
   p+=.43*vec2(F(p*1.34),F(p*1.45+3.7));
   vec3 cl=vec3(0.); float W=0.;
   for(int i=0;i<5;i++){
     float t=float(i)/4.;
     vec2 q=p*(.91+.149*t)+vec2(t*.12,.28*t);
     float f=F(q*1.44)+.098*(haze-.44)-.13*pow(abs(t-.47)*2.,2.);
     float dens=smoothstep(.491,.625,f);
     float sunlit=clamp(.58+3.55*(f-F((q+s.xz*.098)*1.44))+.26*t,.0,1.);
     vec3 col=mix(vec3(.43,.60,.93),vec3(2.22,2.45,2.79),sunlit)*(.8+.23*t);
     col+=vec3(1.,.87,.78)*(1.-dens)*(.22+sd*sd);
     float stepA=dens*(1.-W);
     cl+=stepA*col;W+=stepA;
   }
   float fade=smoothstep(.025,.235,v.y);
   c=c*(1.-fade*W)+cl*fade;
 }
 vec3 g=mix(vec3(.045,1.28,1.48),vec3(.13,.108,.085),1.-smoothstep(-.40,-.105,v.y));
 c=mix(g,c,smoothstep(-.14,.047,v.y));
 gl_FragColor=vec4(c,1.);
}`});
s.add(new T.Mesh(new T.SphereGeometry(10,48,32),m));const cc=new T.CubeCamera(.1,50,skyRT),tm=R.toneMapping;R.toneMapping=T.NoToneMapping;cc.update(R,s);R.toneMapping=tm;const pm=new T.PMREMGenerator(R);ENV=pm.fromCubemap(skyRT.texture).texture;scene.background=skyRT.texture;}
/* --- текстуры и материалы --- */
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const TX={};async function loadTex(){const late=window.TEX_LATE||{};const aniso=R.capabilities.getMaxAnisotropy();await Promise.all(Object.entries(TEX).map(async([k,v])=>{const bm=await createImageBitmap(new Blob([b64(v)],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none',...(late[k]?{resizeWidth:late[k][0],resizeHeight:late[k][1],resizeQuality:'medium'}:{})});const t=new T.Texture(bm);if(late[k])LATE.track(k,t);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,aniso);t.colorSpace=/_n$|_r$|^lm_/.test(k)?T.NoColorSpace:T.SRGBColorSpace;if(k.startsWith('lm_')){t.channel=1;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter}t.needsUpdate=true;TX[k]=t}));TEX=null}
const MATS=[];function std(o){const m=new T.MeshStandardMaterial({envMap:ENV,roughness:.9,metalness:0,...o});MATS.push(m);return m}
const FLAT={frame:[0x40566b,.5],dark:[0x1c1f22,.4],pole:[0x5d4634,.95],crane:[0xf0a416,.5],white:[0xe6e8e6,.5],red:[0xa82a1c,.5],blue:[0x1d4384,.5],navy:[0x16305a,.45],rub:[0x17181a,.9],lamp:[0xfff2d8,.4],glass_:[0x0d1c24,.08],line:[0xd8a21c,.8],ctAd:[0x173c86,.55],ctBd:[0x8c1c12,.55],ctCd:[0x0e6a60,.55],ctDd:[0xb0500e,.55]},
 TINT={plasP:['plaster',[1.12,.74,.55]],plasM:['plaster',[.66,.95,.84]],plasB:['plaster',[.62,.80,1.02]],ctA:['corr',[.20,.42,.92]],ctB:['corr',[1.18,.24,.17]],ctC:['corr',[.20,.70,.66]],ctD:['corr',[1.38,.58,.17]],asph:['concrete',[.40,.41,.44]]},PR={roof:[.7,.15],corr:[.5,.55],gmetal:[.55,.2],tarp:[.95,0],interior:[.8,0],concrete:[.8,0]};
const W={};function wmat(N_,lm){const tn=TINT[N_],n=tn?tn[0]:N_,ct=N_.startsWith('ct'),f=FLAT[N_],t=TX[n],p=ct?[.55,.1]:PR[n]||[.9,0];const m=std(f?{color:f[0],roughness:f[1]}:{map:t,normalMap:TX[n+'_n']||null,roughness:p[0],metalness:p[1]});if(tn)m.color.setRGB(...tn[1]);if(N_==='lamp'){m.emissive.setRGB(1,.86,.62);m.emissiveIntensity=2.2}if(TX[n+'_r']&&n!=='dirt'&&!ct){m.roughnessMap=TX[n+'_r'];m.roughness=1}if(N_==='gmetal')m.color.setRGB(1.05,1.85,1.62);m.normalScale.setScalar(n==='concrete'?.55:n==='corr'?.45:n==='gmetal'?.3:1.1);if(ct&&!f)m.onBeforeCompile=s=>{s.uniforms.gN_={value:NZ};s.fragmentShader='uniform sampler2D gN_;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{float a=texture2D(gN_,vMapUv*vec2(.34,.035)).r,b=texture2D(gN_,vMapUv*vec2(.11,.09)+.3).g,c=texture2D(gN_,vMapUv*.6).b;float g=smoothstep(.42,.72,a*.6+b*.4),r=smoothstep(.66,.80,b*.55+c*.45);diffuseColor.rgb*=mix(1.08,.66,g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.062,.026)*(.6+c),r*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.25),.10*b);}`)};if(lm){m.lightMap=TX[lm];m.lightMapIntensity=1.12}if(n==='plaster'||n==='interior'){const k=n==='plaster';m.normalScale.set(.45,.45);m.customProgramCacheKey=()=>'pl_'+N_;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec3 p0=texture2D(map,vMapUv).rgb,p1=texture2D(map,vMapUv,3.4).rgb,p2=texture2D(map,vMapUv*.23+.4,2.).rgb;diffuseColor.rgb=mix(p1,p0,${k?'.42':'.5'})*mix(vec3(1.),p2/max(dot(p2,vec3(.333)),.05),.25)*${tn?`vec3(${tn[1].map(x=>(x*1.05).toFixed(3))})`:k?'vec3(1.16,1.16,1.18)':'vec3(1.12,1.04,.92)'};${n==='plaster'&&N_==='plaster'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.34)))*vec3(1.15,1.,.80),.80)*1.14;':''}${k?'':'{float y=dot(diffuseColor.rgb,vec3(.333));float b=smoothstep(.0,.03,diffuseColor.b-diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(y)*vec3(1.04,1.,.93),b*.96)*(1.+b*.18);}'}`);if(N_==='plaster'||n==='interior')s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;','lightMapTexel.rgb=mix(lightMapTexel.rgb,vec3(dot(lightMapTexel.rgb,vec3(.3,.5,.2)))*'+(n==='interior'?'vec3(1.85,1.62,1.30),.85':'vec3(1.05,1.,.94),.62')+');vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;'))}}if(N_==='green'){m.normalScale.setScalar(.5);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.088,.046)*(.7+2.4*dot(diffuseColor.rgb,vec3(.333))),.68);')}}m.name=N_;return finishWorldMaterial(m,N_)}
function groundMat(lm){const m=std({map:TX.dirt,normalMap:TX.dirt_n,roughness:1});m.normalScale.set(1.5,1.5);if(lm)m.lightMap=TX[lm];else{const c=new T.DataTexture(new Uint8Array([140,160,176,255]),1,1);c.channel=0;c.needsUpdate=true;m.lightMap=c}
 return finishSoil(m)}
/* --- коллизии --- */
const COL=WORLD.col.map(c=>({a:V3(...c.a),b:V3(...c.b),m:c.m,n:c.n?V3(...c.n):null,nb:!!c.nb,glass:null,off:false}));
// The baked strips end just inside the sheet edges. Cover the end caps and
// the previously open gables, leaving all door/window openings below them.
function sealRoofEdges(){
 const box=(x0,y0,z0,x1,y1,z1,m='metal')=>COL.push({a:V3(x0,y0,z0),b:V3(x1,y1,z1),m,off:false});
 for(const c of COL)if(c.n){
  const over=Math.abs(c.n.z)<.04?.1:Math.abs(c.n.z)<.1?0:PORT&&c.b.y>6?.1:.05;
  c.a.x-=over;c.b.x+=over
 }
 for(const [x0,z0,x1,z1] of WORLD.houses){
  const main=x0===-7,port=PORT&&x0===-12,base=port?6.2:main?3.25:2.85;
  const dz=(z1-z0)*.5,mid=z0+dz,high=port?7.7:main?4.95:4.47;
  for(let i=0;i<6;i++){
   const half=dz*(1-i/6),lo=base+(high-base)*i/6,hi=base+(high-base)*(i+1)/6;
   for(const x of [x0+.1,x1-.1])box(x-.065,lo-.15,mid-half,x+.065,hi-.14,mid+half,'plaster')
  }
 }
 if(!PORT){
  // The two small sheds use an X slope. Replace their flat proxy by the actual overhang.
  for(const c of COL.slice())if(c.b.y===2.62&&c.a.y===2.3){
   const {a,b}=c,mid=(a.x+b.x)*.5,d=(b.x-a.x)*.5;
   COL.splice(COL.indexOf(c),1);
   for(let i=0;i<8;i++)for(const side of [-1,1]){
    const u=(d+.42)*i/8,v=(d+.42)*(i+1)/8,top=3.015-.62*(u+v)/2/d;
    box(mid+(side<0?-v:u),Math.min(2.32,top-.09),a.z-.3,mid+(side<0?-u:v),top,b.z+.35)
   }
  }
  box(3.5,5.59,-2.3,4.4,5.7,-1.4,'concrete')
 }
}
sealRoofEdges();
const DOORS=[],GLS=[];
/* сетка 8×8 м: проверки идут только по соседним коробкам */
const BK=8,BM=new Map(),bkey=(i,j)=>(i+512)*1024+j+512;function idx(c){for(let i=Math.floor(c.a.x/BK);i<=Math.floor(c.b.x/BK);i++)for(let j=Math.floor(c.a.z/BK);j<=Math.floor(c.b.z/BK);j++){const k=bkey(i,j),L=BM.get(k);L?L.push(c):BM.set(k,[c])}}function addCol(c){COL.push(c);idx(c);return c}COL.forEach(idx);
function*near(x0,x1,z0,z1){for(let i=Math.floor(x0/BK);i<=Math.floor(x1/BK);i++)for(let j=Math.floor(z0/BK);j<=Math.floor(z1/BK);j++){const L=BM.get(bkey(i,j));if(L)yield*L}}
/* рельеф: двор и площадки под дома плоские, дальше холмы; в порту — остров и вода */
function relief(x,z){const ax=Math.abs(x),r=Math.hypot(x,z);if(PORT){if(z>31.9&&ax<62)return -4+sm((r-330)/150)*90;const e=Math.max(ax-60,-z-36,0);let h=Math.min(1,e/12)*(.55+Math.sin(x*.11+1)*Math.cos(z*.09)*.55+Math.sin(x*.23+z*.19)*.22);const d=Math.hypot(Math.max(ax-76,0),Math.max(-z-64,0));h-=sm(d/24)*5;if(ax>=62)h-=sm((z-12)/18)*5;h+=sm((r-330)/150)*(80+34*Math.sin(Math.atan2(z,x)*5+1)+20*Math.sin(Math.atan2(z,x)*13));return h-.12*Math.min(1,e)}
 const e=Math.max(ax-EX+2,Math.abs(z)-EZ+2,0);let h=Math.min(1,e/14)*(Math.sin(x*.09+1)*Math.cos(z*.08)*.9+Math.sin(x*.21+z*.17)*.35);h+=sm((r-72)/120)*(9+6*Math.sin(x*.021+.5)*Math.cos(z*.018))+sm((r-150)/210)*(17+9*Math.sin(Math.atan2(z,x)*3+1)+5*Math.sin(Math.atan2(z,x)*8));return h+ridge(x,z,r)-.12*Math.min(1,e)}
function padK(x,z,w=9){let k=0;for(const p of PADS){const d=Math.max(p[0]-x,x-p[2],p[1]-z,z-p[3]);if(d<w){const q=d<=0?1:1-sm(d/w);if(q>k)k=q}}return k}
const flat0=(x,z)=>x<EX&&x>-EX&&z>-EZ&&z<GZ1,gY=(x,z)=>{if(flat0(x,z))return 0;const h=relief(x,z),k=padK(x,z);return k?lerp(h,-.02,k):h},hills=gY,OUT=PORT?96:150;
function gHit(o,d,max){const f=flat0(o.x,o.z);if(f&&d.y<0){const t=-o.y/d.y;if(t<=0)return null;if(flat0(o.x+d.x*Math.min(t,max),o.z+d.z*Math.min(t,max)))return t<max?t:null}else if(d.y>.5)return null;let t=0;const H=Math.hypot(d.x,d.z);for(let n=0;n<110;n++){const h=o.y+d.y*t-gY(o.x+d.x*t,o.z+d.z*t);if(h<.005)return t;if(h>60&&d.y>=0)return null;t+=Math.max(.02,h/(H*(t>150?.95:.42)-d.y+.02));if(t>max)return null}return t}
function gN(x,z){const e=.4;return V3(gY(x-e,z)-gY(x+e,z),2*e,gY(x,z-e)-gY(x,z+e)).normalize()}
let STAMP=0;const CARS=[];
function rayBox(o,d,a,b,max){let t0=0,t1=max,ax=-1,s=0;for(let i=0;i<3;i++){const k='xyz'[i],D=d[k];if(Math.abs(D)<1e-9){if(o[k]<a[k]||o[k]>b[k])return null;continue}let u=(a[k]-o[k])/D,v=(b[k]-o[k])/D,g=-1;if(u>v){[u,v]=[v,u];g=1}if(u>t0){t0=u;ax=i;s=g}if(v<t1)t1=v;if(t0>t1)return null}return ax<0?null:[t0,ax,s]}
const _o=V3(),_d=V3(),DA=V3(0,0,-.03),DB=V3(1.08,2.1,.03);
function ray(o,d,max=200,{see=false}={}){let bt=max,bc=null,bn=null;const st=++STAMP,si=d.x>0?1:-1,sj=d.z>0?1:-1,ux=Math.abs(d.x)>1e-9?BK/Math.abs(d.x):1e9,uz=Math.abs(d.z)>1e-9?BK/Math.abs(d.z):1e9;let i=Math.floor(o.x/BK),j=Math.floor(o.z/BK),tx=ux<1e9?((d.x>0?i+1:i)*BK-o.x)/d.x:1e9,tz=uz<1e9?((d.z>0?j+1:j)*BK-o.z)/d.z:1e9;
 for(let n=0;n<120;n++){const L=BM.get(bkey(i,j));if(L)for(const c of L){if(c._s===st)continue;c._s=st;if(c.off||c.nb||c.door||(see&&c.glass))continue;const h=rayBox(o,d,c.a,c.b,bt);if(h&&h[0]<bt){bt=h[0];bc=c;bn=c.n&&h[1]===1?c.n.clone():V3().setComponent(h[1],h[2])}}if(Math.min(tx,tz)>=bt)break;if(tx<tz){i+=si;tx+=ux}else{j+=sj;tz+=uz}}
 for(const D of DOORS){if(D.broken||Math.abs(D.h.x-o.x)>bt+2||Math.abs(D.h.z-o.z)>bt+2)continue;const c=Math.cos(D.ang),s=Math.sin(D.ang);_o.subVectors(o,D.h);_o.set(_o.x*c-_o.z*s,_o.y,_o.x*s+_o.z*c);_d.set(d.x*c-d.z*s,d.y,d.x*s+d.z*c);const h=rayBox(_o,_d,DA,DB,bt);if(h){bt=h[0];bc=D.col;const n=V3().setComponent(h[1],h[2]);bn=V3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c)}}
 if(!see)for(const C of CARS){if(Math.hypot(C.p.x-o.x,C.p.z-o.z)>bt+3)continue;const c=Math.cos(C.yaw),s=Math.sin(C.yaw);_o.subVectors(o,C.p);_o.set(_o.x*c-_o.z*s,_o.y,_o.x*s+_o.z*c);_d.set(d.x*c-d.z*s,d.y,d.x*s+d.z*c);const h=rayBox(_o,_d,CARA,CARB,bt);if(h){bt=h[0];bc=C.col||(C.col={m:'metal',car:C});const n=V3().setComponent(h[1],h[2]);bn=V3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c)}}
 {const t=gHit(o,d,bt);if(t!==null&&t<bt){bt=t;const x=o.x+d.x*t,z=o.z+d.z*t,f=flat0(x,z);bc={m:PORT&&f?'concrete':'dirt',ground:1};bn=f?V3(0,1,0):gN(x,z)}}return bc?{t:bt,c:bc,n:bn,p:o.clone().addScaledVector(d,bt)}:null}
function los(a,b){const d=V3().subVectors(b,a),l=d.length();return !ray(a,d.multiplyScalar(1/l),l,{see:true})}
const CARA=V3(-.88,.22,-2.02),CARB=V3(.88,1.0,2.1);
const hits=(p,r,h,skip)=>{for(const c of near(p.x-r,p.x+r,p.z-r,p.z+r)){if(c.off||c===skip)continue;if(p.x+r>c.a.x&&p.x-r<c.b.x&&p.z+r>c.a.z&&p.z-r<c.b.z&&p.y+h>c.a.y&&p.y<c.b.y)return c}return null};
function floorY(x,z,y){
 let m=gY(x,z);
 const L=BM.get(bkey(Math.floor(x/BK),Math.floor(z/BK)));
 if(L)for(const c of L)if(!c.off&&x>=c.a.x&&x<=c.b.x&&z>=c.a.z&&z<=c.b.z&&c.b.y<=y+.05&&c.b.y>m)m=c.b.y;
 return m
}
// The support footprint and the swept volume below match hits(), including
// corners and grid boundaries. Objects straddling adjacent cells count only once.
function bodyFloor(p,r,limit){
 let top=gY(p.x,p.z);
 for(const c of near(p.x-r,p.x+r,p.z-r,p.z+r)){
  if(c.off||c.b.y<=top||c.b.y>limit)continue;
  if(p.x+r>c.a.x&&p.x-r<c.b.x&&p.z+r>c.a.z&&p.z-r<c.b.z)top=c.b.y
 }
 return top
}
// Sweep a feet-centred body against expanded boxes. Pick the first impact
// across the whole displacement, not the collider seen at the end of the frame.
function bodySweep(p,r,h,dx,dy,dz){
 const st=++STAMP;let time=1,hit=null;
 for(const c of near(p.x+Math.min(0,dx)-r,p.x+Math.max(0,dx)+r,
                    p.z+Math.min(0,dz)-r,p.z+Math.max(0,dz)+r)){
  if(c.off||c._s===st)continue;c._s=st;
  if(p.y+Math.min(0,dy)>c.b.y||p.y+Math.max(0,dy)+h<c.a.y)continue;
  let enter=-Infinity,exit=Infinity,axis;
  for(const k of 'xzy'){
   const lo=c.a[k]-(k==='y'?h:r),hi=c.b[k]+(k==='y'?0:r);
   const d=k==='x'?dx:k==='y'?dy:dz,q=p[k];
   if(Math.abs(d)<1e-10){if(q<=lo||q>=hi){exit=-Infinity;break}continue}
   const a=((d>0?lo:hi)-q)/d,b=((d>0?hi:lo)-q)/d;
   if(a>=enter){enter=a;axis=k}if(b<exit)exit=b;
   if(exit<=enter)break
  }
  if(enter< -1e-8||enter>time||exit<=enter||exit<=0)continue;
  if(enter===time&&hit&&hit.axis==='y')continue;
  time=Math.max(0,enter);hit={c,axis,time}
 }
 return hit
}
// доля открытого неба над точкой — для освещения рук и врагов
const AR=Array.from({length:20},(_,i)=>{const y=.12+.86*(i+.5)/20,a=i*2.399,r=Math.sqrt(1-y*y);return V3(Math.cos(a)*r,y,Math.sin(a)*r)});
function sky(p){let n=0;for(const d of AR)if(!ray(p,d,30,{see:true}))n++;return n/AR.length}
const sunlit=p=>!ray(p,SUN,40,{see:true});
/* --- сборка мира --- */
const G3={};const M={};
async function buildWorld(){
 const L=new T.GLTFLoader(),[w,m,ar,gu,pi,bu]=await Promise.all(['world','models','arms','gun','pistol','buggy'].map(k=>L.parseAsync(b64(GLB[k]).buffer,'')));GLB=null;G3.arms=ar.scene;G3.buggy=bu.scene;
 const gm=groundMat('lm_ground');w.scene.updateMatrixWorld(true);w.scene.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;const gnd=n==='dirt'||n==='asph';o.material=n==='dirt'?gm:(W[n]||(W[n]=wmat(n,n==='asph'?'lm_ground':'lm_world')));if(n==='lamp')o.material.lightMap=null;if(n==='tarp')o.material.side=T.FrontSide;o.castShadow=!gnd;o.receiveShadow=true;o.matrixAutoUpdate=false;if(!gnd&&n!=='tarp')o.material.shadowSide=T.DoubleSide;
  // боковые стены: рисунок по высоте, а не поперёк
  const su={plaster:3.2,plasP:3.2,plasM:3.2,plasB:3.2,interior:3,corr:1.8,ctA:1.4,ctB:1.4,ctC:1.4,ctD:1.4}[n];if(su){const g=o.geometry,p=g.attributes.position,N=g.attributes.normal,u=g.attributes.uv,F=new Float32Array(u.count*2);for(let i=0;i<u.count;i++){let a=u.getX(i),b=u.getY(i);if(Math.abs(N.getX(i))>.8){a=-Math.sign(N.getX(i))*p.getZ(i)/su;b=1-p.getY(i)/su}F[i*2]=a;F[i*2+1]=b}g.setAttribute('uv',new T.BufferAttribute(F,2))}});scene.add(w.scene);
 // материалы моделей
 const gun=(n,r=1,mt=.55)=>std({map:TX[n],roughnessMap:TX[n+'_r'],roughness:r,metalness:mt}),pbr=(n,o={})=>std({map:TX[n],normalMap:TX[n+'_n'],roughnessMap:TX[n+'_r'],metalnessMap:TX[n+'_r'],roughness:1,metalness:1,...o});
 M.t_smg=pbr('t_smg');M.t_optic=pbr('t_optic');M.t_pistol=pbr('t_pistol');M.arm_watch=pbr('t_watch');M.arm_glass=std({color:0x0a0c0e,roughness:.08,metalness:.2,transparent:true,opacity:.35});M.arm_skin=std({map:TX.t_arm_skin,normalMap:TX.t_arm_skin_n,roughness:.52});M.arm_glove=std({map:TX.t_arm_glove,normalMap:TX.t_arm_glove_n,roughness:.86});M.arm_glove.color.setRGB(1.55,1.50,1.28);M.arm_sleeve=std({map:TX.camo,normalMap:TX.camo_n,vertexColors:true,roughness:.95});M.sol=std({map:TX.t_sol,normalMap:TX.t_sol_n,roughnessMap:TX.t_sol_r,roughness:1});M.t_smg.normalScale.set(1.2,1.2);M.t_knife=gun('t_knife',.8,.7);M.t_box=gun('t_box',1,.05);M.vcol=std({vertexColors:true,roughness:.78});M.gear=std({vertexColors:true,roughness:.9});M.camo=std({vertexColors:true,map:TX.camo,normalMap:TX.camo_n,roughness:.95});
 M.steel=std({color:0x2a2c30,roughness:.35,metalness:.7});M.bright=std({color:0xb9b9b6,roughness:.28,metalness:.8});M.wband=std({color:0x18191b,roughness:.75});M.door=finishDoorLeaf(std({map:TX.door,normalMap:TX.door_n,roughness:.9}));M.glass=std({color:0x9fb4bd,roughness:.06,metalness:.1,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});
 G3.arms.traverse(x=>{if(x.isMesh){x.material=M[x.material.name.replace(/[_.]?\d*$/,'')]||M[x.material.name]||M.steel;x.castShadow=x.receiveShadow=true;x.frustumCulled=false}});
 for(const q of[m,gu,pi])q.scene.updateMatrixWorld(true);for(const o of [...m.scene.children,...gu.scene.children,...pi.scene.children]){o.traverse(x=>{if(x.isMesh){x.material=M[x.material.name.replace(/\.\d+$/,'')]||M.steel;x.castShadow=true;x.receiveShadow=true;x.frustumCulled=false}});G3[o.name.replace(/\.\d+$/,'')]=o}
 buildExtras();
 buildGlassMat();for(const w of WORLD.win){const th=.012,x=w.ax==='x',a=x?V3(w.u0,w.y0,w.c-th):V3(w.c-th,w.y0,w.u0),b=x?V3(w.u1,w.y1,w.c+th):V3(w.c+th,w.y1,w.u1);const s=V3().subVectors(b,a),g=new T.Mesh(new T.BoxGeometry(s.x,s.y,s.z),M.glass);g.position.addVectors(a,b).multiplyScalar(.5);scene.add(g);GLS.push(addCol({a,b,m:'glass',glass:g,off:false,win:w,hits:0,pane:null}))}
 for(const[x,z]of WORLD.doors){const g=new T.Group(),d=G3.door.clone(),h=G3.door_handle.clone();d.position.set(0,0,0);h.position.set(0,0,0);g.add(d,h);g.position.set(x,.02,z);const c={a:V3(x,0,z-.05),b:V3(x+1.08,2.1,z+.05),m:'wood',door:null,off:false},D={h:g.position.clone(),g,ang:0,vel:0,tgt:0,col:c,c:V3(x+.54,1.05,z)};c.door=D;addCol(c);DOORS.push(D);scene.add(g)}
 buildSetDressing();gravel();
}
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
/* где не растёт: двор, дороги, площадки, вода */
const bare=(x,z,m=3)=>Math.abs(x)<FX+m&&Math.abs(z)<FZ+m||PADS.some(p=>x>p[0]+1.5-m&&x<p[2]-1.5+m&&z>p[1]+1.5-m&&z<p[3]-1.5+m)||(PORT?gY(x,z)<.35:Math.abs(z-24.5-3*Math.sin(x*.045))<m+1||Math.abs(x+40+4*Math.sin(z*.05))<m+1);
function buildExtras(){
 // рельеф вокруг
 {const n=296,p=new T.PlaneGeometry(2,2,n,n);p.rotateX(-Math.PI/2);const a=p.attributes.position,f=t=>Math.sign(t)*(Math.abs(t)*130+Math.pow(Math.abs(t),6)*490);for(let i=0;i<a.count;i++){const x=f(a.getX(i)),z=f(a.getZ(i));let y=hills(x,z);if(Math.abs(x)<EX-1&&z>-EZ+1&&z<GZ1-(PORT?0:1))y=PORT?-4.2:-1.2;a.setXYZ(i,x,y,z)}p.computeVertexNormals();const u=p.attributes.uv;p.setAttribute('uv1',u.clone());const m=new T.Mesh(p,groundMat(null));m.receiveShadow=true;scene.add(m)}
 // сетка-рабица
 {const t=canvas(128,128,(g,w,h)=>{g.strokeStyle='rgb(157,155,147)';g.lineWidth=4.9;g.lineJoin='round';for(const o of[0,1]){g.beginPath();for(let y=-1;y<=2;y++){const x0=o?w:0,s=o?-1:1;g.moveTo(x0,y*h);g.lineTo(x0+s*w*.48,y*h+h*.43);g.bezierCurveTo(x0+s*w*.555,y*h+h*.48,x0+s*w*.445,y*h+h*.527,x0+s*w*.484,y*h+h*.567);g.lineTo(x0,y*h+h)}g.stroke()}});t.wrapS=t.wrapT=T.RepeatWrapping;const mk=(l,h)=>{const x=t.clone();x.repeat.set(l/.154,h/.123);x.needsUpdate=true;return std({map:x,transparent:true,side:T.DoubleSide,roughness:.72,metalness:.13,envMapIntensity:.32,opacity:.88,depthWrite:false,alphaTest:.045})};
  for(const[ax,c,a,b,y0,y1]of WORLD.link){const l=b-a,m=new T.Mesh(new T.PlaneGeometry(l,y1-y0),mk(l,y1-y0)),u=(a+b)/2;m.position.set(ax==='x'?u:c,(y0+y1)/2,ax==='x'?c:u);m.rotation.y=ax==='x'?0:Math.PI/2;m.renderOrder=2;m.receiveShadow=true;scene.add(m)}}
 // спираль колючей проволоки по верху
 {const n=11,P=[];for(let i=0;i<=n;i++){const t=i/n*6.283;P.push(V3((i/n-.5)*.34,Math.cos(t)*.21,Math.sin(t)*.21))}const c=new T.CatmullRomCurve3(P),g0=new T.TubeGeometry(c,14,.0055,3),b=[g0];for(let i=0;i<9;i++){const p=c.getPoint((i+.5)/9),q=new T.PlaneGeometry(.035,.009);q.rotateY(i*1.7);q.rotateZ(i*2.3);q.translate(p.x,p.y,p.z);b.push(q)}const g=T.mergeGeometries(b),L=WORLD.link.filter(l=>l[5]>3),M_=[],o=new T.Object3D();for(const[ax,c_,a,e]of L)for(let u=a+.17;u<e;u+=.34){const s=c_>0?1:-1;o.position.set(ax==='x'?u:c_+s*.18,3.74,ax==='x'?c_+s*.18:u);o.rotation.set((u*7)%1*.6,ax==='x'?0:Math.PI/2,((u*3.1)%1-.5)*.3);o.scale.setScalar(.92+((u*5.3)%1)*.2);o.updateMatrix();M_.push(o.matrix.clone())}const m=new T.InstancedMesh(g,std({color:0x8b9290,roughness:.45,metalness:.75,side:T.DoubleSide}),M_.length);M_.forEach((x,i)=>m.setMatrixAt(i,x));m.frustumCulled=false;m.castShadow=true;scene.add(m)}
 // хвоя и листва на карточках
 const needle=canvas(512,512,(g,w,h)=>{g.translate(w/2,h);const br=(x,y,a,l,d)=>{const bend=rand(-.12,.12),P=t=>[x+Math.sin(a+bend*t)*l*t,y-Math.cos(a+bend*t)*l*t];g.strokeStyle='#30271c';g.lineWidth=d?2:5;g.beginPath();for(let t=0;t<=1;t+=.1)g.lineTo(...P(t));g.stroke();const N=l*(d?1.5:1);for(let i=0;i<N;i++){const t=i/N,[px,py]=P(t);for(const s of[-1,1]){const b=a+s*rand(.45,1.05),q=rand(12,23)*(1-t*.5),c=rand(),k=.55+.45*Math.min(1,Math.abs(px)/150+.25);g.strokeStyle=`rgb(${(46+c*44)*k|0},${(64+c*50)*k|0},${(44+c*28)*k|0})`;g.lineWidth=rand(1.2,2.1);g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.sin(b)*q,py-Math.cos(b)*q);g.stroke()}}if(!d)for(let i=1;i<13;i++){const t=i/13;for(const s of[-1,1])br(...P(t),a+s*rand(.75,1.0),(1-t*.70)*rand(150,205),1)}};br(0,0,0,470,0)});
 const leaf=canvas(256,256,(g,w,h)=>{for(let i=0;i<1500;i++){const a=rand(6.28),r=Math.pow(rand(),.62)*w*.47,c=rand(),k=1-.5*r/w;g.fillStyle=`rgb(${(185+c*70)*k|0},${(185+c*70)*k|0},${(185+c*70)*k|0})`;g.save();g.translate(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);g.rotate(rand(6.28));g.beginPath();g.ellipse(0,0,rand(2.6,4.8),rand(1.5,2.6),0,0,6.3);g.fill();g.restore()}});
 const cards=(list)=>{const P=[],N=[],U=[],I=[];for(const{m,w,h,n}of list){const b=P.length/3;for(const[x,y,u,v]of[[-w/2,0,0,0],[w/2,0,1,0],[w/2,h,1,1],[-w/2,h,0,1]]){const q=V3(x,y,0).applyMatrix4(m);P.push(q.x,q.y,q.z);const k=n?n(q):V3(0,1,0);N.push(k.x,k.y,k.z);U.push(u,v)}I.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g};
 const pine=k=>{const L=[];for(let t=0;t<k;t++){const f=t/k,y=1.3+f*9.2,r=(1-f)*2.65+.40,n=f>.85?5:9;for(let i=0;i<n;i++){const m=new T.Matrix4().makeTranslation(0,y,0).multiply(new T.Matrix4().makeRotationY(i/n*6.283+t*1.7+rand(.3))).multiply(new T.Matrix4().makeRotationX(1.75+rand(-.16,.16)-f*.75)).multiply(new T.Matrix4().makeRotationY(rand(-.35,.35)));L.push({m,w:r*.95,h:r,n:q=>V3(q.x*.75,1.9+(q.y-y),q.z*.75).normalize()})}}return cards(L)};
 const bush=()=>{const L=[];for(let i=0;i<78;i++){const a=rand(6.28),b=Math.acos(rand(-.5,1)),r=rand(.7,2.25),c=V3(Math.sin(b)*Math.cos(a)*r,4.2+Math.cos(b)*r*1.15,Math.sin(b)*Math.sin(a)*r);const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rand(6),rand(6),rand(6)));m.setPosition(c);L.push({m,w:1.55,h:1.55,n:q=>V3(q.x*.55,2.2+(q.y-4.2)*.5,q.z*.55).normalize()})}return cards(L)};
 const lam=o=>{const m=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true,envMap:null,...o});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};scene.add(new T.HemisphereLight(0x9cc4ea,0x5a4a34,1.7));for(const m of MATS)0; // полусфера нужна только листве: у остальных материалов её гасит uniform ниже
 const mPine=lam({map:needle}),mLeaf=lam({map:leaf});
 // Стволы используют один снимок коры, в том числе при запуске с диска.
 // Освещённая сторона меняется с солнцем. Одна сетка на породу для инстансов.
 const bark=new T.TextureLoader().load(window.TREE_BARK);
 bark.colorSpace=T.SRGBColorSpace;bark.wrapS=bark.wrapT=T.RepeatWrapping;
 bark.anisotropy=4;
 const mTr=new T.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.0032,
  roughness:.96,envMapIntensity:.15,vertexColors:true});
 function naturalTrunk(h,rad,tip){
  const rings=[[-.13,1.68],[.32,1.35],[.82,1.11],[1.48,1],[.54*h,.86],[.79*h,.68],[h,tip/rad]];
  const seg=10,xyz=[],tint=[],uv=[],idx=[],L=seg+1;
  for(let i=0;i<rings.length;i++){
   const [y,r]=rings[i],t=y/h,root=Math.max(0,1-y/1.4);
   for(let j=0;j<=seg;j++){
    const a=2*Math.PI*(j%seg)/seg;
    const R=rad*r*(1+.042*Math.sin(3*a+.5*y)+.029*Math.cos(4*a-1.4*y)+root*.13*Math.cos(5*a));
    xyz.push(R*Math.sin(a)+.083*Math.sin(t*5),y,R*Math.cos(a)+.12*t);
    const shade=(1-.52*root)*(.91+.08*Math.sin(3*a+t));
    tint.push(shade*(1-.24*root),shade,shade*(1-.17*root));
    uv.push(j/seg, y*1.22+.036*Math.sin(a*2+.8*y));
    if(j&&i){const k=i*L+j;idx.push(k-L-1,k-L,k,k-L-1,k,k-1)}
   }
  }
  const g=new T.BufferGeometry();
  for(const [k,b,n] of [['position',xyz,3],['color',tint,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(b,n));
  g.setIndex(idx);g.computeVertexNormals();
  const norm=g.attributes.normal;
  for(let k=0;k<xyz.length/3;k+=L){
   const v=V3().fromBufferAttribute(norm,k).add(V3().fromBufferAttribute(norm,k+seg)).normalize();
   for(const i of [k,k+seg])norm.setXYZ(i,v.x,v.y,v.z)
  }
  return g
 }
 const trunk=naturalTrunk(10.5,.169,.043),tr2=naturalTrunk(4.44,.16,.065);
 const spots=[],near=[];let s=11;const rr=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<5200&&spots.length<1500;i++){const a=rr()*6.283,r=24+Math.pow(rr(),1.5)*276,x=Math.cos(a)*r*(1.55-.5*Math.min(1,r/200)),z=Math.sin(a)*r;if(bare(x,z,3.5))continue;spots.push([x,z,.55+rr()*.75,rr(),r])}
 const put=(geo,mat,L,cast,tint,receive=false)=>{if(!L.length)return;const m=new T.InstancedMesh(geo,mat,L.length),o=new T.Object3D(),c=new T.Color();L.forEach((q,i)=>{o.position.set(q[0],hills(q[0],q[1])-.1,q[1]);o.rotation.set(0,q[3]*40,0);o.scale.set(q[2]*(.9+q[3]*.25),q[2]*(1+q[3]*.35),q[2]*(.9+q[3]*.25));o.updateMatrix();m.setMatrixAt(i,o.matrix);if(tint){tint(c,q);m.setColorAt(i,c)}});m.castShadow=cast;m.receiveShadow=receive;m.frustumCulled=false;scene.add(m)};
 const isP=q=>q[3]>.20,ge=[pine(24),pine(17),pine(8)],bu=bush();const tp=(c,q)=>c.setHSL(.27+q[3]*.10,.18,.34+((q[3]*7)%1)*.23),tl=(c,q)=>{const k=(q[3]*31)%1;k<.36?c.setRGB(.42,.13,.035):k<.56?c.setRGB(.50,.27,.05):k<.74?c.setRGB(.26,.25,.07):c.setRGB(.12,.17,.05)};
 window.chTrees={ge,bu,trunk,tr2,mPine,mLeaf,mTr};for(const q of spots)if(q[4]<130){const r=isP(q)?.17*q[2]+.05:.16*q[2]+.05,y=gY(q[0],q[1]);addCol({a:V3(q[0]-r,y-1,q[1]-r),b:V3(q[0]+r,y+(isP(q)?9:4)*q[2],q[1]+r),m:'wood',n:null,nb:false,glass:null,off:false,tree:1})}
 rocks(rr);if(PORT)sea();if(WORLD.logos&&WORLD.logos.length)logos();
 const NN=q=>q[4]<48;put(ge[0],mPine,spots.filter(q=>isP(q)&&NN(q)),true,tp);put(ge[1],mPine,spots.filter(q=>isP(q)&&!NN(q)&&q[4]<110),false,tp);put(ge[2],mPine,spots.filter(q=>isP(q)&&q[4]>=110),false,tp);put(trunk,mTr,spots.filter(q=>isP(q)&&q[4]<130),false);put(bu,mLeaf,spots.filter(q=>!isP(q)&&q[4]<110),true,tl);put(tr2,mTr,spots.filter(q=>!isP(q)&&q[4]<130),false);
 // дальний лес: простые ёлки сплошной стеной, с воздуха склоны выглядят заросшими
 {const L=[];for(let i=0;i<26000&&L.length<9000;i++){const a=rr()*6.283,r=52+Math.pow(rr(),1.065)*300,x=Math.cos(a)*r*1.25,z=Math.sin(a)*r;if(r<84||bare(x,z,4))continue;const y=hills(x,z);if(y>70+rr()*27)continue;if(Math.sin(x*.043+1.3)*Math.sin(z*.051)+rr()*.9<-.12)continue;L.push([x,z,.62+rr()*.72,rr(),r])}
  const [g,mat]=treeLine();put(g,mat,L,false,(c,q)=>{
    const v=q[3],y=hills(q[0],q[1]),f=.078+.096*((v*37)%1);
    if(v<.11)c.setRGB(f*2.2,.42*f+.03,.026);
    else if(v<.19)c.setRGB(f*2.1,f*1.45,.061);
    else c.setRGB(.45*f,f,.73*f);
    if(y>78)c.lerp(new T.Color(.55,.65,.74),sm((y-78)/45)*.74);
  })}
 // сухостой — тонкие голые стволы, как на записи
 {const L=[];for(let i=0;i<34;i++){const a=rr()*6.28,r=26+rr()*50;const x=Math.cos(a)*r*1.5,z=Math.sin(a)*r;if(bare(x,z,2.5))continue;L.push([x,z,1+rr()*.9,rr(),r])}const g=[new T.CylinderGeometry(.02,.13,10,5).translate(0,5,0)];for(let i=0;i<14;i++){const b=new T.CylinderGeometry(.008,.025,1.1,3).translate(0,.55,0);b.rotateZ(1.2);b.rotateY(i*2.4);b.translate(0,3+i*.47,0);g.push(b)}put(T.mergeGeometries(g),mTr,L,true)}
 // трава у забора и снаружи
 {const t=canvas(128,128,(g,w,h)=>{
    // У земли кочки темнее. Тонкие кончики и полегшие стебли ломают ровный край.
    const random=rng(47831);
    const mixes=[['#2d3322','#495531','#88865a'],['#282e21','#394f2b','#647047'],['#373423','#655c37','#93825b']];
    const ink=mixes.map(([root,middle,tip])=>{
      const q=g.createLinearGradient(0,h,0,h*.12);
      q.addColorStop(0,root);q.addColorStop(.53,middle);q.addColorStop(1,tip);return q
    });
    for(let i=0;i<70;i++){
      const u=(random()-.5)*.73,x=w*(.5+u),length=h*(.32+random()*.61)*(1.-Math.abs(u)*.71);
      const bend=38*u+32*(random()-.5),r=1.2+random()*1.36;
      g.fillStyle=ink[Math.floor(random()*ink.length)];
      g.beginPath();g.moveTo(x-r,h);g.quadraticCurveTo(x+bend*.2-r,h-.66*length,x+bend,h-length);
      g.quadraticCurveTo(x+bend*.2+r,h-.66*length,x+r,h);g.fill();
    }
  });
  const L=[];for(let i=0;i<3;i++)L.push({m:new T.Matrix4().makeRotationY(i*1.05),w:.60,h:.30});const geo=cards(L),pts=[];for(let i=0;i<13000;i++){let x,z;if(i<1100){const u=rr()*2-1,k=rr()*4|0,o=.25+rr()*rr()*1.5;[x,z]=k<1?[u*(FX-.2),FZ-o]:k<2?[u*(FX-.2),-FZ+o]:k<3?[FX-o,u*16.8]:[-FX+o,u*16.8]}else{const a=rr()*6.28,r=19+rr()*(i<3400?28:64);x=Math.cos(a)*r*1.7;z=Math.sin(a)*r;if(bare(x,z,.8))continue}const q=.5+rr()*.75,phi=rr();if(i>=1100||phi>.4)pts.push([x,z,i<1100?q*.71:q,phi,0])}put(geo,lam({map:t,alphaTest:.35}),pts,false,null,true)}
 // провода между столбами
 if(!PORT){const pl=[V3(-18.4,7.8,14.8),V3(18.2,7.8,-5),V3(-9,7.8,-16.2),V3(-60,9,40)],mk=(a,b,o)=>{const p=[];for(let i=0;i<=20;i++){const t=i/20,q=a.clone().lerp(b,t);q.y-=Math.sin(t*Math.PI)*1.5;q.x+=o;p.push(q)}const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),24,.014,4),M.wband);m.castShadow=true;scene.add(m)};for(const o of[-.7,0,.7]){mk(pl[0],pl[1],o);mk(pl[2],pl[1],o);mk(pl[0],pl[3],o)}}
}
/* валуны: рассыпаны по склонам, крупные закрывают от пуль */
function rocks(rr){const g=new T.IcosahedronGeometry(1,4),p=g.attributes.position,v=V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=.78+.20*Math.sin(v.x*3.1+v.y*2.3)*Math.cos(v.z*2.7+1)+.07*Math.sin(v.y*6.2+v.z*5.1)+.025*Math.sin(v.x*13+v.z*11);v.multiplyScalar(k);v.y*=.72;p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();
 const L=[];for(let i=0;i<900&&L.length<150;i++){const a=rr()*6.283,r=22+rr()*95,x=Math.cos(a)*r*1.3,z=Math.sin(a)*r;if(bare(x,z,2))continue;const s=rr()<.28?.8+rr()*1.0:.18+rr()*.42;L.push([x,z,s,rr()])}
 if(!PORT)for(const[x,z,k]of[[-14,20.2,2.1],[-31,29.6,2.6],[14,20.4,1.6],[33,20.6,2.0],[45,27.8,2.9],[-46,20.5,2.2],[-44.8,-24,2.7],[-35.8,-27,2.0],[24,-24,2.6],[37.6,-22,2.2],[-24,-25,2.3],[52,30,2.6]])L.push([x,z,k,rr(),1]);
 const m=new T.InstancedMesh(g,std({map:TX.concrete,normalMap:TX.concrete_n,color:0xb8aa94,roughness:1}),L.length),o=new T.Object3D(),c=new T.Color();m.material.normalScale.set(.7,.7);m.material.onBeforeCompile=s=>{s.uniforms.rT={value:TX.concrete};s.vertexShader='varying vec3 rP,rN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{mat3 im=mat3(instanceMatrix);rP=im*position;rN=im*normal;}');s.fragmentShader='varying vec3 rP,rN;uniform sampler2D rT;\n'+s.fragmentShader.replace('#include <map_fragment>','{vec3 w=pow(abs(normalize(rN)),vec3(4.));w/=w.x+w.y+w.z;vec3 a=texture2D(rT,rP.zy*.33).rgb*w.x+texture2D(rT,rP.xz*.33).rgb*w.y+texture2D(rT,rP.xy*.33).rgb*w.z;float b=texture2D(rT,rP.xz*.09+rP.y*.05).g,ck=smoothstep(.40,.30,texture2D(rT,vec2(rP.x*.21+rP.y*.35,rP.z*.21-rP.y*.2)).r);diffuseColor.rgb*=a*1.15;diffuseColor.rgb*=mix(1.18,.72,b)*(1.-.5*ck);float ls=smoothstep(.55,.95,normalize(rN).y)*smoothstep(.42,.6,b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.20,.09),ls*.45);}')};L.forEach((q,i)=>{const y=gY(q[0],q[1]);o.position.set(q[0],y+q[2]*.18,q[1]);o.rotation.set(q[3]*.5,q[3]*40,q[3]*.7-.3);o.scale.set(q[2]*(.9+q[3]*.5),q[2]*(q[4]?.42:.8+((q[3]*7)%1)*.5),q[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix);const k=.75+((q[3]*13)%1)*.45;m.setColorAt(i,c.setRGB(k,k*.97,k*.92));if(q[2]>.6)addCol({a:V3(q[0]-q[2]*.75,y-1,q[1]-q[2]*.75),b:V3(q[0]+q[2]*.75,y+q[2]*(q[4]?.36:.66),q[1]+q[2]*.75),m:'concrete',n:null,nb:false,glass:null,off:false,tree:1})});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
/* море: цвет по глубине, две бегущие ряби */
let seaM;function sea(){const n=120,g=new T.PlaneGeometry(2,2,n,n);g.rotateX(-Math.PI/2);const a=g.attributes.position,C=new Float32Array(a.count*3),f=t=>Math.sign(t)*(Math.abs(t)*170+Math.pow(Math.abs(t),5)*330);for(let i=0;i<a.count;i++){const x=f(a.getX(i)),z=f(a.getZ(i)),d=clamp((SEA-gY(x,z))/3,0,1),k=Math.sqrt(d);a.setXYZ(i,x,SEA,z);C[i*3]=lerp(.20,.010,k);C[i*3+1]=lerp(.62,.135,k);C[i*3+2]=lerp(.56,.20,k)}g.setAttribute('color',new T.BufferAttribute(C,3));
 const S_=256,h=new Float32Array(S_*S_);for(let k=0;k<26;k++){const u=Math.round(rand(-9,9)),v=Math.round(rand(-9,9)),q=Math.hypot(u,v)||1,ph=rand(6.28);for(let y=0;y<S_;y++)for(let x=0;x<S_;x++)h[y*S_+x]+=Math.pow(.5+.5*Math.sin((x*u+y*v)/S_*6.2832+ph),2)/q}
 const t=canvas(S_,S_,c=>{const m=c.createImageData(S_,S_);for(let y=0;y<S_;y++)for(let x=0;x<S_;x++){const i=y*S_+x,dx=h[y*S_+(x+1)%S_]-h[y*S_+(x+S_-1)%S_],dy=h[((y+1)%S_)*S_+x]-h[((y+S_-1)%S_)*S_+x];m.data[i*4]=128-dx*330;m.data[i*4+1]=128-dy*330;m.data[i*4+2]=240;m.data[i*4+3]=255}c.putImageData(m,0,0)});t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 seaM=std({vertexColors:true,roughness:.10,metalness:.02,normalMap:t,transparent:true,opacity:.93});seaM.normalScale.set(.55,.55);seaM.onBeforeCompile=s=>{s.uniforms.sT=seaM.userData.t={value:0};s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vWq;void main(){').replace('#include <project_vertex>','#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vWq;uniform float sT;void main() {').replace('#include <normal_fragment_maps>','vec2 wq=vWq.xz;vec3 n1=texture2D(normalMap,wq/9.+sT*vec2(.021,.014)).xyz*2.-1.,n2=texture2D(normalMap,wq/3.7+sT*vec2(-.03,.024)).xyz*2.-1.,n3=texture2D(normalMap,wq/47.+sT*vec2(.006,-.004)).xyz*2.-1.;vec2 nn=(n1.xy*.9+n2.xy*.5+n3.xy*.9)*mix(.30,.07,smoothstep(20.,220.,length(vViewPosition)));normal=normalize((viewMatrix*vec4(normalize(vec3(nn.x,1.,nn.y)),0.)).xyz);')};const m=new T.Mesh(g,seaM);m.receiveShadow=true;m.renderOrder=1;scene.add(m)}
/* --- частицы --- */
class Particles{constructor(n,add){this.n=n;this.i=0;this.d=[];const g=this.g=new T.BufferGeometry();this.p=new Float32Array(n*3);this.c=new Float32Array(n*4);this.s=new Float32Array(n*2);g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('col',new T.BufferAttribute(this.c,4));g.setAttribute('sz',new T.BufferAttribute(this.s,2));
 this.m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{t:{value:NZ},k:{value:900}},vertexShader:'attribute vec4 col;attribute vec2 sz;varying vec4 c;varying vec2 u;uniform float k;void main(){c=col;u=vec2(floor(sz.y),fract(sz.y));vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(sz.x*k/max(.05,-v.z),700.);if(col.a<=0.)gl_Position=vec4(9.);}',
  fragmentShader:'varying vec4 c;varying vec2 u;uniform sampler2D t;void main(){vec2 q=gl_PointCoord*2.-1.;float an=u.y*6.283,cs=cos(an),sn=sin(an);q=mat2(cs,sn,-sn,cs)*q;float a,l=1.;if(u.x>.5){float w=max(abs(q.x)*(1.+u.y)+q.y*.45,max(-q.y*1.2+q.x*.3,q.y*1.5-q.x*.5));a=1.-smoothstep(.62,.72,w);l=.72+.5*step(q.x+q.y*.4,.1);}else{float r=length(q);'+(add?'a=exp(-r*r*5.)*step(r,1.);':'vec4 n=texture2D(t,q*.17+u.y*7.);float m=n.r*.5+n.g*.33+n.b*.17;a=smoothstep(0.,.6,1.-r+(m-.52)*1.5)*smoothstep(1.,.6,r);l=.72+.55*m;')+'}gl_FragColor=vec4(c.rgb*l,min(1.,c.a)*a);if(gl_FragColor.a<.004)discard;}'}));this.m.frustumCulled=false;this.m.renderOrder=5;scene.add(this.m);for(let i=0;i<n;i++)this.d.push(null)}
 add(p,v,o){const i=this.i;this.i=(i+1)%this.n;this.d[i]={p:p.clone(),v:v.clone(),t:0,life:1,s0:.1,s1:.3,c:[1,1,1],a:1,g:0,drag:1,chip:0,floor:-9,...o}}
 update(dt){for(let i=0;i<this.n;i++){const d=this.d[i];if(!d){this.c[i*4+3]=0;continue}d.t+=dt;if(d.t>d.life){this.d[i]=null;this.c[i*4+3]=0;continue}d.v.y-=d.g*dt;d.v.multiplyScalar(Math.exp(-d.drag*dt));d.p.addScaledVector(d.v,dt);if(d.p.y<d.floor){d.p.y=d.floor;d.v.multiplyScalar(.2);d.v.y=0}const k=d.t/d.life;this.p.set([d.p.x,d.p.y,d.p.z],i*3);this.c.set([d.c[0],d.c[1],d.c[2],d.a*(1-k)*Math.min(1,d.t*40+.3)],i*4);this.s[i*2]=lerp(d.s0,d.s1,Math.sqrt(k));this.s[i*2+1]=(d.chip?1:0)+(i*.6180339%1)*.98}for(const a of['position','col','sz'])this.g.attributes[a].needsUpdate=true}}
let PN,PA;const DC={plaster:[.78,.68,.52],concrete:[.5,.47,.42],dirt:[.42,.31,.2],wood:[.55,.38,.22],metal:[.5,.5,.5],glass:[.8,.9,.95],fence:[.4,.4,.4]};
function puff(p,n,m,k=1){const c=DC[m]||DC.dirt,f=floorY(p.x,p.z,p.y)+.01,v=V3();if(m==='metal'){for(let i=0;i<9*k;i++){v.copy(n).multiplyScalar(rand(1,5)).add(V3(rand(-3,3),rand(-1,4),rand(-3,3)));PA.add(p,v,{life:rand(.12,.4),s0:.022,s1:.006,c:[1,.62,.22],a:1,g:9,drag:.8,floor:f})}}
 for(let i=0;i<6*k;i++){v.copy(n).multiplyScalar(rand(.4,2.6)).add(V3(rand(-.5,.5),rand(-.1,.7),rand(-.5,.5)));PN.add(p,v,{life:rand(.35,1.1),s0:.05,s1:rand(.3,.62),c,a:m==='metal'?.14:.42,g:-.1,drag:3.4})}
 if(m!=='metal')for(let i=0;i<8*k;i++){v.copy(n).multiplyScalar(rand(1,3.6)).add(V3(rand(-1.4,1.4),rand(0,2.6),rand(-1.4,1.4)));PN.add(p,v,{life:rand(.5,1.1),s0:rand(.012,.034),s1:.012,c:c.map(x=>x*rand(.45,.95)),a:1.6,g:10,drag:.3,chip:1,floor:f})}}
function blood(p,d,k=1){const v=V3(),f=floorY(p.x,p.z,p.y)+.01;
 // густое облако, из которого вылетает мелкая морось и капли по дуге
 for(let i=0;i<9*k;i++){v.copy(d).multiplyScalar(rand(-1,5)).add(V3(rand(-1.8,1.8),rand(-.9,1.8),rand(-1.8,1.8)));FXW.add({p:p.clone().addScaledVector(d,rand(-.1,.2)).add(V3(rand(-.09,.09),rand(-.09,.09),rand(-.09,.09))),v:v.clone(),life:rand(.28,.75),s0:rand(.10,.20),s1:rand(.34,.88),c:[rand(.26,.46),.004,.007],a:rand(.38,.75),g:1.1,drag:6,w:rand(-1.4,1.4),fi:60})}
 for(let i=0;i<46*k;i++){v.copy(d).multiplyScalar(rand(.4,8)).add(V3(rand(-1.9,1.9),rand(-.6,2.6),rand(-1.9,1.9)));PN.add(p,v,{life:rand(.35,.95),s0:rand(.006,.020),s1:.006,c:[rand(.20,.36),.0,.004],a:1.5,g:10,drag:.8,chip:1,floor:f})}}
// брызги на стене и на полу: d — направление пули, k — сила
function splat(p,d,k=1){const w=ray(p,d,3.6);if(w&&!w.c.glass&&!w.c.door){DEC.blood.add(w.p,w.n,rand(.95,1.5)*Math.sqrt(k)*(1+w.t*.10),d,rand()*5|0);if(rand()<.55){const s=V3().crossVectors(w.n,d);if(s.lengthSq()<.01)s.set(0,1,0);s.normalize();const q=w.p.clone().addScaledVector(s,rand(-.5,.5)).addScaledVector(V3(0,1,0),rand(-.35,.45)),z=ray(q.clone().addScaledVector(w.n,.25),w.n.clone().negate(),.6);if(z&&z.c===w.c)DEC.blood.add(z.p,z.n,rand(.45,.9),V3(rand(-1,1),rand(-.2,1.4),rand(-1,1)),5+(rand()*2|0))}}
 const g=ray(p.clone().addScaledVector(d,rand(.3,1.3)),V3(0,-1,0),3);if(g&&(!w||w.t>.5))DEC.blood.add(g.p,g.n,rand(.8,1.3)*Math.sqrt(k),d,rand()*5|0)}
/* --- следы пуль и кровь: инстансы --- */
class Decals{constructor(n,tex,o={}){this.n=n;this.i=0;const m=std({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,roughness:.9,envMapIntensity:.55,...o});this.m=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,n);this.m.frustumCulled=false;this.m.receiveShadow=true;this.m.renderOrder=1;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)this.m.setMatrixAt(i,z);scene.add(this.m);this.o=new T.Object3D()}
 add(p,n,s){const o=this.o;o.position.copy(p).addScaledVector(n,.004+Math.random()*.003);o.up.set(0,Math.abs(n.y)>.9?0:1,Math.abs(n.y)>.9?1:0);o.lookAt(V3().addVectors(o.position,n));o.rotateZ(rand(6.28));o.scale.setScalar(s);o.updateMatrix();this.m.setMatrixAt(this.i,o.matrix);this.i=(this.i+1)%this.n;this.m.instanceMatrix.needsUpdate=true}}
const DEC={};
function buildDecals(){const hole=(ring,core,cr)=>canvas(128,128,(g,w)=>{let r=g.createRadialGradient(64,64,4,64,64,54);r.addColorStop(0,ring);r.addColorStop(.45,ring);r.addColorStop(1,ring.replace(/[\d.]+\)$/,'0)'));g.fillStyle=r;g.beginPath();for(let i=0;i<=26;i++){const a=i/26*6.283,q=rand(26,54);g.lineTo(64+Math.cos(a)*q,64+Math.sin(a)*q)}g.fill();g.strokeStyle=cr;g.lineWidth=1.6;for(let i=0;i<7;i++){const a=rand(6.28);g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(a)*30,64+Math.sin(a)*30);g.lineTo(64+Math.cos(a+.3)*rand(36,58),64+Math.sin(a+.3)*rand(36,58));g.stroke()}r=g.createRadialGradient(64,64,0,64,64,15);r.addColorStop(0,core);r.addColorStop(.75,core);r.addColorStop(1,'rgba(20,16,12,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
 DEC.plaster=new Decals(140,hole('rgba(176,162,142,.95)','rgba(34,28,22,1)','rgba(90,76,60,.7)'));DEC.metal=new Decals(90,hole('rgba(196,196,192,.8)','rgba(6,6,7,1)','rgba(60,50,44,.5)'));DEC.wood=new Decals(90,hole('rgba(206,160,104,.9)','rgba(26,16,8,1)','rgba(70,44,22,.8)'));DEC.dirt=new Decals(90,hole('rgba(74,54,36,.7)','rgba(30,20,12,.9)','rgba(60,42,28,.5)'));
 DEC.blood=new Blood(160)}
/* Кровь умножает цвет поверхности: на стене любого цвета и в любом свете она остаётся тёмно-красной и не розовеет.
   Атлас 4×2: 0-4 веер от попадания, 5-6 дуга из капель, 7 лужа */
class Blood{constructor(n){this.n=n;this.i=0;this.gr=[];const S=768,at=canvas(S*4,S*2,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,S*4,S*2);
  const col=(t=rand())=>`rgb(${lerp(58,122,t)|0},${lerp(2,10,t)|0},${lerp(4,12,t)|0})`;
  // капля: круглая у центра, вытянутая с хвостиком на излёте
  const drop=(x,y,r,a,st)=>{g.fillStyle=col();g.beginPath();if(r<1.1){g.arc(x,y,r,0,6.3);g.fill();return}const n=7+r|0;for(let i=0;i<=n;i++){const t=i/n*6.283,q=r*(1+Math.sin(t*3+x)*.13+Math.sin(t*5+y)*.09),u=Math.cos(t)*q*(Math.cos(t)>0?st:1),v=Math.sin(t)*q*(Math.cos(t)>0?Math.max(.25,1-Math.cos(t)*.45*Math.min(1,st-1)):1);g.lineTo(x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a))}g.closePath();g.fill()};
  for(let k=0;k<7;k++){const ox=(k%4)*S,oy=(k/4|0)*S,c=S/2,R=S*.47;g.save();g.beginPath();g.rect(ox+3,oy+3,S-6,S-6);g.clip();g.translate(ox+c,oy+c);
   if(k<5){const cx=-R*.30,arms=Array.from({length:rand(9,15)|0},()=>[rand(-1,1)*rand(.35,1.5),rand(.45,1.12)]);
    // плотное ядро из слипшихся капель
    for(let i=0;i<340;i++){const a=rand(6.283),r=Math.pow(rand(),1.35)*R*.23;drop(cx+Math.cos(a)*r*1.25,Math.sin(a)*r,lerp(9.5,1.5,r/(R*.23))*rand(.35,1.05),a,rand(1,1.7))}
    // веер: струи капель, чем дальше, тем мельче и длиннее
    for(const[a,l]of arms){const n=rand(26,74)|0;for(let i=0;i<n;i++){const t=Math.pow(rand(),.85),r=(.10+t*1.22*l)*R,b=a+rand(-.085,.085)*(1+t);drop(cx+Math.cos(b)*r,Math.sin(b)*r*.86,lerp(6.2,1.0,t)*rand(.25,1),b,1+t*rand(.4,3.4))}}
    // морось во все стороны
    for(let i=0;i<1500;i++){const a=rand(6.283),f=.55+.45*Math.cos(a),r=R*(.08+Math.pow(rand(),1.55)*(.42+.92*f));drop(cx+Math.cos(a)*r,Math.sin(a)*r*.9,rand(.45,1)*rand(.6,3.4),a,rand(1,1.8))}
    // потёки вниз от ядра рисует отдельная наклейка на стене, здесь только тяжёлые капли
    for(let i=0;i<12;i++){const a=rand(-.9,.9),r=R*rand(.2,.7);drop(cx+Math.cos(a)*r,Math.sin(a)*r,rand(5,10),a,rand(1.2,2.2))}}
   else{let a=rand(-.25,.25),x=-R*.92,y=rand(-.2,.2)*R;for(let i=0;i<54;i++){const t=i/54;a+=rand(-.09,.09)+.012;x+=Math.cos(a)*R*.034;y+=Math.sin(a)*R*.034;const w=Math.sin(Math.PI*Math.min(1,t*1.25+.08));for(let j=0;j<3+w*6;j++)drop(x+rand(-1,1)*(5+16*w),y+rand(-1,1)*(5+16*w),rand(.6,1.4)+w*rand(0,6.4),a,rand(1,2.6))}}
   g.restore()}
  // лужа: ровная заливка с неровным краем и парой ручейков
  {const x=S*3.5,y=S*1.5,R=S*.36;for(const[q,cc]of[[1.05,'rgb(158,40,34)'],[1,'rgb(122,14,14)'],[.84,'rgb(104,8,10)']]){g.fillStyle=cc;g.beginPath();for(let i=0;i<=120;i++){const a=i/120*6.283,r=R*q*(1+.10*Math.sin(a*3+1)+.07*Math.sin(a*5+2)+.045*Math.sin(a*9)+.02*Math.sin(a*17));g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}for(let i=0;i<70;i++){const a=rand(6.283);drop(x+Math.cos(a)*R*rand(1.05,1.28),y+Math.sin(a)*R*rand(1.05,1.28),rand(.8,5),a,rand(1,1.5))}}});
  at.anisotropy=8;const geo=new T.InstancedBufferGeometry(),pl=new T.PlaneGeometry(1,1);geo.index=pl.index;geo.setAttribute('position',pl.attributes.position);geo.setAttribute('uv',pl.attributes.uv);this.iu=new T.InstancedBufferAttribute(new Float32Array(n*2),2);geo.setAttribute('iU',this.iu);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,uniforms:{t:{value:at}},vertexShader:'attribute vec2 iU;varying vec2 v;varying float z;void main(){v=(clamp(uv,.006,.994)+vec2(iU.x,1.-iU.y))/vec2(4.,2.);vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D t;varying vec2 v;varying float z;void main(){vec3 c=texture2D(t,v).rgb;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(45.,90.,z)),1.);}'});
  this.m=new T.InstancedMesh(geo,m,n);this.m.frustumCulled=false;this.m.renderOrder=1;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)this.m.setMatrixAt(i,z);scene.add(this.m);this.o=new T.Object3D()}
 // веер разворачивается по ходу пули, поэтому по пятну видно, откуда стреляли
 add(p,n,s,dir,k=0){const o=this.o,y=_bdY.copy(n),x=_bdX.set(0,0,0);if(dir)x.copy(dir).addScaledVector(n,-dir.dot(n));if(x.lengthSq()<.02)x.set(rand(-1,1),rand(-1,1),rand(-1,1)).addScaledVector(n,-x.dot(n));x.normalize();if(dir){const a=rand(-.35,.35);x.applyAxisAngle(n,a)}const v=_bdZ.crossVectors(y,x);o.matrix.makeBasis(x,v,y);o.position.copy(p).addScaledVector(n,.003+Math.random()*.004);o.quaternion.setFromRotationMatrix(o.matrix);o.scale.set(s,s*(rand()<.5?-1:1),s);if(o.scale.y<0){o.scale.y=s}o.updateMatrix();const i=this.i;this.m.setMatrixAt(i,o.matrix);this.iu.setXY(i,k%4,k/4|0);this.iu.needsUpdate=true;this.i=(i+1)%this.n;this.m.instanceMatrix.needsUpdate=true;return i}
 pool(p,s){const i=this.add(p,V3(0,1,0),.05,null,7);this.gr.push({i,t:0,s,p:this.o.position.clone(),q:this.o.quaternion.clone()});if(this.gr.length>14)this.gr.shift()}
 update(dt){for(let j=this.gr.length-1;j>=0;j--){const g=this.gr[j],o=this.o;g.t+=dt;const k=1-Math.exp(-g.t*.75);o.position.copy(g.p);o.quaternion.copy(g.q);o.scale.setScalar(Math.max(.02,g.s*k));o.updateMatrix();this.m.setMatrixAt(g.i,o.matrix);this.m.instanceMatrix.needsUpdate=true;if(g.t>6)this.gr.splice(j,1)}}
 clear(){const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<this.n;i++)this.m.setMatrixAt(i,z);this.m.instanceMatrix.needsUpdate=true;this.gr.length=0}}
const _bdX=V3(),_bdY=V3(),_bdZ=V3();
/* стекло забрала: выпуклые куски неправильной формы по краям экрана. R,G — наклон куска, B — расстояние до скола, A — очередь исчезновения */
function visorTex(){const w=1280,h=720,A=w/h,S=[],a=new Uint8Array(w*h*4);const hit=[[.06,.86],[.97,.70],[.80,.04]];
 for(let i=0;i<46;i++){let x,y;if(i<24){const c=hit[i%3],r=Math.pow(rand(),1.5)*.34,t=rand(6.28);x=c[0]*A+Math.cos(t)*r;y=c[1]+Math.sin(t)*r}else{x=rand(-.05,1.05)*A;y=rand(-.05,1.05)}const e=Math.hypot((x/A-.5)*1.02,(y-.5)*1.08);const t=rand(6.28),k=rand(.35,1);S.push([x,y,.5+Math.cos(t)*k*.5,.5+Math.sin(t)*k*.5,e<.40?1:clamp(1.02-e*1.1+rand(-.28,.28),.04,.86)])}
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i/w*A,y=j/h;let d=9,D=9,b=0,c=0;for(let q=0;q<S.length;q++){const s=S[q],u=(x-s[0])**2+(y-s[1])**2;if(u<d){D=d;c=b;d=u;b=q}else if(u<D){D=u;c=q}}const s=S[b],z=S[c],ed=(D-d)/(2*Math.hypot(s[0]-z[0],s[1]-z[1])+1e-6),o=((h-1-j)*w+i)*4;a[o]=s[2]*255;a[o+1]=s[3]*255;a[o+2]=Math.min(255,ed*255/.05);a[o+3]=s[4]*255}
 const t=new T.DataTexture(a,w,h);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
/* капли крови на линзе: мягкие, не в фокусе, гуще снизу и по краям */
function lensTex(){return canvas(1024,576,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';const B=(x,y,r,k)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${k})`);q.addColorStop(.55,`rgba(255,255,255,${k*.72})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 for(let c=0;c<9;c++){const cx=rand(w),cy=h*(1-Math.pow(rand(),1.8)*.75);if(Math.hypot(cx/w-.5,cy/h-.42)<.22)continue;for(let i=0;i<34;i++){const a=rand(6.28),r=Math.pow(rand(),.8)*rand(40,120);B(cx+Math.cos(a)*r*1.3,cy+Math.sin(a)*r,rand()<.2?rand(13,26):rand(3,12),rand(.25,.75))}}for(let i=0;i<70;i++)B(rand(w),h*(1-Math.pow(rand(),2.)),rand(2,9),rand(.2,.6))})}
/* --- постобработка: смаз от поворота, свечение, цветокор --- */
let comp,pBlur,pGrade,pBloom;
// Свой порядок проходов: сглаживание 4x есть только там, где рисуется геометрия (мир и руки с оружием),
// обработка кадра идёт по обычным текстурам. Картинка та же, а кадр заметно легче.
function buildPost(){const ms=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4,resolveDepthBuffer:false}),A=ms(),B=ms(),C=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});let pr_=1;
 A.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
 A.resolveDepthBuffer=true;
 const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
 const out=new T.OutputPass();{const a='gl_FragColor = texture2D( tDiffuse, vUv );';if(!out.material.fragmentShader.includes(a))console.warn('вывод: свечение не подключилось');out.material.fragmentShader=out.material.fragmentShader.replace('uniform sampler2D tDiffuse;','uniform sampler2D tDiffuse;uniform sampler2D tB;').replace(a,a+'gl_FragColor.rgb+=texture2D(tB,vUv).rgb;');out.uniforms.tB={value:null};out.material.needsUpdate=true}
 comp={A,B,C,out,setPixelRatio(p){pr_=p},setSize(w,h){const x=Math.round(w*pr_),y=Math.round(h*pr_);for(const t of[A,B,C])t.setSize(x,y);pBloom.setSize(x,y);pBlur.uniforms.pixel.value.set(1/x,1/y)},
  render(){const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(A);R.clear();if(R.shadowMap.autoUpdate){R.shadowMap.autoUpdate=false;this.sf=1}R.shadowMap.needsUpdate=!((this.sf=(this.sf||0)+1)%2);R.render(scene,cam);R.shadowMap.needsUpdate=true;
   // На этом этапе Three уже настроил depth texture под актуальный размер A.
   const depth=A.depthTexture,fx=pBlur.uniforms;
   const depthOK=depth?.isDepthTexture&&A.depthBuffer&&(!A.samples||A.resolveDepthBuffer)&&
     depth.image.width===A.width&&depth.image.height===A.height;
   fx.tDiffuse.value=A.texture;fx.zMap.value=depthOK?depth:black;
   fx.contact.value=depthOK?GRAPHICS.cfg.contact:0;
   fx.softFar.value=depthOK&&!scopeOn&&GRAPHICS.cfg.softFar?1-sm(P.ads*2):0;
   pBlur.uniforms.frustum.value.set(cam.near,cam.far,cam.projectionMatrix.elements[5]);R.setRenderTarget(B);R.clear();R.render(vs,vcam);
   if(GRAPHICS.cfg.bloom){const p=pBloom,q=p.fsQuad,go=(m,t)=>{q.material=m;R.setRenderTarget(t);q.render(R)};p.highPassUniforms.tDiffuse.value=B.texture;p.highPassUniforms.luminosityThreshold.value=p.threshold;go(p.materialHighPassFilter,p.renderTargetBright);let a=p.renderTargetBright;
   for(let i=0;i<p.nMips;i++){const m=p.separableBlurMaterials[i],u=m.uniforms;u.colorTexture.value=a.texture;u.direction.value=T.UnrealBloomPass.BlurDirectionX;go(m,p.renderTargetsHorizontal[i]);u.colorTexture.value=p.renderTargetsHorizontal[i].texture;u.direction.value=T.UnrealBloomPass.BlurDirectionY;go(m,p.renderTargetsVertical[i]);a=p.renderTargetsVertical[i]}
   const c=p.compositeMaterial.uniforms;c.bloomStrength.value=p.strength;c.bloomRadius.value=p.radius;c.bloomTintColors.value=p.bloomTintColors;go(p.compositeMaterial,p.renderTargetsHorizontal[0]);
   out.uniforms.tB.value=p.renderTargetsHorizontal[0].texture}else out.uniforms.tB.value=black;out.renderToScreen=false;out.render(R,C,B);pGrade.renderToScreen=true;pGrade.render(R,null,C);R.setRenderTarget(null);R.autoClear=ac}};
 const vsH='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 pBlur=new T.ShaderPass({uniforms:{contact:{value:1},softFar:{value:0},zMap:{value:null},pixel:{value:new T.Vector2()},frustum:{value:new T.Vector3()},tDiffuse:{value:null},v:{value:new T.Vector2()},rad:{value:0},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 v;uniform float rad,t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 // Парные выборки глубины компенсируют наклон ровной поверхности.
 // Ближние касания ящиков, обуви и углов стены затеняем до отрисовки рук.
 uniform sampler2D zMap;
 uniform vec2 pixel;
 uniform vec3 frustum;
 uniform float contact,softFar;
 float distAt(vec2 uv){
   float z=texture2D(zMap,uv).x;
   return frustum.x*frustum.y/(frustum.y-z*(frustum.y-frustum.x));
 }
 float occlusion(float z){
   if(contact<.5||z>48.||z<.08)return 1.;
   float meters=2.*z*pixel.y/frustum.z;
   float radius=clamp(.145/meters,2.,24.),sum=0.;
   for(int j=0;j<6;j++){
     float t0=float(j)*1.618,dx=clamp(radius*(.25+.14*float(j)),1.45,26.);
     vec2 off=vec2(cos(t0),sin(t0))*pixel*dx;
     vec2 delta=z-vec2(distAt(u-off),distAt(u+off));
     float limit=dx*meters;
     vec2 grad=delta*inversesqrt(delta*delta+limit*limit);
     float pair=max(0.,grad.x+grad.y-.10);
     sum+=pair*(1.-smoothstep(.17,.6,max(abs(delta.x),abs(delta.y))));
   }
   return 1.-min(.38,sum*.095)*(1.-smoothstep(20.,48.,z));
 }
 // Небольшой фильтр на одном уровне глубины. Берём центры текселей,
 // чтобы линейная интерполяция не захватывала цвет соседнего силуэта.
 vec3 distant(vec3 center,float z,float motion){
   float k=softFar*smoothstep(18.,69.,z)*(1.-smoothstep(.6,3.8,motion));
   if(k<.002||z>=frustum.y*.98)return center;
   vec3 sum=vec3(0.);float weight=0.;
   for(int i=0;i<8;i++){
     float a=float(i)*.78539816;
     vec2 ofs=sign(round(vec2(cos(a),sin(a))));
     vec2 tap=u+ofs*pixel;
     float diff=abs(distAt(tap)-z);
     float w=(1.-smoothstep(.012*z,.057*z,diff))*(1.5-.5*dot(ofs,ofs));
     sum+=min(texture2D(tDiffuse,tap).rgb,vec3(60.))*w;
     weight+=w;
   }
   return mix(center,(center*2.+sum)/(weight+2.),.78*k);
 }
 void main(){
   float z=(contact>.5||softFar>.0)?distAt(u):0.;
   float occ=occlusion(z);
   vec3 world;float motion=0.;
   if(rad<.0008&&dot(v,v)<4e-7){
     world=min(texture2D(tDiffuse,u).rgb,vec3(60.));
   }else{
     vec2 c=u-.5;float l=length(c*vec2(1.,.72)),e=smoothstep(.10,.62,l);
     vec2 d=v+c*rad*(e*2.6);float j=h(u+t)-.5;
     motion=length(d/pixel);
     world=vec3(0.);
     for(int i=0;i<13;i++){
       float k=(float(i)+j)/12.-.5;
       vec2 s=clamp(u+d*k,.001,.999);
       world+=min(texture2D(tDiffuse,s).rgb,vec3(9.));
     }
     world/=13.;
   }
   gl_FragColor=vec4(distant(world,z,motion)*occ,1.);
 }`});{pBlur.material.depthTest=pBlur.material.depthWrite=false;const m=new T.Mesh(new T.PlaneGeometry(2,2),pBlur.material);m.frustumCulled=false;m.renderOrder=-1e6;vs.add(m)}
 pBloom=new T.UnrealBloomPass(new T.Vector2(4,4),.092,.50,1.48);{ // испорченный пиксель (NaN/Inf) не должен растекаться по свечению чёрным квадратом
  const m=pBloom.materialHighPassFilter,a='vec4 texel = texture2D( tDiffuse, vUv );';if(!m.fragmentShader.includes(a))console.warn('bloom: защита от NaN не встала');m.fragmentShader=m.fragmentShader.replace(a,a+'if(any(equal(floatBitsToUint(texel)&uvec4(0x7f800000u),uvec4(0x7f800000u))))texel=vec4(0.);');m.needsUpdate=true}
 pGrade=new T.ShaderPass({uniforms:{sharp:{value:.25},tDiffuse:{value:null},px:{value:new T.Vector2()},t:{value:0},hurt:{value:0},low:{value:0},gas:{value:new T.Vector2()},white:{value:0},arm:{value:0},bl:{value:0},vT:{value:visorTex()},lT:{value:lensTex()},vf:{value:new T.Vector2(1,1)},sp:{value:new T.Vector3()},asp:{value:1.78}},vertexShader:vsH,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 px;uniform float t,hurt,low,white,arm,asp,bl,sharp;uniform vec2 gas;uniform vec3 sp;uniform sampler2D vT,lT;uniform vec2 vf;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec2 h2(vec2 p){return vec2(h(p),h(p+7.7));}
 void main(){vec2 c=u-.5;float r2=dot(c,c);vec2 ca=c*r2*(.0013+hurt*.018);vec4 vg=vec4(.5,.5,1.,1.);float vis=0.,bev=0.;vec2 rf=vec2(0.);if(arm>0.){vg=texture2D(vT,vec2(vf.x>0.?u.x:1.-u.x,vf.y>0.?u.y:1.-u.y));vis=smoothstep(vg.a,vg.a+.05,arm)*step(vg.a,.95);bev=1.-smoothstep(.03,.62,vg.b);rf=(vg.rg-.5)*vf*vis*(.030+.050*bev*bev);}
 float ex=min(u.x,1.-u.x)*asp,ey=min(u.y,1.-u.y),eg=min(ex,ey)-.10*smoothstep(.45,.0,max(ex,ey));if(gas.x>0.)rf+=vec2(sin(u.y*23.+t*4.1)+sin(u.y*41.-t*5.3),cos(u.x*19.-t*3.7)+cos(u.x*37.+t*4.9))*.0011*gas.x*(1.+gas.y);
 vec2 u0=clamp(u+rf,.001,.999);vec3 o=vec3(texture2D(tDiffuse,clamp(u0+ca+rf*.10,.001,.999)).r,texture2D(tDiffuse,u0).g,texture2D(tDiffuse,clamp(u0-ca-rf*.16,.001,.999)).b);
 vec3 b=(texture2D(tDiffuse,u+vec2(px.x,0)).rgb+texture2D(tDiffuse,u-vec2(px.x,0)).rgb+texture2D(tDiffuse,u+vec2(0,px.y)).rgb+texture2D(tDiffuse,u-vec2(0,px.y)).rgb)*.25;o+=clamp((o-b)*sharp,vec3(-.043),vec3(.043));
 float l=dot(o,vec3(.2126,.7152,.0722));o=mix(vec3(l),o,1.125-low*.84);o=mix(o,o*o*(3.-2.*o),.38);o=o*1.037+.002;
 o*=mix(vec3(.99,.992,1.02),vec3(1.032,1.,.991),smoothstep(.12,.73,l));o*=1.-r2*(.31+low*.84);
 o+=vec3(.027,.032,.036)*(1.-smoothstep(.01,.35,l));
 float ns=texture2D(lT,u*vec2(1.,.8)+.13).r*.05;
 if(gas.x>0.){float ge=smoothstep(.30,-.02,eg-ns);o=mix(o,vec3(.16,.50,.92)*(.12+1.05*l),gas.x*(.26+.10*gas.y));o=mix(o,vec3(.10,.48,.95)*(.30+.75*l),ge*gas.x*(.34+.42*gas.y));float cr=smoothstep(.09,.0,eg-ns*1.6);o+=vec3(.35,.80,1.)*cr*gas.x*(.18+.42*gas.y);}
 float bt=pow(.5+.5*sin(t*7.39),3.),re=smoothstep(.17+.20*hurt+.08*low,-.05,eg-ns),rw=clamp(hurt*1.15+low*(.42+.26*bt),0.,.93);o=mix(o,vec3(.52,.012,.02)*(.28+.85*l),re*rw);
 if(vis>0.){float ln=1.-smoothstep(.0,.085,vg.b),lt=.5+.5*dot(normalize(vg.rg-.5+1e-4)*vf,vec2(-.55,.83));vec3 gl=mix(o,vec3(.80,.93,.95)*(.55+.45*l),.05+.13*lt*lt);gl*=1.-bev*.16*(1.-lt);gl=mix(gl,vec3(.50,.80,.84)*(.35+.75*l)+.05,ln*(.30+.55*lt));gl+=vec3(.9,1.,1.)*pow(ln,3.)*pow(lt,5.)*.42;o=mix(o,gl,vis*smoothstep(0.,.25,arm));}
 if(bl>0.){float d=texture2D(lT,vec2(vf.x>0.?u.x:1.-u.x,u.y)).r;d=smoothstep(1.02-bl,1.35-bl*.75,d+.22)*min(1.,bl*1.6);o=mix(o,o*vec3(.62,.05,.05)+vec3(.085,.0,.002),clamp(d*.92,0.,.92));}
 if(sp.z>0.){vec2 q=(u-sp.xy)*vec2(asp,1.);float r=length(q),a=atan(q.y,q.x);float st=pow(abs(cos(a*3.+.35)),26.)*.8+pow(abs(cos(a*7.+1.1)),60.)*.5+pow(abs(sin(a*2.+.2)),90.)*.45;vec3 fl=vec3(1.,.93,.80)*(exp(-r*7.)*.62+.016/(r*r+.02)*.30+st*exp(-r*3.4)*.34);vec2 g=.5-(sp.xy-.5);for(int i=0;i<4;i++){float k=.35+.42*float(i);vec2 c2=mix(vec2(.5),g,k);float d=length((u-c2)*vec2(asp,1.));float R2=.022+.022*float(i);fl+=(i==1?vec3(.10,.30,.22):i==2?vec3(.28,.14,.07):vec3(.10,.18,.34))*smoothstep(R2,R2*.82,d)*.20;}o=1.-(1.-clamp(o,0.,1.))*(1.-clamp(fl*sp.z,0.,1.));}
 o+=(h(u+fract(t))-.5)*.010;o=mix(o,vec3(1.),white);gl_FragColor=vec4(o,1.);}`});resize();addEventListener('resize',resize)}
let QS=1;function resize(){const w=innerWidth,h=innerHeight,pr=GRAPHICS.ratio();R.setPixelRatio(pr);R.setSize(w,h);GRAPHICS.displaySize();cam.aspect=vcam.aspect=w/h;cam.updateProjectionMatrix();vcam.updateProjectionMatrix();if(comp){comp.setPixelRatio(pr);comp.setSize(w,h);pGrade.uniforms.px.value.set(1/(w*pr),1/(h*pr))}if(PN)for(const p of[PN,PA])p.m.material.uniforms.k.value=h*pr*.77}

/* тень следует за игроком и привязана к сетке текселей, чтобы не дрожала */
const _sx=V3(),_sy=V3();{_sx.crossVectors(V3(0,1,0),SUN).normalize();_sy.crossVectors(SUN,_sx).normalize()}
function updSun(q){const p=q||P.p,tx=72/3072,a=Math.round(p.dot(_sx)/tx)*tx,b=Math.round(clamp(p.y,0,9)*_sy.y/tx+(p.x*_sy.x+p.z*_sy.z)/tx)*tx;const c=p.x*_sx.x+p.z*_sx.z,A=Math.round(c/tx)*tx;sun.target.position.copy(_sx).multiplyScalar(A).addScaledVector(_sy,b);sun.position.copy(sun.target.position).addScaledVector(SUN,72);sun.target.updateMatrixWorld()}
/* блик солнца гаснет, когда оно за крышей или деревом */
let flK=0;const _sv3=V3();function updFlare(dt){const u=pGrade.uniforms;_sv3.copy(SUN).multiplyScalar(300).add(cam.position).project(cam);const on=_sv3.z<1&&Math.abs(_sv3.x)<1.25&&Math.abs(_sv3.y)<1.25&&V3(0,0,-1).applyQuaternion(cam.quaternion).dot(SUN)>0;flK=damp(flK,on&&!ray(cam.position,SUN,60,{see:true})?1:0,9,dt);u.sp.value.set(_sv3.x*.5+.5,_sv3.y*.5+.5,on?flK*.76:0);u.asp.value=cam.aspect}

// Единая марка на транспортной таре и упаковках обеих карт.
const freightMark='lmpressme';
/* Четыре цвета печати для разных партий контейнеров. */
function logos(){
 const carriers=[[freightMark,'#eeeada','LMP'],[freightMark,'#f4efe6','LMP'],[freightMark,'#eef4f1','LMP'],[freightMark,'#2a1a0a','LMP']];
 const t=canvas(1024,1024,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  carriers.forEach(([name,ink,code],i)=>{
   const y=i*256;
   c.fillStyle=ink;c.textBaseline='middle';
   c.font=i===0?'900 157px Arial,sans-serif':'900 italic 150px "Arial Black",Arial,sans-serif';
   c.fillText(name,30,y+92,960);
   c.fillRect(30,y+196,960,7);
   c.font='700 30px "Share Tech Mono",Menlo,monospace';
   c.fillText(code+'U '+(482113+i*70419)+' 7    MAX 30480 KG    45G1',34,y+228);
   c.save();
   c.globalCompositeOperation='destination-out';
   c.fillRect(30,y+120,960,3);
   c.globalAlpha=.55;
   for(let q=0;q<900;q++)c.fillRect(Math.random()*w,y+Math.random()*256,1+Math.random()*9,1+Math.random()*2.5);
   c.restore();
  });
 }),P=[],U=[],Q=[],I=[];
 WORLD.logos.forEach(([x,y,z,ax,s,b],i)=>{const w=1.75,h=.44,n=[ax==='x'?0:s,0,ax==='x'?s:0],r=[ax==='x'?s:0,0,ax==='x'?0:-s],v0=1-(b+1)/4,v1=1-b/4;for(const[a,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x+r[0]*a*w,y+q*h,z+r[2]*a*w);Q.push(...n);U.push(a>0?1:0,q>0?v1:v0)}const k=i*4;I.push(k,k+1,k+2,k,k+2,k+3)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);t.anisotropy=8;const m=new T.Mesh(g,std({map:t,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));m.receiveShadow=true;scene.add(m)}
