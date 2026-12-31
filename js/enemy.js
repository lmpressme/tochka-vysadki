/* ===== БОЙЦЫ: навигация, анимация, поведение ботов, рэгдолл ===== */
/* --- навигация: сетка 0,5 м на всю карту и поиск пути A* --- */
const CELL=.5,GX=NWX*4,GZ=NWZ*4,NC=GX*GZ,cx_=x=>clamp((x+NWX)/CELL|0,0,GX-1),cz_=z=>clamp((z+NWZ)/CELL|0,0,GZ-1),cellAt=(x,z)=>cz_(z)*GX+cx_(x),cX=k=>-NWX+(k%GX+.5)*CELL,cZ=k=>-NWZ+((k/GX|0)+.5)*CELL,BLK=new Uint8Array(NC),ROOFED=new Uint8Array(NC),WC=new Uint8Array(NC);
function buildNav(){const r=.24,U=V3(0,1,0),o=V3();for(const c of COL){if(c.door)continue;const g=gY((c.a.x+c.b.x)/2,(c.a.z+c.b.z)/2);if(!(c.b.y-g>.5&&c.a.y-g<1.7))continue;const i0=Math.max(0,Math.ceil((c.a.x-r+NWX)/CELL-.5)),i1=Math.min(GX-1,Math.floor((c.b.x+r+NWX)/CELL-.5)),j0=Math.max(0,Math.ceil((c.a.z-r+NWZ)/CELL-.5)),j1=Math.min(GZ-1,Math.floor((c.b.z+r+NWZ)/CELL-.5));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)BLK[j*GX+i]=1}
 for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const k=j*GX+i,x=cX(k),z=cZ(k),y=gY(x,z);if(i<2||j<2||i>=GX-2||j>=GZ-2||PORT&&y<-.7)BLK[k]=1;o.set(x,y+1.75,z);ROOFED[k]=ray(o,U,30)?1:0}
 for(let j=1;j<GZ-1;j++)for(let i=1;i<GX-1;i++){const k=j*GX+i;WC[k]=BLK[k-1]+BLK[k+1]+BLK[k-GX]+BLK[k+GX]}
 // отрезанные карманы (внутри ящиков, за стенами) помечаются занятыми
 const f=new Uint8Array(NC),Q=[freeNear(FLG(0).x,FLG(0).z)];f[Q[0]]=1;while(Q.length){const k=Q.pop();for(const n of[k-1,k+1,k-GX,k+GX])if(!BLK[n]&&!f[n]){f[n]=1;Q.push(n)}}for(let k=0;k<NC;k++)if(!f[k])BLK[k]=1}
const FLG=i=>({x:WORLD.flags[i][0],z:WORLD.flags[i][1]});
function freeNear(x,z,R=12){const i=cx_(x),j=cz_(z);if(!BLK[j*GX+i])return j*GX+i;let bd=1e9,b=-1;for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const a=i+u,c=j+v;if(a<0||c<0||a>=GX||c>=GZ||BLK[c*GX+a])continue;const d=u*u+v*v;if(d<bd){bd=d;b=c*GX+a}}return b}
const aG=new Float32Array(NC),aP=new Int32Array(NC),aV=new Uint32Array(NC),aC=new Uint32Array(NC),hK=new Float32Array(1<<17),hV=new Int32Array(1<<17);let aN=0,hn=0;
function hPush(k,v){let i=hn++;while(i>0){const p=(i-1)>>1;if(hK[p]<=k)break;hK[i]=hK[p];hV[i]=hV[p];i=p}hK[i]=k;hV[i]=v}
function hPop(){const r=hV[0],k=hK[--hn],v=hV[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hK[c+1]<hK[c])c++;if(hK[c]>=k)break;hK[i]=hK[c];hV[i]=hV[c];i=c}hK[i]=k;hV[i]=v;return r}
const walkable=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.2);for(let i=1;i<n;i++){const t=i/n;if(BLK[cellAt(ax+(bx-ax)*t,az+(bz-az)*t)])return false}return true};
function findPath(ax,az,bx,bz){const s=freeNear(ax,az),t=freeNear(bx,bz);if(s<0||t<0)return null;const ti=t%GX,tj=t/GX|0,H=k=>{const a=Math.abs(k%GX-ti),b=Math.abs((k/GX|0)-tj);return(a+b-.586*Math.min(a,b))*1.25};aN++;hn=0;aG[s]=0;aV[s]=aN;aP[s]=-1;hPush(H(s),s);let best=s,bh=H(s),it=0;
 while(hn>0&&it++<26000){const k=hPop();if(aC[k]===aN)continue;aC[k]=aN;if(k===t){best=t;break}const h=H(k);if(h<bh){bh=h;best=k}for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){if(!u&&!v)continue;const n=k+u+v*GX;if(BLK[n]||aC[n]===aN||u&&v&&(BLK[k+u]||BLK[k+v*GX]))continue;const g=aG[k]+(u&&v?1.414:1)*(1+.35*WC[n]);if(aV[n]!==aN||g<aG[n]){aV[n]=aN;aG[n]=g;aP[n]=k;if(hn<131000)hPush(g+H(n),n)}}}
 const L=[];for(let k=best;k>=0;k=aP[k])L.push(k);L.reverse();const O=[];let x=ax,z=az,i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+48);while(j>i+1&&!walkable(x,z,cX(L[j]),cZ(L[j])))j-=j-i>12?6:1;i=j;x=cX(L[i]);z=cZ(L[i]);O.push([x,z])}return O}
const freeAt=(x,z)=>!BLK[cellAt(x,z)],roofAt=(x,z)=>!!ROOFED[cellAt(x,z)];
function randFree(cx,cz,r0,r1,open=1){for(let i=0;i<120;i++){const a=rand(6.283),r=Math.sqrt(rand(r0*r0,r1*r1)),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(Math.abs(x)>NWX-3||Math.abs(z)>NWZ-3)continue;if(freeAt(x,z)&&!(open&&roofAt(x,z)))return V3(x,gY(x,z),z)}const k=freeNear(clamp(cx,-NWX+4,NWX-4),clamp(cz,-NWZ+4,NWZ-4),60);return k<0?V3(cx,0,cz):V3(cX(k),gY(cX(k),cZ(k)),cZ(k))}
/* --- тело --- */
const EN=[];
function mkWorldGun(id){
 if(id!=='pistol')return (primaryModels[id]||primaryModels.karst).world.clone();
 // Те же детали VANTA, что в руках игрока. Статика собрана один раз,
 // затвор остаётся отдельным, чтобы у каждого стрелка был свой откат.
 if(!mkWorldGun.vanta){
  const model=new T.Group(),base=[],gun=groundPistol(),slide=gun.children[1];
  const add=(g,m)=>{
   const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;model.add(o);return o
  };
  for(const part of gun.children)if(part!==slide){
   part.updateMatrix();
   base.push(part.geometry.clone().applyMatrix4(part.matrix))
  }
  add(T.mergeGeometries(base),gun.children[0].material);
  const top=add(slide.geometry,slide.material);
  const sights=slide.children.filter(o=>!o.geometry.index&&o.material===slide.children[0].material);
  if(sights.length)top.add(new T.Mesh(T.mergeGeometries(sights.map(s=>s.geometry)),sights[0].material));
  // Вдали силуэт занимает несколько пикселей. Одна сетка вместо детальной модели.
  const simple=add(T.mergeGeometries([
   new T.BoxGeometry(.033,.036,.190).translate(0,.007,.010),
   new T.BoxGeometry(.033,.107,.051).rotateX(-.23).translate(0,-.054,.077),
   new T.BoxGeometry(.023,.032,.050).translate(0,-.023,.023)
  ]),std({color:0x26272a,roughness:.62,metalness:.47}));
  simple.visible=false;mkWorldGun.vanta=model
 }
 return mkWorldGun.vanta.clone()
}
// Один держатель для позы и хвата. Меши делят геометрию, яркость отражений зависит от места бойца.
function setEnemyGun(e,id){
 if(id!=='pistol'&&!primaryIds.includes(id))id='karst';
 if(e.primary===id)return;
 let pair=e.gunCache[id];
 if(!pair){
  pair=e.gunCache[id]={g:mkWorldGun(id),mats:[]};
  pair.g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();pair.mats.push(o.material)}})
 }
 e.primary=id;e.gun.clear();e.gun.add(pair.g);
 e.mats.length=e.bodyMatCount;e.mats.push(...pair.mats)
}
function mkEnemy(){const e={on:false,j:{},vj:{},g:new T.Group(),mats:[],i:EN.length};for(const n of JN){e.j[n]=V3();e.vj[n]=V3()}
 const s=mkSoldierMesh(false);e.sm=s.mesh;e.B=s.B;e.mat=s.mat;e.mats.push(s.mat);e.g.add(s.mesh);if(s.pm)e.mats.push(s.pm);kitTint(e);
 e.gun=new T.Group();e.gunCache={};e.bodyMatCount=e.mats.length;e.g.add(e.gun);e.chute=G.mkChute();e.g.add(e.chute);scene.add(e.g);e.g.visible=false;EN.push(e);return e}
