/* Кладовка игры: каждый файл скачивается один раз. В адресе файла стоит отпечаток содержимого, поэтому старая версия подсунуться не может */
const C='tochka-vysadki',fly=new Map();
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// один и тот же файл не качается дважды, даже если его одновременно просят фон и страница
function take(u,o){let p=fly.get(u);if(!p){p=(async()=>{const r=await fetch(u,o);if(r.ok)try{await(await caches.open(C)).put(u,r.clone())}catch{}return r})();fly.set(u,p);const f=()=>fly.delete(u);p.then(f,f)}return p.then(r=>r.clone())}
const mine=u=>u.origin===location.origin&&/\.js$/.test(u.pathname)&&u.searchParams.has('v');
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!mine(u))return;e.respondWith((async()=>{const h=await caches.match(u.href,{cacheName:C}).catch(()=>null);return h||take(u.href)})())});
self.addEventListener('message',e=>{const L=e.data&&e.data.keep;if(!Array.isArray(L))return;e.waitUntil((async()=>{const c=await caches.open(C),ok=new Set(L.filter(x=>mine(new URL(x))));for(const u of ok)if(!await c.match(u))try{await take(u,{cache:'force-cache'})}catch{}for(const k of await c.keys())if(!ok.has(k.url))await c.delete(k)})())});
