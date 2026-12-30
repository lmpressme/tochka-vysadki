// Ищем доступную часть полотна на высоте глаз. В упор оставляем допуск
// по горизонтали, по вертикали не заставляем целиться в ручку.
function doorAction(D,o,d,previous){
 if(D.broken||Math.abs(D.h.x-o.x)>3.2||Math.abs(D.h.z-o.z)>3.2||o.y<D.h.y-.08||o.y>D.h.y+2.32)return;
 const open=Math.abs(D.tgt)>.1,keep=previous?.door===D;
 const facing=fwd();
 let best=null;
 // В открытом состоянии закрыть дверь можно и у косяка, и у самой створки.
 for(const a of open?[D.ang,0]:[D.ang]){
  const c=Math.cos(a),s=Math.sin(a);
  const along=(o.x-D.h.x)*c-(o.z-D.h.z)*s;
  const near=clamp(along,.075,1.005);
  const dx=D.h.x+near*c-o.x,dz=D.h.z-near*s-o.z;
  const distance=Math.hypot(dx,dz);
  if(distance>(keep?1.98:1.84))continue;
  const close=distance<(keep?.98:.83);
  // Луч к полотну, дополненный точками возле ручки и обеих кромок.
  for(const u of [near,.535,.934,.119]){
   const p=V3(D.h.x+u*c,clamp(o.y,D.h.y+.12,D.h.y+1.99),D.h.z-u*s);
   const dir=p.clone().sub(o),len=dir.length();
   if(len<.018||len>2.12)continue;
   dir.multiplyScalar(1/len);
   const dot=facing.dot(dir);
   if(dot<(close?(keep?.02:.13):keep?.54:.65))continue;
   if(!close&&Math.abs(d.y)>.91)continue;
   const hit=ray(o,dir,len);
   if(hit&&hit.c!==D.col&&hit.t<len-.012)continue;
   const score=dot*.82+.14+(close?.21:0)+(keep?.045:0)-distance*.024-Math.abs(d.y)*.07;
   if(!best||best.score<score){
    const anchor=o.clone().addScaledVector(d,1);
    best={txt:open?'CLOSE DOOR':'OPEN DOOR',sub:open?'':'`KeyV` KICK IT IN',f:()=>openDoor(D),p:anchor,door:D,score};
   }
  }
 }
 return best
}
