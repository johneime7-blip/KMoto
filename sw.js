const V='kmoto-v3';
const SHELL=['/','/manifest.json','/icon-192.png','/icon-512.png'];

// Resposta limpa: o navegador recusa entregar uma resposta "redirecionada" a uma navegação
const limpa=async x=>new Response(await x.blob(),{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(async c=>{
    const r=await fetch('/',{cache:'reload'});
    if(r.ok)await c.put('/',await limpa(r));
    await Promise.all(SHELL.slice(1).map(u=>c.add(u).catch(()=>{})));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const mesmo=u.origin===location.origin;
  const fonte=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(!mesmo&&!fonte)return;

  // Abrir o app: sempre entrega a página principal (/index.html e / são a mesma coisa)
  if(r.mode==='navigate'){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{
        const x=await fetch('/',{cache:'no-cache'});
        if(x.ok){const l=await limpa(x);c.put('/',l.clone());return l}
      }catch(_){}
      return (await c.match('/'))||Response.error();
    })());
    return;
  }

  // Demais arquivos: usa o guardado e atualiza em segundo plano
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r);
    const rede=fetch(r).then(x=>{if(x&&!x.redirected&&(x.ok||x.type==='opaque'))c.put(r,x.clone());return x}).catch(()=>null);
    if(hit){e.waitUntil(rede);return hit}
    return (await rede)||Response.error();
  }));
});
