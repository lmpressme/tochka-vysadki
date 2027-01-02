// Восемь фотолистов читаются только после запуска «Тишины». Для четырёх материалов
// отделяем края соседних квадратов до генерации mip-уровней.
const ChapterFinish=(()=>{
 const pieces={};
 async function load(){
  await Promise.all(['interior','village','signs','detail','bakery','house','papers','coach'].map(async name=>{
   const a=new Image();a.src=STORY.images[name]||'assets/story/'+name+'.jpg';await a.decode();
   if(name==='signs'){pieces.signs=a;return}
   const w=a.width/2,h=a.height/2;
   const names=name==='coach'?['seatWeave','seatVinyl','filigree','hemp']:name==='house'?['tvWood','tvBlack','limewash','classroom']:name==='papers'?['memo','ledger','folder','abs']:name==='bakery'?['maple','grain','baton','oat']:name==='detail'?['wheat','rye','vinyl','stitch']:name==='village'?['wine','sage','tin','canvas']:['dash','seat','brushed','hide'];
   names.forEach((id,i)=>{
    const pad=6,n=name==='house'||name==='papers'||name==='coach'?Math.min(768,Math.floor(w-2*pad)):512;
    const t=canvas(n,n,c=>c.drawImage(a,(i%2)*w+pad,(i>>1)*h+pad,w-2*pad,h-2*pad,0,0,n,n));
    t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=8;
    if(name==='interior'||id==='vinyl'||id==='stitch')t.colorSpace=T.NoColorSpace;
    pieces[id]=t
   })
  }))
 }
 function enamel(c,labels){
  const a=pieces.signs,row=a.height/4;
  ['bread','bake','bus','hotel'].forEach((id,i)=>{
   const [x,y,w,h]=labels[id];c.drawImage(a,2,i*row+2,a.width-4,row-4,x,y,w,h)
  })
 }
 return {load,pieces,enamel}
})();
