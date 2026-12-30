/* Геометрия дальних склонов на границе мини-карты. В игровом дворе высоты
   и размещение предметов остаются исходными. */
function ridge(x,z,r){
  if(r<107)return 0;
  const a=Math.atan2(z,x);
  const v=Math.sin(a*4.0+.5)*.48+Math.cos(a*9-.3)*.30+Math.cos(a*16.0+.7)*.16+
    Math.sin(a*37+.61)*.06;
  let h=0;
  for(let i=1,f=.029;i<5;i++,f*=2.14){
    const w=Math.abs(Math.sin(f*x+.92*i)*Math.cos(f*z+.3*i)+.47*Math.cos(f*(z+.45*x)));
    h+=(.58-w)*39/(i*i);
  }
  return sm((r-107)/237)*(23+22*v+h*.48)+sm((r-316)/220)*(38+22*Math.sin(a*6)+h*.43);
}
function treeLine(){
  const r=rng(84957);
  // Вместо дальних конусов — две пересекающиеся кроны с отдельными мутовками.
  const t=canvas(256,512,(c,w,h)=>{
    c.fillStyle='#433427';c.fillRect(126,45,5,h);
    c.lineCap='round';
    for(let j=0;j<48;j++){
      const y=440-j*9;
      for(let a of [-1,1]){
        const whorl=.84+.16*Math.sin(j*1.54+a*.62);
        const l=(y*.21+7)*(.58+.65*r())*whorl,dy=12+r()*28;
        for(let i=0;i<50;i++){
          const u=i/50, x=w*.5+a*l*u,Y=y+dy*u+3*r();
          const top=5+15*r(),q=100+Math.floor(r()*82)+i*.83;
          c.strokeStyle='rgb('+q+','+(q+4)+','+(q-10)+')';c.lineWidth=3+r()*3;
          c.beginPath();c.moveTo(x,Y+4);c.lineTo(x+a*top*.53,Y-top);c.stroke();
        }
      }
    }
  });
  t.anisotropy=2;
  const crossed=[0,Math.PI/2].map(a=>new T.PlaneGeometry(6.8,12).translate(0,5.3,0).rotateY(a));
  return [T.mergeGeometries(crossed),new T.MeshBasicMaterial({map:t,alphaTest:.34,alphaToCoverage:true,side:T.DoubleSide})];
}

