// Координаты веток изолированы от коллизий боевых карт. Общее состояние
// диалогов, действий и сохранений остаётся у STORYCORE, движения передаются отдельно.
window.CH1=(()=>{
 const A=Layout,scene=new T.Scene(),view=new T.PerspectiveCamera(65,16/9,.033,950),cab=new T.Group();
 scene.add(cab);view.rotation.order='YXZ';
 const api={active:false,seat:0,ready:false,init,activate,deactivate,tick,render,height,wait,held,tap,mute,blocked,footstep,dust,integrate,armed:false,tryMantle,radarBlocks:()=>blocks,get climb(){return climb},get doorMask(){return (town?.mask||0)+65536*(mountain?.mask||0)},get suv(){return vehicle}};
 const blocks=[],solid=(x,n,b,w,d,h,branch='')=>{const block={x,n,b,w:w/2,d:d/2,h,branch};blocks.push(block);return block};
 const {sin,cos,atan2,hypot,abs,PI}=Math;
 const guide=document.createElement('div');guide.id='stGuide';$('story').append(guide);
 const pauseBox=document.createElement('div');pauseBox.id='stHold';pauseBox.hidden=true;pauseBox.setAttribute('role','status');pauseBox.innerHTML='<b>Пауза</b><p></p>';$('story').append(pauseBox);const pauseText=pauseBox.lastChild;
 let weather,driver,cast,town,mountain,vehicle,bus,paths,hotel,guards,partner,route,grit,built=false,noise,travel=0,lastTap=-99,nextSend=0;
 let yaw=0,pitch=0,focus=0,turnTime=-99,pose=null,where='',saved=0;
 // Короткие титры без нового шага в сценарии. Не сдвигают реплики или 14 секунд записи.
 const intro=document.createElement('aside');intro.id='stIntro';
 const caption=['small','strong','span'].map(tag=>{const el=document.createElement(tag);intro.append(el);return el});
 $('story').insertBefore(intro,$('stItem'));
 let arrived=-1,nextLeave=0;
 function brief(s,ready){
  let label;
  if(ready&&!s.end&&!STORY.item&&!s.votes&&G.state==='play'){
   if(s.scene==='S01'){
    if(travel>=1.9&&travel<8.9)label=['05:47     /     ВЕРХНИЙ КЛЮЧ','Группа «Второй»',
     api.seat?'Вы — Максим. За рулём Аслан.':'Вы — Аслан. Рядом с вами Максим.'];
    else if(travel>=10.2&&travel<17.9)label=['НОЧНАЯ ЭВАКУАЦИЯ','Оползень перекрыл реку','Пока вывозили жителей, пропали двое спасателей.'];
    else if(travel>=19.2&&travel<27.6)label=['ЗАДАЧА ГРУППЫ','Найти Рудина и Беляева','Они проверяли гостиницу «Высота».']
   }else if(s.scene==='S03'&&!vehicle.riding&&G.t-arrived>.85&&G.t-arrived<9.5&&!act&&!s.run){
    label=['ОСТАНОВКА «ХЛЕБНАЯ»','Найти Рудина и Беляева','К гостинице ведёт тропа слева от пекарни.']
   }
  }
  if(label&&intro.dataset.cue!==label[0]){
   intro.dataset.cue=label[0];label.forEach((text,i)=>caption[i].textContent=text)
  }
  intro.classList.toggle('shown',!!label)
 }
 function streetHint(s){
  if(act)return '';
  const n=-P.p.z,x=P.p.x;
  if(n>=380)return '';
  if(x<103||x>154||n<350)return '';
  if(n>372&&x<130)return 'К гостинице  ·  Пройдите по тропе вдоль пекарни';
  if(n<363.9&&x<128.4){
   if(!s.f.bags)return 'По пути можно осмотреть вещи в микроавтобусе';
   if(!s.f.cover)return 'Можно взять чехол с машинки тёти Зайны'
  }
  if(n>364&&x>130.7&&x<147&&n<371){
   if(!s.f.spoon)return 'У красной двери можно осмотреть противень';
   if(!s.f.knocked)return 'Можно постучать ложкой или идти дальше'
  }
  return intro.classList.contains('shown')?'':'К гостинице «Высота»  ·  Тропа слева от пекарни'
 }
 const runs={};let duration=0;
 for(const s of TISHINA1.scenes.slice(0,2))runs[s.id]=s.scripts.main.map(b=>{const a=duration;duration+=STORYCORE.base(b);return a});STORYCORE.voice.cab=true;
 const previous=NET.event;
 NET.event=function(p,k,d){
  if(k==='chRide'){if(api.active)vehicle?.receive(p,d);return}
  if(k==='ch1door'){
   if(!api.active||!town||!(Number.isInteger(d)||Array.isArray(d)&&d.length===2&&d.every(Number.isInteger)))return;
   if(NET.host&&p.chapter&&Number.isInteger(d))turnDoor(d,p);
   else if(!NET.host&&p.id===NET.hid&&Array.isArray(d)){town.setDoors(d[0]);mountain.setDoors(d[1])}
   return
  }
  if(k==='ch1resume'){if(api.active)partner?.receive(p,d);return}
  if(k==='ch1guard'){if(api.active)guards?.receive(p,d);return}
  if(k!=='ch1')return previous.call(this,p,k,d);
  if(!api.active||!Array.isArray(d)||(d.length!==8&&d.length!==17)||!d.slice(1).every(Number.isFinite))return;
  if(d[16]&&d[16]!==p.footAt&&p.chapter?.[0]===where&&d[0]===where&&G.state==='play'){
   play(stepAt(d[1],d[3]),{pos:V3(d[1],d[2],d[3]),v:d[13]>.4?.64:.35,max:24})
  }
  if(NET.host&&town&&limits()===streetBounds&&p.chapter?.[0]!==d[0])NET.ev('ch1door',[town.mask,mountain.mask]);
  p.footAt=d[16];p.chapter=d;p.chapterAt=performance.now();if(d[7]&&p.knock!==d[7]){p.knock=d[7];lastTap=G.t}
 };
 function init(){
  if(built)return;
  weather=chLand(scene,A,solid);town=buildVillage(scene,A,solid);mountain=buildChapterMountain(scene,solid);bus=buildStoryBus(scene,A,solid);
  driver=buildStoryCab(cab);paths=buildStoryPaths(scene,A,solid);
  hotel=buildHotel(scene,solid);cast=chapterCast(scene,cab,driver,hotel.handset.clone());
  guards=hotelGuards(scene,hotel,blocks,view);grit=new Fx(56,scene);
  route=buildChapterRoad(scene,solid,hotel);indexBlocks();
  STORY.on('restore',cancelClimb);
  partner=chapterPartner({height,blocked,hotel,paths,companion,route});
  vehicle=chapterDrive({bus,cab,driver,view,height,blocked,nearBlocks,limits,obstacle,partner,cancelClimb});
  const invalid=TISHINA_HOTEL.checkPoints(TISHINA_HOTEL.points);if(invalid.length)throw Error(invalid.join(' / '));
  STORY.place.S01=STORY.place.S02={spawn:[[-36, -21,0],[-35.2,-21,0]]};
  const {x,n,yaw:heading}=A.park;
  const doors=[-1.77,1.77].map(d=>[x+cos(heading)*d,-n-sin(heading)*d,-atan2(126-x,360-n)]);
  STORY.place.S03={spawn:doors,props:{...bus.props,spoon:town.spoon,tap:town.spoon,leave:town.leave}};
  STORY.on('cue',(c,fast)=>{
   if(fast)return;
   if(c==='knockDemo'){
    const core=STORY.core,cut=core.S.cut;
    for(const ms of [0,420,1900])setTimeout(()=>{if(api.active&&where==='S03'&&STORY.core===core&&core.S.cut===cut)lastTap=G.t},ms)
   }
   if(c==='silence')lastTap=G.t
  });
  STORY.on('end',()=>{const n=document.createElement('small');n.textContent=NET.on&&!NET.host?'Дождись возвращения вашей группы в лобби':'Enter   ·   Вернуться в лобби';$('stTitle').firstElementChild.append(n)});
  built=true
 }
 function activate(){
  cancelClimb();api.active=true;api.seat=NET.on&&!NET.host?1:0;api.ready=NET.auth();
  for(const q of NET.list()){delete q.chapter;delete q.knock}
  if(!noise&&AC)noise=STORYSOUND.create(AC,master,rvOut);
  town?.setDoors(0,true);mountain?.setDoors(65535,true);vehicle?.reset();partner?.reset();pose=null;solo=null;where='';travel=nextLeave=0;lastTap=-99;nextSend=0;met=false;
  act=null;mdx=mdy=0;focus=yaw=pitch=0;turnTime=-99;
  saved=R.shadowMap.autoUpdate;guide.textContent='';intro.classList.remove('shown')
 }
 function deactivate(){
  if(!api.active)return;cancelClimb();guards?.reset();api.active=false;R.shadowMap.autoUpdate=saved;mute();STORY.close();
  document.body.dataset.m=SET.mode;act=null;mdx=mdy=0
 }
 // Вдвоём без напарника играть нельзя: обрыв связи, выход или тишина дольше восьми секунд останавливают игру.
 let met=false;
 function missing(){
  if(!STORY.duo)return false;
  const p=NET.on&&!NET.gone&&NET.list()[0];
  return !p||!p.chapter||performance.now()-p.chapterAt>8000
 }
 function wait(){return STORY.duo&&(!api.ready||missing())}
 function held(){return api.active&&wait()}
 function notice(){
  const gone=met&&wait(),name=NET.list()[0]?.name;
  const text=!gone?'':!NET.on?'Комната закрылась. Прохождение сохранено. Нажми Esc и вернись в меню.':
   NET.gone?'Связь с хозяином прервалась. Пробую вернуться…':
   (name?'Нет связи с игроком '+name+'.':'Напарник вышел.')+' Игра продолжится, когда напарник вернётся. Код комнаты: '+NET.room;
  if(pauseText.textContent!==text){pauseText.textContent=text;pauseBox.hidden=!text}
 }
 function tap(){lastTap=G.t;nextSend=0}
 // От фургона до ворот шоссе идёт на восток. Интерполируем его ось
 // по x один раз на метр, чтобы подошвы и шины стояли на асфальте.
 const center=[];
 for(let x=106;x<=336;x++){
  const i=A.road.findIndex(([u])=>u>=x),a=A.road[i-1],b=A.road[i];
  if(a&&b)center[x]=A.interp(a[1],b[1],(x-a[0])/(b[0]-a[0]))
 }
 function height(x,z){
  if(x>=1170&&route)return route.floor(x,z);if(x>500)return 0;
  const n=-z;
  if(x>=106&&x<336&&n>345&&n<366){
   const i=Math.floor(x),d=abs(n-A.interp(center[i],center[i+1],x-i));
   if(d<4.65)return -48+(d<3.56?.118:.085)
  }
  if(x>=105&&x<165&&n>A.turnout(x)-1.74&&n<358)return -47.935;
  if(x>=285&&mountain){
   const floor=mountain.floor(x,z);if(floor!=null)return floor
  }
  if(A.deck(x,n))return -47.92;
  return A.y(x,n)+.034
 }
 const inHall=id=>TISHINA_HOTEL.SCENES.includes(id);
 const onRoad=id=>TISHINA_ROAD.inHotel(id);
 // Двор и гостиница существуют вместе. Для проверки движения, в том числе
 // поиска пути на второй этаж, берём только препятствия соседнего участка.
 const cells=new Map(),empty=[];
 const cell=(x,z)=>Math.floor(x/4)*16384+Math.floor(z/4);
 function indexBlocks(){
  for(const b of blocks){
   if(b===bus.carBlock)continue;
   for(let i=Math.floor((b.x-b.w-1)/4);i<=Math.floor((b.x+b.w+1)/4);i++)
    for(let j=Math.floor((-b.n-b.d-1)/4);j<=Math.floor((-b.n+b.d+1)/4);j++){
     const k=i*16384+j;
     if(!cells.has(k))cells.set(k,[]);
     cells.get(k).push(b)
    }
  }
 }
 const nearBlocks=(x,z)=>{
  const group=cells.get(cell(x,z))||empty,b=bus?.carBlock;
  return b&&abs(x-b.x)<b.w+1.3&&abs(z+b.n)<b.d+1.3?[...group,b]:group
 };
 const stepAt=(x,z)=>x>500||Math.abs(x-A.hub[0])<14&&Math.abs(z+A.hub[1])<13||Math.abs(z+360)<4.6?'step_concrete':'step_dirt';
 let footAt=0;
 function footstep(volume){
  if(P.quiet)return;
  footAt=G.t;
  play(stepAt(P.p.x,P.p.z),{v:volume*.81,rv:.08})
 }
 function dust(p,d,k){
  for(let i=0;i<(k>.5?13:2);i++){
   const j=(i%2?-1:1)*rand(.19,.38),b=p.clone().addScaledVector(d,rand(.08,.82));
   b.x+=d.z*j;b.z-=d.x*j;b.y+=.036;
   grit.add({p:b,v:d.clone().multiplyScalar(rand(.5,1.35)).add(V3(j*3,.42,-j)),life:rand(.28,.62),
    s0:.08,s1:rand(.34,.64),c:p.x>500?[.42,.4,.37]:[.46,.38,.29],a:k*.43,drag:2.6,floor:p.y+.015})
  }
 }
 // Граница проходит по стенам и ограждениям, а не по последней реплике в холле.
 const atHotel=id=>inHall(id)||onRoad(id);
 function obstacle(b,x,z){
  if(b===bus.carBlock)return vehicle.overlap(x,z);
  return !b.disabled&&(where.startsWith(b.branch)||atHotel(where)&&(b.branch==='S0'||b.branch==='courtyard'))&&abs(b.x-x)<b.w+.26&&abs(b.n+z)<b.d+.26
 }
 function blocked(h,x=P.p.x,y=P.p.y,z=P.p.z){
  if(atHotel(where)&&!route.within(x,z))return true;
  if(limits()===streetBounds&&y< -49.5&&height(x,z)< -50.32)return true;
  for(const b of nearBlocks(x,z))if(b.b+b.h>y+.08&&b.b<y+h-.002&&obstacle(b,x,z))return true;
  return false
 }
 const streetBounds=A.streetBounds;
 const limits=()=>where==='S03'?streetBounds:atHotel(where)?route.extents:paths.bounds(where);
 const inside=(bounds,x,z)=>bounds&&x>=bounds[0]&&x<=bounds[1]&&-z>=bounds[2]&&-z<=bounds[3];
 // Сценарий и сетевое восстановление считают смену P.mode переходом между сценами.
 // Движение по кромке выполняем в walk, сохраняя обычные координаты и флаг опоры.
 let climb=null,reach=null;
 function cancelClimb(){if(climb)P.roll=0;climb=reach=null}
 function tryMantle(roof=null){
  const p=P.p,f=fwd(),bounds=limits();
  if(climb||P.dive||P.prone||P.mode!=='walk'||!bounds)return false;
  reach=null;
  // Сначала освободить голову над местом отрыва, затем перенести ноги за край.
  // Проверяем весь путь, чтобы нельзя было проскочить под потолком или сквозь дверь.
  for(let i=0;i<=8;i++){
   const d=.44+i*.075,x=p.x+f.x*d,z=p.z+f.z*d;
   if(!inside(bounds,x,z))break;
   for(const b of nearBlocks(x,z)){
    if((roof&&b!==roof)||!obstacle(b,x,z)||b.w<.14||b.d<.14||b.h>2.31&&!b.roof)continue;
    if(abs(x-b.x)>b.w-.085||abs(z+b.n)>b.d-.085)continue;
    const y=b.b+b.h,up=y-p.y;
    if(up<.38)continue;
    if(up>2.3){
     // У высокой крыши сначала обычный прыжок. На взлёте повторно проверяем зацеп.
     if(b.roof&&up<2.98&&P.ground&&!P.cr)reach=b;
     continue
    }
    const clear=h=>{
     for(let j=0;j<=Math.ceil(up/.08);j++)if(blocked(h,p.x,Math.min(y,p.y+j*.08),p.z))return false;
     const count=Math.ceil(d/.065);
     for(let j=1;j<=count;j++){
      const u=lerp(p.x,x,j/count),v=lerp(p.z,z,j/count);
      if(!inside(bounds,u,v)||!(height(u,v)<=y+.01)||blocked(h,u,y,v))return false
     }
     return true
    };
    const full=clear(1.8);
    if(!full&&!clear(1.15))continue;
    reach=null;
    climb={a:p.clone(),b:V3(x,y,z),base:b,t:0,d:.26+.17*up};
    if(!full){P.autoCr=!P.cr;P.cr=true}
    P.h=P.cr?1.15:1.8;P.slide=P.step=P.air=0;P.ground=P.sprint=false;
    P.v.set(0,0,0);P.tac=0;
    play('foley',{v:P.quiet?.24:.76});
    if(up>1.2&&!P.quiet)play('foley',{v:.66,d:.16});
    return true
   }
  }
  return false
 }
 function climbStep(dt){
  const m=climb,t=m.t=Math.min(1,m.t+dt/m.d),p=P.p;
  const advance=sm((t-.55)/.45),rise=sm(t/.61);
  const x=lerp(m.a.x,m.b.x,advance),z=lerp(m.a.z,m.b.z,advance),y=lerp(m.a.y,m.b.y,rise);
  if(m.base.disabled||blocked(P.h,x,y,z)){cancelClimb();return}
  p.set(x,y,z);P.v.set(0,0,0);
  P.run=damp(P.run,0,10,dt);P.tacK=damp(P.tacK,0,10,dt);
  P.roll=-.047*sin(PI*t);P.eye=Math.min(P.h-.075,damp(P.eye,(P.cr?1.05:1.61)-.29*sin(PI*t),16,dt));
  if(t>=1){
   p.copy(m.b);P.ground=true;P.air=0;cancelClimb();footstep(.83);
   jolt([0,-.91,.24],[-.27,0,.11])
  }
 }
 function integrate(dt){
  const p=P.p,v=P.v,bounds=limits();
  const was=P.ground,vy=v.y,from=p.y,parts=Math.max(1,Math.ceil(Math.max(abs(v.x),abs(v.z))*dt/.1));
  // Подъём на ступень допускается только с опоры. Перепад галереи не телепортирует игрока.
  const clear=(x,z)=>{
   if(!inside(bounds,x,z))return false;
   let y=height(x,z);
   if(bounds===streetBounds&&y< -50.32)return false;
   if(was&&vy<=0)for(const b of nearBlocks(x,z)){
    const top=b.b+b.h;
    if(top>y&&top<=p.y+.19&&obstacle(b,x,z))y=top
   }
   if(!Number.isFinite(y)||y>p.y+(was?.27:.04)||blocked(P.h,x,Math.max(p.y,y),z))return false;
   if(was&&vy<=0&&abs(p.y-y)<=.27){P.step+=y-p.y;p.y=y}
   return true
  };
  for(let i=0;i<parts;i++){
   const x=p.x+v.x*dt/parts,z=p.z+v.z*dt/parts;
   if(clear(x,p.z))p.x=x;else v.x=0;
   if(clear(p.x,z))p.z=z;else v.z=0
  }
  let floor=height(p.x,p.z),ceiling=Infinity;
  for(const b of nearBlocks(p.x,p.z))if(obstacle(b,p.x,p.z)){
   if(b.b+b.h<=p.y+.08)floor=Math.max(floor,b.b+b.h);
   else if(b.b>=p.y+P.h-.003)ceiling=Math.min(ceiling,b.b-P.h)
  }
  p.y+=vy*dt;
  if(p.y>=ceiling){p.y=ceiling;v.y=Math.min(0,v.y)}
  P.ground=p.y<=floor+.001&&vy<=0;
  if(P.ground){
   p.y=floor;v.y=0;
   if(!was&&!P.dive&&P.air>.18&&vy< -3)land(vy);
   P.air=0
  }else P.air+=dt;
  if(!Number.isFinite(p.y))p.y=from;
 }
 function move(dt,s){
  const free=!STORY.item&&!s.lock&&!s.votes&&!s.end&&G.state==='play'&&P.mode==='walk'&&!held();
  api.armed=s.scene==='S05.fight';
  if(!free){
   cancelClimb();
   P.v.x=P.v.z=0;P.sprint=false;P.run=0;
   if(!P.ground){P.v.y-=19.5*dt;integrate(dt)}
  }else if(climb)climbStep(dt);
  else{
   moveOnFoot(dt,footInput(),api);
   if(reach){
    if(P.ground||P.v.y<=0||P.prone||P.dive)reach=null;
    else if(reach.b+reach.h-P.p.y<=2.3)tryMantle(reach)
   }
  }
  const speed=hypot(P.v.x,P.v.z);
  if(!api.armed){
   const h=Math.min(dt,.042);
   footCamera(h,'walk',false,speed,G.t,0);
   ACTION_POSE.camera(h);
   view.position.copy(cam.position);view.quaternion.copy(cam.quaternion);
   const slide=P.slide>0?6.6+10.8*sm(P.slide/(P.slideT||.88)*1.5-.5):0;
   P.fk=damp(P.fk||0,P.run*7+P.tacK*8+slide,P.slide>0?13:7,h);
   view.fov=66+P.fk+(P.walkMix||0)*Math.min(1,speed*.29)*1.25
  }else view.position.copy(eyeP());
  return Math.min(1,speed*.29)
 }
 function turnDoor(i,peer){
  const key=i,group=i<town.doors.length?town:mountain;
  if(group===mountain)i-=town.doors.length;
  const door=group.doors[i];if(!door||limits()!==streetBounds)return;
  const c=door.center,a=peer?.chapter,px=a?a[1]:P.p.x,pz=a?a[3]:P.p.z;
  if(hypot(px-c.x,pz-c.z)>2.32)return;
  if(!NET.auth()){NET.ev('ch1door',key);return}
  // Не закрывать дверь в игроке, госте или теле напарника.
  const b=door.closed.disabled?door.closed:door.open;
  const near=(x,z)=>abs(b.x-x)<b.w+.27&&abs(b.n+z)<b.d+.27;
  const mate=TISHINA_MATE.body.at();
  if(near(P.p.x,P.p.z)||mate&&near(mate[0],mate[2])||NET.list().some(q=>q.chapter&&near(q.chapter[1],q.chapter[3])))return;
  group.setDoors(group.mask^(1<<i));
  if(NET.on)NET.ev('ch1door',[town.mask,mountain.mask])
 }
 function actions(s){
  act=null;if(climb||STORY.item||s.lock||s.end||s.votes||G.state!=='play')return;
  const dir=V3(0,0,-1).applyQuaternion(view.quaternion);let best=-5;
  hookActs((p,r,txt,sub,f)=>{
   const d=p.clone().sub(view.position),l=d.length(),dot=d.normalize().dot(dir);
   if(l>r||dot<(.19+.49*A.smooth((l-.65)/1.2)))return;
   const score=dot-l*.05;if(score>best){best=score;act={p,txt,sub,f}}
  });
  if(!act&&limits()===streetBounds)town.doors.concat(mountain.doors).forEach((q,i)=>{
   const c=q.center,l=hypot(c.x-P.p.x,c.z-P.p.z);
   if(l>2.17||abs(P.p.y-c.y)>1.56)return;
   const dot=((c.x-P.p.x)*dir.x+(c.z-P.p.z)*dir.z)/(l||1);
   if(l>.88&&dot<.48)return;
   act={p:V3(c.x,c.y+1.25,c.z),txt:q.closed.disabled?'Закрыть дверь':'Открыть дверь',sub:'Дом',f:()=>turnDoor(i)}
  });
  if(!act)act=vehicle.offer();
  if(E.KeyF&&act)act.f()
 }
 function drive(s,dt){
  const i=s.run?.i||0,t=travel=runs[s.scene][i]+s.t*STORYCORE.pace(TISHINA1.scenes.find(x=>x.id===s.scene).scripts.main[i]),d=A.progress(t);
  const [x,n,h]=A.approach(d),heading=a=>{const p=A.approach(a-2),q=A.approach(a+2);return atan2(q[0]-p[0],q[1]-p[1])};
  const a=heading(d),slope=Math.atan((A.elev(d+3)-A.elev(d-3))/6);
  const steer=clamp(sin(heading(d+4)-heading(d-4))*2.5,-1,1);
  const speed=(A.progress(t+.08)-A.progress(t-.08))/.16;
  const wheel=clamp(speed*.16,0,1);
  cab.position.set(x,h+.116+.008*wheel*sin(18*t),-n);
  cab.rotation.set(slope+.004*wheel*cos(t*9),-a,-.012*steer,'YXZ');
  driver.update(t,steer,api.seat,speed);cab.updateMatrixWorld(true);
  const k=(l,r,fade=1.55)=>A.smooth((t-l)/fade)*A.smooth((r-t)/fade);
  const roof=k(14,22.5),pipe=k(34.3,41),sign=k(8.9,12.9,1.13),packet=k(3.3,8.5),mug=k(72.9,76.8,.72);
  const auto=A.smooth((G.t-turnTime-3.4)/1.8);
  focus=(roof+pipe)*auto;
  const [u,v,e]=roof?[38,314,-39]:[137,375,-36.2];
  const shift=atan2(sin(a-atan2(u-x,v-n)),cos(a-atan2(u-x,v-n)));
  const wa=api.seat?0:.87;
  const pan=focus*shift+auto*(-.23*sign-wa*packet+(api.seat?.46:-.46)*mug);
  const tilt=focus*(atan2(e-h-1.6,hypot(u-x,v-n))-slope)+auto*(-.21*packet+.078*mug);
  if(auto>0){yaw=damp(yaw,0,3*auto,dt);pitch=damp(pitch,0,3*auto,dt)}
  view.position.copy(driver.eyes[api.seat]);view.position.y+=.005*sin(t*14)*wheel+.004*sin(t*2.6);
  // Смещение головы при взгляде влево выводит стойку из линии на ориентир.
  if(!api.seat)view.position.x-=.22*focus;
  view.position.z-=.024*steer*steer;view.position.applyMatrix4(cab.matrixWorld);
  view.rotation.set(pitch+tilt-.118+.089*focus,yaw+pan,.005*wheel*sin(t*4),'YXZ');view.quaternion.premultiply(cab.quaternion);
  view.fov=66-focus*23-sign*auto*6;
  P.p.copy(view.position);P.yaw=yaw+pan;P.pitch=pitch+tilt;
  return speed
 }
 // Максим в одиночной сцене идёт с пассажирской стороны к микроавтобусу,
 // огибает его по дорожке и останавливается слева от противня.
 // Только постановка: напарник не нажимает на предметы и не меняет выбор.
 let solo=null;
 const path=[[117.94,A.park.n-1.36],[122.88,358.26],[121.54,358.59],[121.54,362.13],[123.42,364.58],
  [128.18,364.64],[131.62,367.18],[132.46,368.62]];
 function companion(s,dt){
  if(!solo)solo={x:path[0][0],n:path[0][1],a:-1.61,p:-.075,i:1,v:0,age:0,glance:0,turn:0};
  const m=solo,pp=P.p;
  m.age+=dt;
  const talking=STORY.core.beat()?.who,action=s.run?.k;
  const distance=hypot(pp.x-m.x,-pp.z-m.n);
  const atBakery=-pp.z>363.78&&pp.x>122||s.f.spoon||action==='spoon';
  if(atBakery)m.go=true;
  const moving=m.age>.62&&(m.i<2||m.go&&m.i<path.length);
  const [x,n]=path[Math.min(m.i,path.length-1)],dx=x-m.x,dn=n-m.n;
  const gap=hypot(dx,dn);
  // Остановиться перед игроком, чтобы не проходить сквозь него.
  const inWay=distance<.91&&(pp.x-m.x)*dx+(-pp.z-m.n)*dn>0;
  const pace=moving&&!inWay?Math.min(P.quiet?1.67:distance>7?3.6:2.53,1.05+gap*1.8):0;
  m.v=damp(m.v,pace,13,dt);
  const stride=Math.min(gap,dt*m.v);
  if(moving&&!inWay&&gap>.001){m.x+=dx/gap*stride;m.n+=dn/gap*stride}
  if(moving&&gap<.12)m.i++;
  const step=moving&&!inWay&&m.v>.1,knock=G.t-lastTap,van=m.i<4;
  const lookAtMate=distance<6.5&&(talking==='Аслан'||talking==='Максим'&&action!=='bags'||!talking&&distance<2.85&&sin(1.17*m.age)>.29);
  let tx=van?125.11:133.856,tn=van?359.36:369.75,y=van?1.06:1.45;
  if(step){tx=x;tn=n;y=1.52}
  else if(knock>=0&&knock<2.6&&!van){
   // После звона сначала взгляд на ложку, затем на закрытое окно.
   if(knock>.47){tx=131.31;tn=369.86;y=1.94}
  }else if(lookAtMate){tx=pp.x;tn=-pp.z;y=P.eye}
  else if(van&&(action==='cover'||s.f.bags)){tn=360.29;y=.85}
  const dir=-atan2(tx-m.x,tn-m.n);
  const diff=atan2(sin(dir-m.a),cos(dir-m.a));
  m.a+=clamp(diff,-dt*(step?4.9:2.25),dt*(step?4.9:2.25));
  m.turn=damp(m.turn,clamp(diff,-.58,.58),9,dt);
  const nod=talking==='Максим'?.026*sin(7.6*m.age):0;
  const p=atan2(y-1.56,Math.max(.45,hypot(tx-m.x,tn-m.n)));
  m.p=damp(m.p,clamp(p+nod,-.54,.32),8,dt);
  return [m.x,height(m.x,-m.n),-m.n,m.a,m.p,step?Math.min(1,m.v/2.53):0,0,0,0,0,0,0,1,undefined,m.turn]
 }
 function tick(dt){
  const c=STORY.core;if(!api.active||!c)return;
  const before=c.S.scene;STORY.tick(dt);const s=c.S;
  if(s.scene!==before)STORY.tick(0);
  const here=s.scene,inCab=!!runs[here],peer=NET.list()[0];
  if(where!==here){cancelClimb();if(here==='S03')arrived=G.t;act=null;where=here;nextSend=0;focus=0;pose=null;footAt=0}
  const ready=!wait();if(ready)met=true;notice();
  const sensitivity=.00205*SET.sens*lerp(1,.62,P.ads||0),mx=mdx*sensitivity,my=mdy*sensitivity;mdx=mdy=0;
  if(!STORY.item&&!vehicle.riding&&G.state==='play'){
   if(inCab){if(mx||my)turnTime=G.t;yaw=clamp(yaw-mx,-2.14,2.14);pitch=clamp(pitch-my,-1.19,.84)}
   else{P.yaw-=mx;P.pitch=clamp(P.pitch-my,-1.44,1.38)}
  }
  const wasRiding=vehicle.riding;
  const riding=vehicle.step(dt,ready,mx,my,s);
  cab.visible=inCab||vehicle.inside;bus.suv.visible=!cab.visible;bus.cover.visible=!s.f.cover;
  const onRoute=onRoad(here),hall=inHall(here)||onRoute;
  if(limits()===streetBounds){town.swing(dt);mountain.swing(dt)}
  route.update(s,dt);
  hotel.group.visible=hall;
  if(hall)hotel.update(s,dt);
  const vel=inCab?drive(s,dt):riding?0:move(dt,s);
  // Игрок или гость дошёл пешком до общего двора. Второй остаётся на своей части тропы.
  if(ready&&here==='S03'&&!s.f.left&&!s.lock&&!s.run&&!s.votes&&!STORY.item&&G.t>=nextLeave&&
     -P.p.z>490&&abs(P.p.x-A.hub[0])<23){
   nextLeave=G.t+.65;STORY.send({a:'use',id:'leave'})
  }
  if(P.quiet||riding)footAt=0;
  if(hall&&ready)guards.update(s,dt,peer);
  grit.update(dt,view.position);
  if(ready&&!inCab&&!riding&&!wasRiding&&here!=='S05.fight')actions(s);else act=null;
  const now=performance.now();
  if(NET.on&&nextSend<=now){
   NET.ev('ch1',[here,P.p.x,P.p.y,P.p.z,P.yaw,P.pitch,vel,lastTap>0?lastTap:0,
    +!!P.cr,P.proneK||0,Math.max(0,P.slide/(P.slideT||.88)),({start:1,fly:2,land:3})[P.dive?.phase]||0,
    P.dive?.t||0,P.run||0,+!!P.ground,P.gp||0,P.quiet?0:footAt]);nextSend=now+66
  }
  const other=peer?.chapter;
  if(other&&(other[0]===here||onRoute&&onRoad(other[0]))){
   const d=other.slice(1,16);if(!pose||pose.length!==d.length)pose=d;
   else{const a=pose[3],delta=d[3]-a;d[3]=a+atan2(sin(delta),cos(delta));pose=pose.map((x,i)=>i>=6?d[i]:damp(x,d[i],19,dt))}
  }else pose=null;
  // Подключённому гостю не подменяем тело даже во время ожидания первого пакета.
  if(here!=='S03'||peer)solo=null;
  if(vehicle.occupied&&vehicle.available&&(riding||!vehicle.riding))vehicle.draw(cast,dt,pose);
  else{
   const mate=partner.frame(s,dt,inCab,peer,pose);
   cast(api.seat,inCab,inCab?travel:G.t,dt,mate,view,here==='S05.fight')
  }
  town.knock(G.t-lastTap);paths.update(here==='S03'&&s.f.nextPath?s.f.nextPath:here,s.f,G.t);
  brief(s,ready);
  guide.textContent=!locked()&&!G.free&&G.state==='play'?'Щёлкни по игре, чтобы осмотреться мышью':!ready?'Ждём напарника…':s.end||STORY.item||c.beat()?.text||c.beat()?.vote?'':inCab?(travel<5.4?'Мышь   ·   Осмотреться':''):
   onRoute?route.hint(s):hall?hotel.navigation(s):here==='S03'&&!riding?streetHint(s):'';
  weather(view,dt,inCab,focus,vehicle.inside);view.aspect=cam.aspect;view.updateProjectionMatrix();
  if(!noise&&AC)noise=STORYSOUND.create(AC,master);
  if(noise&&ready&&G.state==='play'){
   const beat=c.beat(),x=P.p.x,z=P.p.z;
   noise.update(STORYSOUND.scene(s,{inCab:inCab||riding,t:riding?0:travel,vel:riding?vehicle.speed:vel,x,z,beat,still:STORY.replaying,talk:!!beat?.text||!!TISHINA_VOICE.playing(),roof:nearBlocks(x,z).some(b=>b.b>P.p.y+1.7&&abs(x-b.x)<b.w&&abs(z+b.n)<b.d)}))
  }else noise?.mute()
 }
 function render(){
  const old=R.autoClear;R.autoClear=true;R.setRenderTarget(null);
  R.shadowMap.autoUpdate=false;if(cab.visible)driver.reflect(R,scene,vehicle.riding?G.t:travel);R.shadowMap.needsUpdate=true;R.render(scene,view);guards.render();R.autoClear=old;R.shadowMap.autoUpdate=saved
 }
 function mute(){noise?.mute()}
 return api
})();
