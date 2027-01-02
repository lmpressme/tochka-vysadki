// Позы M4A1 в локальных координатах модели. +Y вверх, -Z вперёд.
// Хват рассчитан для суставов штатной кисти из GLB с учётом накладок цевья.
const M4Motion=(()=>{
 const right=HQ([.0257,-.0847,.1896],[.5091,.4754,-.4886,.5254],
  [-26.2,-23.4,2.3,-22.8,-50.7,-53.2,-44.3,-60.5,-48.7,-62.4,-55.7,-39.7,-71.8,-50.2,-41.2,10.3,8],ER);
 const support=LEFT_GRIPS.m4;
 const onMag=HQ([-.0402,-.1544,.0111],[-.4983,.3703,.5507,.558],
  [2.5,-4.8,-9.9,-55.2,-57.3,-20.7,-63.1,-60.3,-37.6,-58.8,-67.3,-37.1,-45.9,-76.9,-41.3,4.9,1.1],[-.35,-.43,.08]);
 const hook=HP([-.105,-.002,.179],[.22,.07,-.98],[-.93,.29,-.25],'hook',[-.305,-.36,.115]);
 const reach=HP([-.095,-.144,-.057],[.49,.12,-.86],[-.74,-.62,-.36],'hold',[-.346,-.46,.004]);
 const cup=HP([-.11,-.103,-.14],[.82,.14,-.52],[-.26,-.94,-.38],'hold',[-.37,-.427,.012]);
 const lift=HP([-.14,-.079,.139],[.33,.27,-.94],[-.9,.32,-.2],'relax',[-.31,-.46,.092]);
 const letGo=HP([-.146,-.023,.147],[.42,.05,-.89],[-.83,.46,-.39],'relax',[-.35,-.38,.077]);
 const span=(q,a,b)=>sm((q-a)/(b-a));

 // Непрерывная скорость внутри одного жеста и остановка в точках смены направления.
 function curve(points,t){
  if(t<=points[0][0])return points[0].slice(1);
  let i=1;while(i<points.length&&points[i][0]<t)i++;
  if(i===points.length)return points[i-1].slice(1);
  const a=points[i-1],b=points[i],l=points[i-2],r=points[i+1];
  const d=b[0]-a[0],s=(t-a[0])/d;
  const slope=(x,y)=>x*y>0?2*x*y/(x+y):0;
  return a.slice(1).map((x,j)=>{
   j++;
   const v=(b[j]-x)/d;
   const m=l?slope((x-l[j])/(a[0]-l[0]),v):0;
   const n=r?slope(v,(r[j]-b[j])/(r[0]-b[0])):0;
   return lerp(x,b[j],sm(s))+d*s*(1-s)*((1-s)*m-s*n)
  })
 }
 // Смещения от исходного хвата. При смене непустого магазина винтовка
 // остаётся около плеча. При пустом — разворот и отдельный ход рукоятки.
 const home=[0,0,0,0,0,0,0],done=[1,0,0,0,0,0,0];
 const keep=[home,
  [.052,.006,.010,-.018,.032,.006,-.054],
  [.121,.018,.064,-.031,.261,.074,-.558],
  [.161,.013,.069,-.031,.314,.092,-.658],
  [.207,.004,.059,-.027,.334,.12,-.686],
  [.282,-.009,.088,-.051,.429,.101,-.784],
  [.377,.008,.076,-.048,.398,.053,-.874],
  [.467,.003,.081,-.043,.388,.072,-.842],
  [.536,-.005,.071,-.043,.364,.058,-.772],
  [.584,.001,.062,-.035,.339,.062,-.698],
  [.608,.018,.091,-.037,.407,.077,-.72],
  [.657,.012,.065,-.041,.319,.053,-.594],
  [.722,-.006,.048,-.033,.204,.026,-.347],
  [.803,-.011,.006,-.021,.002,-.026,.038],
  [.853,.001,-.004,-.003,-.037,.004,.016],
  [.924,.002,.002,.002,.007,.002,-.006],done];
 const empty=[home,
  [.033,.014,.021,-.006,.072,.018,-.185],
  [.098,.031,.053,-.017,.337,.107,-.645],
  [.164,.015,.08,-.033,.473,.138,-.916],
  [.248,.019,.083,-.044,.433,.08,-.858],
  [.325,.003,.079,-.038,.402,.072,-.833],
  [.393,-.009,.067,-.045,.35,.063,-.787],
  [.445,-.002,.068,-.034,.342,.07,-.727],
  [.477,.018,.096,-.036,.429,.105,-.702],
  [.526,.014,.067,-.037,.325,.051,-.56],
  [.594,-.001,.062,-.044,.202,-.038,-.285],
  [.665,-.019,.056,-.063,.125,-.092,-.160],
  [.691,-.016,.059,-.059,.147,-.078,-.181],
  [.744,-.009,.051,-.046,.181,-.039,-.239],
  [.773,-.014,.052,-.049,.177,-.053,-.205],
  [.799,-.02,.048,-.065,.105,-.061,-.107],
  [.866,-.008,-.004,-.019,-.044,-.012,.068],
  [.919,.004,-.002,.001,.014,.008,-.007],done];
 // В первые сантиметры извлечения магазин движется по оси шахты. Разворот
 // запястья начинается ниже её кромки. Обмен магазинов происходит за кадром.
 const remove=[
  [0,0,0,0,0,0,0],[.25,0,-.053,-.003,.012,0,.008],
  [.57,-.063,-.147,.022,.051,-.31,-.136],
  [.78,-.076,-.272,.108,.14,-.457,.058],
  [1,.03,-.499,.15,.025,-.1,.16]];
 const insert=[
  [0,.03,-.499,.15,.025,-.1,.16],
  [.285,-.072,-.216,.043,.184,-.568,.17],
  [.491,-.087,-.122,-.023,.238,-.40,.252],
  [.677,-.026,-.084,-.014,.122,-.145,.093],
  [.805,-.003,-.056,-.004,.031,-.015,.019],
  [.89,0,-.047,-.003,.012,0,.002],done];
 function carry(mag,path,t){
  const [x,y,z,pitch,yaw,roll]=curve(path,t);
  mag.position.set(x,y,z);mag.rotation.set(pitch,yaw,roll);
  // Трансформируем привязанное запястье тем же поворотом, что и магазин.
  const hand=cp_(onMag);
  hand.p.applyQuaternion(mag.quaternion).add(mag.position);
  hand.q.premultiply(mag.quaternion);
  hand.e.x-=.075*Math.min(1,-y/.15);
  return hand
 }
 const off=carry(new T.Group(),insert,0);
 function reloadPose(w,model,add){
  const q=w.rel,clip=w.empty?RT.smg.e:RT.smg.n,mag=model.mag;
  add(curve(w.empty?empty:keep,q),1);
  if(q<clip.gone){
   if(w.empty){
    mag.position.y=-.036*span(q,0,clip.gone);
    return mixP(support,cup,span(q,0,.081))
   }
   if(q<clip.take){
    const hand=track([[0,'support'],[.019,'support'],[.076,'reach'],[.134,'onMag']],{support,reach,onMag},q);
    return hand
   }
   return carry(mag,remove,(q-clip.take)/(clip.gone-clip.take))
  }
  if(q<clip.back){
   mag.visible=false;
   if(!w.empty)return off;
   return track([[0,'support'],[.081,'cup'],[.19,'off']],{support,cup,off},q)
  }
  if(q<clip.put)return carry(mag,insert,(q-clip.back)/(clip.put-clip.back));
  if(!w.empty)return track([[0,'onMag'],[.651,'onMag'],[.716,'reach'],[.772,'cup'],[.832,'support']],{onMag,reach,cup,support},q);
  const [pull,end]=clip.bolt,close=end+.03;
  const stroke=span(q,pull,end);
  model.bolt.position.z=.046*stroke*(1-span(q,close,close+.029));
  const catchHand=nud(hook,0,0,.046*stroke);
  return track([[0,'onMag'],[.521,'onMag'],[.607,'lift'],[.667,'catchHand'],[close-.009,'catchHand'],
   [close+.037,'letGo'],[.862,'cup'],[.924,'support']],{onMag,lift,catchHand,letGo,cup,support},q)
 }
 function action(w,model,add,A){
  const q=w.rel,t=w.fireT,empty=w.empty&&q>0;
  const cycling=span(t,.001,.021)*(1-span(t,.028,.066));
  const lock=empty?1-span(q,.775,.804):w.ammo.smg===0?1:0;
  if(model.carrier)model.carrier.position.z=.059*Math.max(cycling,lock*span(t,0,.021));
  if(model.round)model.round.visible=w.ammo.smg>0||empty&&q>=RT.smg.e.back;
  model.bolt.position.z=0;
  if(t<.12&&w.sw>.91&&q<.03){
   const lead=w.m4Shot>0&&w.m4Shot<=3;
   const k=Math.sin(64*t)*Math.exp(-28*t)*(1-span(t,.08,.12));
   // На первых выстрелах видна работа приклада вдоль оси прицела.
   add(lead?[0,0,.014,0,0,-.003]:[.001,.0017,.014,.017,-.003,-.018],k*(1-.58*A))
  }
  return q>0?reloadPose(w,model,add):null
 }
 function aim(w,A,ad){
  if(A<=0||w.rel||w.next||w.sw<.95||w.knife||w.gren||P.plate||HK.st)return;
  const lead=w.m4Shot>0&&w.m4Shot<=3&&w.fireT<.19;
  // Подводка по дуге. В точке прицеливания обе метки лежат на центральном луче.
  const bank=Math.sin(Math.PI*A);
  gunG.rotation.z-=.064*bank;
  gunG.position.x-=.006*bank;
  gunG.position.y-=.003*bank;
  const k=span(A,.74,1),free=w.fireT<.17&&!lead?1-span(w.fireT,.08,.17):0;
  const straighten=k*(1-.73*free);
  gunG.position.x=lerp(gunG.position.x,ad[0],straighten);
  gunG.position.y=lerp(gunG.position.y,ad[1],straighten);
  gunG.rotation.x*=1-straighten;gunG.rotation.y*=1-straighten;
  gunG.rotation.z*=1-straighten
 }
 function triggerHand(q){
  if(!q)return right;
  const clear=span(q,.005,.087)*(1-span(q,.76,.927)),h=cp_(right);
  // При замене магазина палец выпрямляется вдоль спусковой скобы.
  h.c[3]+=17*clear;h.c[4]+=40*clear;h.c[5]+=33*clear;
  return h
 }
 return {right,triggerHand,action,aim}
})();
