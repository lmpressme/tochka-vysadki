// Кампания в главном меню: одному или вдвоём. Сохранения разные, стирание всегда с вопросом.
const STORYMENU=(()=>{
 const q=id=>document.getElementById(id);
 let pair=false,ask='';
 // В комнате вид раздела задают её настройки, чтобы хозяин и гость видели одно и то же.
 const on=()=>NET.on?NET.cfg?.mode==='story':pair;
 // Меню собирается раньше, чем загрузится сюжет.
 const kept=d=>typeof STORY==='undefined'?null:STORY.progress(d);
 const at=d=>{const s=kept(d);return s?'Сохранение: '+(s.title?'«'+s.title+'»':'есть'):'Ещё не начато'};
 const box=document.createElement('section');box.id='cmRoom';
 box.innerHTML='<h3>Кампания «Тишина»</h3><p class="cmAt"></p><p class="cmWho" role="status"></p><div><button type="button" id="cmGo"></button><button type="button" id="cmNew">Начать заново</button></div>';
 q('nRoom').append(box);
 function buttons(go,again,d,ready=true){
  const has=!!kept(d),mine=ask===(d?'duo':'solo')&&has;
  go.textContent=mine?'Отмена':has?'Продолжить':'Начать';again.textContent=mine?'Да, начать заново':'Начать заново';
  again.hidden=!has;go.disabled=again.disabled=!ready;
  const card=go.closest('section,.cmCard');card.classList.toggle('ask',mine);
  card.querySelector('.cmAt').textContent=mine?'Начать с первой сцены? Это сохранение сотрётся.':at(d)
 }
 function render(){
  const tale=on(),n=NET.peers.size,host=NET.host;
  q('net').classList.toggle('tale',tale);q('ntl').textContent=tale?'Кампания вдвоём':'Играть вместе';
  buttons(q('cmSoloGo'),q('cmSoloNew'),false,!NET.on);q('camp').querySelector('[data-c=duo] .cmAt').textContent=at(true);
  q('cmDuo').textContent=NET.on?'Открыть комнату':'Позвать друга';
  q('cmNote').textContent=NET.on?'Ты в комнате. Чтобы играть одному, сначала выйди из неё.':'';
  buttons(q('cmGo'),q('cmNew'),true,n===1);
  if(!host){box.querySelector('.cmAt').textContent='Сохранение хранится у вас обоих.'}
  q('cmGo').parentElement.hidden=!host;
  box.querySelector('.cmWho').textContent=!host?'Начнёт хозяин комнаты.':!n?'Ждём друга. Отправь ему ссылку или код.':n>1?'Кампания только на двоих. Лишним игрокам нужно выйти.':NET.list()[0].name+' в комнате. Можно начинать.'
 }
 // Хозяин сразу сообщает комнате, что это кампания: у друга заранее загружается карта.
 function tell(){
  if(!NET.on||!NET.host||G.state!=='menu'||pair===(NET.cfg?.mode==='story'))return;
  if(pair)NET.ctl({t:'cfg',cfg:{...NET.cfg,mode:'story',map:3,bots:0,ff:0}});else netCfg()
 }
 function duo(v){pair=!!v;ask='';tell();render()}
 function open(){ask='';render();setPage('camp')}
 function press(d,again){
  const k=d?'duo':'solo';
  if(ask===k){ask='';render();if(again)STORY.begin(true);return}
  if(again){ask=k;render();return}
  STORY.begin()
 }
 q('cmSoloGo').onclick=()=>press(false,false);q('cmSoloNew').onclick=()=>press(false,true);
 q('cmGo').onclick=()=>press(true,false);q('cmNew').onclick=()=>press(true,true);
 q('cmDuo').onclick=()=>{duo(true);setPage('net')};q('cmBack').onclick=()=>setPage();
 return{render,duo,open,on,get pair(){return pair}}
})();
