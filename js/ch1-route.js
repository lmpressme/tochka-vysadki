// Измерения в метрах. В плане [восток, север] = [x,-z], высота Y относительно ворот.
const Layout=(()=>{
const path=[[-36.53,21],[-36.1,27],[-36.01,33],[-36.36,40],[-39,54],[-59,77],[-104,93],[-121,111],[-118,129],[-93,145],[-10,158],[57,174],[79,187],[87,205],[74,221],[13,228],[-50,229],[-84,236],[-100,251],[-98,273],[-76,289],[-42,297],[-14,297],[14,297],[48,297],[73,302],[90,316],[95,334],[98,348],[106,357],[115,360],[126,360],[150,360],[178,360],[211,356],[246,357],[273,359],[290,359],[303,353.5],[320,353.5],[325,355.3],[331,359],[336,359.29]];
const clip=(x,a,b)=>Math.max(a,Math.min(x,b)),smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const interp=(a,b,t)=>a+(b-a)*t;
const river=sample([[-276,371],[-175,357],[-88,348],[-30,335],[-10,325],[0,310],[0,283],[12,268],[65,257],[135,251],[225,262],[278,258],[336,231]]);
const branch=sample([[0,313],[10,338],[45,354],[81,372],[104,384],[136,388],[176,391],[200,399],[236,412],[328,402]]);
function sample(P){
 const K=[[...P[0],0]];
 for(let i=1;i<P.length;i++){
  const b=P[i-1],c=P[i],a=P[i-2]||b,d=P[i+1]||c;
  const len=(a,b)=>Math.max(.01,Math.hypot(b[0]-a[0],b[1]-a[1]));
  const L=len(b,c),steps=Math.ceil(L*3),p=L/(L+len(a,b)),q=L/(L+len(c,d));
  for(let j=1;j<=steps;j++){
    const t=j/steps,g=1-t,xy=b.map((v,k)=>interp(v,c[k],smooth(t))+t*g*(g*p*(c[k]-a[k])-t*q*(d[k]-v)));
    K.push([...xy,K[K.length-1][2]+len(K[K.length-1],xy)]);
  }
 }
 return K
}
function along(P,s){
 let i=0,j=P.length-1;
 while(i+1<j){let k=(i+j)>>1;if(P[k][2]<s)i=k;else j=k}
 const a=P[i],b=P[j],t=clip((s-a[2])/(b[2]-a[2]),0,1);
 return [interp(a[0],b[0],t),interp(a[1],b[1],t)]
}
const road=sample(path),near=(x,n)=>road.reduce((p,q)=>Math.hypot(q[0]-x,q[1]-n)<Math.hypot(p[0]-x,p[1]-n)?q:p)[2];
const finish=near(115,360),bridge=near(0,297),startSlope=19,endSlope=bridge-26;
const rise=s=>s<=0?0:s<50?s*s/100:s-25;
const elev=s=>-48*(rise(s-startSlope)-rise(s-endSlope+50))/(endSlope-startSlope-50);
const at=s=>[...along(road,s),elev(s)];
// Паркуемся на правой обочине. Продолжение курса проходит мимо фургона.
const park={x:115,n:355.45,yaw:-Math.PI/2+Math.atan(.0285)};
const turnout=x=>park.n+(x-park.x)*Math.tan(park.yaw+Math.PI/2);
function approach(s){
 const [x,n,h]=at(s),u=smooth((x-98)/13);
 return [x,interp(n,turnout(x),u),h]
}
const key={sign:143,house:near(38,297),bakery:near(54,173),bus:near(126,360),bridge,finish}
// Моменты из STORYCORE.lasts для S01 и S02 без пауз. Позиции — проектные.
const knots=[[0,0],[7,88],[11.29,134],[14,156],[16,172],[22.26,224],[32,304],[35.54,341],[39.6,376],[43,401],[47.33,440],[52.72,511],[58,568],[62.27,602],[67,647],[73,bridge],[76.67,749],[82,792],[88,829],[91,845],[93.35,862],[94.75,finish]];
function progress(t){
 const k=knots;
 if(t<=0)return 0;if(t>=94.75)return finish;
 const i=k.findIndex(a=>a[0]>t)-1;
 const vel=i=>i>=k.length-1?0:i===0?10:(k[i+1][1]-k[i-1][1])/(k[i+1][0]-k[i-1][0]);
 const h=k[i+1][0]-k[i][0],u=(t-k[i][0])/h;
 return interp(k[i][1],k[i+1][1],smooth(u))+h*u*(1-u)*((1-u)*vel(i)-u*vel(i+1))
}
const buildings=[
 // x, north, length, width, wall, ridge, id
 [0,0,14,10,3,1.9,'hq'],[-12,1,4,9,2.8,.7],[12,4,4,6,3,.8],[34,-38,15,12,4,1.2],
 [38,314,12,9,4.8,3,'home'],[62,320,10,7,4.2,1.6],[33,283,9,7,4,2],
 [137,375,14,10,4.8,2.8,'bakery'],[119.25,344.95,17.5,11.7,5.2,1.8,'screen'],
 [87,359.6,10,8,4,2],[73,349,12,10,4,2],[144,341,13,8,4,1.7],[168,372,10,9,4,1.3],
 [184,373,10.6,8,4.15,2.42],[193,348.28,13,7,4.6,1.85],
 [203,372,11.27,8.5,3.75,2.17],[213,346,9.4,7.75,4.2,2.71],
 [120,367,6,2.4,2.6,.16,'stop'],[235,482,34,14,14,1,'hotel']];
const lane=[[95,334],[98,348],[106,357],[115,360],[126,360],[150,360],[166,360],[182,359]];
const walk=[[115,361.5],[120,362.7],[123,364.4],[129,364.4],[135,367],[135,370]];
const trails=[[[151,360],[152,371],[153,382],[154,390],[174,419],[210,451]],[[148,360],[160,349],[170,332],[202,315]],[[135,370],[126.5,370],[126.5,382],[140,384]]];
const route=road.filter((p,i)=>i%5===0).map(([x,n,s])=>[x,n,elev(s)]),waters=[river,branch].map(k=>k.filter((p,i)=>i%6===0));
function nearest(k,x,n){
 let r=1e12,b;
 for(let i=0;i<k.length;i++){
  const p=k[i],a=p[0]-x,c=p[1]-n,d=a*a+c*c;
  if(d<r){r=d;b=p}
 }
 return [Math.sqrt(r),b]
}
const hump=(x,n,a,b,w,l)=>Math.exp(-(((x-a)/w)**2+((n-b)/l)**2));
const homes=buildings.filter(b=>b[1]>200&&!b[6]);
// На северном берегу та же система координат, что и в посёлке.
// Палуба выше воды. Земля под ней по-прежнему образует русло.
const streetBounds=[23,455,275,535],hub=[166,506];
const ascent=[[126.5,370],[126.5,378],[127,381],[127,398],[131,405],[147,427],[166,441],[174,451],[173,462],[169,478],[166,494]];
const trail=sample(ascent.slice(3));
const deck=(x,n)=>n>=380&&n<=400&&Math.abs(x-127)<1.8;
const grade=t=>t<=0?0:t<8?t*t/16:t-4;
function highland(x,n){
 const h=-48+47.966*(grade(n-398)-grade(n-475))/77;
 const edge=smooth((Math.abs(x-160)-53)/27);
 return h+edge*(2.2*Math.sin(n*.135)+2.5*Math.cos(x*.26))*smooth((n-403)/22)
}
function y(x,n){
 // Единый уровень в воротах и по обеим сторонам стыка с Горным двором.
 if(x>223&&n>296&&n<440){
  const mix=smooth((x-223)/62)*smooth((n-296)/11)*smooth((440-n)/9);
  if(mix===1)return -48.035;
  if(n>=341&&n<=376)return -48-.035*mix;
  return interp(hills(x,n),-48.035,mix)
 }
 return hills(x,n)
}
function hills(x,n){
 if(n>=396&&x>=103&&x<=158||n>=411&&x>=24&&x<=229)return highland(x,n);
 // Ровная площадка под каждым фундаментом, плавный переход к рельефу за двором.
 if(x>99&&x<184&&n>=346&&n<382||x>=26&&x<=51&&n>=304&&n<=320)return -48;
 let ledge=1;
 if(x>17&&x<229&&n>268&&n<389){
  for(const [a,b,w,d] of homes){
   const q=Math.max(Math.abs(x-a)-w*.5,Math.abs(n-b)-d*.5);
   if(q<=2.6)return -48;
   if(q<6.6)ledge=Math.min(ledge,smooth((q-2.6)*.25))
  }
 }

 const [d,p]=nearest(route,x,n);
 const stream=Math.min(nearest(waters[0],x,n)[0],nearest(waters[1],x,n)[0]*1.6);
 const hill=smooth((n-397)/82)*55*smooth((x-48)/137);
 const base=-48*smooth((n-12)/248);
 const raw=base+hill+Math.max(0,Math.abs(x+8)-149)*.25*smooth((267-n)/140)+
   16*hump(x,n,-60,62,49,32)+14*hump(x,n,58,79,34,51)+18*hump(x,n,-115,192,32,26)+
   9*hump(x,n,128,159,43,48)+13*hump(x,n,108,332,13,19)+
   6.5*hump(x,n,38,334,20,15)+5*hump(x,n,-124,314,36,24);
 const m=base+hill+(raw-base-hill)*smooth((n-21)/32);
 const y=interp(p[2],m,smooth((d-5.6)/35));
 if(n<27&&Math.abs(x)<60)return 0;
 const local=interp(-48,interp(y,-54,1-smooth((stream-4)/6)),ledge);
 const high=Math.max(smooth((n-396)/15),smooth((n-394)/2)*smooth((x-88)/15)*smooth((173-x)/15))*smooth((x-2)/22)*smooth((259-x)/30);
 return high?interp(local,highland(x,n),high):local
}
return {path,road,river,branch,clip,smooth,interp,along,near,finish,bridge,elev,at,park,turnout,approach,key,knots,progress,buildings,homes,streetBounds,lane,walk,trails,ascent,trail,deck,hub,y}
})();
if(typeof module!=='undefined')module.exports=Layout