const _gq=new T.Quaternion(),_rx=new T.Quaternion();
function pose(e,dt){if(e.car){sitPose(e);return}
 if(e.primary==='pistol'){
  const [body,slide,simple]=e.gun.children[0].children;
  simple.visible=e.d>16;body.visible=slide.visible=!simple.visible;
  slide.position.z=.030*sm(((e.kick||0)-.36)/.43)
 }
 if(e.net && e.slideK>0 && e.st==='hunt'){poseSlide(e,dt);return}
 if(e.net && e.proneK>.001 && e.st!=='chute' && e.st!=='down'){poseProne(e,dt);return}
 const f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),r=V3(Math.cos(e.yaw),0,-Math.sin(e.yaw)),U=V3(0,1,0),J=e.j,p=e.p,at=(x,y,z)=>p.clone().addScaledVector(r,x).addScaledVector(U,y).addScaledVector(f,z),S=SLEN,sp=e.spd,cr=e.crouch;e.pO={hands:{},feet:{},look:e.look};
 if(e.st==='down'){const w=Math.sin(e.ph*1.2),k=sm(e.stT/.55),y=(a,b)=>lerp(a,b,k);J.pelvis.copy(at(w*.03,y(.95,.24),y(0,-.18)));J.chest.copy(at(w*.02,y(1.4,.34),y(.05,.28)));J.head.copy(at(w*.03,y(1.65,.47),y(.09,.50)));J.shL.copy(at(-.215,y(1.36,.31),.26+w*.03));J.shR.copy(at(.215,y(1.36,.31),.26-w*.03));J.haL.copy(at(-.26,y(1,.06),.50+w*.12));J.haR.copy(at(.26,y(1,.06),.50-w*.12));J.elL=ik(J.shL,J.haL,S.a1,S.a2,r.clone().negate().addScaledVector(U,.5));J.elR=ik(J.shR,J.haR,S.a1,S.a2,r.clone().addScaledVector(U,.5));J.hipL.copy(J.pelvis).addScaledVector(r,-.105);J.hipR.copy(J.pelvis).addScaledVector(r,.105);J.ftL.copy(at(-.18,.13,y(-.1,-.98)+w*.07));J.ftR.copy(at(.16,.13,y(-.1,-.93)-w*.07));J.knL=ik(J.hipL,J.ftL,S.l1,S.l2,r.clone().negate().addScaledVector(U,-.5));J.knR=ik(J.hipR,J.ftR,S.l1,S.l2,r.clone().addScaledVector(U,-.5));
  for(const[h,s]of[['L',-1],['R',1]]){e.pO.hands[h]={q:qFD(f.clone().addScaledVector(r,-s*.25).toArray(),[0,1,0])};e.pO.feet[h]={f:V3(0,-1,0).addScaledVector(f,-.45),u:f.clone().addScaledVector(U,-.3)}}return}
 const ch=e.st==='chute',run=clamp((sp-2)/2.4,0,1),mvK=clamp(sp/1.2,0,1),md=e.mv||f;
 // бёдра разворачиваются по ходу движения, корпус держит цель
 let a=Math.atan2(md.dot(r),md.dot(f)),back=1;if(Math.abs(a)>1.75){a-=Math.sign(a)*Math.PI;back=-1}e.hy=damp(e.hy||0,ch?0:clamp(a,-1.15,1.15)*.72*mvK+(1-mvK)*.38*e.aimK,8,dt);const hf=f.clone().multiplyScalar(Math.cos(e.hy)).addScaledVector(r,Math.sin(e.hy)),hr=V3().crossVectors(hf,U);
 // походка бойца: колени согнуты, корпус подан вперёд, таз и плечи скручиваются навстречу друг другу, вес переходит с ноги на ногу, голова и ствол держатся ровно
 const A=sm(e.aimK),Tc=gaitT(sp),Lst=Math.min(.74-.16*cr,sp*Tc*.60),duty=clamp(Lst/Math.max(.2,sp*Tc),.27,.60),u0=((e.ph%1)+1)%1,w0=u0*2*Math.PI,wk=mvK*(1-.35*cr),flat=1-Math.min(1,Math.abs(a)/1.2)*.55;
 const bob=Math.cos(2*(w0-duty*Math.PI))*lerp(.013,-.034,run)*wk,sh_=-Math.sin(w0)*lerp(.034,.020,run)*wk,tilt=Math.sin(w0)*lerp(.017,.022,run)*wk,pw=-Math.cos(w0)*lerp(.15,.24,run)*wk*flat,tw=Math.cos(w0-.38)*lerp(.17,.30,run)*wk*lerp(1,.30,A);
 e.brT=(e.brT??rand(6))+dt*lerp(1.5,2.6,mvK);const br=Math.sin(e.brT)*.005,idl=Math.sin(e.brT*.31+e.i)*.016*(1-mvK);
 if(e.net){const h=p.y-floorY(p.x,p.z,p.y+.25);e.airK=damp(e.airK||0,h>.4?1:0,10,dt)}else e.airK=0;const aK=e.airK;
 const lean=(.040+.052*mvK+run*.125+.040*A)*(back<0?.62:1)+cr*.13-(e.flinch||0)*.16,th=Math.asin(clamp(lean/.472,-.6,.75)),hy=lerp(.955-.036*mvK-.030*run-.030*A,.60,cr)+bob-(e.land||0)*.32,pz=-cr*.06-lean*.22;
 const side=clamp(md.dot(r),-1,1)*.030*mvK,cs=Math.cos(th),sn=Math.sin(th),ty=hy;J.pelvis.copy(at(sh_+idl,hy,pz));
 const cw=lerp(-.14,-.32,A)+tw,cx=Math.cos(cw),sx=Math.sin(cw),cX_=sh_*.55+idl*.6+side,cY=ty+.472*cs+br,cZ_=pz+.472*sn,CH=(x,y,z)=>at(cX_+x*cx-z*sx*.35,cY+y*cs-z*sn*.5,cZ_+x*sx+z*cx+y*sn);
 J.chest.copy(at(cX_,cY,cZ_));const hb=bob*.60;J.head.copy(at(cX_+.02*A+side*.4-sh_*.35,cY+.222*Math.cos(th*.8)-.016*A-hb-.010*run,cZ_+.090+.150*sn+.030*A));
 for(const[s,h,q]of[[-1,'L',0],[1,'R',.5]]){const ti=s*-tilt;J['sh'+h].copy(CH(s*.217,-.034+.012*A*(s>0?1:.3)+.010*run-ti*.75,.004+.020*A+.012*mvK));J['hip'+h].copy(at(sh_+idl,ty-.022+ti,pz)).addScaledVector(hr,s*.107*Math.cos(pw)).addScaledVector(hf,s*.107*Math.sin(pw));
  if(ch){const w=Math.sin(G.t*2.2+q*5)*.03;J['ft'+h].copy(at(s*.13,ty-.80+w*.3,-.10+w-s*.05));J['kn'+h]=ik(J['hip'+h],J['ft'+h],S.l1,S.l2,f.clone().addScaledVector(r,s*.15));e.pO.feet[h]={f:f.clone().addScaledVector(U,-.75),u:U.clone().addScaledVector(f,.75)};continue}
  const u=(u0+q)%1;let x,y,an;const fr=lerp(.50,.40,run);if(u<duty){const t=u/duty;x=Lst*(fr-t);an=t<.16?lerp(.30-.14*run,0,t/.16):t>.52?-sm((t-.52)/.48)*(.72+.18*run):0;y=Math.max(0,-an)*.135}else{const t=(u-duty)/(1-duty),k=sm(t);x=Lst*lerp(fr-1,fr,k)-Math.sin(Math.PI*t)*.05*run;y=Math.sin(Math.PI*Math.pow(t,.72))*(.075+.185*run)+(1-t)*(1-t)*.115;an=lerp(-.90-run*.45,.30-.14*run,sm(t*1.12))}
  const st=(1-mvK);const ft=at(sh_*.15,.091,-.045-cr*.02).addScaledVector(hr,s*(.112+.02*cr-.040*run+.030*st)).addScaledVector(hf,(cr*.24+(.07+.13*A)*st)*(s<0?1:-1)).addScaledVector(mvK>.05?md:hf,x*mvK);ft.y+=y*mvK+(cr>.5&&s>0?.05*cr:0);if(aK>.01)ft.lerp(at(s*.12,ty-(s<0?.56:.70),s<0?.10:-.24),aK);
  J['ft'+h].copy(ft);J['kn'+h]=ik(J['hip'+h],J['ft'+h],S.l1,S.l2,hf.clone().addScaledVector(hr,s*(.20-.08*run)));
  an*=mvK*back*(1-aK);if(cr>.3&&s>0)an-=cr*.8;an-=aK*.5;const ff=hf.clone().addScaledVector(hr,s*.15).normalize();e.pO.feet[h]={f:ff.clone().multiplyScalar(Math.cos(an)).addScaledVector(U,Math.sin(an)),u:U.clone().multiplyScalar(Math.cos(an)).addScaledVector(ff,-Math.sin(an))}}
 if(ch){for(const[s,h]of[[-1,'L'],[1,'R']]){J['ha'+h].copy(at(s*.26,ty+.90,.10));J['el'+h]=ik(J['sh'+h],J['ha'+h],S.a1,S.a2,r.clone().multiplyScalar(s).addScaledVector(U,-.4));e.pO.hands[h]={q:qFD([0,1,0],r.clone().multiplyScalar(s).addScaledVector(f,-.4).toArray())}}gunAt(e,at(.06,ty+.28,.19),V3(0,-.75,0).addScaledVector(r,-.55),f);return}
 // без цели боец осматривает сектора: сначала голова, за ней ствол
 if(!e.look){e.scT=(e.scT||0)-dt;if(e.scT<=0){e.scT=rand(.7,1.9);e.scA=Math.random()<.3?0:rand(-.75,.75)*(1-.45*run)}e.scY=damp(e.scY||0,e.scA||0,5,dt);const q=e.scY;e.pO.look=f.clone().multiplyScalar(Math.cos(q)).addScaledVector(r,Math.sin(q)).addScaledVector(U,-.05)}else e.scY=damp(e.scY||0,0,8,dt);
 // оружие: в прицеливании висит у щеки и не качается, внизу ходит вместе с плечами
 const k=e.kick||0,ay=(e.aimP||0),hd=J.head,ga=hd.clone().addScaledVector(r,.052).addScaledVector(U,-.100+Math.sin(ay)*.36).addScaledVector(f,.250+.36*(Math.cos(ay)-1)-k*.035),st2=Math.sin(2*w0-.6)*wk,gl=CH(.035,-.205-.012*run+st2*.008,.262+.012*st2);
 const da=f.clone().multiplyScalar(Math.cos(ay)).addScaledVector(U,Math.sin(ay)+k*.03),g0=tw*.9+(e.scY||0)*.22,gf=f.clone().multiplyScalar(Math.cos(g0)).addScaledVector(r,Math.sin(g0)),gr=r.clone().multiplyScalar(Math.cos(g0)).addScaledVector(f,-Math.sin(g0)),dl=gf.multiplyScalar(.74).addScaledVector(U,-.46+st2*.045+.10*run).addScaledVector(gr,-.56);
 if(e.primary==='pistol'){
  // Обе кисти сходятся на рукоятке. При выстреле поворачиваем пистолет
  // вместе с руками, а на бегу прижимаем локти и опускаем ствол.
  const aim=J.chest.clone().addScaledVector(r,.023).addScaledVector(U,.123).addScaledVector(da,.497-k*.028);
  const low=CH(.033,-.122+st2*.014,.433+.018*st2);
  const down=f.clone().addScaledVector(r,-.16-.14*run).addScaledVector(U,-.48-.29*run+.065*st2).normalize();
  gunAt(e,low.lerp(aim,A),down.lerp(da,A).addScaledVector(U,k*.165),U.clone().addScaledVector(r,.18*(1-A)));
 }else gunAt(e,gl.lerp(ga,A),dl.lerp(da,A).normalize(),U.clone().addScaledVector(r,.25*(1-A)-.06*A));
 for(const[h,s]of[['L',-1],['R',1]]){const g=(e.primary==='pistol'?GP.pistol:GP.smg)[h];J['ha'+h].copy(g.p).applyQuaternion(e.gun.quaternion).add(e.gun.position);J['el'+h]=ik(J['sh'+h],J['ha'+h],S.a1,S.a2,r.clone().multiplyScalar(s*(s>0?lerp(.65,.42,A):.35)).addScaledVector(U,-1).addScaledVector(f,-.1));e.pO.hands[h]={q:e.gun.quaternion.clone().multiply(g.q)}}}
