/* ===== ИНТЕРФЕЙС: координаты сняты с кадра записи 2095×1180 ===== */
const HREF=1180,ME=()=>SET.name||'PLAYER';
const IC={
 skull:'<svg viewBox="0 0 40 40"><path d="M20 1 37 10.500V29.500L20 39 3 29.500V10.500Z" fill="none" stroke="#fff" stroke-width="2"/><path d="M20 7c-7 0-11 4.500-11 10 0 3.500 1.500 5.500 4 7v4h3v-2h2v2h4v-2h2v2h3v-4c2.500-1.500 4-3.500 4-7 0-5.500-4-10-11-10Zm-4.500 14a2.600 2.600 0 1 1 0-5.200 2.600 2.600 0 0 1 0 5.200Zm9 0a2.600 2.600 0 1 1 0-5.200 2.600 2.600 0 0 1 0 5.200ZM18.800 24l1.200-2.600 1.200 2.600Z" fill="#fff"/><path d="M10 30l20-4M30 30 10 26" stroke="#fff" stroke-width="1.600"/></svg>',
 squad:'<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="6" r="3.600"/><path d="M6 20v-5c0-3 2.500-4.500 6-4.500s6 1.500 6 4.500v5Z"/><circle cx="4" cy="9" r="2"/><circle cx="20" cy="9" r="2"/><path d="M1 17v-3c0-1.600 1.300-2.500 3-2.500v5.500ZM23 17v-3c0-1.600-1.300-2.500-3-2.500v5.500Z"/></svg>',
 man:'<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="5.500" r="3.800"/><path d="M6.500 21v-6c0-3 2-4.800 5.500-4.800s5.500 1.800 5.500 4.800v6Z"/></svg>',
 up:'<svg viewBox="0 0 24 24" fill="#36a6ff"><path d="M12 1 20 9.500 17 12.500 14.300 9.800V23H9.700V9.800L7 12.500 4 9.500Z"/></svg>',
 plane:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 1c1 0 1.500 1.500 1.500 3.500V9L23 14v2l-9.500-2.500V19l3 2.200V23L12 21.800 7.500 23v-1.800l3-2.200v-5.500L1 16v-2l9.500-5V4.500C10.500 2.500 11 1 12 1Z"/></svg>',
 down:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.500" fill="#0b0d0a99" stroke="#fff" stroke-width="3"/><path d="M18.500 10h11v8.500H38v11h-8.500V38h-11v-8.500H10v-11h8.500Z" fill="#fff"/><path d="M11 24.500h8l2-6 3.500 13 3-10 1.500 3h8" fill="none" stroke="#11140f" stroke-width="2.200"/></svg>',
 kill:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.500" fill="#0b0d0a99" stroke="#fff" stroke-width="3"/><path d="M24 9c-7.500 0-12 4.700-12 10.700 0 3.800 1.700 6 4.300 7.500V32h3.200v-2.200h2.400V32h4.200v-2.200h2.400V32h3.200v-4.800c2.600-1.500 4.300-3.700 4.300-7.500C36 13.700 31.500 9 24 9Zm-4.800 15a2.800 2.800 0 1 1 0-5.600 2.800 2.800 0 0 1 0 5.600Zm9.600 0a2.800 2.800 0 1 1 0-5.600 2.800 2.800 0 0 1 0 5.600Z" fill="#fff"/><path d="M12 39l24-5M36 39l-24-5" stroke="#fff" stroke-width="2.200"/></svg>',
 gear:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" stroke="#d3e5e2" stroke-width="2" fill="#111c2294"/><circle id="pRing" cx="32" cy="32" r="22" transform="rotate(-83 32 32)" fill="none" stroke="#afe1dc" stroke-width="8" stroke-dasharray="22.8 4.845"/><circle cx="32" cy="32" r="14.4" fill="#96d9d380" stroke="#c9fcef" stroke-width="1.6"/><circle cx="32" cy="32" r="8" fill="#cdfff4" stroke="#98c6bd"/></svg>',
 dpad:'<svg viewBox="0 0 24 24" fill="#0008" stroke="#fff" stroke-width="1.800"><path d="M8.500 1.500h7v7h7v7h-7v7h-7v-7h-7v-7h7Z"/><path d="M10 16h4v5h-4Z" fill="#fff" stroke="none"/></svg>',
 plate:'<svg viewBox="0 0 24 28"><path d="M4 2h16l3 5v13l-5 6H6l-5-6V7Z" fill="#cfd6d6" opacity=".55"/></svg>',
 auto:'<svg viewBox="0 0 24 18" fill="#fff"><path d="M0 1h3v3H0ZM5 1h19v3H5ZM0 7.500h3v3H0ZM5 7.500h19v3H5ZM0 14h3v3H0ZM5 14h19v3H5Z"/></svg>',semi:'<svg viewBox="0 0 24 18" fill="#fff"><path d="M0 7.500h3v3H0ZM5 7.500h15l4 1.500-4 1.500H5Z"/></svg>',
 bul:'<svg viewBox="0 0 13 13" fill="#fff"><path d="M0 3l1.500-2L3 3v10H0ZM5 3l1.500-2L8 3v10H5ZM10 3l1.500-2L13 3v10h-3Z"/></svg>',
 knife:'<svg viewBox="0 0 60 16" fill="#fff"><path d="M0 9.500 9 5l28-1v7L10 12Z"/><path d="M38 2h3v12h-3ZM42 4.500h15l3 2v4l-3 1.500H42Z"/></svg>',
 hook:'<svg viewBox="0 0 32 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"><path d="M16 22V7M16 7c-5 0-9 1-10 7M16 7c5 0 9 1 10 7"/><path d="M3.500 12 6 15.500 9 12.500M28.500 12 26 15.500 23 12.500"/><circle cx="16" cy="4" r="2.500"/></svg>',
 frag:'<svg viewBox="0 0 20 28" fill="#fff"><path d="M7 1h7l4 9-2 1-3-6h-1v3H7Z"/><path d="M5 9h9c3 2 4 5 4 9 0 5-3 9-8.500 9S1 23 1 18c0-4 1-7 4-9Z"/></svg>',
 head:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 0v7M12 17v7M0 12h7M17 12h7" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="2.500" fill="#fff"/></svg>',
 crawl:'<svg viewBox="0 0 30 14" fill="#fff"><circle cx="26.500" cy="3.500" r="3"/><path d="M1 11l9-4 9-3 4 1 1 4 5 2v2h-7l-3-3-6 3H1Z"/></svg>',
 dia:'<svg viewBox="0 0 26 26"><path d="M13 0 26 13 13 26 0 13Z" fill="#000a"/><path d="M13 2.500 17.500 7 13 11.500 8.500 7ZM6.500 9 11 13.500 6.500 18 2 13.500ZM19.500 9 24 13.500 19.500 18 15 13.500ZM13 15.500 17 19.500 13 23.500 9 19.500Z" fill="currentColor"/></svg>',
 cash:'<svg viewBox="0 0 32 24" fill="none" stroke="#fff" stroke-width="2.200"><path d="M2 5h28v14H2Z"/><circle cx="16" cy="12" r="4"/></svg>',ammo:'<svg viewBox="0 0 32 24" fill="#fff"><path d="M5 9l2.500-6L10 9v13H5ZM13.500 9 16 3l2.500 6v13h-5ZM22 9l2.500-6L27 9v13h-5Z"/></svg>',arm:'<svg viewBox="0 0 32 24" fill="#fff"><path d="M9 1h14l3 4v11l-5 7H11l-5-7V5Zm2 3L9 6v9l3.500 5h7L23 15V6l-2-2Z"/><path d="M12 8h8v7h-8Z"/></svg>',opt:'<svg viewBox="0 0 32 24"><path d="M5 20V8c0-4 4-6 11-6s11 2 11 6v12Z" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M3 20h26v3H3Z" fill="#fff"/><circle cx="16" cy="11" r="2" fill="#ff4a38"/><circle cx="16" cy="11" r="5" fill="none" stroke="#ff4a38" stroke-width="1.200"/></svg>'};
