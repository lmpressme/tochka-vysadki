// Кисти, верхний магазин и рукоять P90. Все позы заданы в локальных осях оружия.
const P90Motion=(()=>{
 const right=HQ([.0232,-.0883,.0997],[.5179,.4879,-.4846,.5088],[-15.9,-55.9,18.1,-25.4,-30.8,-30.8,-44.2,-49.3,-54.9,-44,-48.9,-46.6,-46.7,-51.1,-42.5,10.5,6.3],ER);
 const support=LEFT_GRIPS.karst;
 const touch=HP([-.081,.043,.169],[.92,.18,-.31],[-.29,.96,.012],'relax',[-.34,-.33,.074]);
 const grasp=HQ([-.0997,.0214,.1525],[.0319,-.0052,.1539,.9876],[4.3,-60.4,-43.2,-23.7,-57.9,-33.8,-25.8,-57,-37.5,-23.6,-50.6,-45.1,-20.3,-49.3,-28.6,2.2,6.3],[-.33,-.36,.105]);
 const reach=HP([-.116,-.028,.018],[.72,.55,-.42],[-.71,.67,-.16],'relax',[-.31,-.38,.06]);
 const hook=HQ([-.1066,.0109,-.0323],[-.5033,.552,.2893,.5985],[-6,-36.9,17.5,-12.5,-56.1,-61.7,-16.4,-69,-49.7,-24.3,-58,-42.2,-35.7,-48,-30.5,-16.6,17.9],[-.297,-.347,.043]);
 const release=HP([-.135,.018,-.02],[.58,-.27,-.77],[-.76,.23,-.44],'open',[-.345,-.329,.026]);
 const partial={take:.151,gone:.364,back:.416,put:.673};
 const empty={take:.116,gone:.273,back:.320,put:.548,bolt:[.715,.774]};
 const clip=w=>w.empty?empty:partial;
 const span=(t,a,b)=>sm((t-a)/(b-a));
 const roll=(t,a,b,c,d)=>span(t,a,b)*(1-span(t,c,d));
 function triggerHand(q){
  if(!q)return right;
  const h=cp_(right),t=roll(q,.008,.097,.8,.951);
  h.c[3]+=16*t;h.c[4]+=33*t;h.c[5]+=24*t;
  return h
 }
 // Закрепляем ладонь на корпусе магазина. Пока передний край под мостиком,
 // магазин сдвигается вдоль направляющей. Поворот начинается после выхода.
 function carry(mag,u,out){
  const slide=span(u,.015,.43),leave=span(u,.43,1);
  const x=-.386*leave,y=.0009*slide+.264*leave,z=.133*slide+.055*leave;
  const r=out?-.245:.19,tilt=out?-.31:-.21;
  mag.rotation.set(-.003*slide+tilt*leave,r*leave,-.327*leave);
  mag.position.set(x,y,z);
  const h=cp_(grasp);
  h.p.applyQuaternion(mag.quaternion).add(mag.position);
  h.q.premultiply(mag.quaternion);
  h.e.x-=.18*leave;h.e.y-=.05*leave;
  return h
 }
 function aim(w,A,ad){
  if(!A||w.rel||w.next||w.sw<.95||w.knife||w.gren||P.plate||HK.st)return;
  const bank=Math.sin(Math.PI*A);
  gunG.rotation.z+=.055*bank;
  gunG.position.x+=.005*bank;
  const settle=span(A,.73,1)*(.36+.64*span(w.fireT,.05,.16));
  gunG.position.x=lerp(gunG.position.x,ad[0],settle);
  gunG.position.y=lerp(gunG.position.y,ad[1],settle);
  gunG.rotation.x*=1-settle;gunG.rotation.y*=1-settle;gunG.rotation.z*=1-settle
 }
 function action(w,m,add,to,A){
  const q=w.rel,e=clip(w),mag=m.mag;
  m.setRounds(q&&q>=e.back&&q<e.put?w.p90Next:w.ammo.smg);
  m.bolt.position.z=0;
  if(w.fireT<.13&&w.sw>.91&&q<.03){
   const k=Math.sin(67*w.fireT)*Math.exp(-28*w.fireT)*(1-span(w.fireT,.079,.13));
   add([-.002,.002,.011,.026,.003,-.021],k*(1-.7*A))
  }
  if(!q)return null;
  const duration=w.empty?PRIMARY.karst.relE:PRIMARY.karst.rel;
  const impulse=t=>{
   const dt=(q-t)*duration;
   return dt<0||dt>.19?0:Math.sin(dt*53)*Math.exp(-19*dt)*(1-span(dt,.123,.19))
  };
  const t=roll(q,.002,e.take+.05,e.put,e.put+(w.empty?.14:.22));
  if(w.empty)to([-.014,-.085,-.598,.162,.493,1.03],t*.68);
  const snatch=roll(q,e.take,e.take+.067,e.gone-.06,e.gone+.026);
  to([.014,-.087,-.586,.134,.548,1.037],t);
  add([-.016,.012,.01,.062,.063,-.103],snatch);
  add([.013,-.003,.018,.025,-.026,.077],impulse(e.take+.065));
  add([-.012,-.019,-.018,-.043,.011,-.078],impulse(e.put-.015));
  if(q<e.take){
   const k=q/e.take;
   return track([[0,'support'],[.37,'reach'],[.76,'touch'],[1,'grasp']],{support,reach,touch,grasp},k)
  }
  if(q<e.gone)return carry(mag,(q-e.take)/(e.gone-e.take),true);
  if(q<e.back){
   mag.visible=false;
   const a=carry(mag,1,true),b=carry(mag,1,false);
   return mixP(a,b,span(q,e.gone,e.back))
  }
  if(q<e.put)return carry(mag,(e.put-q)/(e.put-e.back),false);
  const lift=nud(touch,-.026,.027,-.026);
  if(!w.empty)return track([[0,'grasp'],[.696,'grasp'],[.738,'lift'],[.813,'reach'],[.905,'support']],{grasp,lift,reach,support},q);
  const [pull,stop]=e.bolt;
  const stroke=span(q,pull,stop);
  m.bolt.position.z=.062*stroke*(1-span(q,stop+.026,stop+.049));
  const catchHand=nud(hook,0,0,.062*stroke);
  to([.081,-.108,-.399,.128,.135,-.18],roll(q,.591,.685,.807,.958));
  add([.002,.006,.014,.017,-.035,.051],impulse(stop));
  add([-.002,-.002,-.013,-.024,.016,-.06],impulse(stop+.033));
  return track([[0,'grasp'],[.568,'grasp'],[.61,'lift'],[.652,'reach'],[.704,'catchHand'],
    [.795,'catchHand'],[.844,'release'],[.92,'support']],{grasp,lift,reach,catchHand,release,support},q)
 }
 return {clip,action,aim,right,triggerHand}
})();
