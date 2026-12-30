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
 bulk(pos,u8('si'),sw);
 const at={position:new T.BufferAttribute(pos,3),normal:new T.BufferAttribute(nor,3),uv:new T.BufferAttribute(new Float32Array(u8('uv').buffer),2),skinIndex:new T.BufferAttribute(u8('si'),4),skinWeight:new T.BufferAttribute(sw,4,true)};
 // ботинки чуть темнее формы, как пыльная кожа
 {const c=new Float32Array(pos.length);for(let i=0;i<c.length;i+=3){const k=lerp(.72,1,sm((pos[i+1]-.215)/.05));c[i]=c[i+1]=c[i+2]=k}at.color=new T.BufferAttribute(c,3)}
 const mk=ix=>{const g=new T.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(new T.BufferAttribute(ix,1));return g};buildPatches(pos,idx.slice(0,main),at.skinIndex.array,sw);SGEO=mk(idx.slice(0,main));SLEG=mk(idx.slice(main));
 const J={};for(const k in SOL.rest)J[k]=V3(...SOL.rest[k]);const l=(a,b)=>J[a].distanceTo(J[b]);Object.assign(SLEN,{a1:l('shR','elR'),a2:l('elR','haR'),l1:l('hipR','knR'),l2:l('knR','ftR')});
 const B=boneSet();const hands={};for(const h of['L','R'])hands[h]={q:qFD(V3().subVectors(J['ha'+h],J['el'+h]).toArray(),SOL.rest['hd'+h])};setBones(B,J,{hands,feet:{L:{f:V3(0,0,-1),u:V3(0,1,0)},R:{f:V3(0,0,-1),u:V3(0,1,0)}}});
 SINV=SOL.bones.map(n=>{B[n].updateMatrix();return B[n].matrix.clone().invert()});SREST={hL:B.faL.quaternion.clone().invert().multiply(B.haL.quaternion),hR:B.faR.quaternion.clone().invert().multiply(B.haR.quaternion)};SOL.J=J;for(const k of['pos','nor','uv','si','sw','idx'])SOL[k]=null}
/* --- форма: мультикам или SWAT; нашивки ложатся на поверхность модели и гнутся вместе с ней --- */
const PATCH={},SKINS=[];
function patchTex(){return canvas(512,512,(c,w,h)=>{c.fillStyle='#222';c.fillRect(0,0,w,h);
  // флаг: 13 полос, 50 звёзд, крыж слева
  const x=0,y=0,W=380,H=200,s=H/13;for(let i=0;i<13;i++){c.fillStyle=i%2?'#d9d4c8':'#a32a34';c.fillRect(x,y+i*s,W,s+.6)}c.fillStyle='#2b3560';c.fillRect(x,y,W*.4,s*7);c.fillStyle='#e6e2d8';for(let r=0;r<9;r++)for(let k=0;k<(r%2?5:6);k++){const a=x+W*.4*((k*2+1+(r%2))/12),b=y+s*7*((r+1)/10);c.beginPath();for(let q=0;q<10;q++){const A=-Math.PI/2+q*Math.PI/5,R_=q%2?2.6:6.4;c.lineTo(a+Math.cos(A)*R_,b+Math.sin(A)*R_)}c.fill()}c.strokeStyle='#6d6248';c.lineWidth=7;c.strokeRect(3,3,W-6,H-6);
  // шеврон на грудь для мультикама
  c.fillStyle='#a08c66';c.fillRect(0,210,380,70);c.strokeStyle='#5c4a34';c.lineWidth=5;c.strokeRect(4,214,372,62);c.fillStyle='#2a231b';c.textAlign='center';c.textBaseline='middle';c.font='800 46px Arial';c.fillText('U.S. ARMY',190,247);
  // SWAT
  c.fillStyle='#0f1114';c.fillRect(0,290,512,200);c.strokeStyle='#2c3036';c.lineWidth=6;c.strokeRect(5,295,502,190);c.fillStyle='#e9ebec';c.font='900 168px "Arial Black",Arial';c.save();c.translate(256,398);c.scale(.98,1);c.fillText('SWAT',0,0,470);c.restore()})}
