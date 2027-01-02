// Верхний Ключ. X на восток, N на север (-Z). Дома и мелкие детали
// запекаются партиями по материалу и кварталу, координаты остаются в метрах.
function buildVillage(parent,A,solid){
 const group=new T.Group();group.name='Верхний Ключ';parent.add(group);
 const pi=Math.PI,H=pi*.5,signs=[-1,1],white=0xf1ede0,ink=0x242628,
 iron=0x47504f,zinc=0x808b87,night=0x151b1b,pine=0x454537,oak=0x846447,brick=0x914839;
 let seed=52471;
 const rr=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const mats={},bins=new Map();
 const {limewash,classroom}=ChapterFinish.pieces;
 // Фактура из общей библиотеки двора. Тон и влажность отдельные для каждого покрытия.
 for(const [k,tex,mean,r,m,bump] of [['wall','plaster',.58,.78,0,.33],['stone','concrete',.15,.66,0,.37],
  ['wood','wood',.21,.63,.02,.44],['iron','gmetal',.075,.49,.42,.19],
  ['roof','corr',.20,.44,.32,.43],['clay','old',.18,.8,0,.4]]){
  const a=mats[k]=std({vertexColors:true,roughness:r,metalness:m,envMapIntensity:.52,map:TX[tex],normalMap:TX[tex+'_n']});
  a.normalScale.setScalar(bump);
  a.customProgramCacheKey=()=>'ch1-stone-marks';
  a.onBeforeCompile=s=>{
   s.uniforms.midValue={value:mean};
   s.fragmentShader='uniform float midValue;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
     vec3 fleck=texture2D(map,vMapUv).rgb;
     float value=dot(fleck,vec3(.3,.55,.15))/midValue;
     float drip=texture2D(map,vMapUv*vec2(1.7,.26)+.13).g/midValue;
     diffuseColor.rgb*=clamp(.20+.60*value+.2*drip,.21,1.94);
     diffuseColor.rgb*=mix(vec3(1.),clamp(fleck/max(.04,midValue),.45,1.8),.23);
    #endif`)
  }
 }
 // Два масштаба скана. Первый даёт сколы, второй разбивает симметрию
 // зеркальных стыков длинных стен. Цвет извести берём из окраски дома.
 if(limewash){
  const a=mats.wall;
  a.map=limewash;a.normalScale.setScalar(.16);
  a.customProgramCacheKey=()=>'ch1-limewash-v1';
  a.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
     vec2 wallUv=vMapUv;
     vec3 chalk=texture2D(map,wallUv).rgb;
     vec3 wear=texture2D(map,wallUv*vec2(.467,.679)+vec2(.27,1.4)).rgb;
     vec3 patina=mix(chalk,wear,.29);
     float luma=dot(patina,vec3(.27,.64,.09));
     diffuseColor.rgb*=clamp(mix(vec3(luma),patina,.4)*2.,.16,1.55);
    #endif`)
  }
 }
 if(classroom)mats.room=std({vertexColors:true,map:classroom,roughness:.31,metalness:.13,envMapIntensity:.29});
 for(const k of ['wine','sage','tin']){
  const map=ChapterFinish.pieces[k];
  mats[k]=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:k==='tin'?.00022:.00125,metalness:k==='tin'?.25:.02,roughness:k==='tin'?.42:.69});
  mats[k].color.setScalar(k==='wine'?2.28:k==='tin'?1.94:1.08)
 }
 const baked=new Set(['wheat','rye','baton','oat','maple','grain']);
 for(const id of baked){
  const map=ChapterFinish.pieces[id];
  mats[id]=std({map,bumpMap:map,bumpScale:id==='maple'||id==='grain'?.00062:.0023,vertexColors:true,roughness:.84,envMapIntensity:.23});
 }
 const contact=canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(27,12,3,.91)');g.addColorStop(.62,'rgba(32,13,4,.69)');
  g.addColorStop(.78,'rgba(31,15,7,.36)');g.addColorStop(1,'rgba(22,11,1,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 mats.crumbShade=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
 mats.floorShade=mats.crumbShade.clone();mats.floorShade.opacity=.58;
 mats.plain=std({vertexColors:true,roughness:.59,metalness:.13,envMapIntensity:.4});
 mats.glass=std({vertexColors:true,roughness:.24,metalness:.48,envMapIntensity:.56});
 mats.light=new T.MeshBasicMaterial({vertexColors:true});
 // Архитектурная навигация и вывески. Сюжетные иллюстрации загружает STORY.
 const labels={},sheet=canvas(2048,1024,(c,w,h)=>{
  function type(id,x,y,a,b,label,size,fg,bg,sub=''){
   labels[id]=[x,y,a,b];c.fillStyle=bg;c.fillRect(x,y,a,b);
   c.strokeStyle=fg;c.lineWidth=b>150?4:2;c.strokeRect(x+9,y+9,a-18,b-18);
   c.fillStyle=fg;c.font='bold '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x+a/2,y+b*(sub ? .416 : .53),a*.89);
   if(sub){c.font='bold '+Math.floor(size*.25)+'px Arial, sans-serif';c.fillText(sub,x+a*.5,y+b*.818,a*.75)}
   for(let i=0;i<a*b/145;i++){
    c.fillStyle=rr()<.74?'#251c1455':'#efe7d549';c.fillRect(x+rr()*(a-8),y+rr()*(b-5),1+7*rr()**4,1+rr()*3)
   }
   for(const i of [14,a-14])for(const j of [14,b-14]){
    c.fillStyle='#2d2b26';c.beginPath();c.arc(x+i,y+j,4,0,2*pi);c.fill()
   }
  }
  type('bread',0,0,1450,324,'П Е К А Р Н Я',184,'#ffe9b9','#2e463d','В Е Р Х Н И Й   К Л Ю Ч     •     с   1 9 7 4   г.');
  type('bus',0,334,1450,213,'Х Л Е Б Н А Я',145,'#fff4d6','#2d505c');
  type('hotel',0,558,1450,237,'В Ы С О Т А',162,'#f8dfbf','#8a3428');
  type('bake',1460,0,580,286,'ХЛЕБ',155,'#fcebc2','#924333');
  type('no',1460,296,238,171,'12',125,'#eee8d4','#254455');
  type('home',1708,296,231,171,'7',125,'#eee8d4','#254455');
  type('open',1460,478,574,174,'06:00 — 18:00',76,'#f7e8ce','#403930');
  type('storage',1460,665,574,166,'СКЛАД  2',85,'#f8e7bf','#443e35');
  type('line',0,806,1152,205,'ВЕРХНИЙ КЛЮЧ',110,'#293b3e','#eee2c1');
  type('sheet',1160,841,552,170,'ЭВАКУАЦИЯ',75,'#423835','#e9e3d2');
  ChapterFinish.enamel(c,labels)
 });
 mats.label=std({map:sheet,roughness:.56,vertexColors:true,envMapIntensity:.48});
 mats.beacon=new T.MeshBasicMaterial({map:sheet,vertexColors:true});
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10),ball=new T.SphereGeometry(.5,9,6);
 const mat=new T.Matrix4(),normal=new T.Matrix3(),quat=new T.Quaternion(),local=new T.Quaternion(),
 v=new T.Vector3(),size=new T.Vector3(),rgb=new T.Color(),angle=new T.Euler(),up=new T.Vector3(0,1,0);
 let X=0,N=0,Y=0,cs=1,sn=0,wallU=0,wallV=0,wallScale=.5;
 function base(x,n,y,az=0){
  X=x;N=n;Y=y;cs=Math.cos(az);sn=Math.sin(az);local.setFromAxisAngle(up,az);
  wallU=Math.sin(.74*x+.36*n);wallV=Math.cos(.23*x-.41*n);wallScale=1/(2.18+.22*wallU)
 }
 const point=(x,n,y)=>new T.Vector3(X+x*cs-n*sn,Y+y,-N-n*cs-x*sn);
 function coll(x,n,y,w,d,h){
  const p=point(x,n,y);
  return solid(p.x,-p.z,p.y,w*Math.abs(cs)+d*Math.abs(sn),w*Math.abs(sn)+d*Math.abs(cs),h)
 }
 function put(g,x,n,y,w,d,h,col,k='plain',rx=0,ry=0,rz=0,tile=null){
  if(typeof rx==='object')quat.copy(rx);else quat.setFromEuler(angle.set(rx,ry,rz,'YXZ'));
  quat.premultiply(local);mat.compose(point(x,n,y),quat,size.set(w,h,d));normal.getNormalMatrix(mat);
  let b=bins.get(k);if(!b){b={p:[],n:[],u:[],c:[],i:[]};bins.set(k,b)}
  const f=b.p.length/3,{position:a,normal:q,uv}=g.attributes;
  rgb.setHex(col);
  const bright=1-.09*rr(),pallet=k==='label'||k==='beacon',tex=k==='wine'?.85:k==='sage'?.78:k==='tin'?.95:k==='wall'?3:k==='wood'?1.25:k==='roof'?2.05:k==='stone'?1.7:1;
  const u0=rr(),v0=rr();
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(mat);b.p.push(v.x,v.y,v.z);
   const relief=v.y-Y,dx=v.x-X,dz=v.z+N;
   v.fromBufferAttribute(q,i).applyMatrix3(normal).normalize();b.n.push(v.x,v.y,v.z);
   const side=Math.abs(q.getX(i))>.7,top=Math.abs(q.getY(i))>.7;
   if(k==='interior'){
    b.u.push((dx*cs-dz*sn-dx*sn-dz*cs)/3,1-relief/3)
   }
   else if(k==='wall'&&limewash){
    // Развёртка в метрах на весь фасад, включая простенки над дверью.
    const across=dx*cs-dz*sn,along=-dx*sn-dz*cs;
    b.u.push(wallU+(side?along:across)*wallScale,wallV+(top?along:relief)*wallScale)
   }
   else if(k==='room'){
    const span=.66+.33*v0;
    b.u.push((1-span)*u0+span*(u0>.5?uv.getX(i):1-uv.getX(i)),.09*u0+uv.getY(i)*(.91+.08*v0*(1-u0)))
   }
   else if(pallet)b.u.push((tile[0]+2+uv.getX(i)*(tile[2]-4))/2048,1-(tile[1]+2+(1-uv.getY(i))*(tile[3]-4))/1024);
   else if(k==='memo'||baked.has(k)||k==='crumbShade'||k==='floorShade')b.u.push(uv.getX(i),uv.getY(i));
   else b.u.push(u0+uv.getX(i)*(side?d:w)/tex,v0+uv.getY(i)*(top?d:h)/tex);
   const baseShade= k==='wall'? .55+.45*Math.min(1,Math.max(0,(relief+.14)/1.38)) : 1;
   const L=pallet||k==='light'?1:bright*baseShade*(.89+.11*v.y)*(1-.35*Math.max(0,-v.y));
   b.c.push(rgb.r*L,rgb.g*L,rgb.b*L)
  }
  for(const j of g.index.array)b.i.push(f+j)
 }
 const box=(...a)=>put(cube,...a),rod=(...a)=>put(tube,...a),round=(...a)=>put(ball,...a);
 function link(a,b,r,c,k='iron',square=false){
  const v=new T.Vector3(b[0]-a[0],b[2]-a[2],a[1]-b[1]),l=v.length();
  put(square?cube:tube,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,r,l,c,k,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 function sign(id,x,n,y,w,h,ry=0,rz=0,lit=false){put(plane,x,n,y,w,1,h,0xffffff,lit?'beacon':'label',0,ry,rz,labels[id])}
 function finish(name,shadows=true){
  const node=new T.Group();node.name=name;
  for(const [k,b] of bins){
   const g=new T.BufferGeometry();
   for(const [attr,key,len] of [['position','p',3],['normal','n',3],['uv','u',2],['color','c',3]])g.setAttribute(attr,new T.Float32BufferAttribute(b[key],len));
   g.setIndex(b.i);g.computeBoundingSphere();
   const o=new T.Mesh(g,mats[k]);o.castShadow=shadows&&!['light','label','glass','window','room','beacon','crumbShade','floorShade'].includes(k);
   o.receiveShadow=true;node.add(o)
  }
  group.add(node);bins.clear();return node
 }
 function glow(x,n,y,w=.15,h=.11){
  round(x,n,y,w,w,h,0xffde98,'light');
  rod(x,n,y+h*.52,w*1.85,w*1.85,.045,iron,'iron')
 }
 function shade(x,n,y,w,d,depth=.045){box(x,n,y,w,d,depth,0x282524)}
 function awning(x,n,y,w,d,c){
  const theta=Math.atan2(.24,d);
  box(x,n-d*.49,y,w,d+.06,.08,c,'roof',theta);
  box(x,n-d,y-.14,w+.03,.086,.125,iron,'iron');
  for(const i of signs){
   const a=x+i*(w*.5-.22);
   link([a,n,y-.93],[a,n-d+.075,y-.24],.065,iron,'iron',true);
   link([a,n,y+.04],[a,n-d,y-.2],.075,iron,'iron',true)
  }
 }
 // Общая с «Горным двором» кровля, без запечённых теней чужого здания.
 // При запуске с карты порта W.roof может не существовать.
 const slopeMat=mats.yardRoof=wmat('roof');
 slopeMat.vertexColors=true;
 const finishSheet=slopeMat.onBeforeCompile;
 slopeMat.customProgramCacheKey=()=>'ch1-yard-roof';
 slopeMat.onBeforeCompile=s=>{
  finishSheet.call(slopeMat,s);
  // Двор находится на отметке 0, здесь же посёлок ниже на 48 м.
  // Убрать только маску сырости у самой земли, оставить следы ржавчины.
  s.fragmentShader=s.fragmentShader.replace('float lower=1.-smoothstep(.005,.48,ht+.18*(weather.b-.55));','float lower=0.;')
 };
 const gable=signs.map(side=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,0,0,.5,0,1,0],3));
  g.setAttribute('normal',new T.Float32BufferAttribute([side,0,0,side,0,0,side,0,0],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
  g.setIndex(side<0?[0,1,2]:[0,2,1]);return g
 });
 // Схема sheets() из build/world.py и профиль rollSheet() из set-dressing.js.
 // Выкройка для конкретного пролёта с нахлёстом 6 см и единым шагом волн.
 function rollSlope(w,d,h,r,c,side){
  let b=bins.get('yardRoof');
  if(!b){b={p:[],n:[],u:[],c:[],i:[]};bins.set('yardRoof',b)}
  const scale=2.4,pitch=scale/14,count=Math.max(1,Math.round(w/.95)),span=(w+1)/count;
  const steps=Math.ceil((span+.06)/pitch*4),len=Math.hypot(d*.5,r),rise=r/len,run=.5*d/len;
  const tint=new T.Color(c);
  // Цветная окраска по тёплой карте металла. Сохраняем зелёную крышу-ориентир.
  const red=tint.r>tint.g*1.6;
  const paint=red?[.9+tint.r,.68+tint.g*3,.67+tint.b*3]:[tint.r*5.3,tint.g*17.6,tint.b*19.4];
  const vert=(x,y,z,ny,nz,u,v,light)=>{
   b.p.push(X+x*cs+z*sn,Y+y,-N+z*cs-x*sn);
   b.n.push(nz*sn,ny,nz*cs);b.u.push(u,v);
   b.c.push(paint[0]*light,paint[1]*light,paint[2]*light)
  };
  for(let j=0;j<count;j++){
   const start=-(w+1)*.5+j*span-.03,e=len+.60/run+rr()*.18;
   const lift=rr()*.035+(j%2)*.012,tilt=.024*rr()-.012,value=.86+.14*rr();
   for(let k=0;k<=steps;k++){
    const f=k/steps,x=start+(span+.06)*f,u=x/scale;
    const top=h+r+lift+tilt*f+Math.sin(u*14*2*pi)*.012,edge=top-rise*e,z=-side*e*run;
    const v=b.p.length/3;
    vert(x,edge,z,run,-side*rise,u,-e/scale,value);
    vert(x,top,0,run,-side*rise,u,0,value);
    vert(x,edge-.03,z,-run,side*rise,u,e/scale,.55);
    vert(x,top-.03,0,-run,side*rise,u,0,.55);
    vert(x,edge-.03,z,0,-side,u,.02,.71);
    vert(x,edge,z,0,-side,u,0,.71);
    if(k)for(let q=0;q<=4;q+=2){
     const a=v-6+q,t=v+q;
     if((side>0)===(q===2))b.i.push(a,t,t+1,a,t+1,a+1);
     else b.i.push(a,t+1,t,a,a+1,t+1)
    }
   }
  }
 }
 function roof(w,d,h,r,c,close=true){
  const before=seed,m=Math.atan2(r,d*.5),l=Math.hypot(r,d*.5),e=.55/Math.cos(m);
  const width=w+1.04;
  for(const i of signs){
   rollSlope(w,d,h,r,c,i);
   box(0,i*(d*.5+.56),h-.55*Math.tan(m)-.119,width+.04,.12,.176,iron,'iron');
   for(const j of signs)box(j*(w*.5+.454),i*(d*.25+.26),h+r*.5-.26*Math.tan(m)-.107,.105,l+e,.15,0x776453,'wood',-i*m);
   for(let x=-w*.5;x<w*.5;x+=.92)box(x,i*(d*.5+.235),h-.32*Math.tan(m)-.136,.105,.64,.12,pine,'wood',-i*m);
   put(gable[i<0?0:1],i*(w*.5-.018),0,h-.023,1,d,r+.023,0x96826b,'wood');
   const ventY=h+.44*r;
   box(i*w*.5,0,ventY,.081,.87,.51,0x645846,'wood');
   box(i*(w*.5+.044),0,ventY,.032,.748,.392,night);
   for(let j=-2;j<=2;j++)box(i*(w*.5+.077),0,ventY+j*.074,.084,.74,.033,0x706454,'wood',0,0,-i*.35)
  }
  box(0,0,h+r+.038,w+1.2,.247,.098,zinc,'iron');
  if(close)for(const i of signs){
   const x=i*(w/2-.22),n=-d/2-.19;
   link([x,n,.4],[x,n,h-.58],.128,zinc);
   link([x,n,h-.58],[x,n-.34,h-.55*Math.tan(m)-.085],.126,zinc);
   link([x,n,.4],[x,n-.32,.19],.123,zinc);
   for(const y of [.51,1.83,h-.64])rod(x,n,y,.157,.157,.057,iron,'iron')
  }
  // Раскладка хлеба, обстановки и труб после дома остаётся прежней.
  seed=before;
  const oldParts=15+(close?16+2*Math.ceil(w/.92)+2*(1+Math.floor(w/.235)):0);
  for(let j=0;j<3*oldParts;j++)rr()
 }
 // Оставляем часть стёкол тёмными. Меняем только материал существующей
 // геометрии, без второго слоя стекла и без сдвига генератора деталей.
 function pane(x,n,y,w,d,h,col,home=true){
  const t=Math.sin(X*2.5+N*.73+x*3.43+n*2.22);
  if(home&&classroom&&t>-.53)box(x,n,y,w,d,h,t>.73?0xe3e7dc:t<.15?0x9caea9:0xc8bfab,'room');
  else box(x,n,y,w,d,h,col,'glass')
 }
 function windowSet(x,n,y,w=1.41,h=1.68,shut=false,close=false,paint=0xd4cdb1){
  box(x,n-.045,y,w+.29,.104,h+.23,0x242e2c,'wood');
  box(x,n-.103,y,w+.18,.12,h+.13,paint,'wood');
  pane(x,n-.169,y,w,.055,h,0x334144,!shut&&h>1.1);
  box(x,n-.207,y-h*.5-.11,w+.47,.43,.124,0xd2ccc1,'stone');
  if(!shut){
   box(x,n-.217,y+.19*h,w,.082,.067,paint,'wood');
   box(x,n-.211,y,.064,.09,h,paint,'wood');
   if(close)for(const i of signs){
    box(x+i*w*.36,n-.209,y-h*.135,w*.032,.058,h*.655,0x94866e,'wood');
    box(x+i*w*.28,n-.212,y+.35*h,w*.027,.04,h*.253,0x94866e,'wood')
   }
   return
  }
  for(const i of signs){
   const a=x+i*w*.252;
   box(a,n-.205,y,w*.49,.1,h+.04,paint,'wood');
   if(close)for(let j=-3;j<4;j++){
    box(a+j*w*.066,n-.272,y,w*.062,.06,h-.076,j%2?0xe4e6d9:0xf9f7ec,'sage')
   }
   for(const b of signs){
    box(a,n-.315,y+h*.351*b,w*.482,.069,.114,paint,'wood');
    box(a+i*w*.15,n-.356,y+h*.351*b,w*.227,.045,.065,0x2e342f,'iron');
    rod(a+i*w*.25,n-.354,y+h*.351*b,.048,.048,.161,iron,'iron')
   }
   box(a,n-.318,y,.103,.071,h*.669,paint,'wood',0,0,i*.39)
  }
 }
 function body(w,d,h,tint,trim=0x726a58,door=null,m='wall'){
  const front=-d/2,open=door!==null;
  function panel(x,n,w,l,y,height){
   box(x,n,y+height*.5,w,l,height,tint,m);coll(x,n,y,w,l,height)
  }
  if(open){
   const span=1.76,top=2.54;
   for(const i of signs){
    const len=w*.5-i*door-span*.5;
    panel(door+i*(len+span)*.5,-d*.5+.145,len,.29,0,h);
    panel(i*(w*.5-.156),0,.31,d-.5,0,h);
    box(door+i*(len+span)*.5,front-.04,.34,len,.1,.74,trim,'stone');
    box(door+i*(len+span)*.5,front-.083,.732,len,.106,.086,ink,'iron');
    box(i*(w*.5+.037),0,.34,.1,d,.71,trim,'stone');
    box(i*(w*.5+.023),0,.73,.105,d,.09,trim,'iron')
   }
   panel(0,d*.5-.145,w,.29,0,h);
   panel(door,front+.145,span,.29,top,h-top);
   box(0,0,.016,w,d,.098,0xb0a590,'wood');coll(0,0,-.04,w,d,.105);
   box(0,0,h-.123,w,d,.24,0x56493c,'wood');coll(0,0,h-.24,w,d,.24);
   for(let i=-w*.5+1;i<w*.5;i+=1.38)box(i,0,h-.31,.155,d,.27,0x534131,'wood')
  }else{
   box(0,0,h/2-1,w,d,h+2,tint,m);coll(0,0,-1.25,w,d,h+1.25)
   box(0,0,-.23,w+.076,d+.076,1.69,trim,'stone');
   box(0,0,.633,w+.104,d+.104,.11,0x5a544a,'stone')
  }
  box(0,0,h-.123,w+.17,d+.17,.236,trim,'wood');
  for(const j of signs)for(const i of signs)box(i*(w*.5-.09),j*(d*.5-.084),h*.5+.27,.236,.23,h-.5,trim,'wood')
 }
 function doorSet(x,n,c){
  const red=c===0x9e3025,k=red?'wine':'wood';if(red)c=0xfff9f0;
  // Открытая внутрь створка оставляет чистый проход шириной 1,5 м.
  for(let i of signs){
   const ox=x+.864*i;
   box(ox,n+.098,1.315,.18,.49,2.54,0x534838,'wood');
   box(ox,n-.162,1.35,.211,.115,2.593,c,k);
   box(ox-.074*i,n-.221,1.35,.033,.038,2.593,0xb7ad91,'wood')
  }
  box(x,n-.107,2.61,1.968,.278,.212,c,k);
  box(x,n-.12,.087,2.14,.662,.111,0x9e9281,'stone');
  coll(x,n-.12,0,2.14,.662,.107);
  box(x+.847,n+1.122,1.3,.102,1.566,2.476,c,k);coll(x+.847,n+1.122,.08,.108,1.58,2.48);
  for(const i of signs)for(const j of signs){
   box(x+.848,n+1.13+i*.377,1.29+j*.552,.131,.635,.981,0x4a2521,'wood');
   box(x+.849,n+1.13+i*.377,1.29+j*.552,.153,.58,.919,c,k)
  }
  box(x+.758,n+1.84,1.24,.084,.09,.253,iron,'iron');link([x+.635,n+1.84,1.26],[x+.635,n+1.68,1.26],.047,zinc);
  link([x+.635,n+1.84,1.26],[x+.754,n+1.84,1.26],.054,zinc)
 }
 function crate(x,n,y=0,size=.83){
  const s=size;
  box(x,n,y+s*.442,s,s*.91,s*.878,0x87623e,'wood');
  for(const i of signs){
   for(const j of signs){
    box(x+i*s*.437,n+j*s*.458,y+s*.438,s*.109,.063,s*.9,0xaf9362,'wood');
    box(x,n+i*s*.464,y+s*(.44+j*.39),s*.87,.05,s*.124,0xb69367,'wood');
    box(x+j*s*.509,n,y+s*(.44+i*.39),.04,s*.91,s*.122,oak,'wood')
   }
   box(x,n+i*s*.457,y+s*.44,s*.13,.07,s*1.035,0xb19265,'wood',0,0,.799);
   box(x+i*s*.495,n,y+s*.435,.068,s*.1,s*1.065,oak,'wood',.77)
  }
  coll(x,n,y,s+.05,s,s*.89)
 }
 function stack(x,n,y,qty){
  for(let i=0;i<qty;i++){
   const a=y+.153*i;
   for(const j of [-.456,0,.456])box(x+j,n,a+.073,.11,.9,.116,oak,'wood');
   for(let j=0;j<6;j++)box(x,n-.36+.146*j,a+.132,1.18,.125,.035,0xb29062,'wood')
  }
  coll(x,n,y,1.18,.92,.153*qty)
 }
 function barrel(x,n,y,c=0x994023){
  rod(x,n,y+.425,.58,.58,.85,c,'iron');coll(x,n,y,.57,.57,.86);
  for(const z of [.02,.297,.582,.853])rod(x,n,y+z,.606,.606,.037,z<.1||z>.8?iron:c,'iron');
  rod(x+.166,n,y+.887,.072,.072,.036,zinc,'iron')
 }
 function pipe(a,b,r=.06,c=iron){link(a,b,r,c)}
 function leanTo(x,n,w,d,y,c){
  box(x,n,y,w,d,.09,c,'roof',.145);
  for(let a of signs){
   const X=x+.427*w*a;
   for(let b of signs)box(X,n+.442*d*b,y*.5-.154,.13,.117,y+.065+.127*d*b,pine,'wood');
   box(X,n,y-.14,.137,d-.08,.15,pine,'wood',.145);
   link([X,n-.435*d,y-1],[X,n-.435*d+.615,y-.34],.089,oak,'wood',true)
  }
 }
 function lamp(x,n,y){
  box(x,n-.037,y,.126,.078,.296,iron,'iron');
  pipe([x,n-.086,y+.07],[x,n-.359,y+.07],.034);
  pipe([x,n-.359,y+.07],[x,n-.359,y-.067],.035);
  glow(x,n-.359,y-.152,.176,.145)
 }

 // Дверь и противень, видимые с остановки.
 base(137,375,-48);
 const aqua=0x406158,tile=0x82382b;
 body(14,10,4.8,0xdcc5a0,0x6d7764,-2);
 roof(14,10,4.8,2.8,tile);
 for(const x of [-5.01,.672,3.065,5.213])windowSet(x,-5,1.865,1.614,1.685,true,true,aqua);
 doorSet(-2,-5,0x9e3025);
 for(const x of [-5.05,-3.05,1.5,3.15,5.01])box(x,4.81,1.93,1.3,.134,1.66,0x354645,'wood');
 // Кладка и широкая корона трубы. Над крышей нет дыма.
 box(0,0,9.29,1.99,1.8,4.78,0x834132,'clay');
 for(let i=0;i<18;i++){
  box(0,0,7.47+i*.232,2.021,1.819,.014,0x976451,'stone');
  for(let j=-1;j<2;j++)box(.589*j+.21*(i%2-.5),-.898,7.581+i*.232,.021,.029,.218,0x9c7461,'stone')
 }
 box(0,0,11.523,2.136,1.942,.221,0x903c2e,'clay');
 box(0,0,11.735,2.252,2.061,.211,0x5e5247,'stone');box(0,0,11.86,1.688,1.352,.04,0x211b1a);
 // Литая вывеска на выносных кронштейнах, второй щит обращён к въезду.
 box(.45,-5.125,3.742,5.868,.24,1.24,0x493b30,'wood');
 sign('bread',.45,-5.255,3.742,5.786,1.18);
 for(const x of [-1.512,.442,2.32])lamp(x,-5.224,4.22);
 box(-7.052,-3.985,3.556,.185,2.72,1.173,iron,'wood');
 sign('bake',-7.16,-3.985,3.556,2.67,1.128,-H);
 for(let i=0;i<3;i++){
  const z=-2.33+2.4*i;
  box(-7.072,z,1.86,.129,1.72,1.86,iron,'wood');
  for(const j of signs){
   box(-7.176,z+.414*j,1.86,.094,.797,1.752,0xe4e6d9,'sage');
   box(-7.231,z,1.86+.582*j,.076,1.59,.106,0x67776a,'wood')
  }
 }
 // Подпёртый козырёк и касса у входа.
 awning(-2,-5.05,2.977,3.523,1.38,0x65736a);lamp(-2,-5.17,2.768);
 box(-.645,-5.039,1.674,.6,.118,.211,0x362f26,'wood');sign('open',-.645,-5.106,1.674,.566,.174);
 sign('no',-6.17,-5.072,2.34,.468,.334);
 box(-2,-5.97,.018,3.59,1.964,.134,0xada290,'stone');
 coll(-2,-5.97,-.05,3.59,1.964,.138);
 box(-2,-5.79,.109,1.19,.715,.026,0x392e24,'wood');
 for(let i=0;i<13;i++)box(-2.54+i*.09,-5.79,.125,.027,.685,.016,0x574132,'wood');
 // Мятый противень с окантовкой на деревянном косяке.
 const tx=-3.144;
 box(tx,-5.092,1.53,.54,.158,.906,0x634230,'wood');
 box(tx,-5.191,1.53,.475,.031,.724,0x3f4038,'iron',0,0,-.038);
 box(tx,-5.209,1.53,.407,.011,.656,0xfff5e5,'tin',0,0,-.038);
 for(const s of signs){
  box(tx+s*.233,-5.218,1.53,.016,.044,.714,0x8e8375,'iron',0,0,-.038);
  box(tx+s*.013,-5.216,1.53+s*.35,.465,.04,.023,0x7e7769,'iron',0,0,-.038);
  pipe([tx,-5.202,1.953],[tx+s*.131,-5.212,1.884],.007,iron)
 }
 for(let i=0;i<6;i++)round(tx+rr()*.284-.134,-5.217,1.384+rr()*.345,.02+rr()*.02,.011,.027,0x4f504b,'iron');
 pipe([tx,-5.07,1.973],[tx,-5.263,1.973],.014,iron);
 // Внутренний зал. Прямой проход от двери в глубину, прилавок с витриной справа.
 box(2.935,1.1,.551,5.91,1.22,.955,0x4d6357,'wood');coll(2.935,1.1,0,5.91,1.22,1.57);
 for(let x=.46;x<6;x+=.985)box(x,.488,.572,.87,.043,.68,0x627566,'wood');
 box(2.94,1.087,1.05,6.065,1.287,.095,0xb5a790,'stone');
 // Округлые кромки и продольные волокна даже на узком торце.
 function breadboard(index){
  const g=new T.BoxGeometry(1,1,1,7,7,7),{position:a,normal:no,uv}=g.attributes;
  const curve=(s,r)=>Math.sign(s)*((r-.018)+.018*Math.min(1,2*Math.abs(s)));
  const flip=index===2?-1:1;
  for(let i=0;i<a.count;i++){
   const dx=a.getX(i),dy=a.getY(i),dz=a.getZ(i),f=V3(dx,dy,dz).normalize();
   const x=curve(dx,.894)+.018*(f.x-2*dx),y=curve(dy,.039)+.018*(f.y-2*dy),z=curve(dz,.4775)+.018*(f.z-2*dz);
   const top=Math.abs(no.getY(i))>.5,end=Math.abs(no.getX(i))>.5;
   uv.setXY(i,.5+flip*(end?z:x*.536)+.015*index,top?.5-z*.942:.32+.25*index+y*1.22);
   a.setXYZ(i,x,y,z);no.setXYZ(i,f.x,f.y,f.z)
  }
  return g
 }
 // После ночной эвакуации часть выпечки уже разобрали. Три разные выкладки.
 // Сорт, центр, ширина, глубина, высота, поворот и оттенок.
 const trays=[
  [['wheat',-.51,.972,.572,.314,.188,-.22,0xfff5e8],['baton',.204,.892,.635,.224,.132,.109,0xf3c998],
   ['oat',.656,.994,.285,.28,.151,.72,0xe4b389],['baton',-.26,1.371,.688,.207,.135,-.171,0xfff2ce],
   ['wheat',.431,1.34,.441,.287,.171,.255,0xecc194]],
  [['rye',-.587,.912,.395,.367,.21,.69,0xfff7df],['rye',-.489,1.354,.443,.273,.145,-.24,0xffdbac],
   ['oat',-.068,1.195,.265,.281,.153,-.63,0xffd394],['wheat',.426,1.271,.525,.286,.167,.327,0xf7d9b2]],
  [['oat',-.663,.96,.293,.283,.143,-.8,0xfbd1a1],['baton',-.235,1.229,.588,.215,.157,1.18,0xe5b488],
   ['baton',.12,1.133,.672,.199,.129,1.224,0xffe4ca],['rye',.534,.897,.394,.334,.198,.34,0xfffcf7],
   ['oat',.597,1.312,.316,.276,.142,.1,0xf0b98b]]
 ];
 for(let k=0;k<3;k++){
  const x=.93+1.94*k;
  put(breadboard(k),x,1.12,1.137,1,1,1,[0xf5e2c8,0xfff6ef,0xdac4a8][k],k===1?'grain':'maple');
  for(const [id,offset,Z,w,d,h,yaw,color] of trays[k]){
   const seed=rr()*8,X=x+offset;
   const loaf=new T.SphereGeometry(.5,44,26),a=loaf.attributes.position,u=loaf.attributes.uv;
   const phi=id==='baton'?.12*Math.sin(seed):id==='wheat'?.43*Math.sin(seed):seed;
   const tu=Math.cos(phi),tv=Math.sin(phi);
   for(let q=0;q<a.count;q++){
    let px=a.getX(q),py=a.getY(q),pz=a.getZ(q);
    const ripple=Math.sin(14*px+seed+3*pz)*Math.cos(11*pz+.8*seed);
    const b=1+.044*ripple+.062*px*Math.sin(seed);
    const high=Math.max(0,py*2);
    let up=py<0?Math.max(-.32,py*1.27):py*1.27+.019*ripple;
    if(id==='wheat'){
     const cut=(px-pz)*3.16+.3*seed;
     up-=.043*high*Math.pow(.5+.5*Math.cos(cut*2*pi),5)
    }else if(id==='baton'){
     up-=.045*high*Math.exp(-150*(pz-.045*Math.sin(px*5+seed))**2)
    }
    const length=id==='baton'?1+.63*px*px:id==='rye'?.992:1+.073*Math.cos(px*6);
    a.setXYZ(q,px*b,up,pz*b*length);
    const reach=1.135-.28*high;
    const v=.5+(id==='baton'?.04:.086)*Math.cos(seed);
    u.setXY(q,.5+.062*Math.sin(seed)+(tu*px-tv*pz)*reach,v-(tv*px+tu*pz)*reach)
   }
   loaf.computeVertexNormals();
   put(plane,X+.004,Z-.004,1.178,w*1.22,1,d*1.32,0xffffff,'crumbShade',-H,yaw);
   put(loaf,X,Z,1.175+.32*h,w,d,h,color,id,0,yaw)
  }
  // Крошки на освободившихся местах и вдоль передней кромки.
  for(let i=0;i<38;i++){
   const a=(rr()-.5)*1.63,z=.68+rr()*(k===1?.36:.14),r=.003+rr()**2*.011;
   round(x+a,z,1.177+r*.16,r*1.55,r,.67*r,rr()<.4?0x905124:0xeabb7e,'plain',rr()*.66,rr()*6)
  }
  for(const i of signs)for(const j of signs)box(x+i*.916,1.09+j*.447,1.36,.039,.044,.579,iron,'iron');
  box(x,1.09,1.65,1.859,.959,.041,iron,'iron')
 }
 box(-4.78,3.56,1.69,3.31,2.16,3.35,0x855d4a,'clay');coll(-4.78,3.56,0,3.31,2.16,3.35);
 for(const y of [1.023,1.984]){
  box(-4.78,2.451,y,2.76,.153,.736,iron,'iron');
  box(-4.78,2.369,y,2.575,.061,.566,ink,'iron');
  pipe([-5.58,2.187,y+.07],[-4.02,2.187,y+.07],.063,zinc)
 }
 box(-4.78,3.61,3.914,1.124,.995,1.691,0x393732,'iron');
 for(const x of [-1.2,1.266,3.771]){
  for(const i of signs)box(x+i*.927,4.28,1.277,.143,.52,2.433,0x6a5440,'wood');
  for(let j=0;j<5;j++)box(x,4.28,.374+j*.484,1.913,.786,.077,0x9d7e5b,'wood');
  coll(x,4.28,0,1.89,.78,2.5)
 }
 for(let i=0;i<5;i++){
  const x=5.9-i*.496;
  round(x,3.3,.47,.58,.608,.943,0xab997f,'clay',0,.2,.071*rr());
  rod(x,3.3,.942,.109,.115,.154,0xb8a78d,'clay')
 }
 coll(4.92,3.3,0,2.45,.54,1.051);
 for(let i of [-3,2]){
  pipe([i,-1.44,4.613],[i,-1.44,3.377],.022);
  glow(i,-1.44,3.29,.327,.172)
 }
 finish('Пекарня Мусы');
 // Шарнир ложки в точке крепления бечёвки. Один отсчёт времени у обоих игроков.
 base(0,0,0);
 pipe([0,0,0],[0,0,-.242],.005,oak);
 round(0,0,-.217,.027,.017,.026,oak,'wood');
 box(0,0,-.337,.026,.012,.211,0xa5a79d,'iron');
 round(0,0,-.465,.119,.041,.166,0xbbbbb1,'iron',.04,0,.06);
 round(0,-.008,-.46,.094,.039,.136,0x8a8a7e,'iron');
 const spoon=finish('Ложка на бечёвке');spoon.position.set(133.856,-46.027,-369.745);
 function knock(t){
  const v=t>=0&&t<2.8?t:999;
  spoon.rotation.x=v<3?Math.min(.016,-.077+.49*Math.sin(21*v)*Math.exp(-5*v)):-.077;
  spoon.rotation.z=v<3?-.057+.067*Math.sin(12*v)*Math.exp(-2.1*v):-.057
 }
 knock(999)

 // «Хлебная». Бетонный павильон с металлическим козырьком, лавка и качели.
 base(120,367,-48);
 const petrol=0x35606a;
 box(0,0,.012,6.37,2.77,.208,0x999589,'stone');coll(0,0,-.08,6.37,2.77,.196);
 box(0,1.11,1.35,5.98,.22,2.45,0xccc5b2,'wall');coll(0,1.11,.1,5.98,.22,2.45);
 box(0,.962,.554,5.989,.093,.889,petrol,'wall');
 for(const i of signs){
  const a=i*2.917;
  box(a,.445,1.331,.16,1.52,2.49,0xcbc3ad,'wall');
  coll(a,.445,.099,.16,1.52,2.49);
  box(a,.444,.573,.192,1.55,.94,petrol,'wall');
  box(a,-.811,1.401,.092,.098,2.565,petrol,'iron');coll(a,-.811,.104,.17,.17,2.565);
  link([a,-.835,2.057],[a,-.184,2.512],.069,petrol,'iron',true);
  for(let j=0;j<5;j++)box(a+.106*i,.41,.188+j*.155,.032,1.419,.038,0xb9bfa6,'stone')
 }
 // Двухцветная полоса мелкой керамической плитки.
 for(let i=0;i<35;i++){
  const x=-2.718+.159*i;
  box(x,.963,1.156,.149,.073,.149,i%3?petrol:0xe0d7b4,'stone',0,0,i%3?0:pi/4);
  box(x,.965,1.337,.149,.073,.106,i%3?0xd3b973:petrol,'stone')
 }
 box(0,-.111,2.57,6.505,2.925,.212,0x8f9488,'stone',-.043);
 box(0,-1.53,2.596,6.563,.131,.416,petrol,'iron');
 box(0,-1.57,2.413,6.585,.157,.045,0xe4dbc1,'iron');
 box(0,-1.537,2.825,4.257,.096,.613,iron,'iron');
 sign('bus',0,-1.606,2.825,4.217,.597);
 for(let i=0;i<3;i++)box(0,.533+i*.134,.613,4.52,.119,.078,0x947556,'wood');
 for(let i=0;i<2;i++)box(0,.841,.913+i*.144,4.52,.089,.126,0x755c43,'wood');
 for(let x of [-1.993,0,1.993]){
  box(x,.649,.339,.132,.427,.479,iron,'iron');
  box(x,.908,.824,.078,.061,.57,iron,'iron')
 }
 coll(0,.673,.111,4.453,.521,.998);
 barrel(3.612,.295,0,petrol);
 // Отдельная балка на двух парах раскосов. Бумага прилипла к пластине на цепи.
 base(110.54,367,-48);
 const oldPaint=0x695f49;
 for(let i of signs){
  for(let j of signs){
   const x=i*1.758,n=j*.913;
   pipe([x,n,0],[x,0,2.729],.093,petrol);
   rod(x,n,.079,.243,.243,.229,0x81796a,'stone')
  }
  pipe([i*1.758,-.453,1.366],[i*1.758,.453,1.366],.049,petrol);
  coll(i*1.758,0,0,.119,1.931,2.67)
 }
 pipe([-1.958,0,2.711],[1.958,0,2.711],.118,oldPaint);
 for(let a of [-.839,.839]){
  for(const i of signs){
   const x=a+i*.371;
   pipe([x,0,2.716],[x,.032,.636],.026,iron);
   pipe([x,0,2.71],[x,-.178,.599],.018,iron);
   rod(x,0,2.654,.128,.128,.093,oldPaint,'iron');
   box(x,.146,.837,.042,.045,.616,petrol,'iron',-.058)
  }
  box(a,-.017,.576,.845,.42,.055,0x9b784f,'wood');
  box(a,.151,.923,.82,.044,.297,petrol,'iron',-.058);
  coll(a,0,.541,.871,.474,.597)
 }
 // Бумажный листок остаётся частью декора, оригиналы улик поставляет STORY.
 const paper=0xc9bea5;
 box(.836,.077,1.067,.465,.029,.618,paper,'clay',.058,.014,-.108);
 sign('sheet',.817,.04,1.244,.434,.122,0,-.108);
 mats.memo=std({vertexColors:true,map:ChapterFinish.pieces.memo,roughness:.91,envMapIntensity:.22});
 put(plane,.826,.048,1.014,.37,1,.324,0xfff6da,'memo',.058,.014,-.108);
 for(let j=0;j<21;j++)rr();
 box(.872,.043,.769,.467,.086,.059,0xc1b79e,'clay',.443,0,-.108);
 finish('Остановка Хлебная');

 // Склад, за которым с дороги не видно микроавтобуса.
 base(119.25,344.95,-48,pi);
 const storeW=17.5,storeD=11.7;
 body(storeW,storeD,5.2,0x96998c,0x645b47,null,'wall');
 roof(storeW,storeD,5.2,1.8,0x566263);
 for(let x of [-7.22,-2.94,-.13,5.492,7.548])windowSet(x,-5.85,3.968,1.711,.855,false,false,0x55605b);
 for(let x of [-5.155,2.682]){
  box(x,-5.98,1.698,3.679,.396,3.466,0x39372f,'wood');
  for(const s of signs){
   const p=x+s*.863;
   box(p,-6.117,1.65,1.71,.13,3.29,0x48625c,'roof');
   for(let i=0;i<6;i++)box(p-.705+i*.286,-6.19,1.635,.058,.051,3.182,0x526359,'iron');
   for(let j of signs)box(p,-6.249,1.65+j*1.402,1.67,.074,.116,0x433e32,'iron');
   box(p,-6.253,1.66,.097,.074,3.122,0x564b37,'iron',0,0,s*.487);
   pipe([x+s*.119,-6.302,1.233],[x+s*.119,-6.302,1.584],.049,0x463b30)
  }
  awning(x,-6.077,3.65,4.289,.964,0x62584a)
 }
 box(-1.372,-5.998,2.816,2.254,.083,.6,iron,'wood');
 sign('storage',-1.372,-6.047,2.816,2.166,.558,0,.015);
 box(-1.335,-5.931,1.026,1.076,.208,2.168,0x5f5241,'wood');
 for(let z=-5;z<=5;z+=2.5){
  box(8.802,z,2.681,.264,.217,5.215,0x786d5e,'stone');
  if(z<5){
   box(8.781,z+1.25,3.766,.148,1.87,.953,0x283236,'glass');
   box(8.871,z+1.25,3.766,.07,.082,1.02,0x7e897e,'iron')
  }
 }
 for(let x of [1.53,.282,-2.432])stack(x,-6.51,.005,3);
 crate(-2.432,-6.51,.466);barrel(5.57,-6.327,0);
 barrel(6.27,-6.338,0,petrol);crate(7.176,-6.509,0,.72);
 // Водосток западной стены и распределительный щит.
 box(8.939,-3.371,1.597,.427,1.163,1.251,0x536664,'iron');
 box(9.179,-3.371,1.59,.078,1.121,1.197,zinc,'iron');
 for(let j=0;j<4;j++)box(9.22,-3.37,1.89-.06*j,.061,.707,.029,ink,'iron');
 pipe([8.961,-3.238,2.122],[8.961,-3.238,4.871],.056,iron);
 finish('Склад у поворота');

 // Та же дверь, что в бою. finishDoors уже добавил дерево, ручку,
 // обе петли и крепёж. Оставляем материалы общими, а шарниры независимыми.
 const cottages=A.homes,doors=[],leaf=new T.Group();
 const model=DOORS[0].g.clone();
 model.position.set(0,.126,0);model.rotation.set(0,pi,0);
 model.scale.set(1.524/1.08,2.35/2.1,1);leaf.add(model);
 leaf.name='Дверь двора';
 mats.window=std({vertexColors:true,roughness:.23,metalness:.18,transparent:true,opacity:.2,depthWrite:false,envMapIntensity:.68});
 // Штукатурка и окрашенный низ стен из жилого дома «Горного двора».
 // Свет исходной карты остаётся в бою. В посёлке отметка пола равна -48.
 const inside=mats.interior=wmat('interior'),paintRoom=inside.onBeforeCompile;
 inside.customProgramCacheKey=()=>'ch1-interior';
 inside.onBeforeCompile=shader=>{
  paintRoom.call(inside,shader);
  shader.fragmentShader=shader.fragmentShader.replace('float ht=wpS.y;', 'float ht=wpS.y+48.;')
   .replace('#include <roughnessmap_fragment>', `
    diffuseColor.rgb*=vec3(.77,.705,.64)*(.67+.33*smoothstep(.06,.51,ht))*(1.-.49*smoothstep(2.4,4.,ht));
    #include <roughnessmap_fragment>`)
 };
 // Зелёная крыша. Проход между оградой и стеной открыт с обеих сторон.
 base(38,314,-48);
 body(14,9,4.8,0xd1b58e,0x7b6751,.12);
 roof(14,9,4.8,4.126,0x39744a);
 for(const x of [-5.103,-2.519,2.772,5.265])windowSet(x,-4.5,1.865,1.358,1.711,false,true,white);
 entrance(.12,-4.5,0x38594d,false);awning(.12,-4.56,3.131,3.283,1.74,0x35644d);
 for(const s of signs){
  box(.12+s*1.343,-5.987,1.511,.135,.135,3.063,oak,'wood');
  coll(.12+s*1.343,-5.987,0,.139,.139,3.07);
  for(let i=0;i<4;i++){
   const n=-3.481+2.24*i;
   box(7.015*s,n,1.873,.159,1.571,1.885,0xe4d9ba,'wood');
   pane(7.116*s,n,1.873,.079,1.395,1.683,0x323f3f);
   box(7.166*s,n,1.873,.063,.093,1.721,0xd0c6ae,'wood')
  }
 }
 box(-2.951,.324,8.164,.754,.853,3.435,0x825141,'clay');
 box(-2.951,.324,9.89,.928,.948,.163,0x8d8777,'stone');
 sign('home',1.447,-4.527,2.332,.416,.304);
 for(let i=0;i<4;i++)box(-4.58+3.046*i,-4.541,3.728,1.347,.141,.603,0x4c4738,'wood');
 box(-2.924,1.663,.86,2.732,1.216,.133,oak,'wood');coll(-2.924,1.663,0,2.731,1.211,.92);
 for(let i of signs)for(let j of signs)box(-2.924+1.231*i,1.663+.498*j,.466,.114,.112,.932,oak,'wood');
 box(3.68,3.72,1.295,3.27,.914,2.455,0x6a4529,'wood');coll(3.68,3.72,0,3.27,.914,2.565);
 for(let i=0;i<3;i++)box(2.622+i*1.06,3.265,1.31,1.016,.09,2.312,0x986d46,'wood');
 box(2.92,-.226,.085,3.961,3.256,.028,0x733e32,'clay');
 finish('Дом тёти Зайны');

 function furnish(w,d,j){
  // Три палитры одного комплекта. Обе стороны перегородки свободны у прохода.
  const [oak,cloth,rug,paint]=[
   [0x966647,0x45615a,0x813e31,0xa1a58c],
   [0x76513c,0x765047,0x355456,0x96abb1],
   [0x896744,0x515a68,0x815637,0xb5976b]
  ][j%3],dark=0x45352b,linen=0xddc6a0,metal=0x414747;
  const plank=(x,n,y,a,b,h,c=oak)=>box(x,n,y,a,b,h,c,'wood');
  const seat=(x,n,y,a,b,h,c=cloth)=>box(x,n,y,a,b,h,c,'clay');
  const solid=(x,n,a,b,top)=>coll(x,n,.065,a,b,top-.065);
  const L=-.29*w,B=d*.5-.705,R=w*.5-.815;
  // Кухонный шкаф под подоконником. Врезная мойка и эмалированная кастрюля.
  plank(L,B,.145,2.48,.56,.16,dark);plank(L,B,.531,2.58,.632,.67,paint);
  box(L,B,.893,2.69,.715,.059,0xd1bf9f,'stone');solid(L,B,2.69,.715,.923);
  for(let i=-1;i<=1;i++){
   plank(L+i*.846,B-.327,.536,.821,.039,.589,paint);
   box(L+i*.846+.255,B-.366,.747,.147,.049,.022,metal,'iron')
  }
  box(L-.566,B,.926,.732,.422,.012,0xa9aaa3,'iron');
  box(L-.566,B,.933,.639,.354,.008,metal,'iron');
  rod(L+.75,B,.994,.314,.314,.143,cloth,'iron');
  rod(L+.75,B,1.075,.334,.334,.023,metal,'iron');
  rod(L+.75,B,1.105,.062,.062,.041,dark);
  // Обеденный стол, кружка и табурет у торца.
  const tx=L-.37,tn=d*.207;
  plank(tx,tn,.819,1.38,.756,.074);solid(tx,tn,1.38,.756,.856);
  for(const i of [-1,1])for(const k of [-1,1])plank(tx+i*.589,tn+k*.292,.426,.074,.074,.722,dark);
  rod(tx+.24,tn,.922,.107,.107,.132,linen);
  rod(tx+.24,tn,.989,.088,.088,.004,dark);
  plank(tx+1,tn,.501,.406,.423,.068);solid(tx+1,tn,.406,.423,.535);
  for(const i of [-1,1])plank(tx+1+i*.146,tn,.268,.058,.33,.406,dark);
  // Низкий диван вдоль правой стены, две подушки и плед на одном подлокотнике.
  const sn=j%2?.59:1.05;
  plank(R,sn,.232,.841,2.156,.334,dark);
  seat(R+.353,sn,.638,.207,2.155,.568);
  for(const i of [-1,1]){
   seat(R-.081,sn+i*.476,.466,.757,.933,.158);
   seat(R-.031,sn+i*1.032,.513,.855,.162,.362);
   seat(R+.204,sn+i*.476,.711,.18,.921,.412);
  }
  seat(R-.031,sn+1.033,.703,.643,.209,.032,linen);
  seat(R-.031,sn+1.132,.528,.643,.024,.341,linen);
  solid(R,sn,.924,2.29,.922);
  // Тканая кайма и два ромба. Толщина ковра не мешает ходьбе.
  const rx=.195*w;
  seat(rx,.34,.072,2.473,3.126,.013,rug);
  seat(rx,.34,.081,2.285,2.941,.007,linen);
  seat(rx,.34,.087,2.213,2.869,.006,rug);
  for(const i of [-1,1])box(rx,.34+i*.607,.093,.652,.652,.007,paint,'clay',0,Math.PI*.25);
  // Радиоприёмник ставим в простенок между передними окнами.
  const ax=.172*w,an=-d*.5+.658;
  plank(ax,an,.388,2.12,.548,.646);plank(ax,an,.746,2.188,.59,.07,dark);
  solid(ax,an,2.188,.59,.781);
  for(const i of [-1,1]){
   plank(ax+i*.517,an+.278,.41,.999,.04,.522,oak);
   box(ax+i*.116,an+.31,.536,.115,.042,.029,0xa89160,'iron')
  }
  // Низкие мягкие тени остаются под ножками и за мебелью при смене времени суток.
  const under=(x,n,w,d)=>put(plane,x,n,.069,w,1,d,0xffffff,'floorShade',-H);
  under(ax,an,2.83,1.25);under(tx,tn,2.18,1.45);under(tx+1,tn,.82,.77);
  under(R,sn,1.62,3.11);under(L,B,3.62,1.33);
  for(const a of signs)for(const b of signs)under(tx+a*.589,tn+b*.292,.24,.23);
  plank(ax,an,.938,.573,.213,.312,dark);
  box(ax-.086,an+.11,.941,.314,.016,.204,0x9b805a,'clay');
  box(ax+.166,an+.11,.968,.121,.017,.066,linen);
  for(const i of [-1,1])box(ax+.166+.044*i,an+.128,.882,.033,.031,.033,metal,'iron');
  // Два бра на глухих участках перегородки, без новых источников света.
  for(const i of [-1,1]){
   const x=-w*.08+i*.262,n=i*d*.289;
   box(x-i*.131,n,2.083,.26,.069,.067,metal,'iron');
   rod(x,n,2.182,.201,.201,.183,0xf9d69a,'light');
   rod(x,n,2.283,.231,.231,.032,metal,'iron')
  }
 }

 function entrance(dx,front,trim,reverse){
  for(const s of signs){
   box(dx+s*.859,front+.104,1.335,.173,.47,2.597,trim,'wood');
   box(dx+s*.861,front-.141,1.335,.202,.049,2.592,0xb19d7c,'wood')
  }
  box(dx,front+.082,2.57,1.929,.47,.184,trim,'wood');
  box(dx,front-.249,.014,2.209,1.122,.186,0xa29887,'stone');
  coll(dx,front-.249,0,2.209,1.122,.106);
  const hinge=point(dx+.769,front+.094,0),center=point(dx,front+.094,0);
  const mesh=leaf.clone();mesh.position.copy(hinge);group.add(mesh);
  const closed=coll(dx,front+.094,.09,1.549,.127,2.414);
  const open=coll(dx+.769,front+.86,.09,.125,1.52,2.414);
  closed.disabled=true;
  const baseAngle=reverse?pi:0;mesh.rotation.y=baseAngle-H;
  doors.push({center,mesh,closed,open,baseAngle,t:1})
 }
 const skins=new Map();
 function skin(side,dir){
  const key=side?2*dir:dir;
  if(!skins.has(key)){
   const q=cube.attributes.normal,mask=i=>(side?-q.getX(i):q.getZ(i))*dir>.9;
   const split=[false,true].map(inner=>{
    const g=cube.clone();g.setIndex(Array.from(cube.index.array).filter(i=>mask(i)===inner));
    return [g,inner?'interior':'wall']
   });
   skins.set(key,split)
  }
  return skins.get(key)
 }
 function residence(w,d,h,dx,tint,trim,j){
  const f=-d/2,back=d/2,post=-w*.08;
  function wall(x,n,a,b,y,z,col=tint){
   if(a<.001||b<.001||z<=y)return;
   box(x,n,(z+y)*.5,a,b,z-y,col,'interior')
  }
  // Внешние стены с настоящими проёмами. Даже при открытом входе стёкла остаются преградами.
  const windowWidth=1.43;
  function face(side,length,windows){
   const depth=side?d:w,lower=1.045,upper=2.693;
   const place=(u,y,a,b,k,col,m,delta=0)=>{
    if(m==='wall'){
     // Разная отделка с двух сторон одной стены без дублирующих поверхностей.
     const x=side?length*(w/2-.14):u,n=side?u:length*(d/2-.14);
     const split=skin(side,length);
     for(const [shape,material] of split)put(shape,x,n,y,side?b:a,side?a:b,k,col,material);
    }
    else if(side)box(length*(w/2-.14+delta),u,y,b,a,k,col,m);
    else box(u,length*(d/2-.14+delta),y,a,b,k,col,m)
   };
   const sections=windows.map(u=>[u,windowWidth]);
   if(!side&&length<0)sections.unshift([dx,1.76,true]);
   let prev=-depth/2;
   for(const [u,a,door] of sections.concat([[depth/2,0]])){
    const from=u-a/2;
    if(from>prev+.001){
     place((from+prev)/2,(h-.12)/2,from-prev,.28,h-.12,tint,'wall');
     place((from+prev)/2,.299,from-prev,.067,.622,trim,'stone',.154)
    }
    prev=u+a/2;
    if(!a)break;
    const top=door?2.52:upper;
    place(u,(top+h-.12)/2,a,.28,h-.12-top,tint,'wall');
    if(door)continue;
    place(u,lower/2,a,.28,lower,tint,'wall');
    place(u,.299,a,.067,.622,trim,'stone',.154);
    place(u,1.867,a,.013,1.642,0x829fa3,'window',.01);
    const rim=j%2?0xd6cfb6:0xb4c1ba;
    for(const s of signs){
     place(u+s*(a/2-.037),1.866,.08,.143,1.652,rim,'wood');
     place(u,1.868+s*.788,a,.14,.075,rim,'wood')
    }
    place(u,1.865,.065,.12,1.591,rim,'wood');
    place(u,2.19,a,.12,.049,rim,'wood');
    place(u,1.018,a+.24,.507,.089,0xc6b9a3,'stone',.017)
   }
  }
  face(false,-1,[.035*w,.31*w]);face(false,1,[-.31*w,.154*w]);
  for(const s of signs){
   face(true,s,[-.232*d,.232*d]);
   coll(s*(w/2-.14),0,0,.28,d,h);
   const span=w/2-s*dx-.88;coll(dx+s*(span+1.76)/2,f+.14,0,span,.28,h);
   const l=d/2-1.03;
   wall(post,s*(1.03+l/2),.157,l,0,h-.17,j%2?0xc3b79e:0xb6bbac);
   coll(post,s*(1.03+l/2),0,.157,l,h-.17);
   box(post,s*1.016,1.31,.247,.139,2.572,trim,'wood');
   for(const u of signs)box(u*(w/2-.086),s*(d/2-.086),h/2,.236,.221,h,trim,'wood');
   box(s*(w/2-.18),0,.116,.074,d-.48,.108,trim,'wood')
  }
  wall(post,0,.157,2.06,2.48,h-.17);
  box(post,0,2.49,.254,2.128,.122,trim,'wood');
  coll(post,0,2.45,.21,2.06,h-2.45);
  coll(dx,f+.14,2.48,1.76,.28,h-2.48);
  coll(0,back-.14,0,w,.28,h);
  box(0,0,-.162,w,d,.45,0x70583f,'wood');coll(0,0,-.36,w,d,.425);
  box(0,0,h-.12,w+.147,d+.14,.24,trim,'wood');coll(0,0,h-.24,w,d,.24);
  for(let i=1;i<6;i++)box(-w/2+i*w/6,0,h-.28,.126,d,.145,trim,'wood');
  furnish(w,d,j)
 }
 cottages.forEach(([x,n,w,d,h,r],j)=>{
  const y=A.y(x,n),front=-d*.5,reverse=[33,144,193,213].includes(x);
  base(x,n,y,reverse?pi:0);
  const tint=[0xc9b79e,0xac9a75,0xbaac8e,0xc6b799,0xb89b7a,0xe3d3be][j%6];
  const trim=[0x745941,0x564738,0x47594c,0x6b5948,0x674337][j%5];
  const sheet=[0x774738,0x565f5e,0x464c4c,0x795042,0x694338,0x716657,0x865544][j%7];
  const dx=-w*.264;
  residence(w,d,h,dx,tint,trim,j);entrance(dx,front,trim,reverse);
  roof(w,d,h,r,sheet,false);awning(dx,front-.018,2.758,2.37,1.28,sheet);

  const b=2*rr()-1;
  box(.235*w*b,-.24,h+r-.27,.719,.777,1.913,brick,'clay');
  box(.235*w*b,-.24,h+r+.71,.857,.902,.141,ink,'stone');
  if(j%2===1){
   const u=.34*w;
   pipe([u,.05,h+r-.2],[u,.05,h+r+1.857],.043);
   pipe([u-.86,.05,h+r+1.7],[u+.738,.05,h+r+1.7],.055);
   for(let i=0;i<6;i++)pipe([u-.795+i*.292,-.163,h+r+1.7],[u-.795+i*.292,.263,h+r+1.7],.04)
  }
  if(j===3||j===5||j===cottages.length-1)finish(j===3?'Дома у реки':j===5?'У развилки':'Дальний квартал',j<=5)
 });

 // Гостиница на склоне. Крупные простенки, тёплый старый щит и лестничная шахта.
 base(235,482,A.y(235,482),-.41);
 body(34,14,14,0xccbda4,0x7a7061);
 box(0,0,14.156,34.74,14.728,.53,0x6b6154,'stone');
 box(13.123,1.56,14.947,6.217,8.757,2.453,0x877864,'wall');
 box(13.123,1.56,16.259,6.498,9.016,.301,iron,'iron');
 for(let i=0;i<4;i++){
  const y=1.828+3.376*i;
  box(0,-7.097,y,33.373,.275,2.143,0x293236,'glass');
  box(0,-7.657,y-1.161,34.356,1.606,.254,0x96725a,'stone');
  box(0,-8.345,y-.767,34.356,.27,.741,0xd3c4ac,'stone');
  for(let j=-5;j<=5;j++)box(j*3.285,-7.347,y,.52,1.252,3.137,0xc0b399,'wall');
  for(let j=-1;j<=1;j++)box(-17.117,j*3.416,y,.277,2.677,2.017,0x35434b,'glass')
 }
 for(let x=-11;x<=11;x+=2.75)box(x,-6.76,16.216,.147,.192,4.402,iron,'iron');
 box(0,-6.83,16.961,25.53,.327,4.679,ink,'iron');
 sign('hotel',0,-7.016,16.961,25.152,4.288,0,0,true);
 finish('Гостиница на высоте',false);

 // Ступенчатые ограды вдоль дворов. Каждое звено садится на свою высоту.
 function fence(x,n,len,across=false,h=1.37,color=0x6d624d,mode='board'){
  const count=Math.ceil(len/2.21),step=len/count;
  const paint=mode==='iron',low=mode==='stone';
  // На плоскости одно препятствие вместо отдельного на каждый пролёт.
  const ground=A.y(x,n),flat=Array.from({length:count+1},(_,i)=>{
   const t=i*step-len*.5;return Math.abs(A.y(x+(across?0:t),n+(across?t:0))-ground)<.068
  }).every(Boolean);
  if(flat){
   base(x,n,ground,across?H:0);
   coll(0,0,-.264,len,low ? .44 : .215,h+.353)
  }
  for(let i=0;i<count;i++){
   const off=(i+.5)*step-len*.5,a=x+(across?0:off),b=n+(across?off:0);
   base(a,b,A.y(a,b),across?H:0);
   const f=(rr()-.5)*.073,c=color;
   box(0,0,low?h*.5-.183:-.034,step+.017,low ? .438 : .208,low?h+.39:.519,low?color:0x756d61,'stone');
   if(low){
    box(0,0,h+.051,step-.012,.493,.117,0x887f73,'stone');
   }else{
    const cap=paint?iron:oak;
    box(-step*.5,0,h*.5,.14,.179,h+.184,cap,paint?'iron':'wood');
    box(-step*.5,0,h+.104,.161,.192,.054,iron,'iron');
    if(i===count-1)box(step*.5,0,h*.5,.14,.179,h+.184,cap,paint?'iron':'wood');
    if(paint){
     box(0,0,h*.5+.107,step-.09,.054,h-.209,c,'roof');
     box(0,0,h+.017,step-.079,.088,.054,zinc,'iron')
    }else{
     for(let j=0;j<10;j++){
      const height=h+f+rr()*.071-.158;
      box(step*((j+.5)*.1-.5),-.075,height*.5+.138,step*.093,.065,height,rr()<.11?oak:c,'wood',0,0,(rr()-.5)*.025)
     }
     for(const z of [.37,h-.229])box(0,.017,z,step,.094,.092,0x67513d,'wood')
    }
   }
   if(!flat)coll(0,0,-.264,step,low ? .44 : .215,h+.353)
  }
 }
 const cypress=0x5e6556;
 fence(125,375.98,11.51,true,1.46,cypress);
 fence(137.58,381.35,18.82,false,1.24,0x645441);
 fence(147,373.68,15.42,true,1.51,0x676653);
 fence(143.23,366.02,7.495,false,1.11,0x64513d);
 fence(109.47,369.75,8.23,false,1.01,0x726449);
 fence(95.34,365.72,9.85,true,1.29,0x776c5b);
 fence(98.5,370.57,6.33,false,1.31,0x776c5b);
 fence(105.376,375.38,13.7,false,.87,0x6f6a5d,'stone');
 fence(118.69,375.38,12.413,false,.84,0x6f6a5d,'stone');
 fence(161.22,365.189,5.94,false,1.485,0x4a5f58,'iron');
 fence(168.52,365.189,3.84,false,1.485,0x4a5f58,'iron');
 fence(158.279,372.097,13.91,true,1.52,0x4a5f58,'iron');
 fence(172,378.99,27.523,false,1.502,0x53605d,'iron');
 fence(105.683,342.487,12.354,true,1.568,iron,'iron');
 fence(119.527,336.323,27.621,false,1.706,0x6c6354,'iron');
 fence(133.269,339.374,6.114,true,1.568,0x6c6354,'iron');
 fence(143.84,336.323,21.045,false,1.663,aqua,'iron');
 fence(154.359,340.794,8.95,true,1.483,0x636454);
 fence(165.168,351.673,5.69,true,1.371,0x6b563c);
 fence(173.954,348.828,17.549,false,1.622,0x7f5743,'iron');
 finish('Огороды у развилки');
 // Два разрыва в ограде оставляют открытым выход через двор и палисадник.
 fence(31.237,305.689,10.058,false,1.035,0x766449);
 fence(44.848,305.689,9.95,false,1.147,cypress);
 fence(26.237,312.335,13.437,true,1.215,cypress);
 fence(49.79,311.536,11.676,true,1.192,cypress);
 fence(36.038,319.162,19.659,false,1.245,cypress);
 fence(55.653,313.005,4.88,false,.916,0x716859,'stone');
 fence(65.51,313.005,9.76,false,.916,0x716859,'stone');
 fence(70.34,318.758,11.45,true,1.48,0x5d594e,'iron');
 fence(28.61,290.482,11.15,false,1.459,0x6e5846);
 fence(43.49,290.482,8.43,false,1.477,0x6e5846);
 fence(85.578,347.584,12.204,true,1.381,0x6b573b,'iron');
 fence(78.347,341.453,14.426,false,1.381,0x6b573b,'iron');
 finish('Палисадники');

 // Старые опоры и по три провиса на пролёт. Заводская бирка, скобы, раскосы.
 const poles=[[71,307.73],[86.61,320],[90.937,340],[98.3,357.77],[114.6,365.6],[143.34,364.8],[169.9,364.77],[198.1,363.4],[225.4,360]];
 base(0,0,0);
 for(let i=0;i<poles.length;i++){
  const [x,n]=poles[i],y=A.y(x,n),top=y+7.69;
  rod(x,n,y+3.711,.233,.233,7.976,0x635544,'wood');coll(x,n,y,.236,.236,7.73);
  box(x,n-.122,y+1.037,.23,.219,2.438,0x7d7a6c,'stone');
  for(const dy of [.77,1.92,2.14])box(x,n-.066,y+dy,.283,.383,.054,iron,'iron');
  box(x,n,top-.203,.11,1.55,.094,iron,'iron');
  for(let s of signs)pipe([x,n,top-.78],[x,n+s*.57,top-.208],.043);
  for(let s of [-.658,0,.658]){
   rod(x,n+s,top-.029,.132,.132,.25,0xafa895,'iron');
   rod(x,n+s,top-.028,.19,.19,.081,0xaba58e,'stone');
   if(i>0){
    const [a,b]=poles[i-1],ya=A.y(a,b)+7.767,step=9;
    const spot=t=>[a+t*(x-a),b+s+t*(n-b),ya+(top+.077-ya)*t-(.55+.11*s)*4*t*(1-t)];
    for(let k=0;k<step;k++)link(spot(k/step),spot((k+1)/step),.028,0x24231e,'plain',true)
   }
  }
  if(i%2===0){
   pipe([x,n,y+5.869],[x+.19,n-1.737,y+6.219],.081);
   pipe([x,n,y+5.341],[x+.11,n-1.079,y+6.049],.046);
   box(x+.184,n-1.651,y+6.146,.371,.813,.115,0x585849,'iron',-.164);
   box(x+.184,n-1.651,y+6.081,.289,.669,.074,0xa49a7c,'glass',-.164)
  }
 }
 finish('Линия электропередачи',false);

 // Глухой двор у пекарни, дровница, место для разгрузки склада.
 base(0,0,-48);
 leanTo(143.361,368.294,4.664,2.046,2.376,0x534d42);
 box(143.391,369.142,1.062,3.953,.084,2.645,0x534639,'wood');
 coll(143.368,368.339,0,4.112,1.868,2.567);
 for(let i=0;i<8;i++){
  const width=3.754-.08*i,offset=(rr()-.5)*.153,depth=.915+rr()*.355;
  const tone=i%2?0x685341:0x746148;
  box(143.357+offset,368.371,.124+i*.197,width,depth,.19,tone,'wood',0,0,rr()*.011);
  for(let j=0;j<width/.196;j++){
   const r=.151+rr()*.047;
   rod(143.451+offset-width*.5+.194*j,368.371-depth*.5,.128+i*.197,r,.179,.031+rr()*.174,j%3?0x9c7958:0xae946c,'wood',H)
  }
 }
 barrel(146.316,368.801,0,petrol);
 leanTo(131.7,348.25,5.441,3.34,3.047,0x56534d);
 for(let i of signs){
  coll(131.7+i*2.324,348.25,0,.139,3.04,3.11);
  box(131.7+i*2.324,348.25,1.484,.121,2.964,2.911,0x6b756c,'roof')
 }
 box(131.7,349.76,1.58,4.736,.105,3.242,0x534d41,'wood');
 coll(131.7,349.76,0,4.741,.126,3.24);
 for(let j=0;j<3;j++)stack(130.32+j*1.278,349.108,0,j===1?5:3);
 for(let x of [130.272,131.624,132.892])crate(x,349.109,x>131&&x<132?.764:.46,1.058);
 crate(132.937,347.902,0,.94);
 barrel(134.867,348.315,0);
 finish('Дрова и хозяйственный навес');
 // Маска положений створок передаётся только при входе участника или смене положения.
 let mask=0;
 function setDoors(next,instant=false){
  mask=next&((1<<doors.length)-1);
  doors.forEach((q,i)=>{
   const shut=!!(mask&(1<<i));
   q.closed.disabled=!shut;q.open.disabled=shut;
   if(instant){q.t=shut?0:1;q.mesh.rotation.y=q.baseAngle-H*q.t}
  })
 }
 function swing(dt){
  for(const q of doors){
   const t=q.closed.disabled?1:0;
   if(q.t===t)continue;
   q.t=clamp(q.t+dt*3.8*(t===1?1:-1),0,1);
   q.mesh.rotation.y=q.baseAngle-H*sm(q.t)
  }
 }
 return {doors,setDoors,swing,get mask(){return mask},spoon:[133.856,-369.745,1.5],leave:[166,-494,1.1],knock}
}
