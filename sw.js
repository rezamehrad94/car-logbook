const V="car206-v4",F="car206-fonts";
const ASSETS=["./","index.html","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","maskable-512.png","favicon-32.png"];
const FONT=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==F).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const keep=(n,r,res)=>{if(res&&(res.ok||res.type==="opaque")){const cp=res.clone();caches.open(n).then(c=>c.put(r,cp))}return res};
const tout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(j,ms))]);
// فونت: بعد از اولین بار از حافظه. فایل‌های برنامه: اول شبکه (با مهلت کوتاه)، اگر نشد حافظه
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;
if(FONT.test(r.url)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>keep(F,r,res))));return}
if(new URL(r.url).origin!==location.origin)return;
const nav=r.mode==="navigate",f=fetch(r).then(res=>keep(V,r,res));
e.respondWith(tout(f,nav?4000:6000).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(nav?caches.match("index.html"):0)||Response.error())))});
