// Гостиница и двор соединены дверью. Все точки общего мира в метрах.
// Проходимость определяется в точке проверки, включая положение второго бойца.
function buildChapterRoad(scene,solid,hotel){
 const road=TISHINA_ROAD,H=TISHINA_HOTEL,X=1200,Z=-1000;
 const parent=new T.Group();parent.position.set(X,0,Z);parent.name='ГЭС · Двор и галерея';
 scene.add(parent);parent.visible=false;
 const world=([x,z,h])=>[X+x,Z+z,h],pair=(x,z,a)=>[-.56,.56].map(d=>world([x+d,z,a]));
 road.points={yard:pair(0,12,Math.PI),gate:pair(-22,40.9,Math.PI),station:pair(20,46.6,Math.PI)};
 const bad=road.checkPoints();if(bad.length)throw Error(bad.join(' / '));
 const coll=(x,z,w,d,h=3,y=0)=>solid(X+x,-Z-z,y,w,d,h,'courtyard');
 const yard=buildChapterYard(parent,coll),gate=buildChapterGate(parent,coll);
 // Дополнительные преграды с внешней стороны широких окон. Проход между створками остаётся свободным.
 for(const j of [-1,1]){
  coll(7.5*j,10,11,.21,6.5);
  coll(2.25*j,10.99,.16,2.08,2.75);coll(2.65*j,12.9,1.12,1.12,4);
  coll(2.04*j,9.86,.25,.4,2.81)
 }
 coll(0,16.6,5.4,2.16,2.59).roof=true;
 const desk=STORY.place['S07.desk'].props;
 for(const id of ['REC','REC.play','ROAD']){
  const dest=STORY.place[id].props;
  for(const k of ['tag','gateKey','rec','gap','under','exit'])if(desk[k])dest[k]=desk[k].slice();
 }
 const r=STORY.place.ROAD.props;
 for(const [name,a] of Object.entries(gate.props))r[name]=world(a);
 r.exit=world([20,48.7,1.43]);
 const extents=[X-30,X+30,-Z-55,-Z+9.92];
 function within(x,z){
  const u=x-X,v=z-Z;
  if(v<10)return Math.abs(u)<=12.92&&v>=-9.92;
  return Math.abs(u)<=30&&v<=55
 }
 function floor(x,z){
  const u=x-X,v=z-Z;
  if(v<10)return hotel.floor(x,z);
  if(v>=27&&v<35&&Math.abs(u+22)<=2)return Math.floor((v-27)*2.5+.00001)*.16;
  if(v>=35&&v<=49&&u>=-29&&u<=-15)return 3.2;
  return 0
 }
 function restore(id,cues){
  if(!road.inHotel(id))return;
  yard.restore(STORY.core.S,cues);gate.restore(STORY.core.S,cues)
 }
 STORY.on('restore',restore);
 const inYard=p=>p.z>=Z+9.78;
 // Отложенные сцены не скрывают результат действия напарника.
 function update(s,dt){
  const on=road.inHotel(s.scene);
  parent.visible=on||H.inHotel(s.scene);
  if(!parent.visible)return;
  yard.update(s,dt);
  if(on)gate.update(s,dt)
 }
 const commands=()=>{
  const s=STORY.core?.S;
  if(!s||s.scene!=='ROAD'||!s.f.road||s.end||s.votes||s.lock||STORY.item)return {};
  const order=TISHINA_MATE.orders().find(o=>o.id==='gate'||o.id==='gateBack');
  const tag=!s.f.gateTry&&!road.mapped(s.f)&&STORY.core.open(STORY.core.prop('tag'),NET.on?NET.id:0);
  return {order,tag}
 };
 const freeKey=(...codes)=>codes.find(k=>!Object.values(BIND).includes(k));
 const sendKey=()=>freeKey('KeyH','KeyU','KeyY'),tagKey=()=>freeKey('KeyN','KeyI','KeyO');
 addEventListener('keydown',e=>{
  if(!window.CH1?.active||G.state!=='play'||e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
  const send=sendKey(),read=tagKey();
  if(e.code!==send&&e.code!==read)return;
  const {order,tag}=commands();
  if(e.code===send&&order)TISHINA_MATE.order(order.id);
  else if(e.code===read&&tag)STORY.send({a:'use',id:'tag'});else return;
  e.preventDefault();e.stopImmediatePropagation()
 },true);
 function hint(s){
  const f=s.f,p=P.p,near=(x,z,d)=>Math.hypot(p.x-X-x,p.z-Z-z)<d;
  if(s.scene==='REC')return 'Носитель под стойкой  ·  Можно уйти без него';
  if(s.scene!=='ROAD'||!f.road)return '';
  if(near(-22,43,6)){
   if(f.gate)return f.gateHeard?'Переход открыт  ·  Вернитесь к ГЭС':'Колесо свободно';
   if(f.sent)return 'Максим у решётки со связкой ключей';
   if(!f.gateTry)return 'Вставьте синий ключ в замок';
   if(!f.gateHeld)return 'Поверните ключ вместе с напарником или закрепите скобой';
   if(f.gateHeld==='hand'&&f.gateBy===(CH1.seat?'Максим':'Аслан'))return 'Держите ключ у замка или закрепите скобой';
   return 'Оттяните застрявшее колесо через сервисную щель'
  }
  if(near(20,49,5))return 'Верхняя диспетчерская  ·  Дождитесь решения группы';
  const {order,tag}=commands(),send=sendKey(),read=tagKey();
  const next=order&&send?send.slice(-1)+'  '+order.text:tag&&read?read.slice(-1)+'  Осмотреть синюю бирку':'';
  let place=near(1,-3,5)&&!f.rec?'Архив под стойкой':f.gate?'Переход открыт  ·  К верхней диспетчерской':inYard(p)?'Следуйте указателям к ГЭС или к школе':'Через главный выход во двор';
  return next?place+'  /  '+next:place
 }
 return {update,within,extents,floor,hint}
}