const gaitT=sp=>clamp(1.02-sp*.115,.52,.98);
function gunAt(e,p,d,u){_z.copy(d).normalize().negate();_y.copy(u).addScaledVector(_z,-u.dot(_z)).normalize();_x.crossVectors(_y,_z);e.gun.quaternion.setFromRotationMatrix(_mA.makeBasis(_x,_y,_z));e.gun.position.copy(p)}
function skin(e){if(e.contact||e.slideK>0)slideContact(e);const live=e.st!=='dead';setBones(e.B,e.j,live&&e.pO?e.pO:{});e.gun.visible=e.gunOn;e.chute.visible=e.st==='chute';if(e.st==='chute'&&e.fall)e.chute.visible=false;if(e.st==='chute'){e.chute.position.copy(e.p);e.chute.position.y+=1.5;e.chute.rotation.y=e.yaw;e.chute.rotation.z=Math.sin(G.t*1.3+e.i)*.05}}
const CAPS=[['pelvis','chest',.19,'body'],['shL','elL',.07,'arm'],['shR','elR',.07,'arm'],['elL','haL',.06,'arm'],['elR','haR',.06,'arm'],['hipL','knL',.10,'leg'],['hipR','knR',.10,'leg'],['knL','ftL',.08,'leg'],['knR','ftR',.08,'leg'],['shL','shR',.13,'body']];
function hitEnemy(e,o,d,max){{const x=e.j.pelvis.x-o.x,y=e.j.pelvis.y-o.y,z=e.j.pelvis.z-o.z,t=x*d.x+y*d.y+z*d.z;if(x*x+y*y+z*z-t*t>2.6)return null}let b=null;const w=V3();const c=w.subVectors(e.j.head,o);c.y+=.03;const t=c.dot(d);if(t>0&&t<max&&c.addScaledVector(d,-t).length()<.155)b={t:t-.1,part:'head',e};for(const[a,q,r,part]of CAPS){const A=e.j[a],u=V3().subVectors(e.j[q],A),v=V3().subVectors(A,o),B=d.dot(u),C=u.dot(u),D=d.dot(v),E_=u.dot(v),den=C-B*B;let s=den<1e-6?0:clamp((B*D-E_)/den,0,1),tt=B*s+D;if(tt<0||tt>max)continue;const x=v.addScaledVector(u,s).addScaledVector(d,-tt).length();if(x<r&&(!b||tt-r<b.t-.02))b={t:tt-r*.8,part,e}}if(b)b.p=o.clone().addScaledVector(d,b.t);return b}
/* --- стороны и цели --- */
const foe=(a,b)=>a!==b&&!(a.team&&a.team===b.team),inPlay=a=>a===P?P.mode!=='dead'&&P.mode!=='spec'&&P.landT>1.2&&!(P.prot>0):a.on&&a.st==='hunt'&&!(a.prot>0),headOf=a=>a===P?eyeP():a.j.head,nameOf=a=>a===P?ME():a?a.name:'ZONE';
const HOUSES=WORLD.houses,inHouse=(x,z)=>HOUSES.some(h=>x>h[0]&&x<h[2]&&z>h[1]&&z<h[3]);
/* --- тело под бойца: свободное, самое старое мёртвое или новое --- */
function body(b){let e=EN.find(x=>!x.on);const dead=EN.filter(x=>x.on&&x.st==='dead');if(!e&&dead.length>=8)e=dead.sort((a,c)=>c.stT-a.stT)[0];if(!e)e=mkEnemy();
 Object.assign(e,{on:true,st:'hunt',bot:b,id:b.id,name:b.name,lvl:b.lvl||rand(3,90)|0,team:b.team||0,net:b.net||null,kit:null,operator:null,mask:false,helmet:true,eyewear:'mirror',sliding:false,slideK:0,slidePhase:0,slideStart:null,slideDir:null,p:V3(),yaw:rand(6.28),spd:0,ph:rand(1),crouch:0,prone:false,proneK:0,crT:0,hp:100,ar:pick([50,100,100,150]),see:0,react:rand(.32,.62),aimK:0,burst:0,cd:0,pause:.5,strafe:1,stT:0,strT:0,gunOn:true,lost:9,mv:null,look:null,kick:0,flinch:0,land:0,hy:0,vy:-7,step:0,sleep:0,pool:0,spotted:0,tgt:null,vis:false,losT:0,meshTarget:null,meshSince:0,lp:null,seen:0,alert:0,path:null,pi:0,pT:0,goal:null,goalT:0,heard:null,kb:null,stun:0,flag:0,prot:0,car:null,seat:0,fall:0,buf:null,fr:0,ac:0,tA:1,lgT:0});
 const scavenger=MD===MODES.br&&!e.net;
 Object.assign(e,{forage:null,rounds:GUNS.pistol.mag,reserve:START_RESERVE,sidearm:0,reloadLeft:0});
 e.botLook=scavenger;
 if(scavenger){
  e.ar=100;
  Object.assign(e,botAppearance(G.seed,e.id))
 }
 setEnemyGun(e,scavenger?'pistol':primaryIds[Math.abs((e.id||0)|0)%primaryIds.length]);
 kitTint(e);b.e=e;e.g.visible=true;return e}