const PUV={flag:[2,2,378,198],tape:[2,212,378,278],swat:[2,292,510,488]};
// сетка нашивки: из точки c лучами вдоль -n ищем поверхность; u, v — оси рисунка вправо и вверх
function buildPatches(pos,idx,si,sw){M.patch=std({map:patchTex(),roughness:.92});const A=V3(),B=V3(),C=V3(),ray=new T.Ray(),hit=V3();
 const lay=(c,n,up,w,h,uv,flat)=>{n.normalize();const u=V3().crossVectors(up,n).normalize(),v=V3().crossVectors(n,u),nx=10,ny=6,P_=[],o=V3(),tr=[];const R2=(Math.max(w,h)*.5+.09)**2;for(let i=0;i<idx.length;i+=3){A.fromArray(pos,idx[i]*3);if(A.distanceToSquared(c)<R2+.02)tr.push(i)}
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){o.copy(c).addScaledVector(u,(i/nx-.5)*w).addScaledVector(v,(j/ny-.5)*h).addScaledVector(n,.16);ray.set(o.clone(),n.clone().negate());let bd=9,bi=-1;for(const t of tr){A.fromArray(pos,idx[t]*3);B.fromArray(pos,idx[t+1]*3);C.fromArray(pos,idx[t+2]*3);if(ray.intersectTriangle(A,B,C,false,hit)){const d=hit.distanceTo(o);if(d<bd){bd=d;bi=idx[t]}}}P_.push({d:bd,bi,o:o.clone()})}
  const ok=P_.filter(p=>p.bi>=0);if(!ok.length)return null;const mn=Math.min(...ok.map(p=>p.d)),D=P_.map(p=>p.bi<0?mn+.02:p.d);
  // выравниваем: жёсткая панель лежит на самых выступающих точках, мягкая повторяет складки
  let S=D.slice();if(flat)S=S.map(()=>mn);else for(let k=0;k<3;k++)S=S.map((d,q)=>{const i=q%(nx+1),j=q/(nx+1)|0;let a=0,m=0;for(const[x,y]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const X=i+x,Y=j+y;if(X<0||Y<0||X>nx||Y>ny)continue;a+=S[Y*(nx+1)+X];m++}return Math.min(D[q],a/m)});
  const near=ok[0].bi;return{V:P_.map((p,q)=>({p:p.o.clone().addScaledVector(n,-S[q]+(flat?.007:.0035)),b:p.bi<0?near:p.bi})),nx,ny,uv}};
 const J=SOL.rest,arm=s=>{const a=V3(...J['sh'+s]),b=V3(...J['el'+s]),d=b.clone().sub(a).normalize(),n=V3(s==='R'?1:-1,0,0).addScaledVector(d,-d.x*(s==='R'?1:-1)).normalize();return[a.clone().lerp(b,.34),n,d.negate()]};
 const mk=L=>{const p=[],uv=[],ix=[],I=[],Wt=[];for(const q of L)if(q){const b0=p.length/3,[a,b,c,d]=q.uv;q.V.forEach((v,k)=>{const i=k%(q.nx+1)/q.nx,j=(k/(q.nx+1)|0)/q.ny;p.push(v.p.x,v.p.y,v.p.z);const fx=q.fl?1-i:i;uv.push(lerp(a,c,fx)/512,1-lerp(d,b,j)/512);for(let e=0;e<4;e++){I.push(si[v.b*4+e]);Wt.push(sw[v.b*4+e])}});for(let j=0;j<q.ny;j++)for(let i=0;i<q.nx;i++){const k=b0+j*(q.nx+1)+i;ix.push(k,k+1,k+q.nx+2,k,k+q.nx+2,k+q.nx+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(I),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(Wt),4,true));g.setIndex(ix);g.computeVertexNormals();return g};
 const flags=['L','R'].map(s=>{const[c,n,up]=arm(s),q=lay(c,n,up,.088,.050,PUV.flag);if(q)q.fl=s==='R';return q}); // звёзды всегда смотрят вперёд
 const F=V3(0,0,-1),K_=V3(0,0,1),U=V3(0,1,0);
 PATCH.mc=mk([...flags,lay(V3(0,1.385,-.13),F.clone(),U,.120,.024,PUV.tape)]);
 PATCH.swat=mk([...flags,lay(V3(0,1.375,-.13),F.clone(),U,.200,.078,PUV.swat,1),lay(V3(0,1.36,.20),K_.clone(),U,.230,.090,PUV.swat,1)])}
const kitMap=()=>SET.kit==='swat'&&TX.t_sol_swat||TX.t_sol;
function kitOn(m){m.material.map=kitMap();const q=m.userData.patch;if(q)q.geometry=PATCH[SET.kit]||PATCH.mc}
function kitTint(e){const sw=SET.kit==='swat'&&!e.team;if(e.team)e.sm.material.map=TX.t_sol;else e.sm.material.map=kitMap();const h=[0,.012,-.008,.006,.016,-.012,.003][e.i%7],l=sw?[.86,1,.92,.80,.96][e.i%5]:[.60,.74,.66,.56,.70][e.i%5];
 if(e.team)e.sm.material.color.setHSL(e.team===1?.60:.01,e.team===1?.62:.70,e.team===1?.48:.44);else if(sw)e.sm.material.color.setRGB(l,l*.95,l*.70);else e.sm.material.color.setHSL(.10+h,.10,l)}
function setKit(){for(const s of SKINS)kitOn(s.m);if(typeof EN!=='undefined')for(const e of EN)kitTint(e);if(!M.arm_sleeve)return;const sw=SET.kit==='swat';if(sw&&!TX.swatc){const t=TX.swatc=new T.DataTexture(new Uint8Array([33,37,44,255]),1,1);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true}M.arm_sleeve.map=sw?TX.swatc:TX.camo;M.arm_glove.color.setRGB(...(sw?[.62,.62,.66]:[1.16,1.19,1.11]))}
function mkSoldierMesh(leg){if(!SGEO)buildSoldierGeo();const B=boneSet(),mat=M.sol.clone();mat.vertexColors=true;const m=new T.SkinnedMesh(leg?SLEG:SGEO,mat);const list=SOL.bones.map(n=>B[n]);for(const b of list)m.add(b);m.bind(new T.Skeleton(list,SINV.map(x=>x.clone())),new T.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;let pm=null;if(!leg){pm=M.patch.clone();const q=new T.SkinnedMesh(PATCH[SET.kit]||PATCH.mc,pm);q.bind(m.skeleton,m.bindMatrix);q.frustumCulled=false;q.receiveShadow=true;m.add(q);m.userData.patch=q}SKINS.push({m,leg});kitOn(m);return{mesh:m,B,mat,pm}}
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
