/* Детали первой площадки. Все изменения локальны для уже загруженной сцены.
   Единственная точка входа — после сборки дома, до первого кадра. */
function buildSetDressing(ctx={scene,W,WORLD,addCol,port:PORT}) {
  const {scene,W,WORLD,addCol}=ctx;
  if (ctx.port) return;
  let seed = 912761;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const geo = {};
  scene.traverse(o => {
    if (o.isMesh && o.material && o.material === W[o.material.name]) geo[o.material.name] = o;
  });

  // world.py передаёт по четыре вершины на грань с отдельными UV для запечённого света.
  // У металла изгибаем исходный лист по профилю, включая низ и свес. Нормали остаются
  // от плоскости, поскольку фактура и наклон волн уже записаны на карте нормалей.
  function rollSheet(obj, roof) {
    if (!obj) return;
    const g = obj.geometry;
    const {position:p, normal:n, uv, uv1} = g.attributes;
    if (!uv1 || p.count % 4 || g.index?.count !== p.count * 1.5) return;
    const pos = [], norm = [], tex = [], lm = [], idx = [];
    for (let i = 0; i < p.count; i += 4) {
      const ny = n.getY(i), slope = Math.abs(ny) > .7;
      const near = Math.abs(p.getX(i)) < 36 && Math.abs(p.getZ(i)) < 20;
      const lip = !slope && p.getY(i)>2.3 && Math.abs(p.getY(i)-p.getY(i+3))<.055;
      const pitch = roof ? 2.4/14 : 1.8/12;
      const side = Math.abs(n.getX(i))>.8 || (slope && Math.abs(n.getX(i))>.2 && p.getY(i)>1);
      // Один профиль на обеих сторонах листа. Фаза одинакова и в местах нахлёста.
      const across = k => side ? p.getZ(k) : p.getX(k);
      const delta = across(i+1) - across(i);
      const alongU = Math.abs(delta) > .001 && Math.abs(across(i+2)-across(i+3)-delta)<.002;
      const bend = near && (slope || lip) && alongU;
      const steps = bend ? Math.max(4, Math.ceil(Math.abs(delta/pitch)*4)) : 1;
      const base = pos.length/3;
      for(let s=0; s<=steps; s++){
        const f=s/steps;
        for(let row=0; row<2; row++) {
          const a=i+row*3, b=i+1+row;
          const x=lerp(p.getX(a),p.getX(b),f), y=lerp(p.getY(a),p.getY(b),f);
          const z=lerp(p.getZ(a),p.getZ(b),f);
          let u=lerp(uv.getX(a),uv.getX(b),f), dy=0;
          if (bend) {
            if (y>1) u=(side?z:x)/(roof?2.4:1.8);
            dy=Math.sin(u*(roof?14:12)*Math.PI*2)*(roof?.012:.016);
          }
          pos.push(x,y+dy,z);
          norm.push(n.getX(a),n.getY(a),n.getZ(a));
          tex.push(u,lerp(uv.getY(a),uv.getY(b),f));
          lm.push(lerp(uv1.getX(a),uv1.getX(b),f),lerp(uv1.getY(a),uv1.getY(b),f));
        }
        const k=base+s*2;
        if(s) idx.push(k-2,k,k+1,k-2,k+1,k-1);
      }
    }
    const out=new T.BufferGeometry();
    for (const [key,v,stride] of [['position',pos,3],['normal',norm,3],['uv',tex,2],['uv1',lm,2]])
      out.setAttribute(key,new T.Float32BufferAttribute(v,stride));
    out.setIndex(idx);
    obj.geometry=out;
    g.dispose();
  }
  rollSheet(geo.roof,true);
  rollSheet(geo.corr,false);

  // Сборка мелких элементов в два буфера, без отдельных объектов на каждую доску или болт.
  const solid={P:[],N:[],C:[],U:[],I:[]}, print={P:[],N:[],C:[],U:[],I:[]};
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry();
  const v=V3(), m=new T.Matrix4(), q=new T.Quaternion(), color=new T.Color();
  const size=V3(), normMat=new T.Matrix3(), rot=new T.Euler();
  const grain=[0,0,512,512], board=[0,512,512,512], sign=[512,0,512,352];
  const id=[512,352,256,128], arrows=[768,352,128,128], xMark=[896,352,128,128];
  const roomNo=[512,480,160,192], warehouse=[672,480,352,192], blocks=[512,672,512,352];
  function stamp(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,rect=grain,buf=solid) {
    q.setFromEuler(rot.set(rx,ry,rz,'YXZ'));
    m.compose(v.set(x,y,z),q,size.set(w,h,d));
    normMat.getNormalMatrix(m);
    color.setHex(c);
    const {P,N,C,U,I}=buf, start=P.length/3;
    const {position,normal,uv}=g.attributes;
    const [a,b,r,s]=rect;
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(m); P.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(normMat); N.push(v.x,v.y,v.z);
      C.push(color.r,color.g,color.b);
      U.push((a+4+uv.getX(i)*(r-8))/1024,1-(b+4+(1-uv.getY(i))*(s-8))/1024);
    }
    for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+start);
  }
  const box=(...args)=>stamp(cube,...args);
  const label=(x,y,z,w,h,yaw,tile,ink=0xffffff,tilt=0)=>stamp(plane,x,y,z,w,h,1,ink,0,yaw,tilt,tile,print);
  const signs = [-1,1], halfPi=Math.PI*.5;
  const ash=0x4e4d43, iron=0x454237, steel=0x646861, moss=0x53705b;
  const cache=new Map();
  function bell(x,y,z,bottom,top,h,c,segments=10,open=false) {
    const key=[bottom,top,h,segments,open].join('/');
    if(!cache.has(key)) cache.set(key,new T.CylinderGeometry(top,bottom,h,segments,1,open));
    stamp(cache.get(key),x,y,z,1,1,1,c);
  }
  function tint(g,fn) {
    if (!g) return;
    const {position:p,uv,normal:n}=g.geometry.attributes;
    if(p.count%4) return;
    const col=new T.BufferAttribute(new Float32Array(3*p.count).fill(1),3);
    for(let i=0;i<p.count;i+=4) fn(p,i,col,n,uv);
    g.geometry.setAttribute('color',col);
    g.material.vertexColors=true;
    g.material.needsUpdate=true;
  }

  // Разный тон на каждой доске, порезы с разным направлением волокон, краска на торцах.
  tint(geo.logend,(p,i,c,n,u)=>{
    const gain=.38+.57*rnd(), swap=rnd()<.5, sx=rnd()<.5, sy=rnd()<.5;
    for(let j=i;j<i+4;j++){
      let s=u.getX(j), t=u.getY(j);
      if(swap)[s,t]=[t,s];
      u.setXY(j,sx?1-s:s,sy?1-t:t);
      const k=gain*(j<i+2?.66:1);
      c.setXYZ(j,k,k*.92,k*.88);
    }
    if(rnd()<.25) {
      const dir=n.getZ(i);
      label((p.getX(i)+p.getX(i+1))/2,(p.getY(i)+p.getY(i+2))/2,p.getZ(i)+dir*.0025,
        .085,.072,dir<0?Math.PI:0,xMark,0xd9a684,rnd()-.5);
    }
  });
  tint(geo.wood,(p,i,c,n,u)=>{
    const endToEnd=Math.abs(p.getZ(i)-p.getZ(i+2))>1.05;
    const k=.53+.42*rnd();
    for(let j=i;j<i+4;j++){
      if(endToEnd && Math.abs(n.getX(i))>.9) u.setXY(j,p.getY(j)*.92,p.getZ(j)*.7+k);
      c.setXYZ(j,k,k*1.02,k*1.09);
    }
  });
  // У крупных транспортных ящиков оставляем штатные габариты и точки укрытия.
  for(const green of [true,false]) {
    const obj=green?geo.green:geo.crate;
    tint(obj,(p,i,c,n)=>{
      const gain=green?.78+.42*rnd():.64+.38*rnd();
      for(let j=i;j<i+4;j++)c.setXYZ(j,gain,gain*1.02,gain*1.10);

      const nx=n.getX(i), nz=n.getZ(i);
      const w=Math.hypot(p.getX(i)-p.getX(i+1),p.getZ(i)-p.getZ(i+1));
      const h=p.getY(i+2)-p.getY(i);
      if(w<.72 || h<.38 || h>2.5 || Math.abs(n.getY(i))>.01) return;
      const x=(p.getX(i)+p.getX(i+2))*.5, y=p.getY(i), z=(p.getZ(i)+p.getZ(i+2))*.5;
      const yaw=Math.atan2(nx,nz);
      // В ангаре краска лежит внутри рамы, по центру досок на длинных стенках.
      if(x>27 && x<42 && z>32 && z<44 && Math.abs(nz)>.9){
        const span=green?.75:.62, paint=green?0x99916b:0x9a764c;
        label(x,y+h*.49,z+nz*.003,span,span*.43,yaw,id,paint);
        label(x+w*.34*nz,y+h*.68,z+nz*.003,.128,.128,yaw,arrows,paint);
        return;
      }
      if(Math.abs(x)>35 || Math.abs(z)>17) return;
      const face=(a,b,d,ww,hh,dd,t,swatch=grain)=>
        box(x+a*nz+d*nx,y+b,z-a*nx+d*nz,ww,hh,dd,t,0,yaw,0,swatch);
      if(green) {
        // Полозья, скобы и потёртые латунные замки.
        if(h>1.35) {
          for(const k of signs)face(k*w*.38,h*.5,.02,.126,h-.105,.06,0x6a764f,board);
          face(0,h-.135,.018,w-.12,.07,.055,0x526243,board);
        }
        if(Math.abs(nx)>.5 && h>.51) {
          face(0,h*.68,.015,.30,.091,.033,0x25281e);
          face(0,h*.67,.05,.206,.03,.055,0x787668);
        }
        if(Math.abs(nz)>.5 && h>.45)for(const k of signs){
          const a=k*(w+.04)*.22;
          face(a,h*.7,.041,.048,.06,.025,0x827660);
          face(a,h*.7,.059,.026,.018,.011,0x2d302b);
        }
      } else if(w>1.04) {
        face(0,h*.5,.016,.07,h-.126,.034,0xb78258,board);
      }
      if(h>.44 && w>.89 && rnd()<.68){
        const ink=green?0xa19870:0x50301e;
        const printed=rnd()<.68, a=green?0:-w*.24;
        const span=printed?Math.min(w*(green?.51:.33),h*.87,.55):.113;
        label(x+a*nz+nx*.004,y+h*.36,z-a*nx+nz*.004,span,printed?span*.44:.11,yaw,printed?id:arrows,ink);
      }
    });
  }

  // Ободы, завальцованные крышки и резьбовые пробки неподвижных бочек.
  const drums=[[7.6,-3.6],[7.75,-4.3],[-7.7,3.9],[16.8,9.8],[17.5,10.1],
    [-22.9,-1.2],[-22.8,-1.9],[22.7,.2],[33.1,-3]];
  for(const [x,z] of drums){
    for(const y of [.029,.32,.61,.908])bell(x,y,z,.302,.302,.029,0x424a3b,16,true);
    bell(x,.923,z,.297,.297,.013,0x5a6249,16);
    bell(x,.931,z,.273,.273,.006,0x46503a,16);
    for(const s of signs){
      const r=s>0?.037:.022;
      bell(x+s*.174,.937,z-s*.067,r+.008,r+.008,.013,0x242c24,8);
      bell(x+s*.174,.946,z-s*.067,r,r,.012,0x746b56,8);
    }
  }
  // Штатные перекладины опускаем ниже уровня глаз, верхняя кромка крепит тент.
  tint(geo.gmetal,(p,i,c)=>{
    for(let j=i;j<i+4;j++){
      const x=Math.abs(p.getX(j)), z=Math.abs(p.getZ(j)), y=p.getY(j);
      if((y<.001 || Math.abs(y-.92)<.003) &&
          drums.some(([cx,cz])=>Math.hypot(p.getX(j)-cx,p.getZ(j)-cz)<.295))
        c.setXYZ(j,.72,.47,.49);
      if(!((Math.abs(x-FX)<.065&&z<FZ+.07)||(Math.abs(z-FZ)<.065&&x<FX+.07)))continue;
      if(Math.abs(y-1.75)<.04)p.setY(j,y-.84);
      c.setXYZ(j,1.68,1.44,1.63);
    }
  });
  for(const [ax,f,a,b,lo] of WORLD.link) {
    const along=ax==='x', side=Math.sign(f), span=b-a, mid=(b+a)/2;
    const local=(u,y,o,du,dy,depth,tone)=>
      along?box(u,y,f-o*side,du,dy,depth,tone):box(f-o*side,y,u,depth,dy,du,tone);
    if(lo<1){
      local(mid,2.14,.016,span,.054,.054,moss);
      for(const u of [a,b]) {
        local(u,.20,0,.145,.084,.145,0x46564b);
        local(u,2.14,0,.121,.09,.121,0x43584a);
      }
    }
  }
  // Небольшие таблички стоят со стороны двора рядом с проходами.
  function notice(ax,f,u,tilt){
    const along=ax==='x', s=Math.sign(f), yaw=along?(s>0?Math.PI:0):-s*halfPi;
    const x=along?u:f-s*.114, z=along?f-s*.114:u;
    for(const k of signs)box(x+(along?.244*k:s*.039),.716,z+(along?s*.039:.244*k),.036,1.42,.036,0x463d34);
    box(x,1.29,z,.875,.582,.028,0x644435,0,yaw,tilt);
    label(x-(along?0:s*.016),1.29,z-(along?s*.016:0),.868,.574,yaw,sign,0xe6e3da,tilt);
  }
  for(const [ax,f,u] of [['x',17,6.18],['x',17,-7.16],['x',17,20.6],['x',-17,-9.6],
    ['x',-17,5.9],['z',34,-1.3],['z',34,8.4],['z',-34,5.6],['z',-34,-11.2]])
    notice(ax,f,u,(rnd()-.5)*.082);

  // Фасады. Привязываем плафоны и козырьки к существующим светящимся элементам.
  const lamps=geo.lamp?.geometry.attributes;
  if(lamps) {
    const p=lamps.position;
    for(let i=0; i+3<p.count; i+=4) {
      if(lamps.normal.getY(i)>-.9 || Math.abs(p.getY(i)-2.375)>.002)continue;
      const x=(p.getX(i)+p.getX(i+2))/2, z=(p.getZ(i)+p.getZ(i+2))/2;
      if(Math.abs(x)>34 || Math.abs(z)>18)continue;
      bell(x,2.405,z,.195,.179,.074,0x6c4538,12,true);
      bell(x,2.478,z,.179,.105,.075,0x945e49,12,true);
      bell(x,2.516,z,.105,.047,.018,0x724d3c,10);
      bell(x,2.375,z,.201,.202,.017,0x4a322b,12,true);
    }
  }
  // Исключаем пересечения с настоящими стеклопакетами: меняем только цвет глухих решёток.
  tint(geo.dark,(p,i,c)=>{
    const h=Math.abs(p.getY(i)-p.getY(i+2));
    const u=Math.hypot(p.getX(i)-p.getX(i+2),p.getZ(i)-p.getZ(i+2));
    if(Math.abs(h-1.17)<.005 && u<.03) {
      for(let j=i;j<i+4;j++)c.setXYZ(j,5.3,5.6,5.9);
    }
  });
  for (const [x0,z0,x1,z1] of WORLD.houses) {
    const main=x0===-7, d=(z1-z0)/2, zc=(z0+z1)/2, len=x1-x0;
    const ridge=main?4.95:4.47, rise=main?.34:1.64/d;
    const ext=d+(main?.75:.60), eave=ridge-rise*ext;
    const local=Math.abs(zc)<15 && Math.abs(x0)<36;
    for(const s of signs){
      const ze=zc+s*(ext-.05), x=s<0?x0-.47:x1+.47;
      // Торцевые доски идут точно по скату. Контрастная полоса под свесом закрывает торцы стропил.
      box((x0+x1)*.5,eave-.065,ze,len+.997,.152,.1,0x655849,0,0,0,board);
      box((x0+x1)*.5,eave-.135,ze,len+1.007,.035,.111,0x453e36);
      for(const t of signs){
        box(x,ridge-.081-rise*ext*.5,zc+t*ext*.5,.116,.164,ext*Math.hypot(1,rise),
          ash,t*Math.atan(rise),0,0,board);
      }
      if(!local)continue;
      for(let a=x0+1.25;a<x1+.25;a+=2.8)
        box(a,eave-.065,ze,.031,.163,.119,0x5d5650);
      // Западный и восточный фронтоны, вентиляционные жалюзи и отлив.
      const xx=(s<0?x0:x1)-s*.1, y=ridge-.95;
      box(xx+.025*s,y,zc,.075,.465,1.02,0x302f2b);
      for(let i=0;i<5;i++)box(xx+.08*s,y-.17+.084*i,zc,.075,.042,.926,0x918069,0,0,s*.26);
      box(xx+.087*s,y-.25,zc,.115,.04,1.10,iron);
      // Патрубок от карниза до существующей вертикальной трубы.
      const dz=zc+s*(d+(main?.21:.20)), top=main?2.95:2.53;
      box(x1-.42,top-.11,(dz+ze)*.5,.082,.087,Math.abs(dz-ze)+.06,0x665748,-s*.19);
      for(const yy of [.36,top-.24])bell(x1-.42,yy,dz,.058,.058,.047,0x704739,8,true);
    }
    if(local) {
      const h=main?3:2.73;
      // Снизу видны деревянные поперечины и проходящая по стене разводка.
      for(let j=x0+1.3;j<x1-.3;j+=2.34)
        box(j,h-.065,zc,.115,.14,z1-z0-.236,0x292724,0,0,0,board);
      for(const s of signs){
        const z=zc+s*(d-(main?.14:.13));
        box((x0+x1)*.5,h-.24,z,len-.23,.023,.029,0x343635);
        for(let a=x0+.6;a<x1-.4;a+=2.4)box(a,h-.24,z,.044,.067,.042,0x3e4142);
        box((x0+x1)*.5,h-.06,z,len-.23,.12,.083,0x262926);
      }
    }
  }
  // У трубы остаётся её старый коллайдер.
  box(3.95,5.563,-1.85,.755,.062,.755,0x686158);
  box(3.95,5.701,-1.85,.913,.044,.912,0x8e8681);
  box(3.95,5.728,-1.85,.44,.02,.44,0x292322);
  for(const s of signs) {
    box(3.95,5.365,-1.85+s*.353,.36,.182,.012,0x3d362e);
    box(3.95,5.45,-1.85+s*.371,.404,.046,.069,iron);
  }
  // Нумерация, щиток у входа и подвод питания. Дверное полотно остаётся свободным.
  label(-1.145,2.095,5.126,.296,.384,0,roomNo,0xad4f36);
  label(2.15,2.075,-5.126,.296,.384,Math.PI,roomNo,0xad4f36);
  box(-3.112,1.38,5.188,.282,.352,.135,0x5a605b);
  box(-3.112,1.38,5.265,.240,.312,.024,0x7c8072);
  box(-3.112,2.165,5.15,.029,1.245,.029,0x605651);
  for(let j=0;j<3;j++)box(-3.112,1.407+j*.036,5.283,.125,.012,.014,iron);
  for(const a of [-1.011,2.24]){
    box(a,1.072,4.857,.093,.15,.042,0x5f5a4b);
    box(a,1.072,4.831,.044,.071,.021,0x393630);
  }
  box(1.394,1.78,3.142,.075,.49,.335,0x2e3634);
  box(1.345,1.78,3.142,.025,.409,.285,0x53584d);
  box(1.392,2.443,3.142,.027,.859,.027,0x373736);
  box(-4.331,1.057,4.765,1.285,1.018,.043,0x714f37,-.14,0,0,board);
  box(-4.331,1.015,4.69,.83,.81,.043,0x865e43,-.19,0,0,board);
  // Скамья у двух высоких окон в северной части того же здания.
  box(-2.47,.35,-4.685,4.94,.66,.372,0x362a21);
  box(-2.47,.696,-4.63,4.99,.056,.49,0x17130f);
  box(-2.47,.649,-4.49,4.95,.042,.024,0x151311);
  addCol({a:V3(-4.95,.02,-4.876),b:V3(.03,.724,-4.385),m:'concrete',off:false});
  // Нижний край досок опирается на бетонную лавку.
  box(-4.331,.506,4.67,1.28,.10,.24,0x433932,0,0,0,board);
  for(const z of [-3.782,3.57]) {
    box(-3.81,2.864,z,1.22,.086,.19,0x2a2b2a);
    box(-3.81,2.815,z,1.145,.02,.105,0x626869);
  }

  // Цоколи из блоков и металлические планки на стыках профнастила.
  for (const [x0,x1,z0,z1] of [[-13.9,-10,-4.6,4.4],[10.4,14.6,-7.6,-1.2]]) {
    const x=(x0+x1)*.5, z=(z0+z1)*.5, w=x1-x0, d=z1-z0;
    const rise=.62/(w*.5);
    for(const s of signs){
      const xx=x+s*w*.5, zz=z+s*d*.5;
      box(xx+s*.37,2.205,z,.081,.13,d+.61,ash);
      for(const b of signs) {
        const end=w*.5+.39;
        box(x+b*.5*end,2.907-end*rise*.5,zz+s*.261,end*Math.hypot(1,rise),
            .132,.094,0x5a5145,0,0,-b*Math.atan(rise));
        const col=b*s<0?0x66584c:0x806f60;
        box(x+b*(w*.5-.014),1.37,zz,.104,1.865,.082,col,0,0,0,board);
      }
      box(x,2.337,zz+s*.021,w+.07,.052,.051,0x6d6860);
      box(x,.472,zz+s*.048,w+.132,.055,.08,0x584f46);
      box(xx+s*.043,.474,z,.083,.055,d+.077,0x4d453f);
      const courses=(len,X,Z,yaw)=>{
        const count=Math.ceil(len/2.2);
        for(let k=0;k<count;k++){
          const off=len*((k+.5)/count-.5);
          label(X+Math.cos(yaw)*off,.217,Z-Math.sin(yaw)*off,len/count,.441,yaw,blocks,0xd3cbc1);
        }
      };
      courses(w+.14,x,zz+s*.074,s>0?0:Math.PI);
      courses(d+.14,xx+s*.074,z,s*halfPi);
    }
    box(x,3.005,z,.15,.061,d+.73,0x827e73);
  }
  box(13.5,2.656,-10.185,10.665,.145,.092,ash);
  box(13.5,2.325,-15.305,10.665,.145,.092,ash);
  // Ангар у дороги. Фермы, диагональные раскосы и подвесы над открытыми пролётами.
  for(let j=0;j<4;j++){
    const z=32.24+3.77*j, h=4.806-.0376*(z-32);
    box(34.5,h,z,14.85,.112,.09,0x4f4a44);
    box(34.5,h-.57,z,14.85,.073,.081,0x343c3e);
    for(let i=0;i<12;i++)
      box(27.08+14.84*(i+.5)/12,h-.285,z,1.35,.048,.044,0x4f5957,0,0,(i%2?1:-1)*.433);
  }
  for(const x of [31.5,37.5])for(const a of signs)box(x+a*.43,4.305,38,.022,.48,.024,iron);
  box(34.5,4.19,31.94,1.61,.677,.046,0x54483f);
  label(34.5,4.19,31.913,1.584,.645,Math.PI,warehouse);

  // Один атлас из существующих текстур. Трафареты и облупившаяся краска генерируются
  // с фиксированным начальным числом и не расходуют случайные числа игровой логики.
  const atlas = canvas(1024,1024,ctx=>{
    const tile=(rect,fn)=>{
      const [x,y,w,h]=rect;
      ctx.save();
      ctx.translate(x,y);
      ctx.beginPath();
      ctx.rect(0,0,w,h);
      ctx.clip();
      fn(w,h);
      ctx.restore();
    };
    const fill=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const words=(s,font,color,x,y,w)=>{
      ctx.font=font;
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillStyle=color;
      ctx.fillText(s,x,y,w);
    };
    const pitting=(w,h,n,t='#fff3')=>{
      for(let i=0;i<n;i++)fill(t,rnd()*w,rnd()*h,1+rnd()*5,1+rnd()*3);
    };
    tile(grain,(w,h)=>{
      ctx.drawImage(TX.concrete.image,0,0,w,h);
      fill('rgba(255,255,255,.71)',0,0,w,h);
      pitting(w,h,2800,'#6c4d352e');
    });
    tile(board,(w,h)=>{
      ctx.drawImage(TX.old.image,0,0,w,h);
      fill('rgba(255,251,243,.42)',0,0,w,h);
    });
    for(const plaque of [sign,warehouse])tile(plaque,(w,h)=>{
      ctx.drawImage(TX.concrete.image,0,0,w,h);
      fill('rgba(231,222,193,.67)',0,0,w,h);
      const ink='#6d231e';
      ctx.strokeStyle='#693326';
      ctx.lineWidth=4;
      ctx.strokeRect(10,10,w-20,h-20);
      if(plaque===sign){
        words('MILITARY AREA','900 62px Arial',ink,w/2,56,w-58);
        words('NO TRESPASSING','bold 38px Arial','#4f3930',w/2,110,w-62);
        fill('#74392e',26,140,w-52,3);
        words('군 사 구 역','bold 70px "Apple SD Gothic Neo", sans-serif',ink,w/2,199,w-76);
        words('출 입 금 지','bold 67px "Apple SD Gothic Neo", sans-serif',ink,w/2,286,w-76);
      } else {
        words(freightMark,'900 78px Arial',ink,w/2,76,w-52);
        words('DEPOT   02','bold 39px Arial','#533429',w/2,143,w-92);
      }
      for(let i=0;i<140;i++){
        const x=rnd()*w;
        fill('#5a321a21',x,0,1+rnd()*6,rnd()*h*.83);
        fill('#73462880',x,h-2-rnd()*9,2+rnd()*9,13);
      }
      for(let i=0;i<120;i++){
        const x=rnd()*w, y=rnd()*h;
        for(let j=0;j<37;j++)fill('#d2c2a152',x+(rnd()-.5)*22,y+(rnd()-.5)*33,rnd()*7,rnd()*6);
      }
      for(const x of [22,w-22])for(const y of [22,h-22]){
        ctx.beginPath();
        ctx.arc(x,y,6,0,Math.PI*2);
        ctx.fillStyle='#35261d';
        ctx.fill();
        fill('#94846e',x-3,y-4,5,3);
      }
      pitting(w,h,2800,'#f3e9d34a');
      pitting(w,h,3400,'#652d1e3d');
    });
    tile(id,(w,h)=>{
      words(freightMark,'900 48px Arial','#fff',w*.5,38,w-24);
      fill('#fff',13,70,w-26,2);
      words('240 × 60','bold 27px monospace','#fff',w*.5,96,w-44);
      ctx.globalCompositeOperation='destination-out';
      fill('#fff',12,44,w-24,1.5);
    });
    tile(arrows,()=>{
      for(const x of [37,91]){
        fill('#fff',x-7,43,14,52);
        ctx.beginPath();
        ctx.moveTo(x,13);ctx.lineTo(x-23,48);ctx.lineTo(x+23,48);
        ctx.fill();
      }
      fill('#fff',12,100,103,11);
    });
    tile(roomNo,(w,h)=>words('2','900 190px Arial','#fff',w*.5,h*.53,w-16));
    tile(xMark,()=>{
      ctx.strokeStyle='#852f20';ctx.lineWidth=12;
      ctx.beginPath();ctx.moveTo(17,19);ctx.lineTo(108,104);
      ctx.moveTo(106,13);ctx.lineTo(24,101);ctx.stroke();
    });
    for(const t of [id,arrows,roomNo,xMark])tile(t,(w,h)=>{
      ctx.globalCompositeOperation='destination-out';pitting(w,h,510,'#fff9');
    });
    tile(blocks,(w,h)=>{
      ctx.drawImage(TX.concrete.image,0,0,w,h);
      fill('#cabda236',0,0,w,h);
      for(let i=0;i<2;i++){
        const y=i*h/2;
        fill('#4a3f31ad',0,y,w,8);
        fill('#fcf1dd51',0,y+8,w,4);
        for(let x=-i*w/8;x<w;x+=w/4) {
          fill('#34291f9a',x,y,2,h/2);
          fill('#f4ede05c',x+2,y,1,h/2);
          fill(rnd()>.6?'#4a352817':'#cebfa81b',x,y,w/4,h/2);
        }
      }
      pitting(w,h,3000,'#3225192a');
      const shadow=ctx.createLinearGradient(0,0,0,h);
      shadow.addColorStop(0,'#150e0999');
      shadow.addColorStop(.25,'#51331f00');
      shadow.addColorStop(.75,'#391b0500');
      shadow.addColorStop(1,'#391b057f');
      fill(shadow,0,0,w,h);
    });
  });
  for(const b of [solid,print]){
    const g=new T.BufferGeometry();
    for(const [k,values,n] of [['position',b.P,3],['normal',b.N,3],['uv',b.U,2],['color',b.C,3]])
      g.setAttribute(k,new T.Float32BufferAttribute(values,n));
    g.setIndex(b.I);
    const mat=std({map:atlas,vertexColors:true,roughness:b===solid?.76:.88,metalness:b===solid?.08:0,
      envMapIntensity:.8,alphaTest:b===solid?0:.35});
    const mesh=new T.Mesh(g,mat);
    mesh.name=b===solid?'Yard fixtures':'Yard markings';
    mesh.matrixAutoUpdate=false;
    mesh.receiveShadow=true;
    mesh.castShadow=b===solid;
    scene.add(mesh);
  }
}
