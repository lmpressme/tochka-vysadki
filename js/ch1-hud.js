// «Тишина». Те же обозначения игрока, напарника и цели, что на боевой мини-карте.
// Подложка главы строится по её дорогам и препятствиям. Карту поля боя не трогаем.
(()=>{
 const box=document.createElement('aside');
 box.id='stRadar';box.hidden=true;box.setAttribute('aria-label','Направление к задаче');
 box.innerHTML='<div><canvas width="480" height="444" aria-hidden="true"></canvas></div><p><i></i><strong></strong><b></b></p>';
 $('story').insertBefore(box,$('stIntro'));
 const canvas=box.querySelector('canvas'),g=canvas.getContext('2d'),bar=box.querySelector('p');
 const arrow=bar.firstElementChild,title=bar.querySelector('strong'),distance=bar.lastElementChild;
 const change=document.createElement('section');
 change.id='stRouteKey';change.hidden=true;change.innerHTML='<i class="key"></i><span></span>';box.append(change);
 const drive=document.createElement('aside');
 drive.id='stDrive';drive.hidden=true;drive.setAttribute('aria-label','Управление машиной');
 drive.innerHTML='<div><b></b><strong></strong> км/ч</div><span><i class="key"></i>движение</span><span><i class="key"></i>ручник</span><span><i class="key"></i>камера</span><span><i class="key"></i>выйти</span><output></output>';
 $('story').append(drive);
 const gear=drive.querySelector('b'),speed=drive.querySelector('strong'),controls=drive.querySelectorAll('i');
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 const {hypot,cos,sin,abs,atan2,min,max,PI,round}=Math;
 const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
 const props=id=>STORY.place[id]?.props||{};
 // Радар ведёт к действию, не принимает решения за игроков. На развилке
 // с двумя входами показываем ближайший, а второй остаётся доступен.
 function goal(s,at){
  const id=s.scene,f=s.f,p=props(id);
  function to(k,name,list=p){const point=list[k];return point&&{k,name,point}}
  function near(list,a,b){return !list[b]||list[a]&&dist(at,list[a])<=dist(at,list[b])?a:b}
  if(/^S0[567]|^REC/.test(id)&&at[1]>(props('S07.desk').exit?.[1]??Infinity)+2)
   return to('exit','В гостиницу',props('S07.desk'));
  switch(id){
   case 'S03':{
    if(bridge&&at[1]>bridge[1]+3)return {k:'bridge',name:'К мосту',point:bridge};
    if(f.nextPath==='S04')return to('stand','К школе',props('S04'))||to('leave','К школе');
    if(f.nextPath==='FREQ')return to('watch','Старый рынок',props('FREQ.silent'))||to('leave','К рынку');
    if(f.nextPath==='BUS'){
     const bus=props('BUS.help');
     return to(near(bus,'rear','door'),'К автобусу',bus)||to('leave','К автобусу')
    }
    return to('leave','К гостинице')
   }
   case 'S04':
    if(p.stand&&!f.photo&&f.school!=='go'&&(f.school==='look'||near(p,'stand','exit')==='stand'))return to('stand','Школьный стенд');
    return to('exit',p.exit&&dist(at,p.exit)>25?'Через школу':'К гостинице');
   case 'FREQ':return to('watch','Старый рынок',props('FREQ.silent'));
   case 'FREQ.answer':return to('hotel','Вход с рынка');
   case 'FREQ.silent':return f.nuts?to('side','Боковая дверь'):to('watch','Витрина');
   case 'BUS':case 'BUS.help':{
    const bus=props('BUS.help'),k=near(bus,'rear','door');
    return to(k,id==='BUS'?'Автобус':k==='rear'?'Заднее окно':'Дверь автобуса',bus)
   }
   case 'BUS.around':case 'BUS.free':return to('canopy','Навес');
   case 'S05.hide':return f.entry==='kitchen'&&near(p,'cover','upstairs')==='upstairs'?to('upstairs','Лестница'):to('cover','Укрытие');
   case 'S05.after':return to('pantry','Кладовая');
   case 'S05.pantry':return to('handset','Трубка');
   case 'S06':return f.zara&&to('ledger','Ведомость');
   case 'S07.desk':
    if(!f.archive&&(f.hotelLook==='look'||p.gap&&dist(at,p.gap)<4))return f.recorderGap?to('under','Под стойкой'):to('gap','Стойка');
    return to('exit','Главный выход');
   case 'REC':return !f.rec&&to('rec','Архив звонков');
   case 'ROAD':
    if(!f.road)return;
    if(at[1]<props('S07.desk').exit?.[1]-1)return to('exit','Выход во двор',props('S07.desk'));
    if(!f.gate&&!f.sent&&p.gateKeyIn&&(dist(at,p.gateKeyIn)<17||f.roadGo==='stay'||f.gateTry&&at[0]<p.gateKeyIn[0]+13)){
     if(!f.gateTry)return to('gateKeyIn','Синий ключ');
     if(!f.gateHeld)return STORY.duo?to('gateHold','Повернуть ключ'):to('gateClamp','Скоба');
     if(f.gateHeld==='hand'&&f.gateBy===(CH1.seat?'Максим':'Аслан'))return to('gateClamp','Удерживать ключ');
     return to('gateHook','Колесо')
    }
    return to('exit','К ГЭС')
  }
 }
 const line=L=>L?.map(([x,n])=>[x,-n])||[];
 // У остановки сначала огибаем павильон по тротуару, дальше идём по тропе.
 const climb=Layout.ascent||[],start=climb[0];
 const approach=start?Layout.walk.filter(([x,n])=>x<start[0]&&n<start[1]):[];
 const trail=line([...approach,...climb]),roads=[line(Layout.path),line(Layout.lane)],paths=[...Layout.trails.map(line),line(Layout.walk),trail];
 const bridge=trail.find(p=>p[1]<=-388);
 const rivers=[Layout.river,Layout.branch].map(L=>line(L.filter((p,i)=>i%9===0)));
 // Ближайшее место на тропе и следующий поворот. Движение назад и загрузка
 // сохранения не сбивают наведение, так как номер пройденного шага не хранится.
 function along(p,line=trail){
  let best=Infinity,where;
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],x=b[0]-a[0],z=b[1]-a[1],u=clamp(((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1),0,1);
   const foot=[a[0]+x*u,a[1]+z*u],d=dist(foot,p);
   if(d<best){best=d;where={i,foot,d}}
  }
  return where
 }
 // До пекарни ведёт асфальт. На обратном пути из двора сначала проходим
 // ворота, даже если за стеной есть более близкая к игроку точка дороги.
 const bakery=[135,-360],gate=roads[0][roads[0].length-1];
 // Микроавтобус занимает середину полосы. С юга есть расширение обочины.
 const bypass=[...roads[0].filter(([x])=>x>=14&&x<=98),...[106,115,128].map(x=>[x,-Layout.turnout(x)])];
 const west=[...bypass,[132,-357.3],bakery];
 const east=roads[0].filter(([x])=>x>bakery[0]),street=[...bypass,[154,-357.35],...east.filter(([x])=>x>=178)];
 const home=[...east].reverse().concat([bakery]);
 const downhill=[...trail].reverse().filter(([x,z])=>z<=-370).concat([[129,-364.4],bakery],east);
 function follow(at,path){
  const a=along(at,path),q=[at];
  if(a.d>4.5&&dist(a.foot,path[a.i])>2)q.push(a.foot);
  for(let i=a.i;i<path.length;i++)if(i===path.length-1||dist(at,path[i])>2)q.push(path[i]);
  return q
 }
 // Внутри забора прямая на западный выезд часто пересекает склад.
 // Строим дерево путей от ворот с шагом 0,5 м один раз на состояние дверей.
 let yardGrid;
 function exitPath(at,car){
  const W=145,H=77,ix=x=>round((x-335)*2),iy=n=>round((n-350)*2);
  const key=CH1.doorMask+':'+car.riding;
  if(yardGrid?.key!==key){
   const next=new Int16Array(W*H),queue=new Int16Array(W*H);
   const pad=car.riding?1.02:.3;
   for(const b of CH1.radarBlocks()){
    if(b.disabled||b.branch||b.b> -48+(car.riding?2.1:1.7)||b.b+b.h< -47.8||b.x===car.x&&b.n===-car.z)continue;
    const x0=max(0,ix(b.x-b.w-pad)),x1=min(W-1,ix(b.x+b.w+pad));
    if(x0>x1)continue;
    const y0=max(0,iy(b.n-b.d-pad)),y1=min(H-1,iy(b.n+b.d+pad));
    for(let y=y0;y<=y1;y++)next.fill(-1,y*W+x0,y*W+x1+1)
   }
   const root=iy(359)*W+ix(338),moves=[1,-1,W,-W];
   next[root]=root;queue[0]=root;
   for(let i=0,end=1;i<end;i++){
    const p=queue[i];
    for(const d of moves){
     const j=p+d;
     if(next[j]!==0||j%W===0||j%W===W-1||j<W||j>=(H-1)*W)continue;
     next[j]=p;queue[end++]=j
    }
   }
   yardGrid={key,next,root}
  }
  const {next,root}=yardGrid;
  const x=ix(at[0]),y=iy(-at[1]);
  let p=0,near=Infinity;
  for(let i=max(1,y-4);i<=min(H-2,y+4);i++)for(let j=max(1,x-4);j<=min(W-2,x+4);j++){
   const d=(i-y)**2+(j-x)**2;
   if(next[i*W+j]>0&&d<near){p=i*W+j;near=d}
  }
  if(!p)return [at];
  // Срезаем ступеньки сетки только по свободным клеткам.
  function clear(a,b){
   const x=a%W,y=Math.floor(a/W),dx=b%W-x,dy=Math.floor(b/W)-y,n=2*max(abs(dx),abs(dy));
   for(let i=1;i<n;i++)if(next[round(y+dy*i/n)*W+round(x+dx*i/n)]<0)return false;
   return true
  }
  const q=[at];
  while(p!==root){
   let j=next[p];
   while(j!==root&&clear(p,next[j]))j=next[j];
   q.push([335+j%W*.5,-350-Math.floor(j/W)*.5]);p=j
  }
  return q
 }
 const viaBakery=([x,z],riding)=>riding||x>218||z>-384&&(x>151||x<101);
 function destination(s,at,yard,riding){
  const [x,z]=at;
  if(yard){
   const arrived=x>=gate[0]||dist(at,gate)<2.5;
   const points=arrived?[at]:follow(at,z<=-370&&x<218?downhill:street);
   return {k:'yard',name:'Горный двор',point:gate,points,arrived}
  }
  if(viaBakery(at,riding)){
   const points=x>=gate[0]?exitPath(at,CH1.suv).concat(home):follow(at,x<bakery[0]?west:home);
   return {k:'bakery',name:'К пекарне',point:bakery,points,arrived:dist(at,bakery)<5}
  }
  return goal(s,at)
 }
 function route(s,at,end){
  const q=[at];
  if(trail.length>=2&&/^(S03|S04|FREQ|BUS)/.test(s.scene)){
   const a=along(at),b=along(end);
   if(a.d>5&&dist(a.foot,end)<dist(at,end)-1.5)q.push(a.foot);
   for(let i=a.i;i<b.i;i++)if(dist(at,trail[i])>3&&dist(end,trail[i])>2)q.push(trail[i]);
   if(a.i<b.i&&b.d>4&&dist(at,b.foot)>4)q.push(b.foot)
  }
  q.push(end);return q
 }
 function meters(points){
  // На горе учитываем подъём, а не только проекцию пути на карту.
  const elevation=p=>p[1]<=-396&&p[0]<230?Layout.y(p[0],-p[1]):-48;
  let d=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   d+=hypot(dist(a,b),elevation(a)-elevation(b))
  }
  return round(d)+' M'
 }
 const w=canvas.width,h=canvas.height,x0=w/2,y0=h*.518;
 const shade=g.createRadialGradient(x0,y0,75,x0,y0,314);shade.addColorStop(0,'#06071100');shade.addColorStop(1,'#06040db5');
 const cone=g.createRadialGradient(0,0,5,0,0,154);cone.addColorStop(0,'#fff4');cone.addColorStop(1,'#fff0');
 const base=document.createElement('canvas');base.width=base.height=816;
 const c=base.getContext('2d',{alpha:false});
 let cx=0,cz=0,stamp='';
 function stroke(ctx,L,width,col){
  if(!L.length)return;
  ctx.beginPath();ctx.moveTo(L[0][0],L[0][1]);
  for(let i=1;i<L.length;i++)ctx.lineTo(L[i][0],L[i][1]);
  ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()
 }
 function plate(s,k,at,hall,car){
  const key=[k,s.scene,s.f.nextPath,CH1.doorMask,hall&&Math.floor(P.p.y/2.8),s.f.gate].join('.');
  if(stamp===key&&hypot(at[0]-cx,at[1]-cz)*k<76)return;
  stamp=key;[cx,cz]=at;
  const r=base.width/(2*k);
  c.save();c.fillStyle=hall?'#414147':'#323238';c.fillRect(0,0,base.width,base.height);
  c.translate(408,408);c.scale(k,k);c.translate(-cx,-cz);
  c.lineCap='round';c.lineJoin='round';
  if(!hall){
   for(const L of rivers)stroke(c,L,8,'#1d2632');
   for(const L of roads){stroke(c,L,7.9,'#26262e');stroke(c,L,7.4,'#515059')}
   for(const L of paths)stroke(c,L,2.7,'#696870');
   for(const [x,n,W,D,H] of Layout.buildings)if(abs(x-cx)<r+W&&abs(-n-cz)<r+D){
    const y=-n-D/2,l=x-W/2,k=min(3,H*.58);
    c.fillStyle='#121019b8';c.fillRect(l+k,y-k,W,D);
    c.fillStyle='#a8a5ae';c.fillRect(l,y,W,D);
    c.fillStyle='#514c578c';c.fillRect(l,y,W,D*.5);
    c.lineWidth=.25;c.strokeStyle='#e8e5e89c';c.strokeRect(l+.4,y+.4,W-.8,D-.8)
   }
  }
  for(const b of CH1.radarBlocks()){
   if(b.disabled||abs(b.x-cx)>r+b.w||abs(-b.n-cz)>r+b.d||b.h<.4)continue;
   if(car&&b.x===car.x&&b.n===-car.z)continue;
   if(!s.scene.startsWith(b.branch)&&!(s.scene==='S03'&&s.f.nextPath===b.branch)&&!(hall&&(b.branch==='S0'||b.branch==='courtyard')))continue;
   if(hall&&(b.b>P.p.y+2.25||b.b+b.h<P.p.y+.1))continue;
   const x=b.x-b.w,z=-b.n-b.d,W=b.w*2,D=b.d*2;
   c.fillStyle='#14141a94';c.fillRect(x+.24,z+.33,W,D);
   c.fillStyle=b.h<1.6?'#65656d':'#a6a6ad';c.fillRect(x,z,W,D);
   if(min(W,D)>.75){
    c.fillStyle=b.h<1.6?'#494951':'#75757e';c.fillRect(x+.12,z+.12,W-.24,D-.24);
    c.strokeStyle='#202029';c.lineWidth=.14;c.strokeRect(x,z,W,D)
   }
  }
  c.strokeStyle='#e3efff14';c.lineWidth=1/k;c.beginPath();
  for(let x=Math.ceil((cx-r)/10)*10;x<cx+r;x+=10){c.moveTo(x,cz-r);c.lineTo(x,cz+r)}
  for(let z=Math.ceil((cz-r)/10)*10;z<cz+r;z+=10){c.moveTo(cx-r,z);c.lineTo(cx+r,z)}
  c.stroke();c.restore()
 }
 function draw(s,at,dest,car){
  const hall=at[0]>1100,k=car?.riding?3.65:hall&&at[1]<-988?15.8:hall?7.6:at[1]<-494?11:5.45;
  const angle=P.yaw,sa=sin(angle),ca=cos(angle);
  const project=p=>{const x=(p[0]-at[0])*k,z=(p[1]-at[1])*k;return[x*ca-z*sa,x*sa+z*ca]};
  plate(s,k,at,hall,car);
  g.save();g.translate(x0,y0);g.rotate(angle);g.drawImage(base,(cx-at[0])*k-408,(cz-at[1])*k-408);g.restore();
  g.fillStyle=shade;g.fillRect(0,0,w,h);
  g.save();g.translate(x0,y0);
  g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,154,-2.24,-.9);g.fill();
  g.lineWidth=2;g.strokeStyle='#ffffff91';
  for(const r of [106,197]){g.beginPath();g.arc(0,0,r,0,PI*2);g.stroke()}
  function pin(p){
   const [x,z]=project(p),t=min(1,(x0-30)/abs(x),(y0-41)/abs(z));
   return [t*x,t*z,t<1,atan2(x,-z)]
  }
  // Стоянка не входит в кэш карты. Даже за границей радара её видно
  // чуть ближе к центру, чтобы значок не терялся под стрелкой задачи.
  if(car&&!car.riding){
   const [x,z,edge,a]=pin([car.x,car.z]),r=hypot(x,z);
   const inset=edge?r-42:max(36,r);
   g.save();g.translate(sin(a)*inset,-cos(a)*inset);
   if(edge)g.scale(.88,.88);
   mapSymbol(g,mapSymbols.car,'#c1f7ed');
   for(const x of [-10,10]){g.beginPath();g.arc(x,5,3.5,0,2*PI);g.fill();g.strokeStyle='#192733';g.lineWidth=2;g.stroke()}
   g.restore()
  }
  const mate=TISHINA_MATE.body?.at();
  if(mate&&hypot(mate[0]-at[0],mate[2]-at[1])<120){
   const [x,z,edge,a]=pin([mate[0],mate[2]]);
   g.save();g.translate(x,z);
   if(edge)g.rotate(a);
   mapSymbol(g,edge?mapSymbols.edge:mapSymbols.contact,'#6db9ff');g.restore()
  }
  bar.hidden=!dest;
  if(dest){
   const points=dest.points||route(s,at,dest.point);
   const way=points.find(p=>dist(p,at)*k>=(at[0]>=gate[0]&&dest.k==='bakery'?13:36))||dest.point;
   const d=dist(at,way);
   const [x,z,edge,a]=pin(way);
   g.save();g.lineCap='round';g.setLineDash([6,8]);stroke(g,points.map(project),3,'#ffdf80cc');g.restore();
   if(!dest.arrived&&d*k>24){
    g.save();g.translate(x,z);
    if(edge)g.rotate(a);
    g.scale(1.5,1.5);
    mapSymbol(g,edge?mapSymbols.edge:mapSymbols.contact,'#ffcb49','#211606',3);
    g.restore()
   }
   const length=dest.arrived?'Здесь':meters(points);
   if(title.textContent!==dest.name)title.textContent=dest.name;
   if(distance.textContent!==length)distance.textContent=length;
   arrow.style.transform='rotate('+a+'rad)';arrow.style.visibility=!dest.arrived&&d>.8?'visible':'hidden'
  }
  g.shadowColor='#000';g.shadowBlur=4;
  mapSymbol(g,mapSymbols.player,'#1b1604','#fbd452',3.5);
  g.font='bold 17px "Share Tech Mono",monospace';g.textAlign='center';g.fillStyle='#f8e39b';g.fillText(CH1.seat?'2':'1',0,8);
  g.fillStyle='#f7faff';g.font='26px "Share Tech Mono",monospace';g.fillText(DIRN[0],sa*195,-ca*195+9);
  g.restore()
 }
 function dashboard(car){
  drive.hidden=!car?.riding&&!car?.message;
  if(drive.hidden)return;
  drive.classList.toggle('onFoot',!car.riding);
  set(drive.lastElementChild,car.message||'');
  if(!car.riding)return;
  drive.classList.toggle('passenger',!car.driver);
  set(gear,car.reverse?'R':'D');
  set(speed,String(round(car.speed*3.6)));
  const movement=['KeyW','KeyA','KeyS','KeyD'].map(k=>keyName(k,1));
  set(controls[0],movement.join(movement.every(k=>k.length===1)?'':' '));
  set(controls[1],keyName('Space',1));
  set(controls[2],keyName('KeyV',1));
  set(controls[3],keyName('KeyF',1))
 }
 let prev=0,lastScene='',session,yard=false,wasRiding=false,changed=-1;
 STORY.on('hud',s=>{
  if(session!==STORY.core){
   session=STORY.core;yardGrid=null;yard=wasRiding=false;changed=-1;lastScene=stamp=''
  }
  const hide=!CH1.active||CH1.held()||s.lock||s.end||s.votes||STORY.item||G.state!=='play'||s.scene==='S01'||s.scene==='S02';
  if(box.hidden!==!!hide)box.hidden=!!hide;
  if(hide){drive.hidden=true;lastScene='';return}
  const car=CH1.suv?.available&&/^(S03|S04|FREQ|BUS)/.test(s.scene)?CH1.suv:null;
  const riding=!!car?.riding;
  if(riding&&!wasRiding)yard=true;
  // При смене сцены tick(0) повторяет событие HUD в том же кадре.
  if(car&&E.KeyM&&changed!==G.t){yard=!yard;changed=G.t}
  if(riding===wasRiding&&changed!==G.t&&s.scene===lastScene&&G.t>=prev&&G.t-prev<.04)return;
  wasRiding=riding;
  prev=G.t;lastScene=s.scene;
  const p=riding?[car.x,car.z]:[P.p.x,P.p.z];
  const dest=car?destination(s,p,yard,riding):goal(s,p);
  change.hidden=!car;
  if(car){
   set(change.firstElementChild,keyName('KeyM',1));
   set(change.lastElementChild,!yard?'Горный двор':viaBakery(p,riding)?'К пекарне':'К заданию')
  }
  dashboard(car);
  draw(s,p,dest,car)
 })
})();
