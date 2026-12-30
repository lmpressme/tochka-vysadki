/* ---------- ЗВУК: дополнение к записи: только то, чего в записи нет ---------- */
function makeSfx(SR){
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/1073741823.5-1};
  const buf=s=>new Float32Array(Math.ceil(s*SR));
  function bq(type,f,q=.7){ // RBJ-биквад
    const w=2*Math.PI*Math.min(f,SR*.45)/SR,c=Math.cos(w),al=Math.sin(w)/(2*q);let b0,b1,b2;
    if(type==='lp'){b1=1-c;b0=b2=b1/2}else if(type==='hp'){b1=-(1+c);b0=b2=(1+c)/2}else{b0=al;b1=0;b2=-al}
    const a0=1+al,a1=-2*c,a2=1-al;let x1=0,x2=0,y1=0,y2=0;
    return x=>{const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y}}
  const add=(b,t0,d,fn)=>{const s=t0*SR|0,n=d*SR|0;for(let i=0;i<n&&s+i<b.length;i++)b[s+i]+=fn(i/SR)};
  const nz=(b,t0,amp,dec,type,f,q=.7,atk=.0006)=>{const F=bq(type,f,q);add(b,t0,dec*8+atk,t=>F(rnd())*amp*Math.min(1,t/atk)*Math.exp(-t/dec))};
  const tone=(b,t0,amp,dec,f0,f1=f0,k=30,atk=.0008)=>{let ph=0;add(b,t0,dec*8,t=>{ph+=2*Math.PI*(f1+(f0-f1)*Math.exp(-t*k))/SR;return Math.sin(ph)*amp*Math.min(1,t/atk)*Math.exp(-t/dec)})};
  // металлический щелчок: набор негармонических резонансов + шум
  const clk=(b,t,a,f,dec=.012)=>{[1,1.47,2.09,2.83,3.9].forEach((m,i)=>tone(b,t,a*.32/(i+1),dec/(1+i*.3),f*m*(1+rnd()*.02)));nz(b,t,a*.9,dec*.4,'bp',f*1.8,.8)};
  const fin=(b,g=1,peak=.9)=>{let m=1e-6;for(let i=0;i<b.length;i++){b[i]=Math.tanh(b[i]*g);m=Math.max(m,Math.abs(b[i]))}
    const n=b.length,f=Math.min(400,n>>2);for(let i=0;i<n;i++)b[i]*=peak/m*(i>n-f?(n-i)/f:1);return b};
  const vary=(n,fn)=>Array.from({length:n},(_,i)=>fn(1+rnd()*.05,i));
  const S={};
  S.smg=vary(5,v=>{const b=buf(.55);
    tone(b,0,1.7,.05,205*v,66,42);tone(b,.002,.8,.036,330*v,150,60);
    nz(b,0,2.2,.032,'lp',330*v);nz(b,0,.85,.022,'bp',640*v,.7);nz(b,0,.34,.012,'bp',1700,.6);
    nz(b,0,.3,.005,'hp',2600);clk(b,.021,.07,2300*v,.008);nz(b,.012,.5,.1,'lp',420,.7,.01);return fin(b,1.35)});
  S.pistol=vary(4,v=>{const b=buf(.6);
    tone(b,0,1.7,.06,240*v,58,36);nz(b,0,1.6,.045,'lp',480);nz(b,0,1.2,.028,'bp',950*v,.7);nz(b,0,.75,.008,'hp',2400);
    clk(b,.028,.12,2700,.01);nz(b,.015,.4,.11,'lp',600,.7,.01);return fin(b,1.5)});
  S.rifle=vary(4,v=>{const b=buf(.8);
    tone(b,0,1.3,.06,170*v,48,30);nz(b,0,1.5,.06,'lp',700);nz(b,0,1.3,.03,'bp',1200*v,.6);nz(b,0,.9,.008,'hp',2000);
    nz(b,.02,.45,.17,'lp',700,.7,.02);return fin(b,1.5)});
  // удар телом о тело, хруст дерева и кости, тяжёлый взмах
  S.thud=vary(4,v=>{const b=buf(.5);tone(b,0,1.9,.055,150*v,44,34);tone(b,.004,.8,.03,310*v,120,60);nz(b,0,1.5,.022,'lp',520*v);nz(b,0,.8,.007,'bp',1700*v,.8);nz(b,.03,.5,.06,'lp',260,.7,.01);return fin(b,1.7)});
  S.crack=vary(4,v=>{const b=buf(.5);for(let i=0;i<9;i++){const t=i?Math.pow(Math.abs(rnd()),1.6)*.16:0;nz(b,t,(i?.7:1.4)*(.4+Math.abs(rnd())),.004+.008*Math.abs(rnd()),'bp',(700+Math.abs(rnd())*2600)*v,1.6);if(i<4)tone(b,t,.5,.012,(240+Math.abs(rnd())*500)*v,120)}nz(b,0,.7,.04,'lp',700);return fin(b,1.5,.85)});
  S.swing=vary(3,v=>{const b=buf(.42);let y1=0,y2=0;add(b,0,.42,t=>{const e=Math.exp(-Math.pow((t-.13)/.055,2)),f=(260+900*e)*v,w=2*Math.PI*f/SR,n=rnd();y1+=(n-y1)*w;y2+=(y1-y2)*w;return y2*e*4});return fin(b,1.2,.7)});
  S.dry=[(()=>{const b=buf(.08);clk(b,0,.6,2100,.01);return fin(b,1,.5)})()];
  S.magout=[(()=>{const b=buf(.3);clk(b,0,.8,1500,.012);nz(b,.03,.35,.05,'bp',2400,.8,.02);clk(b,.1,.5,900,.02);return fin(b,1,.7)})()];
  S.magin=[(()=>{const b=buf(.3);nz(b,0,.3,.03,'bp',1900,.8,.02);clk(b,.06,1.1,1100,.016);tone(b,.06,.8,.03,210,120);clk(b,.085,.6,2600,.012);return fin(b,1.2,.8)})()];
  S.boltpull=[(()=>{const b=buf(.3);nz(b,0,.4,.04,'bp',3000,1,.03);clk(b,.09,.8,1700,.014);return fin(b,1,.7)})()];
  S.boltgo=[(()=>{const b=buf(.3);clk(b,0,1.2,1250,.02);tone(b,0,.7,.025,260,140);clk(b,.02,.6,3100,.018);return fin(b,1.3,.85)})()];
  S.foley=vary(3,v=>{const b=buf(.3);nz(b,0,.8,.05,'bp',1100*v,.6,.05);nz(b,.07,.5,.04,'bp',2300*v,.8,.03);return fin(b,1,.35)});
  S.shell=vary(5,v=>{const b=buf(.5);let t=0,a=.6;for(let i=0;i<4;i++){[3900,5650,7800].forEach((f,j)=>tone(b,t,a/(j+1),.03,f*v*(1+i*.01)));t+=.1/(1+i*.6);a*=.5}return fin(b,1,.4)});
  const step=(lo,hi,grit,cr)=>vary(6,v=>{const b=buf(.26);tone(b,0,.7,.025,lo*v,lo*.55);nz(b,0,.8,.03,'lp',hi*v,.7,.004);
    for(let i=0;i<cr;i++)nz(b,.01+Math.abs(rnd())*.09,grit*(.4+Math.abs(rnd())),.004,'bp',1800+Math.abs(rnd())*3500,.9);nz(b,.06,.3,.03,'lp',hi*1.6,.7,.02);return fin(b,1.1,.6)});
  S.step_dirt=step(95,480,.55,14);S.step_concrete=step(130,1100,.35,4);S.step_metal=vary(6,v=>{const b=buf(.4);clk(b,0,.35,310*v,.06);tone(b,0,.7,.05,150*v,110);nz(b,0,.5,.03,'bp',900,.8);return fin(b,1,.6)});
  S.step_wood=vary(6,v=>{const b=buf(.26);tone(b,0,1,.035,165*v,105);tone(b,0,.4,.02,390*v);nz(b,0,.5,.02,'lp',1300);return fin(b,1.1,.65)});
  S.land=[(()=>{const b=buf(.4);tone(b,0,1.2,.05,110,50);nz(b,0,1,.05,'lp',600);nz(b,.03,.4,.06,'bp',2200,.7);return fin(b,1.3,.8)})()];
  S.slide=[(()=>{const b=buf(.75);const F=bq('bp',900,.5),H=bq('hp',2500);add(b,0,.75,t=>{const n=rnd();return(F(n)+H(n)*.25*(rnd()>.3?1:.2))*Math.min(1,t/.03)*Math.exp(-t/.26)});return fin(b,1.2,.55)})()];
  S.mantle=[(()=>{const b=buf(.45);nz(b,0,.9,.03,'bp',700,.7);tone(b,0,.7,.03,120,70);nz(b,.12,.7,.08,'bp',1300,.6,.06);return fin(b,1,.55)})()];
  S.hit=vary(4,v=>{const b=buf(.07);nz(b,0,1.1,.0035,'bp',4300*v,1.1);nz(b,.0015,.7,.007,'bp',1900*v,1.3);tone(b,0,.35,.006,1250*v,700);return fin(b,1.1,.8)});
  S.head=vary(3,v=>{const b=buf(.2);nz(b,0,1.2,.004,'bp',5200*v,1);nz(b,.001,.8,.012,'bp',2100*v,1.4);[3120,4870,7350].forEach((f,i)=>tone(b,.001,.20/(i+1),.022,f*v));tone(b,0,.6,.014,520,240);return fin(b,1.1,.8)});
  S.armor=[(()=>{const b=buf(.7);nz(b,0,1.1,.02,'hp',2200);tone(b,0,.8,.04,420,140);for(let i=0;i<26;i++){const t=Math.abs(rnd())**1.6*.32;tone(b,t,.32*(1-t*2),.02,2600+Math.abs(rnd())*5200)}return fin(b,1.2,.85)})()];
  S.down=[(()=>{const b=buf(.7);tone(b,0,1.2,.09,120,44,18);nz(b,0,.9,.02,'bp',2600,.9);nz(b,.012,.7,.06,'lp',900,.7,.004);nz(b,.03,.28,.14,'bp',3400,.5,.02);return fin(b,1.3,.9)})()];
  S.elim=[(()=>{const b=buf(1);tone(b,0,1.5,.1,140,46,16);nz(b,0,1,.03,'bp',1800,.7);[659,988,1318].forEach((f,i)=>tone(b,.03+i*.06,.36,.17,f));return fin(b,1.2,.9)})()];
  S.streak=[(()=>{const b=buf(1.5);tone(b,0,1.3,.28,74,40,8);nz(b,0,.7,.05,'bp',1500,.6);nz(b,.02,.35,.4,'bp',2800,.4,.05);tone(b,.02,.18,.5,196,196);tone(b,.02,.12,.5,294.5,294);return fin(b,1.1,.8)})()];
  S.flesh=vary(3,v=>{const b=buf(.18);nz(b,0,1,.025,'lp',900*v);tone(b,0,.8,.03,190*v,80);return fin(b,1.3,.6)});
  S.im_plaster=vary(4,v=>{const b=buf(.3);nz(b,0,1,.018,'bp',1300*v,.6);tone(b,0,.6,.02,210,110);for(let i=0;i<9;i++)nz(b,.03+Math.abs(rnd())*.16,.25,.004,'bp',2500+rnd()*900,1);return fin(b,1.2,.6)});
  S.im_dirt=vary(4,v=>{const b=buf(.25);nz(b,0,1.2,.03,'lp',700*v);nz(b,.02,.4,.05,'bp',2600,.6);return fin(b,1.2,.55)});
  S.im_wood=vary(4,v=>{const b=buf(.25);tone(b,0,1,.03,340*v,230);tone(b,0,.5,.02,790*v);nz(b,0,.9,.01,'bp',2100,.7);return fin(b,1.2,.65)});
  S.im_metal=vary(5,v=>{const b=buf(.6);[620,1130,1890,2740,4100].forEach((f,i)=>tone(b,0,.6/(i+1),.09/(1+i*.35),f*v));nz(b,0,1,.006,'hp',2500);if(v>1)tone(b,.01,.3,.13,3600,1700,9);return fin(b,1.1,.6)});
  S.im_concrete=S.im_plaster;
  // стекло: удар, лавина осколков со своими резонансами, глухие крупные куски, хвост
  const shd=(b,t,a,f,dec)=>{[1,1.63,2.41,3.32].forEach((m,i)=>{if(f*m<SR*.46)tone(b,t,a*[.5,.34,.22,.12][i],dec/(1+i*.55),f*m*(1+rnd()*.012),undefined,30,.0004)});nz(b,t,a*.55,.0022,'hp',3800)};
  S.glass=vary(4,v=>{const b=buf(1.35);nz(b,0,2.0,.005,'hp',2600);nz(b,.001,1.5,.022,'bp',4300*v,.5);nz(b,.004,.8,.05,'bp',2100*v,.6);tone(b,0,.55,.028,310*v,130);
    for(let i=0;i<190;i++){const t=Math.pow(Math.abs(rnd()),1.9)*.62;shd(b,t,.30*Math.exp(-t*3.6)*(.35+Math.abs(rnd())),(1900+Math.pow(Math.abs(rnd()),.7)*6200)*v,.010+Math.abs(rnd())*.034)}
    for(let i=0;i<34;i++){const t=.02+Math.abs(rnd())*.42;nz(b,t,.42*Math.exp(-t*3),.007,'bp',900+Math.abs(rnd())*1500,2.2);tone(b,t,.16*Math.exp(-t*3),.014,700+Math.abs(rnd())*900)}
    nz(b,.01,.30,.16,'hp',4200,.7,.02);return fin(b,1.15,.92)});
  S.gcrack=vary(5,v=>{const b=buf(.42);nz(b,0,1.8,.0035,'hp',2400);nz(b,.0008,1.2,.013,'bp',3300*v,.7);tone(b,0,.4,.012,620*v,300);for(let i=0;i<26;i++){const t=Math.pow(Math.abs(rnd()),1.5)*.17;shd(b,t,.26*(1-t*4),(2600+Math.abs(rnd())*5200)*v,.006+Math.abs(rnd())*.014)}return fin(b,1.15,.85)});
  S.tink=vary(9,v=>{const b=buf(.42);let t=0,a=.9;const f=(2300+Math.abs(rnd())*3900)*v;for(let i=0;i<3;i++){shd(b,t,a,f*(1+rnd()*.03),.022+Math.abs(rnd())*.03);t+=(.05+Math.abs(rnd())*.05)/(1+i);a*=.42}return fin(b,1,.6)});
  S.rclick=vary(3,v=>{const b=buf(.11);clk(b,0,.5,1500*v,.006);const F=bq('bp',1900*v,.9);add(b,.004,.075,t=>F(rnd())*1.1*(t<.07?1:0)*Math.exp(-t/.09));return fin(b,1.4,.7)});
  S.whiz=vary(4,v=>{const b=buf(.22);const F=bq('bp',2600*v,2.5);add(b,0,.22,t=>F(rnd())*Math.exp(-(((t-.06)/.035)**2)));nz(b,.055,.9,.004,'hp',3000);return fin(b,1.2,.6)});
  S.door=[(()=>{const b=buf(.9);clk(b,0,.8,700,.02);let p=0;add(b,.06,.7,t=>{p+=(150+90*Math.sin(t*9)+60*rnd())/SR;return((p%1)<.18?.35:-.06)*Math.sin(Math.PI*t/.7)});const F=bq('bp',780,1.4);for(let i=0;i<b.length;i++)b[i]=b[i]*.25+F(b[i])*1.6;return fin(b,1.2,.55)})()];
  S.bash=[(()=>{const b=buf(.7);tone(b,0,1.5,.07,150,55,20);nz(b,0,1.3,.04,'bp',620,.6);nz(b,.02,.6,.02,'bp',2400,.7);clk(b,.16,.6,800,.03);return fin(b,1.5,.9)})()];
  S.box=[(()=>{const b=buf(.9);clk(b,0,.9,1300,.02);clk(b,.09,.7,1700,.02);nz(b,.1,.5,.09,'bp',900,.7,.05);[784,1175,1568].forEach((f,i)=>tone(b,.2+i*.07,.3,.16,f));return fin(b,1.1,.7)})()];
  S.pick=[(()=>{const b=buf(.25);clk(b,0,.5,1500,.014);nz(b,.02,.6,.03,'bp',1800,.7,.01);tone(b,.05,.3,.05,980,1320,20);return fin(b,1,.5)})()];
  S.cash=[(()=>{const b=buf(.35);for(let i=0;i<4;i++)nz(b,i*.035,.7,.008,'bp',3200+i*300,1);tone(b,.12,.4,.07,1568);tone(b,.16,.4,.09,2093);return fin(b,1,.45)})()];
  S.plate=[(()=>{const b=buf(.6);nz(b,0,.6,.04,'bp',1500,.7,.03);tone(b,.16,1.1,.04,170,90);clk(b,.16,.9,950,.02);clk(b,.24,.5,2100,.015);return fin(b,1.3,.8)})()];
  S.knife=[(()=>{const b=buf(.3);const F=bq('bp',1500,.8);add(b,0,.25,t=>F(rnd())*Math.exp(-(((t-.07)/.035)**2)));return fin(b,1,.5)})()];
  S.pin=[(()=>{const b=buf(.25);clk(b,0,.8,3300,.02);clk(b,.08,.5,2100,.02);return fin(b,1,.55)})()];
  S.bounce=vary(3,v=>{const b=buf(.2);clk(b,0,.9,1250*v,.02);tone(b,0,.5,.03,260,170);return fin(b,1,.5)});
  S.boom=[(()=>{const b=buf(2.6);tone(b,0,2.2,.24,120,27,9);nz(b,0,2.4,.13,'lp',420);nz(b,0,1.5,.05,'bp',1500,.5);nz(b,.03,1,.55,'lp',240,.7,.03);for(let i=0;i<30;i++)nz(b,.2+Math.abs(rnd())*1.4,.12,.006,'bp',1500+Math.abs(rnd())*2600,1);return fin(b,1.9,1)})()];
  // кошка: пневматический выстрел, удар лап о бетон, мотор катушки, сброс троса
  S.hookf=vary(2,v=>{const b=buf(.9);tone(b,0,1.8,.05,210*v,58,34);nz(b,0,1.6,.035,'lp',900);nz(b,0,.9,.16,'bp',2300*v,.6,.002);clk(b,.012,.7,1450*v,.018);const F=bq('bp',1800,1.4);add(b,.05,.55,t=>F(rnd())*.55*Math.exp(-t/.22)*(.6+.4*Math.sin(t*6.283*(58-30*t))));return fin(b,1.4,.95)});
  S.hookh=vary(3,v=>{const b=buf(.9);clk(b,0,1.5,690*v,.05);clk(b,.022,.9,1240*v,.035);tone(b,0,1.2,.035,180*v,75);nz(b,0,1,.03,'lp',1500);clk(b,.085,.5,930*v,.03);for(let i=0;i<16;i++)nz(b,.05+Math.abs(rnd())*.4,.22,.008,'bp',900+Math.abs(rnd())*2200,1);return fin(b,1.3,.9)});
  S.hookr=[(()=>{const b=buf(4.2);let p=0,q=0;const F=bq('bp',2600,1.2),L=bq('lp',2600);add(b,0,4.2,t=>{const r=1-Math.exp(-t/.28),f=130+210*r;p+=f/SR;q+=(26+46*r)/SR;const s=(p%1)*2-1,k=(q%1);return L(s*.34+Math.sin(p*12.566)*.3+(k<.12?rnd()*1.1:0))*Math.min(1,t/.05)+F(rnd())*.30*r});return fin(b,1,.6)})()];
  S.hookd=[(()=>{const b=buf(.5);clk(b,0,1,1900,.02);const F=bq('bp',2600,.9);add(b,.02,.35,t=>F(rnd())*.8*Math.exp(-(((t-.10)/.06)**2)));clk(b,.17,.7,1100,.025);return fin(b,1.1,.6)})()];
  S.chute=[(()=>{const b=buf(1);nz(b,0,.7,.1,'bp',900,.5,.09);tone(b,.2,1.6,.09,95,42);nz(b,.2,1.7,.07,'lp',800);nz(b,.27,.5,.14,'bp',1900,.6,.04);return fin(b,1.4,.95)})()];
  S.hurt=vary(3,v=>{const b=buf(.22);tone(b,0,1.2,.04,130*v,60);nz(b,0,.8,.025,'lp',1100);return fin(b,1.4,.7)});
  S.heart=[(()=>{const b=buf(.5);tone(b,0,1,.05,62,42);tone(b,.17,.7,.05,56,40);return fin(b,1.1,.7)})()];
  S.wind=[(()=>{const b=buf(6);const F=bq('lp',520),L=bq('bp',900,.6);for(let i=0;i<b.length;i++){const u=i/b.length*2*Math.PI,n=rnd();b[i]=F(n)*(.6+.3*Math.sin(u*2))+L(n)*.18*(.5+.5*Math.sin(u*3+1))}const f=SR>>1;for(let i=0;i<f;i++){const k=i/f;b[i]=b[i]*k+b[b.length-f+i]*(1-k)}return b.slice(0,b.length-f)})()];
  return S;
}