function dropIn(b,p){const e=body(b);e.p.copy(p);e.p.y+=40+rand(16);e.st='chute';play('chute',{v:.8,pos:p.clone().setY(p.y+16),max:200,far:1});return e}
function standAt(b,p,yaw){const e=body(b);e.p.copy(p);e.p.y=floorY(p.x,p.z,p.y+.5);e.yaw=yaw;e.prot=1.5;return e}
function alertAll(p,r,by=P){for(const e of EN)if(e.on&&!e.net&&e.st==='hunt'&&e!==by&&foe(e,by)&&e.p.distanceTo(p)<r){e.alert=6;if(!e.vis)e.heard={x:p.x+rand(-3,3),z:p.z+rand(-3,3),t:G.t}}}
/* --- дальние и невидимые бойцы считаются реже --- */
let navB=1;const FRU=new T.Frustum(),FRM=new T.Matrix4(),_sph=new T.Sphere(V3(),1.3);
function show(e,dt){const d=e.d=cam.position.distanceTo(e.p);_sph.center.copy(e.p).y+=e.st==='chute'?3:.95;_sph.radius=e.st==='chute'?6:e.st==='dead'?2.4:1.3;const v=d<28||FRU.intersectsSphere(_sph);e.g.visible=v&&d<340;e.sm.castShadow=d<48;const n=d<32?1:d<64?2:v?3:6;e.ac+=dt;if(e.fr++%n)return;pose(e,e.ac);skin(e);e.ac=0}
function updAll(dt){navB=1;FRM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);FRU.setFromProjectionMatrix(FRM);for(const e of EN){if(!e.on)continue;updEnemy(e,dt);e.ping=(e.ping||0)-dt}}
/* Для зрения используем те же пролёты, что и build/world.py. Забор
   проницаем для пуль, поэтому общий ray() его пропускает. Тент с обшивкой,
   бетонная опора и перекладины скрывают цель независимо от расстояния. */