/* силуэты оружия снимаются прямо с моделей */
const GSIL={};function silhouette(names,w,h,col='#fff'){const tri=[];let a=[1e9,1e9],b=[-1e9,-1e9];for(const n of names){const o=G3[n];if(!o)continue;o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,ix=m.geometry.index,N=ix?ix.count:p.count,off=m===o?0:0;for(let i=0;i<N;i+=3){const t=[];for(let k=0;k<3;k++){const j=ix?ix.getX(i+k):i+k,x=p.getZ(j),y=p.getY(j);t.push(x,y);a[0]=Math.min(a[0],x);a[1]=Math.min(a[1],y);b[0]=Math.max(b[0],x);b[1]=Math.max(b[1],y)}tri.push(t)}})}
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),s=Math.min(w/(b[0]-a[0]),h/(b[1]-a[1]))*.97,ox=(w-(b[0]-a[0])*s)/2,oy=(h-(b[1]-a[1])*s)/2;g.fillStyle=g.strokeStyle=col;g.lineWidth=.7;for(const t of tri){g.beginPath();for(let k=0;k<3;k++)g.lineTo(ox+(t[k*2]-a[0])*s,h-oy-(t[k*2+1]-a[1])*s);g.closePath();g.fill();g.stroke()}return c.toDataURL()}
function buildIcons(){
 MAP=buildTopography();
 GSIL.smg=silhouette(['smg_lo','smgmag_lo','smgiron_lo'],330,150);
 GSIL.pistol=silhouette(['pistol_frame','pistol_slide','pistol_mag'],150,100);
 const outline=d=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 55"><path fill="white" fill-rule="evenodd" d="'+d+'"/></svg>');
 GSIL.mp5=outline('M2 18h5v-2h6l1-6h4v5h12v-3h3v2h34v-3h5v3h9l4 5h25l9-5h5v27h-5l-8-14H85v3h-7l-3 12H65l4-13H56l-6 3q0 8 4 15l-9 3q-5-8-5-20V26H22l-6-3H2ZM57 24v4h10v-4z');
 GSIL.awp=outline('M1 19h8v1h32l5-2h10v-2h6v2h15v-2h7v2h14l5-3h15v2h7v23h-5l-4-5h-15l-4-5h-6l-3 9h-6l2-9h-9v7H64v-7H41l-4-6H9v1H1ZM53 7l11 3h16l6-2h8v7h-9l-6-2H62l-9 3ZM69 8h7v4h-7ZM94 24l8 6h12l-4-6Z');
 GSIL.kar98=outline('M0 20h9v-4h3v4h32v-2h12v-3h5v3h14v-3h5v3h7v5l15-1h21v16h-4L94 29h-8l-8 5H66v-6L9 25v-2H0ZM48 10l9 1h21l7-1v5H48ZM66 9h4v3h-4ZM69 28v4h7l3-4Z');
 GSIL.m4=outline('M0 18h7v1h18l4-10h2l1 5h22v-3h6v-2h14v4h4v2h7v-3h3v5h19l11-2v-2h7v25h-4L104 25H86l-4 4-3 13h-9l3-13H62l-5 1-4 14-9-3 4-16H29l-4-3H7v1H0ZM29 15h2v-3ZM62 13h10v-2H62ZM61 25v3h10v-3Z');
 for(const[i,k]of[['wi1','smg'],['wi2','pistol'],['wi3','smg'],['wi4','pistol'],['kitGun','pistol']])$(i).src=GSIL[k];
 buildCard();
}
/* карточки игроков */
// На плашке и на жетоне одного противника должна быть одна карточка.
function cardFor(name){
 let i=0;
 for(const c of String(name).toUpperCase())i=(i*31+c.codePointAt(0))>>>0;
 return CARDS[i%CARDS.length]||''
}
const CARDS=[];function buildCard(){const mk=f=>{const c=document.createElement('canvas');c.width=390;c.height=94;f(c.getContext('2d'),390,94);CARDS.push(c.toDataURL())};
 const fin=(g,w,h)=>{g.fillStyle='rgba(0,0,0,.20)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);g.strokeStyle='rgba(180,255,90,.35)';g.strokeRect(1,1,w-2,h-2)};
 // Прибор ночного видения со стеклом, бликами и полосами помех.
 mk((g,w,h)=>{
  const r=rng(521);
  const bg=g.createRadialGradient(225,35,8,221,50,185);
  bg.addColorStop(0,'#8cc32a');bg.addColorStop(.63,'#29410a');bg.addColorStop(1,'#02100b');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  for(let i=0;i<124;i++){g.fillStyle=i%2?'#06200db0':'#b5f53c28';g.fillRect(r()*w,r()*h,5+r()*61,1+r()*3)}
  g.lineJoin='round';
  const frame=new Path2D('M85 14Q185 -4 305 16L294 74 234 83 197 58 160 83 96 74Z');
  g.fillStyle='#141f0d';g.fill(frame);g.strokeStyle='#080d05';g.lineWidth=10;g.stroke(frame);g.strokeStyle='#86a539';g.lineWidth=2;g.stroke(frame);
  for(const cx of [145,249]){
   g.save();g.translate(cx,45);if(cx>180)g.scale(-1,1);
   const lens=new Path2D('M-43 -22L42 -28 45 1 8 28 -35 20Z');
   const q=g.createRadialGradient(15,-11,2,9,-7,47);
   q.addColorStop(0,'#eeff87');q.addColorStop(.32,'#a2d82a');q.addColorStop(.74,'#335909');q.addColorStop(1,'#142904');
   g.fillStyle=q;g.fill(lens);g.strokeStyle='#010d08';g.lineWidth=6;g.stroke(lens);
   g.clip(lens);g.fillStyle='#e6ff9d66';g.rotate(-.45);g.fillRect(-52,-18,116,6);g.fillRect(-52,-8,116,2);g.restore();
  }
  for(let i=0;i<36;i++){g.fillStyle='#a3ef5954';g.fillRect(r()*w,r()*h,2+r()*45,1.5)}
  fin(g,w,h)
 });
 // Чёрная и золотая карточка с шевронами.
 mk((g,w,h)=>{
  const q=g.createLinearGradient(0,0,0,h);
  q.addColorStop(0,'#ecd622');q.addColorStop(.11,'#514008');q.addColorStop(.3,'#14140e');q.addColorStop(1,'#080709');
  g.fillStyle=q;g.fillRect(0,0,w,h);
  for(let i=0;i<15;i++){
   g.fillStyle=i<6?'#e1c933':'#edf1f0';
   g.fillRect(8+i*3,19,1,4+i%4*4);g.fillRect(w-8-i*3,h-24,1,4+i%4*4)
  }
  g.translate(190,48);g.transform(1,0,-.28,1,0,0);
  const chevron=new Path2D('M-83 -14L-60 -14 -23 15 -45 15Z M-48 -14L-25 -14 12 15 -10 15Z M-13 -14L10 -14 47 15 25 15Z');
  g.fillStyle='#fff';g.fill(chevron);
  g.fillStyle='#f7ee21';g.fill(new Path2D('M28 -23L45 -23 86 10 50 10 57 26 17 -1 55 0Z'));
  g.resetTransform();fin(g,w,h)
 });
 mk((g,w,h)=>{let q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#3a0a06');q.addColorStop(.5,'#c8431a');q.addColorStop(1,'#150504');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#120606';for(let i=0;i<9;i++){const x=i*48+rand(20),y=rand(30,60);g.beginPath();g.moveTo(x-34,h);g.lineTo(x,y);g.lineTo(x+34,h);g.fill()}g.fillStyle='#ffd9a0';g.beginPath();g.arc(290,34,15,0,7);g.fill();fin(g,w,h)});
 mk((g,w,h)=>{let q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'#04141f');q.addColorStop(.5,'#0d5d7e');q.addColorStop(1,'#04141f');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#5fe3ff';g.lineWidth=2;for(let i=0;i<9;i++){g.globalAlpha=.9-i*.09;g.beginPath();g.arc(w/2,h/2,8+i*13,0,7);g.stroke()}g.globalAlpha=1;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();fin(g,w,h)})}
/* --- разметка --- */
{const T_=(x,y,s,id,txt='',st='',cl='')=>`<b class="t ${cl}" ${id?`id="${id}"`:''} style="left:${x}px;top:${y}px;font-size:${s}px;${st}">${txt}</b>`,I_=(x,y,w,h,k,st='')=>`<i class="ic" style="left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px;${st}">${IC[k]}</i>`,C=x=>x-1047.5,L_=(x,y,w,h,st='')=>`<i class="ln" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st}"></i>`;
 const L=`<div id="mw"><canvas id="map" width="480" height="444"></canvas></div><div id="tk" hidden></div>`
 +`<div id="timers"><i class="num" id="phase" style="left:57px;top:369px">1</i>`+T_(104,387,25,'clk')+I_(208,386,37,37,'skull')+T_(235,387,25,'clk2')+'</div>'
 +`<div id="feed"></div>`
 +'<div id="playerShade"></div>'+L_(41,1003,64,1.5,'background:linear-gradient(90deg,#fff9,#fff0)')+L_(41,1003,1.5,78,'background:linear-gradient(#fff9,#fff2)')
 +`<i id="cashIcon" class="num s" style="left:52px;top:1015px;border-color:#cfd6cf;color:#cfd6cf">$</i>`+T_(84,1024,23,'cash','','color:#b9f07a')+`<i class="num s" style="left:52px;top:1053px;border-color:#e3c13b;color:#e3c13b">1</i><b id="me" style="left:79px;top:1051px"></b>`
 +`<div id="autoArmor" style="left:52px;top:1011px"><svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 22 6V13Q22 19 12 24Q2 19 2 13V6Z"/><path d="M12 8V18M7 13H17"/></svg><span id="arValue"></span><span id="arTime"></span></div><div id="bars"><div class="ab"><u><s id="a0"></s></u><u><s id="a1"></s></u><u><s id="a2"></s></u></div><div class="hb"><s id="hpb"></s></div></div>`+T_(257,1079,23,'cash2','','color:#b9f07a')+I_(65,1107,21,21,'skull')+L_(90,1104,4,4,'border-radius:9px;background:#fff')+L_(118,1104,4,4,'border-radius:9px;background:#fff')
 +L_(336,1060,1.5,31,'background:#fff8')+L_(336,1075,9,1.5,'background:#fff8')+I_(371,1064,22,26,'plate')+T_(371,1064,18,'plateN','','','m')+`<i class="key" data-k="KeyX" style="left:361px;top:1086px">X</i>`+T_(413,1064,17,'opn','','','m')+`<i class="tri" style="left:404px;top:1084px"></i>`+I_(413,1111,27,27,'dpad')
 +T_(10,1162,20,'uid',freightMark,'color:#fffc;letter-spacing:.6px;text-transform:none');
 const M_=`<canvas id="comp" width="1630" height="140" style="left:-407.5px;top:0;width:815px;height:70px"></canvas>`+L_(C(950),70,9,1.5)+L_(C(950),70,1.5,25)+L_(C(950),94,9,1.5)+L_(C(1037),70,9,1.5)+L_(C(1045),70,1.5,25)+L_(C(1037),94,9,1.5)+T_(C(998),82,25,'hdg','','','m')+`<i id="locBg" class="ln" style="left:${C(1052)}px;top:70px;width:250px;height:25px;background:linear-gradient(90deg,#0006,#0003 70%,#0000)"></i>`+T_(C(1057),82,23,'loc',PORT?'Azure Harbor':'North Korean Wilderness')
 +`<div id="compIndex"><i id="westCode"></i><i id="headCode"></i><i id="eastCode"></i></div>
 <div id="jumpChoice"><b>CHOOSE A LANDING ZONE</b><span><i class="key" data-k="KeyM">M</i> TAC-MAP <i class="key" data-k="Space">SPACE</i> JUMP</span></div>`
 +`<div id="ctf"><b id="s1">0</b><i id="f1"></i><span id="ctk">10:00</span><i id="f2"></i><b id="s2">0</b></div><div id="zn"><i></i><span id="znt"></span></div><div id="xp"></div><div id="mode"></div><div id="medal"></div><div id="big" class="t m"></div><div id="picks"></div>`
 +'<div id="plateMeter">'+L_(C(643),1052,1.5,64,'background:#fff5')+L_(C(804),1052,1.5,64,'background:#fff5')+I_(C(688),1083,66,66,'gear')+T_(C(760),1083,42,'pl','','','m')+'</div><i id="inventoryRule"></i>' +`<div id="inv">${IC.dpad}<span>INVENTORY</span></div>`
 +`<div id="hkT"><i>${IC.hook}</i><b class="key" data-k="KeyZ">Z</b><span id="hkD"></span></div>`+`<div id="ch"><i></i><i></i><i></i><i></i><i></i></div><div id="hm"><i></i><i></i><i></i><i></i></div><div id="dirs"></div><div id="tip" class="t m"></div><div id="hint"></div><div id="alt"><span id="altLabel">ALT</span><i id="altb"></i><b id="altm"><u></u><span id="altv"></span></b><b id="altk"></b></div><div id="dep"><i>${IC.dpad}</i><span id="dept">DEPLOY PARACHUTE</span></div><div id="airMap"><i class="key" data-k="KeyM">M</i> TAC-MAP</div>`;
 const X=x=>2095-x,RT_=(x,y,s,id,txt='',st='')=>`<b class="t r" ${id?`id="${id}"`:''} style="right:${X(x)}px;top:${y}px;font-size:${s}px;${st}">${txt}</b>`,RC=(x,y,s,id,txt='',st='')=>`<b class="t m" id="${id}" style="right:${X(x)}px;top:${y}px;font-size:${s}px;transform:translate(50%,-50%) scaleX(.86);${st}">${txt}</b>`,RI=(x,y,w,h,k,st='')=>`<i class="ic" style="right:${X(x)-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px;${st}">${IC[k]}</i>`,RL=(x,y,w,h,st)=>`<i class="ln" style="right:${X(x+w)}px;top:${y}px;width:${w}px;height:${h}px;${st||''}"></i>`;
 const R_=`<div id="scoreHud"><span>${IC.squad}<b id="alive"></b></span><span>${IC.man}<b id="tot"></b></span><span id="killsBox">${IC.kill}${IC.up}<b id="kc"></b></span><span id="phaseBox">${IC.plane}<b id="pln"></b></span></div>
 <div id="airKit">
 <div><b>PRIMARY WEAPON</b><i>◯ ▫ ▫ ▫ ▫ ▫</i><img id="kitGun"/><small>PISTOL</small><span>${GUNS.pistol.n}</span><em>9 MM</em></div>
 <div><b>SECONDARY WEAPON</b><i>◯</i>${IC.knife}<small>MELEE</small><span>${GUNS.knife.n}</span></div>
 </div>`
 +`<div id="bans"></div><div id="retWrap">`+`<div id="ret" style="right:${X(2003)-42}px;top:856px"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="40" fill="#ffffff14" stroke="#e8eeee" stroke-width="2.200"/><path d="M31 31l7 7M53 31l-7 7M31 53l7-7M53 53l-7-7" stroke="#fff" stroke-width="2.200"/></svg></div>`+[[1960,857],[2046,857],[1960,936],[2046,936]].map(a=>RL(a[0],a[1],3,3,'background:#fffb')).join('')+'</div>'
 +'<div id="weaponHud"><div id="ammoHud">'+RT_(1618,1023,57,'mag')+RT_(1694,1025,43,'res')+RI(1710,1027,13,13,'bul')+RT_(1717,1061,23,'gn')+`<i class="ic" id="fm" style="right:${X(1657)-11}px;top:1085px;width:22px;height:17px"></i>`+RL(1692,1093,23,2,'background:#fff6')+RI(1681,1125,20,20,'dpad')+'</div>'
 +`<i id="slotBar"></i><i id="slotRank">${IC.dia}</i><img id="wi1" style="right:${X(1874)}px;top:1026px;width:98px"><img id="wi2" style="right:${X(1851)}px;top:1029px;width:46px"><div id="slotMods">${Array.from({length:6},()=>'<i></i>').join('')}</div>`
 +RT_(1784,1097,22,'sec')+`<img id="wi3" style="right:${X(1880)}px;top:1088px;width:42px"><img id="wi4" style="right:${X(1870)}px;top:1090px;width:22px">`+`<i class="ic" style="right:${X(1929)-13}px;top:1073px;width:26px;height:26px"><svg viewBox="0 0 26 26"><path d="M1 1l8 8M25 1l-8 8M1 25l8-8M25 25l-8-8" stroke="#fffc" stroke-width="2"/></svg></i>`
 +RI(2010,1038,50,13,'knife')+RL(2039,1028,1.5,22,'background:#fff6')+RI(1993,1083,13,20,'frag')+RI(2016,1083,13,20,'frag')+RC(2004,1108,23,'fr')+`<i class="key" data-k="KeyG" style="right:${X(2004)-11}px;top:1127px">G</i>`+`<div id="hkI" style="right:${X(1960)-20}px;top:1066px">${IC.hook}<span id="hkN"></span><span class="hkBar"></span><i class="key" data-k="KeyZ">Z</i></div>`+'</div>';
 $('hud').innerHTML=`<div class="g" id="gL">${L}<div id="stance" hidden><svg viewBox="0 0 60 24" fill="currentColor"><circle cx="43" cy="6.2" r="4.8"/><path d="M1 16l17-4 5-3 13-2 6 6 7-1 1 4-11 2-6-4-14 3-16 3zM46 8h13v2H46zM0 22h58v1H0z"/></svg><span id="stanceName"></span><i></i></div></div><div class="g" id="gC">${M_}</div><div class="g" id="gR">${R_}</div><div id="act"></div><div id="wm"></div><div id="fmap"><canvas id="fmc" width="900" height="900"></canvas></div>`;
 // На более узких экранах нижние элементы остаются у края, прицел — по оси ствола.
 for(const e of document.querySelectorAll('#hud .g>*'))if(parseFloat(e.style.top)>975)e.classList.add('hudBottom');
}
let HS=1;
function hudScale(){
 HS=Math.min(innerHeight/HREF,innerWidth/1980);
 $('hud').style.setProperty('--extra',Math.max(0,innerHeight/HS-HREF)+'px');
 for(const i of ['gL','gC','gR']){
  const e=$(i);e.style.transform='scale('+HS+')';e.style.height=innerHeight/HS+'px';
 }
}
addEventListener('resize',hudScale);
/* --- события --- */
const redo=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
let mT=0;function msg(t,s){const e=$('tip');e.textContent=t;e.style.opacity=t?1:0;mT=s||0}function toastMsg(t){msg(t,4.5)}
function xp(n,t,extra=[]){
 G.xp+=n;
 const e=$('xp');
 e.innerHTML='<b>'+n+' <em>XP</em></b><span></span>';
 for(const label of [...extra,t]){
  const line=document.createElement('u');line.textContent=label;
  if(label===t)line.className=/DOWNED|ELIMINATION/.test(t)?'y':'info';
  e.lastChild.append(line)
 }
 redo(e,'go')
}
function banner(a,b,ic){
 const d=document.createElement('div'),list=$('bans');
 // Повторная плашка о том же противнике обновляет предыдущую строку.
 d.className='bn';d.dataset.target=b;
 for(const old of [...list.children])if(old.dataset.target===d.dataset.target)old.remove();
 d.innerHTML=`<i class="ph"></i><i class="dt"></i><i class="ib">${IC[ic]||IC.down}</i><b></b><span></span><em></em>`;
 d.firstChild.style.backgroundImage='url('+cardFor(b)+')';
 d.querySelector('b').textContent=a;d.querySelector('span').textContent=String(b).toUpperCase();
 list.prepend(d);setTimeout(()=>d.classList.add('o'),3400);setTimeout(()=>d.remove(),3750);
 while(list.children.length>2)list.lastChild.remove()
}
function feed(a,b,k){
 const d=document.createElement('div');
 function label(actor,tag){
  const e=document.createElement(tag);e.textContent=nameOf(actor);
  if(actor===P)e.className='self';
  else if(actor?.team&&actor.team===P.team)e.style.color=TCS[actor.team];
  else if(tag==='b')e.style.color=TCS[actor?.team]||'#e9eeee';
  d.append(e)
 }
 if(a&&a!==b)label(a,'b');
 const w=document.createElement('i');w.className='w '+k;
 if(!a||k==='gas'||k==='fall')w.innerHTML=IC.skull;
 else if(k==='knife'||k==='frag')w.innerHTML=IC[k];
 else{
  // У каждого стрелка свой силуэт. Бит 32 в сетевом состоянии означает пистолет.
  const pistol=a===P?W_.cur==='pistol':!!(a.net&&(NET.peers.get(a.net)?.s?.[5]&32));
  const gun=a===P?GUNS.smg.id:a.primary;
  const icon=document.createElement('img');
  icon.src=pistol?GSIL.pistol:GSIL[gun]||GSIL.smg;
  if(pistol)icon.className='sidearm';
  w.append(icon)
 }
 d.append(w);
 if(k==='down'||k==='head'){
  const flag=document.createElement('i');flag.className=k==='head'?'w hs':'w downed';
  flag.innerHTML=k==='head'?IC.head:IC.crawl;d.append(flag)
 }
 label(b,'s');
 const list=$('feed');list.append(d);
 setTimeout(()=>d.remove(),6500);
 while(list.children.length>4)list.firstChild.remove()
}
const NTH=k=>k+(k%10===1&&k!==11?'ST':k%10===2&&k!==12?'ND':k%10===3&&k!==13?'RD':'TH');
function medal(n,k,lvl){const e=$('medal');e.innerHTML=`<i class="glow"></i><b></b><i class="ul"></i><i class="lv"><svg viewBox="0 0 22 20"><path d="M11 1 21 11 17 17H5L1 11Z" fill="none" stroke="#fff" stroke-width="2"/><path d="M11 6l4 5H7Z" fill="#fff"/></svg>LVL<u>${lvl}</u></i><i class="em"><svg viewBox="0 0 40 36"><path d="M1 1h38L20 35Z" fill="#0b0d0bdd" stroke="#cfd6cf" stroke-width="1.500"/><path d="M12 8h16l-8 16Z" fill="#e8c91c"/><path d="M17 11h6l-3 7Z" fill="#111"/></svg></i><i class="br"></i><img src="${cardFor(n)}"><u class="ch">${NTH(k)} KILL</u>`;
 const callSign=e.querySelector('b');callSign.textContent=n;
 e.querySelector('.ul').style.width=clamp(callSign.offsetWidth*.86+11,44,308)+'px';
 e.classList.remove('compact');redo(e,'go')
}
function bigMsg(t){
 const e=$('big'),streak=/ KILL$|^KILL CHAIN$/.test(t);
 if(streak)$('medal').classList.add('compact');
 e.classList.toggle('streak',streak);e.textContent=t;redo(e,'go')
}
function toastMode(){const e=$('mode'),m=GUNS[W_.cur].mode;if(!m)return;e.innerHTML=`<i>${IC[m==='AUTO'?'auto':'semi']}</i><b>${m}</b>`;redo(e,'go')}
function hitmark(k){const e=$('hm');e.className='k'+k;redo(e,'go')}
function dmgDir(from){const d=document.createElement('div');d.className='dd';d._f=from.clone();d._t=1.1;$('dirs').append(d)}
function hudGun(){
 const k=W_.next||W_.cur,s=k==='smg',index=W_.nextSlot??W_.activeSlot;
 const v=W_.nextSlot!=null?W_.slots[index].id:GUNS.smg.id;
 const spare=W_.slots?.[k==='knife'?index:1-index];
 if(GSIL.smg){$('wi1').src=GSIL[v]||GSIL.smg;$('wi3').src=GSIL[spare?.id]||GSIL.smg}
 $('wi1').style.display=s?'':'none';$('wi2').style.display=k==='pistol'?'':'none';
 $('wi3').style.display=spare&&spare.id!=='pistol'?'':'none';
 $('wi3').style.width='65px';$('wi4').style.display=spare?.id==='pistol'?'':'none';
 $('weaponHud').dataset.gun=k;
 $('weaponHud').dataset.grade=PRIMARY[v]?.grade||'COMMON';
 const m=(s?PRIMARY[v]:GUNS[k])?.mode;$('fm').innerHTML=m?IC[m==='AUTO'?'auto':'semi']:'';
}
/* Топооснова создаётся после загрузки уровня. Геометрия, лес, берег и высоты
   берутся из этой же сцены. Для обоих размеров карты используем один холст. */
let MAP;
function buildTopography(){
 const S=3,H=210,n=2*H*S,c=document.createElement('canvas'); c.width=c.height=n;
 const g=c.getContext('2d'),r=rng(PORT?812:121);
 // Полутоновый рельеф с освещёнными склонами и мелким зерном.
 const N=2*H+2,ys=new Float32Array(N*N),tex=new Float32Array(N*N);
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const i=z*N+x; ys[i]=gY(x-H,z-H);tex[i]=r()-.5;
 }
 const cloud=(x,z,a)=>{
  const i=x/a|0,j=z/a|0,t=i+j*N,u=sm(x/a-i),v=sm(z/a-j);
  return lerp(lerp(tex[t],tex[t+1],u),lerp(tex[t+N],tex[t+N+1],u),v);
 };
 const im=g.createImageData(n,n),d=im.data;
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const m=(z/S|0)*N+(x/S|0),h=ys[m],dx=h-ys[m+1],dz=h-ys[m+N];
  const gr=cloud(x,z,81)*44+cloud(x,z,23)*39+cloud(x,z,7)*30+(r()-.5)*38;
  const j=(z*n+x)*4;
  if(PORT&&h<SEA){
   const surf=sm(1+(h-SEA)*.8),v=gr*.16+surf*51;
   d[j]=13+v;d[j+1]=39+v;d[j+2]=56+v;
  }else{
   const edge=Math.max(Math.abs(x/S-H)-FX,Math.abs(z/S-H)-FZ);
   const open=sm(1-edge/6+gr*.004);
   const v=clamp(53+39*open+gr*(1-open*.54)+(dx-dz)*86-4*Math.abs(h),10,143);
   d[j]=v;d[j+1]=v-2;d[j+2]=v+3;
  }
  d[j+3]=255;
 }
 g.putImageData(im,0,0);g.save();g.translate(n/2,n/2);g.scale(S,S);
 function ellipse(x,z,w,h,a,col){
  g.beginPath();g.ellipse(x,z,w,h,a,0,Math.PI*2);g.fillStyle=col;g.fill();
 }
 for(const [x,z,u,v] of PADS){
  g.fillStyle='#88868a82';g.fillRect(x,z,u-x,v-z);
  g.strokeStyle='#2422286a';g.lineWidth=.48;g.strokeRect(x,z,u-x,v-z);
 }
 // Кроны и отбрасываемая ими тень. В ближнем лесу позиции соответствуют
 // стволам с физикой. Дальний массив за краями уровня менее контрастный.
 const forest=[];
 for(const o of COL)if(o.tree){
  const x=(o.a.x+o.b.x)/2,z=(o.a.z+o.b.z)/2;
  if(o.m==='wood')forest.push([x,z,clamp((o.b.y-o.a.y)*.24,1.2,3.5)]);
  else{const a=(o.b.x-o.a.x)*.63;ellipse(x+.4,z+.2,a,a*.77,1,'#121216cc');ellipse(x,z,a*.8,a*.64,1,'#79757ad0')}
 }
 if(!PORT)for(let i=0;i<4600;i++){
  const x=(r()*2-1)*H,z=(r()*2-1)*H;if(Math.hypot(x,z)>90&&Math.sin(x*.06)*Math.cos(z*.04)+r()>.25)forest.push([x,z,.8+r()*2]);
 }
 for(const [x,z,k] of forest)ellipse(x+k,z-k*.7,k*2,k*.75,-.7,'#09091197');
 for(const [x,z,k] of forest){
  ellipse(x,z,k,k*.82,0,'#161419d5');
  for(let i=0;i<8;i++)ellipse(x+(r()-.65)*1.6*k,z+(r()-.4)*1.5*k,k*.42,k*.31,1,r()>.44?'#918f9248':'#05030777');
 }
 function stroke(w,color){g.lineWidth=w;g.strokeStyle=color;g.stroke()}
 if(!PORT){
  g.lineCap='round';g.lineJoin='round';
  g.beginPath();
  for(let i=-H;i<=H;i++)g.lineTo(i,24.5+3*Math.sin(i*.045));
  g.moveTo(-40-4*Math.sin(-H*.05),-H);
  for(let i=-H;i<=H;i++)g.lineTo(-40-4*Math.sin(i*.05),i);
  stroke(5.9,'#13121bd0');stroke(4.6,'#77737a');stroke(3.25,'#a4a0a5');stroke(.42,'#645f6777');
  g.beginPath();
  for(let i=-H;i<=H;i++)g.lineTo(i,20.6+1.1*Math.sin(i*.13));
  g.moveTo(-36.2-.9*Math.sin(-H*.17),-H);
  for(let i=-H;i<=H;i++)g.lineTo(-36.2-.9*Math.sin(i*.17),i);
  stroke(1.6,'#211e24b8');stroke(1.03,'#ada5a788');
 }
 // Фактические пролёты ограды оставляют видимыми проходы и ворота.
 g.beginPath();
 for(const[ax,k,a,b,y]of WORLD.link)if(y<1){
  if(ax==='x'){g.moveTo(a,k);g.lineTo(b,k)}
  else{g.moveTo(k,a);g.lineTo(k,b)}
 }
 stroke(1.5,'#17151cb9');stroke(.48,'#bfbdc2');g.lineJoin='miter';
 const block=(x,z,u,v,height,house)=>{
  const w=u-x,h=v-z,k=clamp(height*.58,.32,3);
  g.fillStyle='#121019b8';g.fillRect(x+k,z-k,w,h);
  const light=house?'#b9b6bd':height>2?'#99969c':'#777379';
  g.fillStyle=light;g.fillRect(x,z,w,h);g.strokeStyle='#211f27';g.lineWidth=.36;g.strokeRect(x,z,w,h);
  if(Math.min(w,h)>1.4){
   g.fillStyle='#514c578c';g.fillRect(x+.3,z+.3,w-.6,h*.48-.26);
   g.strokeStyle='#e8e5e89c';g.lineWidth=.25;g.strokeRect(x+.4,z+.4,w-.8,h-.8);
   if(house){
    g.fillStyle='#837f87';g.fillRect(x+w*.18,z+h*.33,w*.55,h*.34);
    g.fillStyle='#c6c1c8';g.fillRect(x+w*.18,z+h*.33,w*.55,.35);
    g.fillStyle='#5a555d';g.fillRect(x+w*.82,z+h*.25,.95,1.1);
   }
  }
 };
 for(const o of WORLD.col){
  const [x,y,z]=o.a,[u,b,v]=o.b;
  if(o.m==='fence'||o.m==='plaster'||b<.55||y>2.6||u-x<.52||v-z<.52||o.n)continue;
  block(x,z,u,v,b,false);
 }
 for(const [x,z,u,v] of HOUSES)block(x,z,u,v,3.4,true);
 for(const [x,z] of WORLD.doors){
  g.fillStyle='#34323b';g.fillRect(x,z-.4,1.2,.8);
 }
 g.restore();return {c,S,H};
}

let mg,cg,fg;
const DIRN=['N','NE','E','SE','S','SW','W','NW'];
const mapSymbols={
 box:new Path2D('M-13-10 -4-13 0-10 4-13 13-10 13 4 0 15 -13 4Z'),
 crate:new Path2D('M-7-6H7V5H-7ZM-5-4V-2H5V-4ZM-5 0V3H-1V0ZM1 0V3H5V0Z'),
 sight:new Path2D('M0-14 13-7 10 6 0 15 -10 6 -13-7Z'),
 car:new Path2D('M-16-4H-10L-6-9H7L11-4H16V4H-16ZM-7-4H-2V-7H-5ZM1-4H8L6-7H1Z'),
 plane:new Path2D('M0-18 3-15 3-5 16 2 16 5 3 2 2 11 7 14 7 16 0 14 -7 16 -7 14 -2 11 -3 2 -16 5 -16 2 -3-5 -3-15Z'),
 contact:new Path2D('M0-10 10 0 0 10 -10 0Z'),
 edge:new Path2D('M0-13 13 7 0 3 -13 7Z'),
 player:new Path2D('M0-18 14 12 7 15 0 10 -7 15 -14 12Z')
};
function mapSymbol(g,p,col,border='#100f14',w=2.6){
 g.lineWidth=w;g.strokeStyle=border;g.stroke(p);g.fillStyle=col;g.fill(p,'evenodd');
}
function paintMap(g,full=false){
 const w=g.canvas.width,h=g.canvas.height,cy=full?h/2:h*.518;
 const fly=P.mode==='plane',air=fly||P.mode==='fall'||P.mode==='chute'||P.mode==='drop';
 const rot=full?0:P.yaw;
 const px=full?0:P.p.x,pz=full?0:P.p.z;
 const k=full?w/204:lerp(PORT?3.05:3.4,2.16,sm((air?(P.alt||P.p.y):0)/192));
 const coord=(x,z)=>[(x-px)*k,(z-pz)*k],sa=Math.sin(rot),ca=Math.cos(rot);
 g.save();g.fillStyle='#201d25';g.fillRect(0,0,w,h);g.translate(w/2,cy);g.rotate(rot);
 const {c,H}=MAP;
 g.drawImage(c,(-H-px)*k,(-H-pz)*k,2*H*k,2*H*k);
 if(full){
  g.lineWidth=1;g.strokeStyle='#e5f4ff26';g.font='13px monospace';g.fillStyle='#ffffffae';
  for(let i=-4;i<=4;i++){const x=i*20*k;g.beginPath();g.moveTo(x,-cy);g.lineTo(x,cy);g.moveTo(-cy,x);g.lineTo(cy,x);g.stroke();g.fillText(String.fromCharCode(69+i),x+4,17-cy);g.fillText(i+5,5-cy,x-4)}
 }
 // Виньетка относится к местности. Метки поверх неё остаются яркими у края.
 if(!full){
  g.save();g.rotate(-rot);
  const grad=g.createRadialGradient(0,0,96,0,0,321);
  grad.addColorStop(0,'#0000');grad.addColorStop(1,'#06040d64');
  g.fillStyle=grad;g.fillRect(-w/2,-cy,w,h);g.restore()
 }
 if(MD&&MD.zone)zoneDraw(g,coord,k);
 if(MD===MODES.br&&G.plane&&(air||BOTS.some(b=>b.alive&&!b.e))){
  const p=G.plane.position;
  g.beginPath();g.moveTo(...coord(-300,p.z));g.lineTo(...coord(300,p.z));g.lineWidth=2.2;g.strokeStyle='#ffffffe0';g.stroke();
  const[x,y]=coord(p.x,p.z);
  const d=Math.min(1,(w*.5-14)/Math.abs(x*ca-y*sa),(h*.47-14)/Math.abs(x*sa+y*ca));
  if(!full||d>=1){g.save();g.translate(x*d,y*d);g.rotate(Math.PI*.5);g.scale(.88,.88);mapSymbol(g,mapSymbols.plane,'#fff');g.restore()}
 }
 g.restore();g.save();g.translate(w/2,cy);g.lineJoin='round';
 const used=[];
 const pin=(p,render,avoid=0,edge=false)=>{
  const [u,v]=coord(p.x,p.z);let x=u*ca-v*sa,y=u*sa+v*ca;
  const d=Math.min(1,(w/2-14)/Math.abs(x),((y<0?cy:h-cy)-14)/Math.abs(y));
  if(d<1){if(!edge||full)return;x*=d;y*=d}
  if(avoid&&!full){
   if(Math.hypot(x,y)<24||used.some(([a,b])=>Math.hypot(a-x,b-y)<avoid))return;
   used.push([x,y]);
  }
  g.save();g.translate(x,y);if(d<1)g.scale(.8,.8);render(d<1,x,y);g.restore();
 };
 for(const c of CARS)if(c!==P.car)pin(c.p,()=>{
  g.scale(.92,.92);mapSymbol(g,mapSymbols.car,'#eee');
  for(const x of[-10,10]){g.beginPath();g.arc(x,5,3.5,0,7);g.fill();g.strokeStyle='#29292b';g.lineWidth=2;g.stroke()}
 },26);
 const range=p=>Math.hypot(p.x-P.p.x,p.z-P.p.z);
 for(const b of BOX)if(!b.o&&(full||b.items.includes('smg')||range(b.p)<20||air&&Math.abs(b.p.x)<10&&Math.abs(b.p.z)<10))pin(b.p,()=>{
  g.scale(.93,.93);mapSymbol(g,mapSymbols.box,b.items.includes('smg')?'#f8e286':'#9bf08a');
  g.fillStyle='#302304';g.fill(mapSymbols.crate,'evenodd');
 },full?0:60);
 for(const o of OPTL)if(!o.t&&(full||range(o.p)<26))pin(o.p,()=>{
  g.scale(.9,.9);mapSymbol(g,mapSymbols.sight,'#32e2cb');
  g.strokeStyle='#07302f';g.lineWidth=2.2;g.beginPath();g.arc(0,-1,5,0,7);
  g.moveTo(0,-10);g.lineTo(0,-4);g.moveTo(0,2);g.lineTo(0,8);g.moveTo(-9,-1);g.lineTo(-3,-1);g.moveTo(3,-1);g.lineTo(9,-1);g.stroke();
 },55);
 for(const e of EN)if(e.on&&e.st!=='dead'){
  const ally=!foe(P,e);
  if(ally||e.ping>0||e.st==='down')pin(e.p,(edge,x,y)=>{
   if(edge){
    g.rotate(Math.atan2(x,-y));
    mapSymbol(g,mapSymbols.edge,ally?'#66adff':e.st==='down'?'#ffae36':'#ff3543','#120d17',3);
    return
   }
   if(ally){g.rotate(rot-e.yaw);g.scale(.73,.73);mapSymbol(g,mapSymbols.player,'#66adff')}
   else{
    const col=e.st==='down'?'#ffae36':'#ff3543';
    if(e.ping>0){
     const pulse=1-clamp(e.ping/1.2,0,1);
     g.save();g.beginPath();g.arc(0,0,11+pulse*14,0,7);
     g.lineWidth=2.3;g.strokeStyle=col;g.globalAlpha=.85*(1-pulse);g.stroke();g.restore()
    }
    mapSymbol(g,mapSymbols.contact,col,'#460d1d',2.5)
   }
  },0,true);
 }
 if(MD===MODES.ctf)for(const t of[1,2])pin(FL[t].p,()=>{
  g.fillStyle=TCS[t];g.strokeStyle='#111';g.lineWidth=3;
  g.strokeRect(-9,-16,22,14);g.fillRect(-9,-16,22,14);g.fillRect(-9,-16,3,30);
 },0,true);
 const [x,y]=coord(P.p.x,P.p.z);
 g.translate(x,y);g.rotate(rot-P.yaw);
 const cone=g.createRadialGradient(0,0,5,0,0,132);cone.addColorStop(0,'#fff2');cone.addColorStop(1,'#fff0');
 g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,132,-2.24,-.9);g.fill();
 g.shadowBlur=3;g.shadowColor='#000';mapSymbol(g,mapSymbols.player,'#1b1604','#fbd452',3.5);
 g.fillStyle='#f8e39b';g.font='bold 16px Menlo,monospace';g.textAlign='center';g.fillText('1',0,8);g.restore();
}
function fullMap(){fg=fg||$('fmc').getContext('2d');paintMap(fg,true)}

function drawHud(){
 if(!mg){mg=$('map').getContext('2d');cg=$('comp').getContext('2d')}
 paintMap(mg);

 // компас: 8 точек на градус, как в записи
 const W=1630,hd=((-P.yaw/D2)%360+360)%360,g=cg;
 g.clearRect(0,0,W,140);g.textAlign='center';g.textBaseline='middle';
 g.shadowColor='#07111acc';g.shadowBlur=5;
 for(let a=Math.ceil((hd-51)/3)*3;a<hd+51;a+=3){
  const x=W/2+(a-hd)*16,al=Math.min(1,(1-Math.abs(a-hd)/51)*2.2);
  g.globalAlpha=al;g.fillStyle='#fff';
  const vv=((a%360)+360)%360;
  if(vv%15===0){
   const label=vv%45===0?DIRN[vv/45]:vv;
   g.save();g.translate(x,82);g.scale(.89,1);g.font='41px "Share Tech Mono",monospace';
   g.lineJoin='round';g.strokeStyle='#02091470';g.lineWidth=2.3;
   g.strokeText(label,0,0);g.fillText(label,0,0);g.restore()
  }else{
   g.globalAlpha=al*.53;
   for(let y=48;y<=105;y+=27)g.fillRect(x-1,y,2,5)
  }
 }
 for(const e of EN)if(e.on&&foe(P,e)&&e.ping>0&&e.st==='hunt'){
  let b=Math.atan2(e.p.x-P.p.x,-(e.p.z-P.p.z))/D2-hd;b=((b+540)%360)-180;
  g.globalAlpha=1;g.fillStyle='#ff2645';g.save();
  if(Math.abs(b)<50){g.translate(W/2+b*16,40);g.rotate(.785);g.fillRect(-10,-10,20,20)}
  else{g.translate(W/2+Math.sign(b)*(W/2-26),42);g.scale(Math.sign(b),1);g.lineWidth=6;g.strokeStyle='#fff447';
   for(const x of [-10,4]){g.beginPath();g.moveTo(x-6,-9);g.lineTo(x+4,0);g.lineTo(x-6,9);g.stroke()}}
  g.restore()
 }
g.globalAlpha=1;g.shadowBlur=0;g.strokeStyle='#fffc';g.lineWidth=2;g.beginPath();g.moveTo(W/2-6,36);g.lineTo(W/2+6,36);g.lineTo(W/2,47);g.closePath();g.moveTo(W/2-6,120);g.lineTo(W/2+6,120);g.lineTo(W/2,110);g.closePath();g.stroke();
 const t2=s=>(s/60|0)+':'+String(s%60).padStart(2,'0'),wp=GUNS[W_.cur],am=W_.ammo[W_.cur];
 const plane=P.mode==='plane',air=['fall','chute','drop'].includes(P.mode);
 const cf=MD===MODES.ctf,s=Math.max(0,cf?600-G.time|0:Math.ceil(ZN.left));
 const h=$('hud'),stage=plane?'plane':air?'air':'ground';
 if(h.dataset.stage!==stage)h.dataset.stage=stage;
 const stance=$('stance'),hold=P.stanceHold;
 const loading=!!hold&&!hold.done&&!P.prone&&hold.age>.23;
 stance.hidden=P.mode!=='walk'||!(P.prone||loading||P.lowBlocked>0);
 if(!stance.hidden){
  stance.classList.toggle('holding',loading);
  tx('stanceName',P.lowBlocked>0?'NO ROOM':loading?keyName(hold.key)+'  HOLD':'PRONE');
  if(loading)stance.style.setProperty('--held',Math.min(1,hold.age/STANCE_SECONDS));
 }
 h.classList.toggle('armoring',P.plate>0);h.classList.toggle('inCar',P.mode==='car');
 h.classList.toggle('armorLow',P.plates>0&&P.ar<100&&P.mode==='walk');
 h.classList.toggle('earlyFall',P.mode==='fall'&&P.alt>120);
 tx('hdg',DIRN[Math.round(hd/45)%8]+' '+Math.round(hd)%360);
 tx('westCode','X '+P.p.x.toFixed(1));tx('eastCode','Z '+P.p.z.toFixed(1));
 tx('headCode','ELEV '+Math.round(P.p.y)+' M');
 const extraMates=squad()?Math.max(0,mates().length+(standing(P)?1:0)-1):0;
 const people=cf?G.tot:G.left;
 if(!cf&&people<Number(TXC.tot))redo($('tot').parentNode,'lost');
 if(G.kills>Number(TXC.kc))redo($('killsBox'),'earned');
 tx('alive',cf?2:Math.max(0,people-extraMates));tx('tot',people);tx('kc',G.kills);
 // Осталось в воздухе, включая ещё не высадившихся ботов.
 const incoming=BOTS.filter(b=>b.alive&&(!b.e||b.e.st==='chute')).length+(plane||air?1:0)
  +(NET.on?NET.list().filter(q=>q.alive&&q.s&&(q.s[5]&6)).length:0);
 tx('pln',incoming);$('killsBox').hidden=!!incoming&&!G.kills&&!cf;$('phaseBox').hidden=cf||!incoming;
 tx('phase',cf?P.team:ZN.st+1);tx('clk',t2(s));
 tx('clk2',t2(cf?Math.floor(G.time):Math.max(0,Math.ceil(ZS.reduce((t,z)=>t+z[0]+z[1],0)-G.time))));
 if(cf){
  const repair=standing(P)&&P.ar<FLAG_ARMOR.max&&!G.done;
  tx('arValue',Math.floor(P.ar+1e-6)+' / '+FLAG_ARMOR.max);
  tx('arTime',repair?(P.armorWait>1e-6?'AUTO '+Math.ceil(P.armorWait-1e-6)+'s':'REGEN'):'');
  $('autoArmor').classList.toggle('active',repair&&P.armorWait<=1e-6);
  tx('s1',SC[1]);tx('s2',SC[2]);tx('ctk',t2(s));
  for(const t of[1,2])$('f'+t).className=['','c','d'][FL[t].st];
 }else{
  tx('znt',ZN.st>=ZS.length?'':(ZN.mv?'ZONE IS CLOSING ':'ZONE CLOSES IN ')+t2(s));
  $('zn').className=ZN.mv?'mv':s<=10?'soon':'';
 }
 marks();hookHud();if(K.KeyM)fullMap();$('fmap').style.opacity=K.KeyM?1:0;
 tx('cash','$'+G.cash);tx('cash2','$'+G.cash);tx('pl',P.plates);tx('plateN',P.plates||'');
 tx('fr',String(P.frags).padStart(2,'0'));tx('me',ME());tx('opn',W_.cur==='smg'?OPTS[P.opt].t:'—');
 $('hpb').style.width=clamp(P.hp,0,100)+'%';for(let i=0;i<3;i++)$('a'+i).style.width=clamp((P.ar-i*50)/50,0,1)*100+'%';$('hpb').style.background=P.hp<35?'#ff4a3d':'#fff';
 if(wp.mag){
  tx('mag',am);tx('res',String(W_.res).padStart(3,'0'));$('mag').classList.toggle('low',am<=wp.mag*.25);
 }else{tx('mag','');tx('res','')}
 tx('gn',wp.n);const spare=W_.slots?.[W_.cur==='knife'?W_.activeSlot:1-W_.activeSlot];
 tx('sec',spare?String(spare.n).padStart(2,'0'):'');
 const walk=P.mode==='walk';let hn='';if(walk&&P.plate<=0){if(canVaultWindow())hn=`<i class="key">${keyName('Space')}</i> VAULT WINDOW`;else if(wp.mag&&W_.rel<=0&&am<=wp.mag*.2&&W_.res>0)hn=`<i class="key">${keyName('KeyR')}</i> RELOAD`;else if(!cf&&P.ar<100&&P.plates>0)hn=`PRESS <i class="key">${keyName('KeyX')}</i> TO USE ARMOR PLATES`}hx('hint',hn);$('hint').classList.toggle('usePlate',hn.startsWith('PRESS'));
 $('alt').style.opacity=air?1:0;
 if(air){
  const k=clamp((P.alt??P.p.y)/240,0,1);
  $('altm').style.bottom=k*100+'%';$('altb').style.height=k*100+'%';
  tx('altv',Math.max(0,Math.round(P.alt??P.p.y))+' M');tx('altk',Math.max(0,-P.v.y).toFixed(1)+' M/S');
 }
 const dF=P.mode==='fall'&&(P.alt||300)<205&&!P.pull,dC=P.mode==='chute'&&P.chT>.6&&P.alt>11,dp=$('dep');dp.style.opacity=dF||dC?1:0;if(dF||dC){const c=dC?'cut':P.alt<(SET.auto?45:85)&&!(SET.auto&&P.autoA)?'low':'';if(dp.className!==c)dp.className=c;tx('dept',dC?'CUT PARACHUTE':'DEPLOY PARACHUTE')}
 const sp=wp.mag?(wp.spread*(P.cr?.6:1)*(1+Math.hypot(P.v.x,P.v.z)*.09)*(1+Math.min(W_.rn,8)*.06)):.02,px=Math.tan(sp)*innerHeight/2/Math.tan(cam.fov/2*D2)/HS+5+(W_.fireT<.05?9:0);const ch=$('ch');ch.style.opacity=walk&&P.ads<.4&&W_.rel<=0&&P.plate<=0?1:0;ch.className=poseS>.4||W_.cur==='knife'?'dot':'';ch.style.setProperty('--g',px+'px');$('ret').style.opacity=P.ads>.5?.53:.88;
 for(const d of [...$('dirs').children]){d._t-=.033;if(d._t<=0){d.remove();continue}const a=Math.atan2(d._f.x-P.p.x,-(d._f.z-P.p.z))+P.yaw;d.style.transform=`rotate(${a}rad)`;d.style.opacity=Math.min(1,d._t*2)}
 $('inv').style.opacity=G.t-(G.pkT||-9)<2.5||walk&&(W_.cur==='knife'||W_.rel>0)?1:0;
 // Дрожание оружия не сдвигает прицел относительно центра экрана.
 const dx=clamp(-swx*.24,-2.5,2.5),dy=clamp(swy*.24+csp.p.y*16,-2.5,2.5);
 for(const side of ['gL','gR'])$(side).style.translate=dx.toFixed(1)+'px '+dy.toFixed(1)+'px';
}
const TXC={};function tx(id,v){v=String(v);if(TXC[id]!==v){TXC[id]=v;$(id).textContent=v}}function hx(id,v){if(TXC[id]!==v){TXC[id]=v;$(id).innerHTML=v}}
function pickup(k,txt,c){
 G.pkT=G.t;const d=document.createElement('div');d.className='pk';d.style.setProperty('--c',c);
 let icon=IC[k]||IC.ammo;
 if(k==='cash'){icon='<b>$</b>';txt=txt.replace(/^\$\s*/,'')}
 else if(k==='arm'){
  d.style.setProperty('--c','#a4adb1');
  icon='<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 6L8 1H16L21 6V23H3Z"/></svg>';
 }
 else if(k==='ammo'&&/^Ammo x/.test(txt)){
  txt=txt.replace('Ammo',GUNS.smg.sniper?'Pistol/Sniper':GUNS.smg.id==='m4'?'Pistol/AR':'Pistol/SMG');
 }else if(k==='ammo'&&/^Frag/.test(txt))icon=IC.frag;
 else if(k==='ammo'&&txt===GUNS.pistol.n){icon='<img src="'+GSIL.pistol+'">'}
 else if(k==='ammo'&&txt===GUNS.smg.n){
  icon='<img src="'+(GSIL[GUNS.smg.id]||GSIL.smg)+'">';
  d.style.setProperty('--c',({UNCOMMON:'#72ac65',EPIC:'#9055c0',LEGENDARY:'#da9126'})[GUNS.smg.grade]||c);
 }
 d.innerHTML=`<i class="d">${IC.dia}</i><span><i>${icon}</i>${txt}</span>`;
 $('picks').append(d);setTimeout(()=>d.classList.add('o'),1900);setTimeout(()=>d.remove(),2200);
 while($('picks').children.length>5)$('picks').firstChild.remove();
}

function hudMode(){for(const k in TXC)if(/^(s1|s2|ctk|znt|tot)$/.test(k))delete TXC[k];$('wm').replaceChildren()}
/* газ на карте: всё вне круга залито, белым — куда он сожмётся */
function zoneDraw(g,q,k){
 const[x,y]=q(ZN.x,ZN.z),[a,b]=q(ZN.nx,ZN.nz),r=Math.max(.1,ZN.r*k);
 g.save();g.fillStyle='rgba(38,120,220,.30)';g.beginPath();
 g.rect(-4000,-4000,8000,8000);g.moveTo(x+r,y);g.arc(x,y,r,0,2*Math.PI);g.fill('evenodd');
 g.strokeStyle='#49b6ff';g.lineWidth=4;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke();
 if(ZN.nr>0){g.strokeStyle='#fffe';g.lineWidth=2.5;g.beginPath();g.arc(a,b,ZN.nr*k,0,2*Math.PI);g.stroke()}g.restore();
}
/* метки в мире: флаги и свои */
const WMK=new Map();function mark(id,p,h,html,col,edge){let e=WMK.get(id);if(!e||!e.isConnected){e=document.createElement('div');$('wm').append(e);WMK.set(id,e)}e._u=G.t;const v=V3(p.x,p.y+h,p.z).project(cam),bh=v.z>1;let x=v.x,y=v.y;if(bh){x=-x;y=-Math.abs(y)-1}if(!edge&&(bh||Math.abs(x)>1||Math.abs(y)>1)){e.style.opacity=0;return}x=clamp(x,-.92,.92);y=clamp(y,-.80,.80);e.style.cssText=`left:${50+x*50}%;top:${50-y*50}%;color:${col};opacity:1`;if(e._h!==html){e._h=html;e.innerHTML=html}}
function marks(){const m=p=>Math.round(p.distanceTo(cam.position))+' m';if(MD===MODES.ctf)for(const t of[1,2]){const f=FL[t];if(f.by===P){const h=FL[P.team];mark('home',h.home,2.9,`<b>⌂</b><span>${m(h.home)}</span>`,TCS[P.team],1);continue}const my=t===P.team;mark('f'+t,f.p,2.9,`<b>⚑</b><span>${f.st===1?(my?'KILL ':'ESCORT '):f.st===2?'DROPPED ':my?'DEFEND ':'TAKE '}${m(f.p)}</span>`,TCS[t],1)}
 for(const e of EN)if(e.on&&e.st!=='dead'&&!foe(P,e)&&(e.net||e.d<60))mark('e'+e.id,e.p,2.15-(e.proneK||0)*1.25,e.net?`<b>▾</b><span>${e.name}</span>`:'<b>▾</b>','#6db6ff',e.net);for(const q of fallen())mark('d'+q.id,V3(q.s[0],q.s[1],q.s[2]),.9,`<b>✚</b><span>${q.name} ${Math.round(Math.hypot(q.s[0]-P.p.x,q.s[2]-P.p.z))} m</span>`,'#ffb02e',1);for(const[k,e]of WMK)if(e._u!==G.t){e.remove();WMK.delete(k)}}
