(()=>{
 const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...o});
 // готовые картинки из Gemini
 STORY.images.card='assets/story/card.webp';STORY.images['card-back']='assets/story/card-back.jpg';STORY.images.badge='assets/story/badge.webp';STORY.images.plate='assets/story/plate.webp';STORY.images['plate-back']='assets/story/plate-back.jpg';STORY.images.cover='assets/story/cover.jpg';STORY.images['gallery-photo']='assets/story/gallery-photo.jpg';STORY.images['card-front']='assets/story/card-front.jpg';
 // лист с двумя сторонами: текст рисуется на холсте
 const face=(w,h,f,name)=>{const c=document.createElement('canvas');c.width=1024;c.height=1024*h/w|0;const x=c.getContext('2d');f(x,c.width,c.height);const t=new T.CanvasTexture(c);
  // готовая картинка ложится вместо рисунка, надписи игры остаются сверху
  if(STORY.images[name]){const i=new Image();i.onload=()=>{const k=Math.max(c.width/i.width,c.height/i.height);x.drawImage(i,(c.width-i.width*k)/2,(c.height-i.height*k)/2,i.width*k,i.height*k);f(x,c.width,c.height,i);t.needsUpdate=true};i.src=STORY.images[name]}
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.8})};
 const sheet=(w,h,a,b,n,m)=>{const e=mat(0xcfcabb),back=b||a;return new T.Mesh(new T.BoxGeometry(w,h,.012),[e,e,e,e,face(w,h,a,n),face(w,h,back,m||n)])};
 const text=(bg,fg,L)=>(x,w,h,pic)=>{if(!pic){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.textAlign='center';L.forEach(([s,y,z])=>{x.font='600 '+z+"px 'Deck Roboto',sans-serif";x.fillText(s,w/2,h*y)})};
 STORY.models.card=()=>cut(1.6,1,'card','card-back');
 STORY.models.plate=()=>cut(1.95,.608,'plate','plate-back');
 // чехол: ткань из картинки, поверх кривая буква «А» нитками, как в сценарии
 STORY.models.cover=()=>sheet(1.15,1.15,(x,w,h,pic)=>{if(!pic){x.fillStyle='#4a6079';x.fillRect(0,0,w,h)}x.lineCap='round';
  for(const[c,dx,dy,l]of[['#0006',4,6,13],['#e9dfc8',0,0,11]]){x.strokeStyle=c;x.lineWidth=l;x.setLineDash([34,15]);for(const p of[[355,640,452,318],[462,322,590,612],[398,528,548,498]]){x.beginPath();x.moveTo(p[0]+dx,p[1]+dy);x.lineTo(p[2]+dx,p[3]+dy);x.stroke()}}x.setLineDash([])},null,'cover');
 // чехол ложится в руки тому, кто стоит рядом с машинкой
 STORY.on('cue',(c,fast)=>{if(!fast&&c==='cover'&&Math.hypot(P.p.x-STORY.place.S03.props.cover[0],P.p.z-STORY.place.S03.props.cover[1])<4)STORY.look('cover')});
 // школьный стенд для сцены S04.
 STORY.models.gallery=()=>sheet(1.5,1,(x,w,h,pic)=>{if(!pic){x.fillStyle='#b9b4a6';x.fillRect(0,0,w,h)}},(x,w,h)=>{x.fillStyle='#e6dfcf';x.fillRect(0,0,w,h)},'gallery-photo','none');
 // вещь, вырезанная из фона: мятые углы и плёнка остаются настоящими. Оборот: тот же контур и чистая бумага
 const cut=(w,h,front,paper)=>{const g=new T.Group();for(const back of[0,1]){const c=document.createElement('canvas');c.width=1200;c.height=1200*h/w|0;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const a=new Image();a.onload=()=>{if(!back){x.drawImage(a,0,0,c.width,c.height);t.needsUpdate=true;return}
   x.translate(c.width,0);x.scale(-1,1);x.drawImage(a,0,0,c.width,c.height);x.setTransform(1,0,0,1,0,0);const q=new Image();q.onload=()=>{x.globalCompositeOperation='source-atop';const k=Math.max(c.width/q.width,c.height/q.height);x.drawImage(q,(c.width-q.width*k)/2,(c.height-q.height*k)/2,q.width*k,q.height*k);t.needsUpdate=true};q.src=STORY.images[paper]};a.src=STORY.images[front];
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.04,roughness:.55}));m.position.z=back?-.004:.004;if(back)m.rotation.y=Math.PI;g.add(m)}return g};
 STORY.models.badge=()=>cut(1.6,.915,'badge','card-front');
})();
