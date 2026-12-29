/* ALC English Challenge: only this application scope is cached. */
const BUILD='c8cab5f16e65e4';
const SCOPE=new URL(self.registration.scope);
const PREFIX='alc-pwa:'+SCOPE.pathname+':';
const CACHE=PREFIX+BUILD;
const INDEX=new URL('index.html',SCOPE).href;
const OFFLINE=new URL('offline.html',SCOPE).href;
const FILES=['index.html','offline.html','manifest.webmanifest','pwa.js','pwa.css','classroom-config.json','alc-icon-192.png','alc-icon-512.png','alc-icon-maskable-512.png','alc-apple-touch-icon.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(path=>new Request(new URL(path,SCOPE).href,{cache:'reload'})));})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
async function notify(message){for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:false}))client.postMessage(message);}
async function networkPage(request){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);try{const response=await fetch(request,{signal:controller.signal});if(!response.ok)throw new Error('Page unavailable');const cache=await caches.open(CACHE);await cache.put(INDEX,response.clone());return response;}catch{const cache=await caches.open(CACHE);return await cache.match(INDEX)||await cache.match(OFFLINE)||new Response('ALC is offline. Connect once to download the app.',{status:503,headers:{'Content-Type':'text/plain'}});}finally{clearTimeout(timer);}}
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
 if(request.mode==='navigate'&&(url.pathname===SCOPE.pathname||url.pathname===new URL(INDEX).pathname)){event.respondWith(networkPage(request));return;}
 const asset=FILES.find(path=>new URL(path,SCOPE).pathname===url.pathname);
 if(asset){event.respondWith((async()=>{const cache=await caches.open(CACHE);const canonical=new URL(asset,SCOPE).href;const stored=await cache.match(canonical);if(asset==='classroom-config.json'){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);try{const response=await fetch(new Request(request,{cache:'no-store',signal:controller.signal}));if(!response.ok)throw Error('Configuration unavailable');await cache.put(canonical,response.clone());return response;}catch(error){if(stored)return stored;throw error;}finally{clearTimeout(timer);}}if(stored)return stored;const response=await fetch(request);if(response.ok)await cache.put(canonical,response.clone());return response;})());}
});
self.addEventListener('message',event=>{const type=event.data?.type;if(type==='ACTIVATE_UPDATE'){self.skipWaiting();return;}
 if(type==='CACHE_STATUS'){event.waitUntil((async()=>{const cache=await caches.open(CACHE);event.source?.postMessage({type:'CACHE_STATUS',ready:!!(await cache.match(INDEX)),build:BUILD});})());return;}
 if(type==='CHECK_CONTENT'){event.waitUntil((async()=>{try{const response=await fetch(new Request(INDEX,{cache:'no-store'}));if(!response.ok)throw Error('Could not check updates');const cache=await caches.open(CACHE),previous=await cache.match(INDEX);const nextText=await response.clone().text(),oldText=previous?await previous.text():'';if(nextText!==oldText){await cache.put(INDEX,response);await notify({type:'CONTENT_UPDATE_READY'});}else event.source?.postMessage({type:'CONTENT_CURRENT'});}catch{event.source?.postMessage({type:'UPDATE_CHECK_FAILED'});}})());}
});