const sightFence = WORLD.link.map(([axis,c,a,b,lo,hi])=>{
 const along=axis==='x',side=Math.sign(c);
 const point=(u,y,r)=>along?V3(u,y,c+r):V3(c+r,y,u);
 // У тента неровный край 2.12 ± .09 м. В секциях с лазом он отсутствует.
 const solid=lo<1,base=solid?-.05:lo-.03,top=solid?2.21:lo+.03;
 return {
  axis:along?'z':'x',c,
  bottom:point(a-.05,base,solid&&side<0?-.20:-.05),
  top:point(b+.05,top,solid&&side>0?.20:.05),
  netA:point(a,lo,-.015),netB:point(b,hi,.015),
  railA:point(a,hi-.03,-.03),railB:point(b,hi+.03,.03)
 };
});
const sightRay=V3();
function fenceDelay(o,t){
 // Направление без нормализации: отрезок всегда параметризован от 0 до 1.
 const d=sightRay.subVectors(t,o);
 let mesh=false;
 for(const f of sightFence){
  const u=o[f.axis]-f.c,v=t[f.axis]-f.c;
  if((u>.2&&v>.2)||(u<-.2&&v<-.2))continue;
  if(rayBox(o,d,f.bottom,f.top,1)||rayBox(o,d,f.railA,f.railB,1))return Infinity;
  if(rayBox(o,d,f.netA,f.netB,1)){
   if(mesh)return Infinity;
   mesh=true;
  }
 }
 if(!mesh)return 0;
 const dist=d.length();
 return dist>11?Infinity:dist<=3?0:.55+(dist-3)*.14;
}
function botAimPoint(a,t){
 t.copy(headOf(a));
 if(a===P&&P.prone){
  // Камера опускается плавно, но прицел не должен зависнуть выше тела.
  t.y=P.p.y+clamp(t.y-P.p.y-.07,.08,P.h*.76);
 }else t.y-=a.net&&a.proneK>.5?.07:.12;
 return t;
}
function seek(e,eye){
 const c=[];
 for(let i=-1;i<EN.length;i++){
  const a=i<0?P:EN[i];
  if(!foe(e,a)||!inPlay(a)||MD.truce&&MD.truce(e,a))continue;
  const d=Math.hypot(a.p.x-e.p.x,a.p.z-e.p.z);
  if(d<(a===P||a.net?(e.primary==='pistol'?30:82):MD.loot?24:60))c.push([d*(a===e.tgt?.6:1)*(a.flag?.5:1),a,d]);
 }
 c.sort((a,b)=>a[0]-b[0]);
 const f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),t=V3(),q=V3();
 let waiting=null;
 for(let i=0;i<Math.min(4,c.length);i++){
  const [,a,d]=c[i];botAimPoint(a,t);q.subVectors(t,eye);
  if(!(d<13||e.alert>0&&d<45||a===e.tgt&&e.seen>0||f.dot(q)/d>.25))continue;
  const delay=fenceDelay(eye,t);
  if(delay===Infinity||!los(eye,t))continue;
  // Через открытую сетку нужна непрерывная видимость, шум её не заменяет.
  if(delay>0){
   if(f.dot(q)<d*.42)continue;
   if(e.meshTarget!==a||G.t-e.meshSince<delay){waiting=waiting||a;continue}
  }else e.meshTarget=null;
  return a;
 }
 if(waiting!==e.meshTarget){e.meshTarget=waiting;e.meshSince=G.t}
 return null;
}
function loseContact(e){
 // Для поиска остаётся только последняя видимая точка, а не живая цель.
 e.vis=false;e.tgt=null;e.see=0;e.burst=0;e.seen=0;e.meshTarget=null;
}
function steer(e,x,z,dt,reach=.42){e.pT-=dt;if((!e.path||e.pT<=0||Math.hypot(e.gx-x,e.gz-z)>2.5)&&navB>0){navB--;e.path=findPath(e.p.x,e.p.z,x,z);e.pi=0;e.gx=x;e.gz=z;e.pT=rand(2.6,4.4)}const L=e.path;if(!L)return null;while(e.pi<L.length&&Math.hypot(L[e.pi][0]-e.p.x,L[e.pi][1]-e.p.z)<reach)e.pi++;if(e.pi>=L.length)return null;return V3(L[e.pi][0]-e.p.x,0,L[e.pi][1]-e.p.z).normalize()}
function updEnemy(e,dt){if(FIN.locked(e))return;e.stT+=dt;const p=e.p;e.kick=damp(e.kick||0,0,14,dt);e.flinch=damp(e.flinch||0,0,8,dt);e.prot-=dt;
 e.lgT-=dt;if(e.lgT<=0){e.lgT=e.d<50?.35:1.2;e.tA=e.st==='chute'?1:sky(e.j.head)}e.amb=damp(e.amb??1,e.tA,4,dt);for(const m of e.mats)m.envMapIntensity=lerp(.18,.92,e.amb);e.land=damp(e.land||0,0,6,dt);
 if(e.st==='dead'){ragdoll(e,dt);skin(e);e.d=cam.position.distanceTo(p);e.g.visible=e.d<120;if(e.stT>22){e.on=false;e.g.visible=false}return}
 if(e.net||NET.on&&!NET.host){NET.puppet(e,dt);show(e,dt);return}
 if(e.kb){const k=e.kb,nx=p.x+k.x*dt,nz=p.z+k.z*dt;if(freeAt(nx,nz)){p.x=nx;p.z=nz}k.multiplyScalar(Math.exp(-6*dt));if(k.lengthSq()<.04)e.kb=null}e.stun=Math.max(0,(e.stun||0)-dt);
 if(e.st==='chute'){p.y+=e.vy*dt;const f=floorY(p.x,p.z,p.y+.3);if(p.y<=f+.02){p.y=f;e.st='hunt';e.stT=0;e.crouch=.8;e.land=1;play('land',{v:.7,pos:p})}show(e,dt);return}
 if(e.st==='down'){e.ph+=dt*3;const aw=V3().subVectors(p,P.p).setY(0).normalize(),nx=p.x+aw.x*.35*dt,nz=p.z+aw.z*.35*dt;if(freeAt(nx,nz)){p.x=nx;p.z=nz}p.y=damp(p.y,floorY(p.x,p.z,p.y+.3),12,dt);if(Math.random()<dt*2.2)DEC.blood.add(V3(p.x+rand(-.2,.2),p.y+.01,p.z+rand(-.2,.2)),V3(0,1,0),rand(.35,.7),aw,5+(rand()*2|0));if(e.stT>13)kill(e,'bleed',e.j.chest.clone(),V3(0,0,0),P);show(e,dt);return}
 if(MD.loot)tickBotReload(e,dt);
 const eye=e.j.head.lengthSq()?e.j.head:V3(p.x,p.y+1.6,p.z);
 e.losT-=dt;
 if(e.losT<=0){
  e.losT=e.tgt?.12:.24;
  const t=seek(e,eye);
  if(t){
   if(t!==e.tgt){e.see=Math.min(e.see,.1);e.burst=0}
   e.vis=true;e.tgt=t;
  }else if(e.vis)loseContact(e);
 }
 e.alert-=dt;
 const dl=V3(),tgt=V3();let dist=99;
 if(e.vis){
  const a=e.tgt;
  if(!a||!inPlay(a))loseContact(e);
  else{
   botAimPoint(a,tgt);
   // Перекрытие забором проверяем каждый кадр, даже посреди очереди.
   const delay=fenceDelay(eye,tgt);
   if(delay===Infinity||delay>0&&(e.meshTarget!==a||G.t-e.meshSince<delay))loseContact(e);
   else{dl.subVectors(tgt,eye);dist=dl.length()}
  }
 }
 const T_=e.tgt;
 if(e.vis&&T_===P&&!e.spotted&&dist<34){const v=V3().subVectors(e.j.chest,cam.position).normalize();if(v.dot(V3(0,0,-1).applyQuaternion(cam.quaternion))>.86){e.spotted=1;say('spot',1,.4,.1)}}
 if(e.vis){e.see+=dt;e.seen=3;e.lost=0;e.lp={x:T_.p.x,z:T_.p.z}}else{e.see=Math.max(0,e.see-dt*1.5);e.seen-=dt;e.lost+=dt}
 const mv=V3();let spd=0,wantYaw=e.yaw;const rush=MD.rush(e);
 const search=botSearch(e,dt,dist,rush);
 // куда идти: задача режима, шум боя, последнее место врага
 e.goalT-=dt;if(!e.goal||e.goalT<=0){e.goal=MD.goal(e);e.goalT=rand(7,14)}
 const go=(k)=>{const g=!rush&&e.lost<6&&e.lp?e.lp:!rush&&e.heard&&G.t-e.heard.t<9?e.heard:e.goal;if(!g)return false;if(Math.hypot(g.x-p.x,g.z-p.z)<(g.r||1.2)){if(g===e.goal){if(!g.hold)e.goalT=Math.min(e.goalT,rand(.4,2.5))}else if(g===e.heard)e.heard=null;else e.lost=9;return false}const d=steer(e,g.x,g.z,dt);if(!d)return false;mv.copy(d);spd=k;return true};
 if(search){
  mv.copy(search.move);spd=search.speed;wantYaw=search.yaw;e.crT=search.low;
  e.burst=0;e.aimP=0;e.cd=Math.max(0,e.cd-dt)
 }else if(e.vis){wantYaw=Math.atan2(-dl.x,-dl.z);e.strT-=dt;if(e.strT<=0){e.strT=rand(.5,1.5);e.strafe=pick([-1,1,-1,1,0]);e.crT=Math.random()<.28?1:0;e.adv=Math.random()<.45&&dist>6?1:dist<4?-.8:0}
  if(rush){go(e.flag?4.9:dist<16?3.3:4.6);if(spd>4&&dist>24)wantYaw=Math.atan2(-mv.x,-mv.z)}else{const r=V3(Math.cos(e.yaw),0,-Math.sin(e.yaw)),f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw));mv.addScaledVector(r,e.strafe).addScaledVector(f,e.adv||0);spd=e.crT?1.1:2.9}
  e.aimP=Math.atan2(dl.y,Math.hypot(dl.x,dl.z));e.cd-=dt;if(e.stun>0){e.pause=Math.max(e.pause,.35);e.burst=0;e.aimK=damp(e.aimK,.2,16,dt);e.flinch=Math.max(e.flinch,1.6*Math.min(1,e.stun*2))}else if(e.see>e.react&&e.aimK>.8&&!(rush&&dist>24)){if(MD.loot)botFireControl(e,T_,tgt,dist,dt);else if(e.burst<=0){e.pause-=dt;if(e.pause<=0){e.burst=3+rand(6)|0;e.pause=rand(.35,1.05)*(1+dist*.012)}}else if(e.cd<=0){e.cd=60/620;e.burst--;botShoot(e,T_,tgt,dist)}}}
 else{e.crT=0;if(go(e.flag?5.2:e.lost<8||e.alert>0||rush?4.5:3.2))wantYaw=Math.atan2(-mv.x,-mv.z);else{e.lkT=(e.lkT||0)-dt;if(e.lkT<=0){e.lkT=rand(.9,2.4);e.lkY=e.yaw+rand(-1.7,1.7)}wantYaw=e.lkY??e.yaw}}
 for(const o of EN)if(o!==e&&o.on&&o.st==='hunt'){const dx=p.x-o.p.x,dz=p.z-o.p.z,l=Math.hypot(dx,dz);if(l<1.1&&l>.01){mv.x+=dx*(1.1-l)/l;mv.z+=dz*(1.1-l)/l;if(!spd)spd=1.2}}
 if(mv.lengthSq()>.001&&spd>0){mv.normalize();const nx=p.x+mv.x*spd*dt,nz=p.z+mv.z*spd*dt;let m=false;if(freeAt(nx,nz)){p.x=nx;p.z=nz;m=true}else if(freeAt(nx,p.z)){p.x=nx;m=true}else if(freeAt(p.x,nz)){p.z=nz;m=true}else{e.strafe*=-1;if(!freeAt(p.x,p.z)){const k=freeNear(p.x,p.z);if(k>=0){p.x=damp(p.x,cX(k),6,dt);p.z=damp(p.z,cZ(k),6,dt)}}}if(!m){spd=0;e.path=null}}else spd=0;
 for(const D of DOORS)if(!D.broken&&Math.abs(D.tgt)<.1&&Math.hypot(p.x-D.c.x,p.z-D.c.z)<1.1){const o=p.z>D.h.z?1:-1;burst(D,o,18,e);netEv('door',{i:DOORS.indexOf(D),t:D.tgt,v:D.vel,b:2})}
 let dy=wantYaw-e.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));e.yaw+=clamp(dy,-6.5*dt,6.5*dt);e.mv=mv.lengthSq()>.01?mv:null;e.spd=damp(e.spd,spd,9,dt);strides(e,dt);
 e.crouch=damp(e.crouch,e.crT||0,7,dt);e.aimK=damp(e.aimK,search ? .12 : e.vis||e.seen>0?1:.25,8,dt);p.y=damp(p.y,floorY(p.x,p.z,p.y+.55),16,dt);e.look=!search&&e.vis?dl.clone().normalize():null;show(e,dt)}
