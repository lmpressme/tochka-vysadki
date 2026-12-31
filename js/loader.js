/* Загрузка с процентами для сайта и для гостей по Wi-Fi: части игры качаются сразу все, а запускаются строго по порядку */
(async()=>{const sub=document.getElementById('sub'),L=[...document.querySelectorAll('script[type="game/part"]')];
 const all=L.reduce((a,s)=>a+ +s.dataset.b,0);let got=0,shown=-1;
 const show=()=>{const p=Math.min(99,Math.floor(got/all*100));if(p>shown){shown=p;sub.textContent='Загрузка… '+p+'%'}};show();
 const get=async s=>{const need=+s.dataset.b;for(let k=0;;k++){let n=0;try{const r=await fetch(s.src);if(!r.ok)throw Error(r.status);
   const R=r.body.getReader(),P=[];for(;;){const{done,value}=await R.read();if(done)break;P.push(value);n+=value.length;got+=value.length;show()}
   got+=need-n;show();return URL.createObjectURL(new Blob(P,{type:'text/javascript'}))}catch(e){got-=n;if(k>3)throw e;await new Promise(r=>setTimeout(r,800*(k+1)))}}};
 try{const U=await Promise.all(L.map(get));sub.textContent='Загрузка… 100%';await new Promise(r=>setTimeout(r,30));
  for(const u of U){const t=document.createElement('script');t.async=false;t.onload=()=>URL.revokeObjectURL(u);t.src=u;document.body.append(t)}
 }catch(e){console.error(e);sub.textContent='Не удалось скачать игру. Проверь интернет и обнови страницу'}})();
