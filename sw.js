const VER='v7';
const SHELL='rpg-shell-'+VER, CDN='rpg-cdn-'+VER;
const SHELL_FILES=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(SHELL).then(c=>c.addAll(SHELL_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![SHELL,CDN].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  // 版本檔不經過 Service Worker，永遠直接問網路
  if(url.origin===location.origin&&/version\.json$/.test(url.pathname))return;
  // 自己的檔案：優先網路（有更新就拿新的），失敗用快取。no-cache 避免吃到瀏覽器舊快取
  if(url.origin===location.origin){
    e.respondWith(fetch(req.url,{cache:'no-cache'}).then(r=>{
      if(r.ok){const cp=r.clone();caches.open(SHELL).then(c=>c.put(req,cp))}
      return r;
    }).catch(()=>caches.match(req).then(m=>m||(req.mode==='navigate'?caches.match('./index.html'):Response.error()))));
    return;
  }
  // three.js / 字型：先用快取，背景更新
  if(/(^|\.)jsdelivr\.net$|fonts\.googleapis\.com$|fonts\.gstatic\.com$/.test(url.hostname)){
    e.respondWith(caches.open(CDN).then(c=>c.match(req).then(hit=>{
      const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>hit);
      return hit||net;
    })));
  }
});
