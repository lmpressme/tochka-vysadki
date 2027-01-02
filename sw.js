/* Кладовка игры: каждый файл скачивается один раз. В адресе файла стоит отпечаток содержимого, поэтому старая версия подсунуться не может */
const C='tochka-vysadki',fly=new Map();
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// один и тот же файл не качается дважды, даже если его одновременно просят фон и страница
// Ответ отдаётся сразу, пока файл ещё едет: страница видит ход загрузки. saved ждёт записи в кладовку
function take(u,o){let p=fly.get(u);if(!p){const r=fetch(u,o),saved=r.then(async x=>{if(x.ok)await(await caches.open(C)).put(u,x.clone())}).catch(()=>{}).then(()=>{fly.delete(u)});p={r,saved};fly.set(u,p)}return p}
const mine=u=>u.origin===location.origin&&/\.(js|css|mp3|m4a|wav|ogg|jpg|webp)$/.test(u.pathname)&&u.searchParams.has('v');
// Музыку браузер просит кусками, Safari без такого ответа её не играет
async function part(r,range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return r;const b=await r.blob(),from=+m[1],to=Math.min(m[2]?+m[2]:b.size-1,b.size-1);if(from>to)return new Response(null,{status:416,headers:{'content-range':'bytes */'+b.size}});
 return new Response(b.slice(from,to+1),{status:206,headers:{'content-type':r.headers.get('content-type')||'audio/mpeg','accept-ranges':'bytes','content-range':`bytes ${from}-${to}/${b.size}`,'content-length':to-from+1}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!mine(u))return;e.respondWith((async()=>{const h=await caches.match(u.href,{cacheName:C}).catch(()=>null);const range=e.request.headers.get('range');if(h)return range?part(h,range):h;if(range)return fetch(e.request);const p=take(u.href);e.waitUntil(p.saved);return(await p.r).clone()})())});
self.addEventListener('message',e=>{const L=e.data&&e.data.keep;if(!Array.isArray(L))return;e.waitUntil((async()=>{const c=await caches.open(C),ok=new Set(L.filter(x=>mine(new URL(x))));for(const u of ok)if(!await c.match(u))await take(u,{cache:'force-cache'}).saved;for(const k of await c.keys())if(!ok.has(k.url))await c.delete(k);e.source&&e.source.postMessage({kept:1})})())});