function strides(e,dt){const p=e.p;e.ph+=dt/gaitT(e.spd);e.step+=e.spd*dt;if(e.step>Math.max(.7,e.spd*gaitT(e.spd)*.5)){e.step=0;if(e.d<26)play(floorY(p.x,p.z,p.y)-gY(p.x,p.z)>1.5?'step_metal':PORT||inHouse(p.x,p.z)?'step_concrete':'step_dirt',{v:.6,pos:p,max:26,rv:.12})}}
/* выстрел бота: попадает в любого врага на линии, игрок слышит пролёт пули */
function shotFx(o,d,end,id){
 if(o.distanceTo(cam.position)<230){
  if(id==='pistol')play('pistol',{pos:o,v:1,max:105,far:1});
  else play('rifle',{v:1,pos:o,max:160,far:1,r:PRIMARY[id]?.pitch||1})
 }
 worldFlash(o,d);if(end)tracer(o,end)
}
function wallFx(w,d,k=.6){const m=w.c.m;if(w.c.glass){hitGlass(w.c,w.p,d.clone().multiplyScalar(1.1));const z=ray(w.p.clone().addScaledVector(d,.05),d,60);if(z&&!z.c.glass)puff(z.p,z.n,z.c.m,k);return}if(w.p.distanceTo(cam.position)>70)return;puff(w.p,w.n,m,k);const D=DEC[m==='concrete'?'plaster':m];if(D&&!w.c.door&&!w.c.car)D.add(w.p,w.n,.11);const metal=m==='fence'||m==='metal';play('im_'+(metal?'metal':m),{v:metal?.28:.4,pos:w.p,rv:metal?.045:undefined})}
function whiz(o,d,lim){const b=eyeP(),x=b.x-o.x,y=b.y-o.y,z=b.z-o.z,t=x*d.x+y*d.y+z*d.z;if(t>0&&t<lim&&x*x+y*y+z*z-t*t<2.6)play('whiz',{v:.27,rv:.02,pos:o.clone().addScaledVector(d,t)})}
// В королевской битве боезапас и длительность перезарядки зависят от оружия.
function tickBotReload(e,dt){
 if(e.rounds>0)return;
 if(e.reserve<=0){
  if(e.primary!=='pistol'){
   setEnemyGun(e,'pistol');e.rounds=e.sidearm;e.sidearm=0;
   e.burst=0;e.cd=.36;e.aimK=0
  }
  return
 }
 const g=firearm(e.primary);
 if(e.reloadLeft<=0){e.reloadLeft=g.relE;e.burst=0}
 e.reloadLeft=Math.max(0,e.reloadLeft-dt);
 if(!e.reloadLeft){e.rounds=Math.min(g.mag,e.reserve);e.reserve-=e.rounds}
}
function botFireControl(e,a,t,dist,dt){
 if(e.reloadLeft>0||e.rounds<=0)return;
 const g=firearm(e.primary);
 if(e.burst<=0){
  e.pause-=dt;
  if(e.pause>0)return;
  e.burst=g.sniper?1:g.auto?3+Math.floor(rand(6)):2+Math.floor(rand(2));
  e.pause=g.sniper?0:rand(.35,1.05)*(1+dist*.012)
 }
 if(e.cd>0)return;
 e.cd=Math.max(60/g.rpm,e.primary==='pistol'?rand(.2,.32):0);
 e.burst--;botShoot(e,a,t,dist)
}
function botShoot(e,a,t,dist){
 if(MD.loot&&(e.reloadLeft>0||e.rounds<=0))return;
 const o=V3(...(e.primary==='pistol'?MUZ.pistol:primaryModels[e.primary].muzzle)).applyQuaternion(e.gun.quaternion).add(e.gun.position);if(o.distanceTo(e.p)>3)o.copy(e.p).y+=1.5;
 // Ствол может быть ниже глаз. Проверяем путь до точки прицеливания отдельно.
 if(fenceDelay(o,t)===Infinity||!los(o,t)){e.burst=0;return}
 if(MD.loot)e.rounds--;
 e.kick=1;e.ping=1.2;
 const move=a===P?Math.hypot(P.v.x,P.v.z):a.spd,er=lerp(.075,.020,clamp(e.see/3,0,1))*(a===P||a.net?1:MD.loot?2.3:1.5)*(1+move*.09)*(a===P&&P.slide>0?1.4:1);const d=V3().subVectors(t,o).normalize().add(V3(rand(-er,er),rand(-er,er),rand(-er,er))).normalize(),w=ray(o,d,130),lim=w?w.t:130;alertAll(o,34,e);let b=null;
 for(let i=-1;i<EN.length;i++){
  const q=i<0?P:EN[i];
  if(q===e||!foe(e,q)||(i<0?P.mode==='dead'||P.mode==='spec':!q.on||q.st==='dead'))continue;
  if(q.net&&(q.proneK>.001||q.slideK>0)&&q.st==='hunt'){
   // При подкате и ползании проверяем те же суставы, которые видит стрелок.
   const hit=hitEnemy(q,o,d,b?Math.min(lim,b.tt):lim);
   if(hit&&(!b||hit.t<b.tt))b={q,tt:hit.t,hd:hit.part==='head'};
   continue;
  }
  const low=q===P&&P.prone;
  const h=i<0?(low?Math.min(P.h,P.eye+.12):P.eye+.12):q.st==='down'?.5:lerp(1.78,1.2,q.crouch||0);
  const rx=q.p.x-o.x,rz=q.p.z-o.z,L=d.x*d.x+d.z*d.z,tt=(rx*d.x+rz*d.z)/L;
  if(tt<=0||tt>lim+.2||b&&tt>b.tt)continue;
  const cy=o.y+d.y*tt-q.p.y;
  if(Math.hypot(o.x+d.x*tt-q.p.x,o.z+d.z*tt-q.p.z)<.27&&cy>0&&cy<h)
   b={q,tt,hd:cy>(low?h*.8:h-.3)};
 }
 const end=o.clone().addScaledVector(d,b?b.tt-.4:w?w.t:90);shotFx(o,d,end,e.primary);netEv('bs',{i:e.id,gun:e.primary,o:rv3(o),e:rv3(end),w:!b&&w?1:0});
 if(b){
  // Сохраняем послабление для игры против ИИ. Хозяин и гости получают одинаковый урон.
  const hit=MD.loot?firearm(e.primary).dmg*(b.hd?1.6:1)*.35:(b.hd?15:9.5);
  if(b.q===P)hurt(hit,e.p,e,b.hd?'head':'gun');
  else damageEnemy(b.q,MD.loot?hit*(b.q.net?1:.46):(b.hd?20:12)*.8,b.hd?'head':'body',end,d,e);
  return
 }whiz(o,d,lim);if(w)wallFx(w,d)}
