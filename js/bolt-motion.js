// Траектории рук и оружия, время в долях штатного цикла выстрела или перезарядки.
const BoltRig=(()=>{
 const uses=id=>id==="awp"||id==="kar98";
 const ramp=(t,a,b)=>sm((t-a)/(b-a));
 const arc=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
 const turn=V3(0,0,1);
 const clipTime=(w,g)=>w.fireT*g.rpm/60;
 const count=w=>w.feedCount||1;
 const insertAt=(w,i)=>.255+(i+.71)*.477/count(w);
 function startReload(w,g){
  w.feedCount=Math.min(g.mag-w.ammo.smg,w.res);
  w.feedDone=0;
 }
 function reset(){W_.cast=W_.spent=null;W_.feedDone=W_.feedCount=0;W_.boltReload=null;hide();if(flying)flying.visible=false}
 function reload(w,g,dt){
  const aw=g.id==='awp',e=w.empty?RT.smg.e:RT.smg.n,r=g.pitch;
  const last=w.rel;
  w.rel+=dt/(w.empty?g.relE:g.rel);
  const q=w.rel,cross=t=>last<t&&q>=t;
  const add=n=>{n=Math.min(n,w.res,g.mag-w.ammo.smg);w.ammo.smg+=n;w.res-=n};
  // Сохраняем события и звуковой банк 2.4.7. Все смещения привязаны к фазам.
  if(cross(Math.min(e.take,e.gone)))play(aw?'magout':'boltpull',{r,rv:.055});
  if(cross(e.put-.03))play('magin',{r,rv:.055});
  if(aw){
   if(w.empty&&cross(.111))dropMag();
   if(cross(e.put)){add(w.feedCount);gunJolt([0,.31,.05],[.69,0,.52])}
   if(w.empty&&cross(.63))play('boltpull',{r});
   if(w.empty&&cross(.87))play('boltgo',{r,rv:.07});
  }else{
   // Количество движений и пополнение совпадают при любом остатке в резерве.
   while(w.feedDone<w.feedCount&&q>=insertAt(w,w.feedDone)){
    add(1);w.feedDone++;gunJolt([0,-.092,.015],[-.28,.03,.18])
   }
   if(cross(.67))play('magin',{r:1.3,v:.51});
   if(cross(.878))play('boltgo',{r,rv:.06})
  }
  if(w.spent===g.id&&cross(aw?.69:.168))w.cast=g.id;
  if(q>=1)w.rel=0
 }
 // Выход из оптики только для руки и камеры. Ввод мыши и попадание остаются штатными.
 function eye(w,g){
  const p=clipTime(w,g);
  if(w.rel)return 1-ramp(w.rel,0,.068);
  return w.bolt?1-arc(p,.041,.237,.772,.989):1
 }
 // Затухающий отклик на удар об ограничитель, запирание и импульс выстрела.
 function kick(t,f=49){
  return t<0||t>.20?0:Math.sin(t*f)*Math.exp(-21*t)*(1-ramp(t,.13,.20))
 }
 function camera(w,g){
  const aw=g.id==='awp',p=w.rel||clipTime(w,g),duration=w.rel?(w.empty?g.relE:g.rel):60/g.rpm;
  const wave=t=>kick((p-t)*duration);
  const hit=kick(w.fireT,57)*(aw?1:.78);
  const pull=w.rel?(aw?(w.empty?wave(.70):0):wave(.18)):w.bolt?wave(.397):0;
  const lock=w.rel?(aw?(w.empty?wave(.87):wave(.6)):wave(.88)):w.bolt?wave(.73):0;
  cam.rotation.x+=.013*hit+.006*pull-.005*lock;
  cam.rotation.z-=.008*hit+.009*pull-.007*lock
 }
 // Перевод из слоя рук с его углом обзора в мировые координаты. Далее гильза
 // попадает в общую физику и отскакивает от земли с прежним звуком.
 function emit(w,g){
  if(w.cast!==g.id||WATCH.on)return;
  w.cast=w.spent=null;
  const p=V3(.018,.023,.016).applyMatrix4(gunG.matrix);
  p.z*=Math.tan(vcam.fov*D2/2)/Math.tan(cam.fov*D2/2);
  p.applyQuaternion(cam.quaternion).add(cam.position);
  const v=V3(rand(.82,1.04),rand(1.34,1.54),rand(.06,.17)).applyQuaternion(cam.quaternion);
  const index=shi;
  shell(p,v.add(V3(P.v.x,0,P.v.z)));
  init();
  if(!flying){
   flying=brass.children[0].clone();
   flying.geometry=flying.geometry.clone().rotateX(Math.PI/2);
   flying.material=std({color:0xaf743b,roughness:.35,metalness:.57,envMapIntensity:.52});
   scene.add(flying)
  }
  const s=shd[index];s.rifle=true;active=s;flying.position.copy(p);flying.visible=true;s.r.set(1.49,.15,-.6);s.w.set(14,22,-17)
 }
 // Верхний патрон и вытянутая стрелянная гильза живут только в слое рук.
 let round,brass,active,flying;
 function showShell(s,instance){
  if(s===active&&s.n===0){
   flying.position.copy(s.p);flying.quaternion.copy(instance.quaternion);
   instance.scale.setScalar(0)
  }else{
   if(s===active){active=null;flying.visible=false}
   instance.scale.set(.99,2.18,.99)
  }
 }
 function hide(){if(round){round.visible=false;brass.visible=false}}
 function init(){
  if(round)return;
  const m=std({color:0xc08a49,roughness:.39,metalness:.55}),jacket=std({color:0xcb804f,roughness:.4,metalness:.69});
  const turned=(p,mat)=>{
   const mesh=new T.Mesh(new T.LatheGeometry(p.map(([r,z])=>new T.Vector2(r*.001,z*.001)),18).rotateX(-Math.PI/2),mat);
   mesh.frustumCulled=false;return mesh
  };
  brass=new T.Group();brass.add(turned([[0,-25],[5.9,-25],[5.9,-23],[4.75,-23],[4.75,-21],[5.9,-20],[5.49,14],[4.1,19],[4.1,26],[3.47,26],[3.47,21]],m));
  round=brass.clone();round.add(turned([[3.95,25],[3.93,29],[3.22,34],[1.54,40],[0,43]],jacket));
  gunG.add(round,brass);hide()
 }
 function chamber(w,g,lift,travel){
  init();
  if(travel<.08)return;
  const spent=w.spent===g.id&&travel<.974;
  const mesh=spent?brass:round;
  if(!spent&&!w.ammo.smg)return;
  mesh.position.set(.004+.007*travel,.016,.002-.069*(1-travel));
  mesh.rotation.set(.088*travel,spent?-.28*travel:0,.06);
  mesh.visible=true
 }
 // Схватить шарик подушечками пальцев. Поворот запястья следует за дугой
 // рукоятки, а центр хвата остаётся привязан к подвижному затвору.
 const grip=HP([0,0,0],[-.78,.32,-.53],[.46,.78,.25],'hook',[.36,-.35,.16]);
 const opening=HP([0,0,0],[-.76,.53,-.46],[.62,.68,.19],'relax',[.355,-.385,.152]);
 const grasp=[-18,-27,-24,-60,-84,-46,-65,-89,-49,-73,-91,-52,-77,-91,-50,9,-11];
 function boltPalm(aw,lift,travel,force){
  const angle=lift*(aw?1.015:1.125),z=(aw?.084:.083)+(aw?.097:.104)*travel;
  const center=V3(aw?.064:.057,aw?-.036:-.030,z).applyAxisAngle(turn,angle);center.y+=.018;
  const h=mixP(opening,grip,force);
  h.q.premultiply(new T.Quaternion().setFromAxisAngle(turn,-.34-angle*.273));
  h.c=h.c.map((x,i)=>lerp(x,grasp[i],force));
  h.p.copy(center).sub(V3(.093,-.025,-.024).applyQuaternion(h.q));
  h.p.x+=.013*(1-force);h.p.z+=.018*(1-force);
  h.e.set(.4+.05*travel,-.346+.074*lift,.166+.056*travel);
  return h
 }
 function drive(m,aw,p,base=GP.smg.R){
  const reach=arc(p,.056,.199,.797,.958);
  const lift=arc(p,.204,.294,.687,.771);
  const travel=arc(p,.292,.395,.497,.672);
  const gripK=arc(p,.137,.203,.766,.853);
  m.bolt.rotation.z=lift*(aw?1.015:1.125);
  m.bolt.position.z=travel*(aw?.097:.104);
  const h=boltPalm(aw,lift,travel,gripK);
  const hand=mixP(base,h,reach);
  const elbow=Math.sin(reach*Math.PI);
  hand.p.x+=.037*elbow;hand.p.z+=.013*elbow;hand.p.y+=.007*elbow;
  return {hand,lift,travel}
 }
 function cycle(w,g,m,add,to,A){
  const aw=g.id==='awp',p=clipTime(w,g);
  const s=drive(m,aw,p);
  const back=kick(w.fireT,56);
  const drag=kick((p-.398)*60/g.rpm),shut=kick((p-.69)*60/g.rpm);
  const cant=arc(p,.082,.292,.728,.947);
  const wt=aw?1:.87;
  to([-.012,-.122,-.535,.061,-.452,.284],cant*wt);
  add([-.005*s.lift,.006*s.lift,-.029*s.lift,.031*s.lift,-.043*s.lift,.064*s.lift],wt);
  add([-.009,.001,.013,.016,-.021,-.051],s.travel*wt);
  add([.002,.008,.014,.026,-.013,.045],drag);
  add([-.003,-.005,-.009,-.032,.013,-.043],shut);
  add([.005,.013,.041,.101,.012,-.042],back*wt*(1-.61*A));
  if(p>.282&&p<.69)chamber(w,g,s.lift,s.travel);
  return s.hand
 }
 // AWP. При непустой смене ладонь уносит магазин. Пустой отделяется
 // и попадает в физический мир, левая рука уже идёт за свежим.
 const magHand=HQ([-.041,-.124,-.022],[-.563,.338,.559,.504],
  [-12,-17,-28,-50,-50,-41,-61,-65,-39,-57,-64,-49,-68,-70,-44,-6,6],[-.35,-.46,.034]);
 const lowered=HP([0,0,0],[.73,.38,-.32],[-.65,.52,-.56],'hold',[-.39,-.44,.026]);
 lowered.p.set(-.112,-.305,-.018);
 const stepOff=HP([-.092,-.081,-.106],[.74,.34,-.64],[-.61,.74,-.16],'relax',[-.334,-.419,.006]);
 function carry(m,x,y,z,a,b,c){
  const mag=m.mag;mag.position.set(x,y,z);mag.rotation.set(a,b,c);
  const h=cp_(magHand);
  h.p.applyQuaternion(mag.quaternion).add(mag.position);h.q.premultiply(mag.quaternion);
  h.e.addScaledVector(mag.position,.3);return h
 }
 function changeMag(w,g,m,add,to){
  const q=w.rel,empty=w.empty,b=empty?.26:.43,e=empty?.47:.60;
  const support=GP.smg.L;
  const pick=empty?.082:.16;
  const peak=arc(q,.004,.168,e+.006,e+.185);
  const pull=arc(q,pick-.05,pick+.033,pick+.041,pick+.167);
  to([.054,-.056,-.411,.324,.214,-.77],peak);
  add([.009,-.017,.012,-.042,.033,-.066],pull);
  add([-.018,.026,-.008,.074,.002,-.018],arc(q,e-.035,e,e+.006,e+.052));
  let hand=support;
  if(q<b){
   if(empty){
    if(q<.111)carry(m,0,-.041*ramp(q,.087,.111),0,0,0,.03*ramp(q,.087,.111));
    else m.mag.visible=false;
    hand=track([[0,'support'],[.075,'stepOff'],[.18,'lowered']],{support,stepOff,lowered},q)
   }else if(q<pick){
    hand=track([[0,'support'],[.072,'stepOff'],[.126,'magHand']],{support,stepOff,magHand},q)
   }else if(q<.324){
    hand=carry(m,...key([[pick,0,0,0,0,0,0],[.209,-.004,-.089,.002,-.035,-.04,.008],
     [.258,-.039,-.159,.025,-.206,.083,-.031],[.324,-.145,-.354,.031,-.365,.314,-.15]],q))
   }else{
    m.mag.visible=false;hand=lowered
   }
  }else if(q<e){
   const u=(q-b)/(e-b);
   hand=carry(m,...key([[0,-.148,-.366,.078,.33,-.28,.15],
    [.42,-.044,-.146,.027,.12,-.157,.06],[.68,-.008,-.095,.005,.05,-.022,.02],[.967,0,-.002,0,0,0,0],[1,0,0,0,0,0,0]],u))
  }else{
   const slip=nud(magHand,-.04,-.009,.012);slip.c=FC.relax;
   hand=track([[e,'magHand'],[e+.026,'magHand'],[e+.055,'slip'],[e+.093,'stepOff'],[e+.164,'support']],{support,slip,stepOff,magHand},q)
  }
  if(empty){
   const p=key([[0,0],[.537,.008],[.63,.219],[.696,.393],[.768,.545],[.873,.745],[.99,1]],q)[0];
   const {hand:right,lift,travel}=drive(m,true,p);
   if(p>.28&&p<.69)chamber(w,g,lift,travel);
   to([-.013,-.108,-.57,.052,-.456,.281],arc(q,.524,.655,.856,.973));
   add([-.007,.002,.014,.023,-.018,-.04],travel);
   add([.002,.006,-.012,-.036,.015,-.068],kick((q-.87)*g.relE));
   return {left:hand,right}
  }
  return {left:hand,right:GP.smg.R}
 }
 // Kar98k. Окно коробки под трубой оптики. Подаём патроны со стороны
 // отведённой рукоятки, дожимаем большим пальцем, возвращаемся к затвору.
 const pinch=HP([0,0,0],[-.88,.39,-.33],[.34,.93,-.14],'hold',[.382,-.34,.167]);
 pinch.c=[-11,-33,-31,-46,-54,-42,-52,-60,-43,-66,-78,-48,-70,-83,-50,6,1];
 function charge(w,g,m,add,to){
  const q=w.rel,n=count(w),u=clamp((q-.255)/.477*n,0,n),slot=Math.min(n-1,Math.floor(u)),v=u-slot;
  const t=key([[0,0],[.08,.21],[.181,.407],[.725,.504],[.815,.566],[.877,.756],[.99,1]],q)[0];
  const k=arc(q,.178,.257,.731,.807),work=arc(q,.013,.188,.798,.952);
  const {hand,lift,travel}=drive(m,false,t);
  to([-.045,-.108,-.548,.072,-.51,.643],work);
  add([-.006,.001,.004,.015,-.022,-.055],travel);
  add([.003,.005,-.015,-.04,.015,-.05],kick((q-.877)*(w.empty?g.relE:g.rel)));
  if(t>.28&&t<.69&&(q<.212&&w.spent===g.id||q>.762))chamber(w,g,lift,travel);
  const palm=mixP(pinch,pinch,0);
  // Между загрузками пальцы отступают, не проходя сквозь трубу оптики.
  const reloadPos=key([[0,.16,-.284,.089,.36,-.45],[.335,.091,.026,.044,.106,-.394],
   [.537,.037,.021,.004,.038,-.102],[.71,.003,.012,-.004,0,0],[.798,.017,.027,-.002,.02,0],[1,.16,-.284,.089,.36,-.45]],v);
  const [x,y,z,a,b]=reloadPos;

  palm.q.premultiply(new T.Quaternion().setFromAxisAngle(turn,.17*Math.cos(v*Math.PI*2)));
  const press=arc(v,.46,.684,.727,.92);
  palm.p.copy(V3(x,y,z)).sub(V3(.104,-.042,-.028).applyQuaternion(palm.q));
  palm.c[0]-=12*press;palm.c[1]-=18*press;palm.c[4]+=18*press;
  if(q>.255&&q<.732&&v>.007&&v<.717){
   init();round.position.set(x,y,z);round.rotation.set(a,b,0);round.visible=true
  }
  if(q>.255&&q<.732)add([-.002,-.008,-.004,-.024,.008,-.018],press);
  const right=mixP(hand,palm,k);
  right.p.x+=.043*Math.sin(k*Math.PI);
  return {left:GP.smg.L,right}
 }
 function pose(w,g,m,add,to,A){
  m.bolt.rotation.z=0;m.bolt.position.z=0;
  const aw=g.id==='awp';
  if(m.feed)m.feed.visible=w.ammo.smg>0||w.rel>0&&w.rel>=.26;
  if(w.rel>0){
   if(w.fireT<.19)add([.003,.016,.037,.089,.014,-.04],kick(w.fireT,57));
   return aw?changeMag(w,g,m,add,to):charge(w,g,m,add,to)
  }
  const right=w.bolt&&!w.next&&w.sw>.85?cycle(w,g,m,add,to,A):GP.smg.R;
  return {left:GP.smg.L,right}
 }
 return {uses,reset,hide,pose,eye,camera,startReload,reload,emit,showShell}
})();
