/* ===== «ТИШИНА»: ОЗВУЧКА =====
   Находит запись для каждой реплики по имени героя и тексту, отдаёт сюжету её длину и проигрывает её.
   Записей нет — игра идёт по субтитрам, как раньше. Список записей: assets/tishina-voices.js, его собирает build/voice.cjs. */
(()=>{
 const node=typeof module==='object',LINES=node?require('./story-lines.js'):TISHINA_LINES,CORE=node?global.STORYCORE:STORYCORE,ch=node?require('./story-ch1.js').TISHINA1:TISHINA1;
 // Одна фраза у Максима звучит дважды: в машине и после титров. Вторая запись только для сцены CODA.
 const idOf=(who,text,scene='')=>{const L=LINES[String(who).replace(/,.*$/,'')];if(!L)return null;const i=scene==='CODA'?L.list.lastIndexOf(text):L.list.indexOf(text);return i<0?null:L.dir+'-'+String(i+1).padStart(2,'0')};
 const files=()=>node?api.files:window.TISHINA_VOICES||{};
 // Номер записи хранится прямо в шаге сцены.
 function bind(){const rows=[];for(const s of ch.scenes)for(const k in s.scripts)s.scripts[k].forEach((b,i)=>{
  if(s.stage==='cab')b.cab=1;
  for(const x of b.rec?b.rec.cues.filter(c=>c.text):b.text?[b]:[]){x.vo=idOf(x.who,x.text,s.id);x.said=files()[x.vo]&&LINES.SAID?.[x.vo]||null;if(b.rec)b.vo=x.vo;rows.push({scene:s.id,script:k,i,who:x.who,text:x.text,id:x.vo,cab:!!b.cab,slot:b.rec?x.dur:CORE.base(b)})}});return rows}
 const api={idOf,bind,files:{}};
 CORE.voice.dur=b=>b.text&&b.vo&&files()[b.vo]?.[0]||0;
 if(node){module.exports=api;return}
 api.rows=bind();
 let now=null;
 // По сети запись берём целиком: тогда её можно продолжить с середины, даже если сервер не умеет отдавать куски.
 const web=/^http/.test(location.protocol),blob={},get=id=>blob[id]||(blob[id]=web?fetch(files()[id][1]).then(r=>r.ok?r.blob():Promise.reject(r.status)).then(b=>URL.createObjectURL(b)).catch(()=>{delete blob[id];return null}):Promise.resolve(files()[id][1]));
 const stop=()=>{if(!now)return;now.el.pause();now.el.removeAttribute('src');now.el.load();now=null};
 function play(id,at=0,radio=false,rec=false){stop();const f=files()[id];if(!f||at>=f[0])return;
  const el=new Audio(),began=performance.now();el.preload='auto';const me=now={id,el,rec};
  // По рации голос идёт через узкий фильтр. С диска браузер не отдаёт звук в обработку, там играем как есть.
  if(radio&&AC&&web)try{const n=AC.createMediaElementSource(el),b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=1500;b.Q.value=.8;g.gain.value=1.5;n.connect(b).connect(g).connect(master);now.wired=true}catch{}
  el.volume=now.wired?1:clamp(SET.vol,0,1);get(id).then(u=>{if(!u||now!==me)return;el.src=u;el.addEventListener('loadedmetadata',()=>{const t=at+(performance.now()-began)/1000;if(t>.25&&t<el.duration)el.currentTime=t},{once:true});if(!now.held)el.play().catch(()=>{})})}
 const ahead=()=>{const s=STORY.core?.S,L=s?.run&&ch.scenes.find(x=>x.id===s.scene)?.scripts[s.run.k],n=L?.slice(s.run.i+1).find(b=>b.vo);if(n&&files()[n.vo])get(n.vo)};
 STORY.on('line',b=>{if(b.vo)play(b.vo,STORY.core.S.t,window.TISHINA_MATE?.channel(b.who)==='radio');else stop();ahead()});
 STORY.on('rec',(r,again)=>{const c=r.cues.find(x=>x.vo);if(c)play(c.vo,again?0:STORY.core.S.t,false,true)});
 setInterval(()=>{if(!now)return;const c=STORY.core,b=c?.beat();
  if(!c||MD!==MODES.story||G.state==='menu'||!now.rec&&b?.vo!==now.id||now.rec&&b?.text){stop();return}
  if(!now.wired)now.el.volume=clamp(SET.vol,0,1);
  const held=G.state!=='play'&&!NET.on;if(held){now.held=true;if(!now.el.paused)now.el.pause()}else if(now.held){now.held=false;now.el.play().catch(()=>{})}
  // запись и субтитр не расходятся, даже если вкладка засыпала
  if(!held&&!now.rec&&now.el.readyState>1&&!now.el.ended&&Math.abs(now.el.currentTime-c.S.t)>.7&&c.S.t<now.el.duration)now.el.currentTime=c.S.t},150);
 api.stop=stop;api.playing=()=>now?{id:now.id,t:now.el.currentTime,paused:now.el.paused,radio:!!now.wired}:null;
 window.TISHINA_VOICE=api;
})();