const flight={time:0,props:[],duration:4.55};
function buildFlight(){
  // Исходный планер из models.js. Кабина, четыре мотора и вращение винтов.
  const p=G.plane;p.rotation.y=-Math.PI/2;
  const metal=(color,r=.59,m=.26)=>std({color,roughness:r,metalness:m});
  const olive=metal(0x354438),dark=metal(0x11191f,.30,.6),rim=metal(0x808275),ink=metal(0x141b22);
  const win=metal(0x121a1e,.23,.40);
  const fit=(parent,geo,mt,x,y,z)=>{
    const mesh=new T.Mesh(geo,mt);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  const ell=(x,y,z,a,b,c,mt)=>{
    const g=new T.SphereGeometry(1,b<.21?12:24,b<.21?7:14).scale(a,b,c);
    return fit(p,g,mt,x,y,z)
  };
  const cube=(x,y,z,a,b,c,mt)=>fit(p,new T.BoxGeometry(a,b,c),mt,x,y,z);
  // Обшивка по развёртке планера, в том числе на нижней стороне крыла.
  let seed=8312;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function skin(type){
    const map=canvas(type===2?512:2048,type===0?1024:512,(c,w,h)=>{
      const rect=(x,y,W,H,col)=>{c.fillStyle=col;c.fillRect(x,y,W,H)};
      rect(0,0,w,h,'#434e41');
      if(type===0){
        for(const y of [0,h*.775])rect(0,y,w,h*.225,'#60675e');
        rect(0,0,78,h,'#232b2b');
        for(let i=0;i<3;i++)rect(1370+i*44,0,44,h,i===1?'#293134':'#bfbfac');
        for(const y of [h*.25,h*.75]){
          for(let i=0;i<2;i++){
            const x=404+i*751;
            rect(x,y-48,83,158,'#232d27');rect(x+3,y-45,77,152,'#465144');
            rect(x+49,y+18,18,6,'#b8a886')
          }
          c.save();c.translate(1010,y);c.scale(y<h*.5?-1:1,y<h*.5?1:-1);
          c.fillStyle='#c7c6ae';c.font='bold 42px monospace';c.fillText('T–042',-62,16);c.restore()
        }
      }else if(type===1){
        rect(0,0,w,44,'#2b3433');
        for(let i=0;i<6;i++)rect(756+96*i,0,97,h,i%2?'#293033':'#c9c9b9');
        rect(0,h*.72,w,6,'#202722');rect(0,h*.735,w,3,'#73806d');
        for(let x=270;x<w;x+=330)rect(x,h*.72,5,h*.28,'#222c27');
        for(let x=225;x<1800;x+=330){
          rect(x,128,87,67,'#313b34');rect(x+3,131,81,61,'#4e5747');
          rect(x+19,143,40,6,'#a89e7a')
        }
      }else{
        rect(0,0,w,31,'#262f31');rect(0,33,w,8,'#c0b68c');
        rect(390,0,5,h,'#263128');
        c.font='bold 70px monospace';c.fillStyle='#dedbc1';c.fillText('042',155,233);
        rect(146,253,147,9,'#aaa791')
      }
      const dx=type===0?96:136,dy=type===0?84:118;
      for(let x=0;x<w;x+=dx)for(let y=0;y<h;y+=dy){
        rect(x,y,dx,dy,rnd()<.5?'rgba(22,28,25,.066)':'rgba(185,178,147,.045)');
        rect(x,y,2,dy,'#111b186b');rect(x+2,y,1,dy,'#c4b99c65');rect(x,y,dx,2,'#161c1a62');
        for(let k=4;k<dy;k+=10){rect(x+5,y+k,2,2,'#1a231db0');rect(x+6,y+k+2,2,1,'#c7c5ad96')}
      }
      for(let i=0;i<w*5;i++)rect(w*rnd(),h*rnd(),1+rnd()*6,.4+rnd()*1.6,rnd()<.5?'#332e2545':'#c8bfa827')
    });
    return std({map,roughness:.59,metalness:.24,side:T.DoubleSide})
  }
  const body=skin(0),wing=skin(1),fin=skin(2);
  function grid(n,m,at){
    const pos=[],uv=[],idx=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,u,v]=at(i,j);pos.push(x,y,z);uv.push(u,v);
      if(i<n&&j<m){const a=j*(n+1)+i;idx.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();return g
  }
  const stations=[[-12,-.35,.02,.02],[-11.84,-.35,.51,.50],[-11.48,-.26,.98,.81],[-10.84,-.16,1.31,1.09],
    [-9.69,-.06,1.55,1.5],[-8,0,1.72,1.73],[-5,0,1.77,1.77],[3,.02,1.67,1.67],[6.5,.10,1.55,1.51],
    [8.1,.19,1.4,1.37],[10.2,.66,1.05,1],[12.8,1.14,.59,.53],[14.7,1.32,.26,.29],[15.2,1.37,.01,.01]];
  p.geometry=grid(40,stations.length-1,(i,j)=>{
    const [z,y,w,h]=stations[j],a=Math.PI*(1-i/20);
    return [w*Math.sin(a),y+h*Math.cos(a),z,(z+12)/27.2,i/40]
  });p.material=body;
  const bar=(u,v,r,mt)=>{
    const a=V3(...u),b=V3(...v),d=b.clone().sub(a);
    const mesh=fit(p,new T.CylinderGeometry(r,r,d.length(),7),mt,...a.lerp(b,.5).toArray());
    mesh.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize())
  };
  const frame=metal(0x303a34,.46,.46),glass=metal(0x102734,.16,.42);
  glass.side=olive.side=T.DoubleSide;glass.envMapIntensity=1.25;
  const vane=(z,h,y)=>bar([0,y,z],[0,y+h,z+.19],.035,frame);
  vane(-4.5,.64,1.73);vane(2.0,.48,1.65);vane(7.1,.29,1.58);
  ell(0,1.7,-5.3,.23,.124,.44,rim);
  bar([0,2.37,-4.31],[0,4.3,13.95],.011,dark);
  for(const a of [-1,1]){
    // Лобовые панели разной ширины и наклона, с отдельной окантовкой.
    const low=[[0,.76,-11.36],[.72,.74,-11.12],[1.32,.66,-10.48],[1.55,.6,-9.64],[1.62,.56,-8.95]];
    const high=[[0,1.58,-10.04],[.61,1.53,-9.97],[1.05,1.32,-9.81],[1.26,1.2,-9.43],[1.35,1.12,-8.92]];
    const mirror=q=>[q[0]*a,q[1],q[2]];
    const panel=(line,other,mt)=>fit(p,grid(4,1,(i,j)=>[...mirror((j?other:line)[i]),i/4,j]),mt,0,0,0);
    panel(low,high,glass);
    panel(high,high.map(([x,y,z])=>[x*.81,y-.04,z+1.48]),olive);
    panel(low,low.map(([x,y,z])=>[x*.89,y-.5,z+.04]),olive);
    for(let i=0;i<5;i++){
      bar(mirror(low[i]),mirror(high[i]),.035,frame);
      if(i)for(const line of [high,low])bar(mirror(line[i-1]),mirror(line[i]),.041,olive)
    }
    for(let i=0;i<4;i++){
      const z=-5.53-i*.52,x=a*(1.766-.009*i);
      ell(x,.205,z,.047,.17,.17,frame);ell(x+a*.032,.205,z,.029,.132,.132,win)
    }
    // Сужение консолей, профиль с закруглённой передней кромкой.
    for(const tail of [false,true]){
      const airfoil=grid(4,16,(i,j)=>{
        const f=i/4,t=j*Math.PI/8,v=(1-Math.cos(t))*.5;
        const x=(tail?5.85:15.52)*f,y=(tail?1.41:1.27)+f*f*.16+
          Math.sin(t)*(1.33-v*.84)*(tail?.117:.221)*(1-f*.51);
        const z=tail?11.68+f*.86+v*(2.61-f*.91):-3.45+f*f*.96+v*(3.88-f*1.31);
        return [a*x,y,z,tail?f*.31:f,1-v]
      });
      fit(p,airfoil,wing,0,0,0)
    }
    const finGeo=grid(1,2,(i,j)=>{
      const f=j*.5;
      return [a*(.115-.064*f),1.34+f*3.59,10.68+2.65*f+i*(4.14-f*2.37),a>0?1-i:i,f]
    });
    fit(p,finGeo,fin,0,0,0);
    bar([a*.1,1.44,10.76],[a*.053,4.92,13.36],.067,frame);
    cube(a*.055,4.925,14.21,.117,.08,1.83,frame);
    cube(15.44*a,1.43,-1.23,.17,.21,2.51,frame);
    ell(15.49*a,1.46,-2.27,.105,.092,.202,metal(a>0?0x80cfbf:0xf1ce83));
    for(const xx of [5.2,10.41]){
      const x=xx*a;
      for(const [z,r,len,mt] of [[-3.61,.716,.087,dark],[-3.48,.762,.08,frame],[-2.66,.803,.07,frame],[-1.99,.848,.043,rim],[-.86,.811,.094,frame]]){
        fit(p,new T.CylinderGeometry(r,r,len,32,1,true),mt,x,.51,z).rotation.x=Math.PI*.5
      }
      for(const sign of [-1,1]){
        const q=x+sign*.71;
        bar([q,.44,-2.61],[q+sign*.14,.42,-1.63],.119,frame);
        bar([q+sign*.14,.42,-1.67],[q+sign*.151,.42,-1.56],.105,dark)
      }
      ell(x,.515,-4.608,.164,.164,.139,rim);
      ell(x,.51,-1.68,.818,.87,2.46,olive);
      const ring=fit(p,new T.CylinderGeometry(.69,.804,.67,32),rim,x,.51,-3.3);ring.rotation.x=-Math.PI/2;
      ell(x,.51,-3.72,.66,.66,.33,dark);
      ell(x,.51,-4.1,.33,.33,.6,olive);
      const root=new T.Group();p.add(root);root.position.set(x,.51,-4.01);
      const blades=canvas(256,256,c=>{
        c.translate(128,128);c.fillStyle='#111b2530';c.beginPath();c.arc(0,0,125,0,Math.PI*2);c.fill();
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);
          for(let j=0;j<22;j++){
            c.rotate(.032);c.fillStyle='rgba(9,17,25,'+(.016+.16*j/22)+')';
            c.fillRect(17,-4,104,8);
          }
          c.lineWidth=4;c.strokeStyle='#f3de46';c.beginPath();c.arc(0,0,120,-.54,-.03);c.stroke();c.rotate(-.704);
        }
      });
      fit(root,new T.PlaneGeometry(3.7,3.7),new T.MeshBasicMaterial({map:blades,transparent:true,side:T.DoubleSide,depthWrite:false}),0,0,0);
      flight.props.push(root);
    }
  }
  // Оставляем отдельными вращающиеся винты, объединяем неподвижные детали.
  const batches=new Map();
  for(const q of [...p.children]){
    if(!q.isMesh)continue;
    q.updateMatrix();
    const g=q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone();
    g.applyMatrix4(q.matrix);
    if(!batches.has(q.material))batches.set(q.material,[]);
    batches.get(q.material).push(g);p.remove(q);
  }
  for(const [mt,parts] of batches)fit(p,T.mergeGeometries(parts),mt,0,0,0)
}
function prepareFlight(){
  const p=G.plane;
  flight.time=0;p.visible=true;scopeOn=false;
  mdx=mdy=0;flight.manual=false;
  flight.angle=flight.aim=.44;
  flight.tilt=flight.elevation=Math.atan2(16-.73,34);
  p.rotation.set(0,-Math.PI/2,0,'YXZ');
  if(NET.on||MD!==MODES.br){p.visible=MD===MODES.br;return}
  flight.exit=P.p.clone();
  flight.exit.z=PORT?42:56;flight.exit.x=clamp(flight.exit.x,-14,14);
  // Высадка сохраняет исходную физику. Можно пропустить пролёт нажатием прыжка.
  P.mode='plane';G.left=G.tot;P.v.set(0,0,0);
  gasM.visible=false;G.hurt=G.bl=G.arm=G.white=0;
  stepFlight(0);
}
function stepFlight(dt){
  const p=G.plane,t=flight.time+=dt,k=Math.min(1,t/flight.duration);
  p.position.set(flight.exit.x-(1-k)*103,249+Math.sin(k*3.14)*1.5,flight.exit.z);
  p.rotation.set(.015-.028*k,-Math.PI/2,.105-.17*k,'YXZ');
  P.p.copy(p.position);
  // До первого движения сохраняем начальную панораму. Мышь управляет только камерой.
  const radius=34+6*k,height=15.27+2*k;
  if(mdx||mdy){
    flight.manual=true;
    const scale=.00365*SET.sens;
    flight.aim+=mdx*scale;
    flight.elevation=clamp(flight.elevation+mdy*scale,-1.12,1.41)
  }
  if(!flight.manual){
    flight.angle=flight.aim=.44+.28*k;
    flight.tilt=flight.elevation=Math.atan2(height,radius)
  }else{
    flight.angle=damp(flight.angle,flight.aim,29,dt);
    flight.tilt=damp(flight.tilt,flight.elevation,29,dt)
  }
  const length=Math.hypot(radius,height),radial=length*Math.cos(flight.tilt);
  cam.position.set(p.position.x+radial*Math.cos(flight.angle),
    p.position.y+.73+length*Math.sin(flight.tilt),p.position.z+radial*Math.sin(flight.angle));
  P.yaw=Math.PI/2-flight.angle;P.pitch=-flight.tilt;
  cam.rotation.set(P.pitch,P.yaw,0,'YXZ');
  cam.fov=43;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  R.toneMappingExposure=.83;
  for(const r of flight.props)r.rotation.z+=dt*25.2;
  if(planeN)planeN.gain.setTargetAtTime(.92,AC.currentTime,.24);
  mdx=mdy=0;
  if(E.Space||k>=1){
    // Первые секунды пролёта находятся за границей арены.
    const x=clamp(p.position.x,-30,30);
    p.position.set(x+4,249,flight.exit.z+5);p.rotation.z=0;
    P.p.set(x,240,flight.exit.z);P.v.set(0,-34,-14);P.mode='fall';
    P.yaw=Math.atan2(x,flight.exit.z);P.pitch=-1.19;
    G.lx=P.yaw;G.ly=P.pitch;G.lt=0;G.rb=.53;
    say('jump',2,1,.9);play('foley',{v:.8,r:.78});updView(.016);
  }
  updateSkydive(dt);
  for(const c in E)E[c]=0;
}
function updateSkydive(dt){
  const on=P.mode==='plane',fall=P.mode==='fall';
  if(!on&&P.p.y>60){
    for(const r of flight.props)r.rotation.z+=dt*25;
    G.plane.position.x+=46*dt;
  }
  if(on||fall){
    scene.fog.density=PORT?.00194:.00151;
    scene.fog.color.setRGB(.215,.449,.64)
  }
}