const rv3=v=>[Math.round(v.x*100)/100,Math.round(v.y*100)/100,Math.round(v.z*100)/100];
function damageEnemy(e,dmg,part,p,d,by=P){if(!e.on||e.st==='dead')return;const me=by===P;if(by&&!foe(by,e))return;if(e.prot>0)return;if(e.flag&&!me)dmg*=.5;const hd=part==='head',nr=e.d===undefined||e.d<60;if(me){G.hits++;if(hd)G.heads++}if(part!=='gas'&&nr){blood(p,d,hd?1.5:1);splat(p,d,hd?1.5:1);play('flesh',{v:.4,pos:p})}if(me&&p.distanceTo(cam.position)<2.4&&G.bl<.5)G.bl=rand(.35,.6);e.flinch=1;
 if(NET.on&&(e.net||!NET.host)){if(me){hitmark(hd?1:0);play(hd?'head':'hit',{v:hd?.42:.30,rv:0})}NET.hit(e,dmg,part,p,d,by);return}
 e.alert=8;if(by&&by.p&&!e.vis)e.heard={x:by.p.x,z:by.p.z,t:G.t};let brk=false;if(e.ar>0&&e.st!=='down'&&part!=='gas'){const k=Math.min(e.ar,dmg);e.ar-=k;dmg-=k;if(nr){if(e.ar<=0){brk=true;if(me)play('armor',{v:.5});for(let i=0;i<18;i++)PA.add(p,V3(rand(-3,3),rand(0,4),rand(-3,3)),{life:rand(.25,.6),s0:.04,s1:.01,c:[.2,.7,1],a:1,g:9,drag:1})}else for(let i=0;i<5;i++)PN.add(p,V3(rand(-2,2),rand(0,2),rand(-2,2)),{life:.4,s0:.03,s1:.02,c:[.35,.6,.8],a:1,g:8,chip:1})}}
 e.hp-=dmg;const fin=e.hp<=0;if(me){hitmark(fin?2:hd||brk?1:0);if(!fin||e.st!=='down')play(hd?'head':'hit',{v:hd?.42:.30,rv:0})}
 if(!fin)return;if(!me||!MD.downs||NET.on||e.st==='down'||part==='boom'||part==='knife'||e.st==='chute'){kill(e,part,p,d,by);return}
 e.st='down';e.stT=0;e.hp=55;e.gunOn=false;e.ph=0;G.downs++;MD.drop(e);play('down',{v:.5,rv:0});xp(100,'ENEMY DOWNED');banner('ENEMY DOWNED',e.name,'down');feed(P,e,'down');say(hd?'head':'down',2,hd?.7:.45,.18);dropGun(e)}
