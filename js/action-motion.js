// Слой поз. Фаза V берётся из таймера игры, движение по X — из stance.js.
// Все координаты вида от первого лица относятся к камере рук, ось -Z вперёд.
const ACTION_POSE=(()=>{
 const pi=Math.PI,up=V3(0,1,0),span=(t,a,b)=>sm((t-a)/(b-a));
 const knifeGrip=GP.knife.R,invGrip=knifeGrip.q.clone().invert();
 const rotation=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 const local={last:null,step:0,speed:0};
 let extra;
 // Одна копия в кадре. Наследует материалы и геометрию штатного ножа.
 function tool(parent){
  const obj=VMD.knife.clone();
  obj.visible=false;parent.add(obj);return obj
 }
 function attach(obj,hand){
  obj.quaternion.copy(hand.q).multiply(invGrip);
  obj.position.copy(knifeGrip.p).applyQuaternion(obj.quaternion).negate().add(hand.p)
 }
 function showArm(side,pose){
  // Ключ тот же на входе и выходе. Кривые уже смешаны с обычным хватом.
  setArm(side,ARM[side].key,pose,1,1)
 }
 const arc=[
  // Фаза, запястье, разворот клинка. Проход через цель в момент k = .255.
  [0,    .18,-.255,-.132,  .62,-.52,-1.26],
  [.075, .228,-.176,-.185,  .92,-.27,-1.21],
  [.143, .190,-.047,-.269, 1.25,.19,-1.38],
  [.187, .149,-.016,-.352, 1.12,.37,-1.28],
  [.255, .049,-.045,-.501,  .90,.76,-1.10],
  [.341,-.020,-.083,-.458,  .67,.90,-.86],
  [.470,-.026,-.119,-.345,  .60,.73,-.86],
  [.612, .095,-.096,-.263,  .93,.16,-1.22],
  [.724, .159,-.131,-.230, 1.18,-.09,-1.36],
  [.817, .193,-.242,-.147,  .58,-.66,-1.02],
  [1,    .170,-.283,-.116,  .32,-.81,-1.23]
 ];
 // Эрмит с ограниченными касательными. В середине взмаха нет остановок на ключах.
 function sample(t){
  let i=1;while(i<arc.length-1&&arc[i][0]<t)i++;
  const a=arc[i-1],b=arc[i],l=arc[i-2]||a,r=arc[i+1]||b;
  const d=b[0]-a[0],u=clamp((t-a[0])/d,0,1);
  const slope=(v,w)=>v*w>0?2*v*w/(v+w):0;
  return a.slice(1).map((v,j)=>{
   j++;const mid=(b[j]-v)/d;
   const m=l===a?0:slope((v-l[j])/(a[0]-l[0]),mid);
   const n=r===b?0:slope(mid,(r[j]-b[j])/(r[0]-b[0]));
   return lerp(v,b[j],sm(u))+u*(1-u)*d*((1-u)*m-u*n)
  })
 }
 function strikePose(k,held){
  const out=span(k,0,.156)*(1-span(k,.696,1));
  const reach=span(k,.125,.255)*(1-span(k,.34,.63));
  const blend=held?span(k,0,.14)*(1-span(k,.682,1)):
     span(k,0,.082)*(1-span(k,.82,.987));
  const [x,y,z,pitch,yaw,roll]=sample(k);
  const q=rotation(pitch,yaw,roll).multiply(knifeGrip.q);
  const wrist={p:V3(x,y,z),q,c:knifeGrip.c,e:V3(.33-.107*reach,-.345-.088*reach,.052)};
  // Ось предплечья уходит за нижнюю кромку даже на максимальном выносе.
  // Перехват и возврат происходят под границей видимости.
  if(held){
   const grip=inGun(knifeGrip);
   grip.e=V3(.382,-.297,.01);
   const hand=mixP(grip,wrist,blend);
   attach(gunG,hand);gunG.updateMatrix();
   showArm('R',hand);
   showArm('L',mixP(HP([-.05,-.22,-.18],[.54,.76,-.35],[-.33,.28,.98],'relax',EL),VP.lowL,out));
   return
  }
  const grip=inGun(W_.cur==='smg'?weaponGrip(primaryLook,'R'):GP[W_.cur].R);
  const hand=mixP(grip,wrist,blend);
  extra??=tool(rig);
  extra.visible=k>=.078&&k<.814;
  if(extra.visible)attach(extra,hand);
  const long=W_.cur==='smg';
  gunG.position.lerp(V3(long?-.577:-.47,-.219,-.195),out);
  gunG.position.y+=.043*Math.sin(pi*out);
  gunG.quaternion.slerp(rotation(-.38,.74,-.92),out);
  gunG.updateMatrix();
  const brace=inGun(GP[W_.cur].L);
  brace.e=V3(-.30-.21*out,-.46,.06);
  showArm('L',brace);showArm('R',hand)
 }
 function crawl(dt){
  const p=P.p;
  if(!local.last||P.deadT<dt*1.5){
   local.last=p.clone();local.step=local.speed=0
  }
  const dx=p.x-local.last.x,dz=p.z-local.last.z;
  local.last.copy(p);
  const travel=Math.hypot(dx,dz);
  const moving=travel<.14&&P.deadT>.65&&!healed()&&!G.done;
  if(moving)local.step=(local.step+travel/.72)%1;
  local.speed=damp(local.speed,moving?clamp(travel/Math.max(.001,dt)/.29,0,1):0,14,dt);
  const wave=Math.sin(local.step*2*pi),w=local.speed;
  cam.position.addScaledVector(right(),.018*wave*w);
  cam.position.y+=.010*Math.cos(local.step*4*pi+.4)*w+.0035*Math.sin(G.t*3.7);
  cam.rotation.x-=span(P.deadT,.13,.72)*(.113+.018*w*Math.cos(local.step*4*pi));
  cam.rotation.z+=.026*wave*w;
  return {step:local.step,w}
 }
 function groundHands(dt,{step,w}){
  gunG.visible=false;
  const settle=span(P.deadT,.12,.54);
  for(const [s,sign] of [['L',-1],['R',1]]){
   const n=(step+(sign>0?.5:0))%1,h=clamp(n/.40,0,1);
   const lift=Math.sin(pi*h)**2*w;
   const lead=(n<.40?sm(h):1-(n-.40)/.60)-.5;
   const z=-.408-.265*lead*w;
   const rest=.005*Math.sin(G.t*3.7+.2*sign);
   const hand=HP([sign*(.18+.023*lift+.012*Math.sin(n*2*pi)*w),-.174-.069*(1-settle)+.054*lift+rest,z],
    [-sign*(.13+.08*lift),-.076-.29*lift,-1],[sign*.09,1,-.14],lift>.28?'relax':'flat',
    [sign*(.285+.066*lift),-.316-.008*w,.014]);
   hand.c=FC.flat.map((v,i)=>lerp(v,FC.relax[i],lift));
   setArm(s,'wounded',mixP(VP['low'+s],hand,settle),dt,.125)
  }
 }
 function dive(d){
  const t=d.t,launch=d.phase==='start',impact=d.phase==='land';
  const push=launch?span(t,0,DIVE.start):1,air=launch?0:impact?1:span(t,0,.21);
  const ease=impact?span(t,.062,DIVE.land):0;
  const brace=impact?span(t,0,.065)*(1-span(t,.065,.23)):0;
  const k=push*(1-ease);
  // Короткий кивок и затухающий обратный ход, без накопления в P.pitch.
  const shock=impact?Math.sin(39*t)*Math.exp(-13*t)*(1-ease):0;
  cam.rotation.x-=k*(.048+.053*air)+.122*shock;
  cam.rotation.z+=k*(.027+.025*air)-.065*shock;
  cam.position.y+=k*(.026-.032*air)-.038*shock;
  return {k,air,brace,shock}
 }
 function diveHands(d){
  const {k,air,brace,shock}=d;
  const knife=W_.cur==='knife',long=W_.cur==='smg';
  const normal=knife?VP.lowL:inGun(GP[W_.cur].L);
  // Правая кисть удерживает рукоять. Левая встречает землю раньше локтя.
  const weight=k*(1-sm(P.ads))*(1-sm((.18-W_.fireT)/.13));
  gunG.position.lerp(V3(long?.212:.20,-.161-.046*air-.017*shock,long?-.368:-.322),weight);
  gunG.quaternion.slerp(knife?rotation(.38,-.65,-.97):rotation(-.16+.16*air+.11*shock,.50+.17*air,-.68-.28*air),weight);
  gunG.updateMatrix();
  const right=inGun(W_.cur==='smg'?weaponGrip(primaryLook,'R'):GP[W_.cur].R);right.e=V3(.34,-.42,.1);
  const palm=HP([-.236-.043*brace,-.178+.038*air-.056*brace,-.318-.191*air+.097*brace],
    [.055,-.46+.33*brace,-1],[-.12,.96,-.2],'flat',[-.36-.09*brace,-.386,.04]);
  palm.c=FC.relax.map((v,i)=>lerp(v,FC.open[i],air));
  const left=knife?normal:inGun(GP[W_.cur].L);
  showArm('R',right);showArm('L',mixP(left,palm,weight))
 }
 function camera(dt){
  if(extra)extra.visible=false;
  const wound=P.mode==='dead'&&P.wound&&!WATCH.on;
  if(!wound)local.last=null;
  if(wound)return {wounded:crawl(dt)};
  const d=P.mode==='walk'&&!FIN.active()&&P.dive;
  if(d)return {dive:dive(d)};
  return null
 }
 function hands(dt,m){
  if(m?.wounded){groundHands(dt,m.wounded);return true}
  if(P.mode!=='walk'||FIN.active())return false;
  if(W_.knife>0){strikePose(clamp(1-W_.knife/MEL,0,1),W_.cur==='knife');return true}
  if(m?.dive&&W_.rel<=0&&!W_.next&&W_.sw>.8&&W_.gren<=0&&!HK.st&&P.plate<=0){
   diveHands(m.dive);return true
  }
  return false
 }
 // Клинок под тем же держателем, что и основное оружие. Скрытие при
 // добивании, смене модели, смерти и посадке в машину происходит совместно.
 function other(e){
  if(e.handBlade)e.handBlade.visible=false;
  if(!e.net||!(e.knifePose>0)||!e.gunOn||e.car||e.st!=='hunt'||FIN.locked(e))return;
  const h=e.pO?.hands;if(!h?.R||!h.L)return;
  // Сдвиг плеча при замахе нужен только для рендера. Оставляем точки
  // коллизий, которыми пользуются hitEnemy и добивание, на своих местах.
  const j={...e.j};
  for(const n of ['head','chest','shL','shR','haL','haR'])j[n]=j[n].clone();
  const t=clamp(1-e.knifePose/MEL,0,1);
  const active=span(t,0,.152)*(1-span(t,.68,1));
  const pass=span(t,.132,.26),thrust=pass*(1-span(t,.31,.62));
  const low=sm(e.proneK||0),tilt=e.aimP||0;
  const f=V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),r=V3(-f.z,0,f.x);
  const offset=(p,x,y,z)=>p.clone().addScaledVector(r,x).addScaledVector(up,y).addScaledVector(f,z);
  const facing=new T.Quaternion().setFromAxisAngle(up,e.yaw);
  const grip=e.primary==='pistol'?GP.pistol.L:LEFT_GRIPS[e.primary]||GP.smg.L;
  const g=e.gun;
  const side=facing.clone().multiply(rotation(-.77+.81*low,.52,-.9));
  g.quaternion.slerp(side,active);
  const l=offset(j.shL,-.132,-.41+.354*low,.277+.16*low);
  g.position.lerp(l.sub(grip.p.clone().applyQuaternion(side)),active);
  j.haL.copy(grip.p).applyQuaternion(g.quaternion).add(g.position);
  h.L.q.copy(g.quaternion).multiply(grip.q);
  const twist=active*(.04+.072*thrust)*(1-low),lean=.116*thrust*(1-low);
  j.shR.addScaledVector(f,lean+twist);j.shL.addScaledVector(f,lean-twist);
  j.chest.addScaledVector(f,lean);j.head.addScaledVector(f,lean).addScaledVector(up,-.027*thrust);
  const aim=clamp(.04+tilt*.44,-.25+.22*low,.23);
  const high=span(t,.06,.15)*(1-span(t,.32,.57));
  const hand=offset(j.shR,.191-.344*thrust,-.206+.242*high+aim+.116*low,.237+.35*thrust+.058*low);
  j.haR.lerp(hand,span(t,0,.10)*(1-span(t,.749,.967)));
  const toolTurn=facing.multiply(rotation(1.23-.96*thrust+tilt*.4,.08+.29*thrust,-.74-.26*thrust));
  h.R.q.slerp(toolTurn.multiply(knifeGrip.q),span(t,0,.10)*(1-span(t,.754,.959)));
  for(const [n,sign] of [['L',-1],['R',1]]){
   const elbow=j['el'+n],sh=j['sh'+n];
   const pole=elbow.clone().sub(sh).normalize().lerp(r.clone().multiplyScalar(sign*.85).addScaledVector(up,-.95+low*.84),active);
   elbow.copy(ik(sh,j['ha'+n],SLEN.a1,SLEN.a2,pole))
  }
  if(t<.077||t>=.82)return j;
  const blade=e.handBlade??=tool(g);if(blade.parent!==g)g.add(blade);
  blade.visible=true;
  attach(blade,{q:h.R.q,p:j.haR});
  const inverse=g.quaternion.clone().invert();
  blade.position.sub(g.position).applyQuaternion(inverse);
  blade.quaternion.premultiply(inverse);
  return j
 }
 return {camera,hands,other}
})();
