// Проверяем весь объём каждого отрезка, включая плечи и подъём головы.
// Исключить можно только выбранное стекло на участке прохода через раму.
function vaultClear(a,ha,b,hb,pane){
 const x0=Math.min(a.x,b.x)-PR_,x1=Math.max(a.x,b.x)+PR_;
 const z0=Math.min(a.z,b.z)-PR_,z1=Math.max(a.z,b.z)+PR_;
 const y0=Math.min(a.y,b.y),y1=Math.max(a.y+ha,b.y+hb);
 for(const c of near(x0,x1,z0,z1)){
  if(c.off||c===pane)continue;
  if(x1>c.a.x&&x0<c.b.x&&z1>c.a.z&&z0<c.b.z&&y1>c.a.y&&y0<c.b.y)return false
 }
 return true
}

function windowVaultPlan(){
 if(P.mode!=='walk'||P.prone||HK.st||(!P.ground&&P.air>=.12))return null;
 const p=P.p,f=fwd(),margin=PR_+.024,fast=P.sprint||P.slide>0;
 let best=null,score=Infinity;
 // У каждой створки есть свой проём. Глухие окна с решётками в GLS не входят.
 for(const pane of GLS){
  const w=pane.win,u=w.ax,n=u==='x'?'z':'x',d=Math.abs(p[n]-w.c);
  if(d<.32||d>(fast?1.35:1.15)||p[u]<w.u0-.34||p[u]>w.u1+.34)continue;
  const dir=Math.sign(w.c-p[n]),face=f[n]*dir;
  if(face<.46||w.y0-p.y>1.33||w.y0-p.y<-.12)continue;
  const lo=w.u0+margin,hi=w.u1-margin,y=w.y0+.032,h=Math.min(1.04,w.y1-y-.04);
  if(lo>hi||h<.83)continue; // слишком узкая или высокая фрамуга
  const aim=p[u]+f[u]*Math.min(.53,d)*.64;
  const line=clamp(aim,lo,hi),center=(lo+hi)*.5;
  // Подтянуться в проём с края, не цепляя среднюю стойку плечом.
  for(const cross of [line,center,lo,hi]){
   const shift=Math.abs(cross-p[u]),cost=Math.abs(cross-aim)+shift*.5+d+(1-face)*.38;
   if(shift>.63||cost>=score)continue;
   const enter=p.clone();
   enter[u]=cross;enter[n]=w.c-dir*Math.min(d,.51);enter.y=y;
   if(!vaultClear(p,P.h,enter,h))continue;
   for(const reach of [.91,.69,.52]){
    const exit=enter.clone();exit[n]=w.c+dir*Math.max(.49,reach-.17);
    if(!vaultClear(enter,h,exit,h,pane))continue;
    const b=exit.clone();b[n]=w.c+dir*reach;
    b.y=bodyFloor(b,PR_,y-.004)+.002;
    if(b.y<y-1.68||b.y>y)continue;
    const crouch=P.cr&&P.slide<=0&&!P.autoCr;
    const stand=!crouch&&vaultClear(exit,h,b,1.8);
    if(!stand&&!vaultClear(exit,h,b,1.15))continue;
    score=cost;
    best={pane,n,dir,enter,exit,b,h,auto:!crouch&&!stand,bh:stand?1.8:1.15,
     a:p.clone(),ah:P.h,eye:P.eye-P.step,roll:P.roll,t:0,d:(fast?.56:.69)+.08*(d-.4)};
    break
   }
  }
 }
 return best
}
function canVaultWindow(){return !!windowVaultPlan()}

function beginWindowVault(m){
 cancelStanceInput();
 P.mant=m;P.mode='mantle';P.slide=0;P.lunge=P.dg=null;P.step=0;
 P.v.set(0,0,0);P.ground=false;P.cr=true;P.sprint=false;P.air=0;
 play('foley',{v:.8});gunJolt([0,-.32,.22],[-.72,0,.4])
}
function stepWindowVault(m,dt){
 const t=m.t=Math.min(1,m.t+dt/m.d),p=P.p;
 const up=sm(t/.32),across=sm((t-.32)/.41),down=sm((t-.73)/.27);
 const next=m.a.clone().lerp(m.enter,up).lerp(m.exit,across).lerp(m.b,down);
 const height=lerp(lerp(m.ah,m.h,up),m.bh,down);
 // Если перед игроком появилась преграда, не переносим его за неё.
 if(!vaultClear(p,P.h,next,height,m.pane)){
  P.mant=null;P.mode='walk';P.autoCr=P.cr=true;P.v.set(0,0,0);return
 }
 if(t>=.24&&!m.pane.off){
  const w=m.pane.win,v=V3();v[m.n]=m.dir*1.5;
  breakGlass(m.pane,v,[m.enter[w.ax]-w.u0,m.h*.62])
 }
 p.copy(next);P.h=height;
 P.eye=lerp(lerp(m.eye,m.h-.11,up),m.bh>1.5?1.66:1.05,down)-.048*Math.sin(Math.PI*across);
 P.roll=m.roll*(1-up)-Math.sin(Math.PI*t)*.078;
 P.run=damp(P.run,0,9,dt);P.tacK=damp(P.tacK,0,9,dt);
 if(t<1)return;
 P.mode='walk';P.mant=null;P.ground=true;P.cr=m.bh<1.5;P.autoCr=m.auto;
 P.v[m.n]=m.dir*(K.KeyW||K.ArrowUp?Math.min(P.sp,4.9):.65);
 footstep(.82);jolt([0,-1.08,.26],[-.3,0,.15]);gunJolt([0,-.34,0],[-.53,0,.14])
}