function dropGun(e){const id=e.primary;if(MD.loot){
 if(NET.auth()&&!(e.net&&squad()))addField(loot('smg',e.p.clone().add(V3(0,1.05,0)),e.rounds,null,id));
 return
}const h=new T.Group(),a=mkWorldGun(id);a.position.set(0,0,.02);h.add(a);const g=addProp(h,new CANNON.Box(new CANNON.Vec3(.025,.06,.25)),e.p.x,e.p.y+1.1,e.p.z,2.5,{snd:'bounce',life:40});g.b.velocity.set(rand(-1,1),1.5,rand(-1,1));g.b.angularVelocity.set(rand(-4,4),rand(-4,4),rand(-4,4))}
function die(e,part,p,d){FIN.interrupt(e);if(e.gunOn&&(MD.loot||e.d===undefined||e.d<90))dropGun(e);e.gunOn=false;e.st='dead';e.stT=0;e.flag=0;if(e.bot)e.bot.e=null;if(e.ac>0||!e.j.head.lengthSq())pose(e,.016);for(const n of JN)e.vj[n].copy(e.j[n]);const im=part==='boom'?.20:part==='knife'?.17:.085;for(const n of JN){const k=1/(1+e.j[n].distanceTo(p)*2.4);e.vj[n].addScaledVector(d,-im*k);e.vj[n].y-=part==='boom'?.05*k:0;if(e.mv)e.vj[n].addScaledVector(e.mv,-e.spd*.012)}
 e.rest=RS.map(([a,b,k])=>[a,b,REST[a+b]??e.j[a].distanceTo(e.j[b]),k]);e.fy=null;const b=e.p.clone();b.y+=.6;if(MD.loot){loot('cash',b,500);loot('ammo',b,60);if(Math.random()<.75)loot('plate',b,1);if(Math.random()<.22)loot('frag',b,1);while(LOOT.length>70){const spare=LOOT.find(l=>l.t!=='smg');if(!spare)break;removeField(spare)}}else loot('ammo',b,40)}
function kill(e,part,p,d,by){MD.drop(e);const f=e.flag;die(e,part,p,d);e.flag=f;netEv('kill',{i:e.id,by:by?by===P?NET.id:by.id:null,k:part,p:rv3(p),d:rv3(d)});onKill(by,e,part);e.flag=0}
/* зачёт: лента, медаль и опыт — если отличился игрок */
function onKill(by,v,part){const hs=part==='head',kd=hs?'head':part==='boom'?'frag':part==='knife'?'knife':part==='gas'?'gas':'gun';feed(by,v,kd);if(by===P&&v!==P){G.kills++;G.multi=G.t-G.multiT<7?G.multi+1:1;G.multiT=G.t;if(part!=='knife'||!FIN.active()){play('elim');play('down',{v:.3,rv:0})}else play('elim',{v:.33,rv:0});const L=[];if(v.p.distanceTo(P.p)<4)L.push('POINT BLANK');if(v.p.distanceTo(P.p)>45)L.push('LONG SHOT');if(part==='boom')L.push('EXPLOSIVE');if(part==='knife')L.push('MELEE');xp(200+(hs?100:0)+L.length*120,hs?'HEADSHOT ELIMINATION':'ELIMINATION',L);banner('ENEMY ELIMINATED',v.name,'kill');medal(v.name,G.kills,v.lvl);if(G.multi>1){play('streak',{v:.35,rv:0});bigMsg(['','','DOUBLE KILL','TRIPLE KILL','QUAD KILL','MULTI KILL','KILL CHAIN'][Math.min(6,G.multi)])}say(G.multi>=3?'multi3':G.multi===2?'multi':hs?'head':'kill',3,G.multi>1?1:.85,.25)}MD.kill(by,v)}
// рэгдолл: интегрирование Верле, стержни и столкновения с миром
const REST={pelvischest:.476,chesthead:.245,shLshR:.386,hipLhipR:.214,shLelL:.274,shRelR:.274,elLhaL:.285,elRhaR:.285,hipLknL:.46,hipRknR:.46,knLftL:.42,knRftR:.42};
const RS=[['pelvis','chest',1],['chest','head',1],['shL','shR',1],['hipL','hipR',1],['shL','elL',1],['shR','elR',1],['elL','haL',1],['elR','haR',1],['hipL','knL',1],['hipR','knR',1],['knL','ftL',1],['knR','ftR',1],['chest','shL',1],['chest','shR',1],['pelvis','hipL',1],['pelvis','hipR',1],['shL','hipL',1],['shR','hipR',1],['shL','hipR',1],['shR','hipL',1],['head','shL',1],['head','shR',1],['pelvis','head',2],['shL','haL',3],['shR','haR',3],['hipL','ftL',3],['hipR','ftR',3],['knL','knR',4]];
const RR={head:.12,chest:.13,pelvis:.12};function ragdoll(e,dt){if(e.sleep&&e.stT>e.sleep)return;if(e.stT<.05)e.sleep=0;const n=2,h=Math.min(dt,.03)/n;for(let s=0;s<n;s++){let mo=0;for(const k of JN){const p=e.j[k],o=e.vj[k],vx=(p.x-o.x)*.992,vy=(p.y-o.y)*.992,vz=(p.z-o.z)*.992;mo+=Math.abs(vx)+Math.abs(vy)+Math.abs(vz);o.copy(p);p.x+=vx;p.y+=vy-15*h*h;p.z+=vz}
  for(let it=0;it<5;it++){for(const[a,b,l,t]of e.rest){const A=e.j[a],B=e.j[b],dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,q=Math.hypot(dx,dy,dz)||1e-5;let L=l;if(t===2){L=.60;if(q>L)continue}if(t===3){L=.20;if(q>L)continue}if(t===4){L=.16;if(q>L)continue}const c=(q-L)/q*.5*(t===1?1:.6);A.x+=dx*c;A.y+=dy*c;A.z+=dz*c;B.x-=dx*c;B.y-=dy*c;B.z-=dz*c}
   for(const k of JN){const p=e.j[k],o=e.vj[k],r=RR[k]||.07;const gr=gY(p.x,p.z)+r;if(p.y<gr){p.y=gr;o.x=lerp(o.x,p.x,.35);o.z=lerp(o.z,p.z,.35);if(o.y>p.y)o.y=p.y}for(const c of near(p.x-r,p.x+r,p.z-r,p.z+r)){if(c.off||p.x+r<c.a.x||p.x-r>c.b.x||p.z+r<c.a.z||p.z-r>c.b.z||p.y+r<c.a.y||p.y-r>c.b.y)continue;const d=[c.b.x+r-p.x,p.x-c.a.x+r,c.b.y+r-p.y,p.y-c.a.y+r,c.b.z+r-p.z,p.z-c.a.z+r];let m=0;for(let i=1;i<6;i++)if(d[i]<d[m])m=i;const s_=m%2?-1:1,ax='xyz'[m>>1];p[ax]+=s_*d[m];if(ax==='y'){o.x=lerp(o.x,p.x,.35);o.z=lerp(o.z,p.z,.35);if(o.y>p.y)o.y=p.y}}}}
  if(mo<.012&&e.stT>1&&!e.sleep){e.sleep=e.stT+.3}}if(!e.pool&&e.stT>.9){e.pool=1;const c=e.j.chest;DEC.blood.pool(V3(c.x,floorY(c.x,c.z,c.y)+.006,c.z),rand(1.1,1.6))}if(e.stT<.2)e.pool=0}
