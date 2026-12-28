const PREFIXO='explorando-pentatonica-',
C=PREFIXO+'v1',            /* troque para v2, v3... quando mudar os arquivos do app */
S=PREFIXO+'sons-v1',       /* sons: só troque se mudar os timbres */
A=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];

/* timbres padrão, guardados já na instalação */
const WAF='https://surikov.github.io/webaudiofontdata/sound/',
SONS=['0330_GeneralUserGS_sf2_file','0040_GeneralUserGS_sf2_file','12836_0_FluidR3_GM_sf2_file','12838_0_FluidR3_GM_sf2_file','12842_0_FluidR3_GM_sf2_file'].map(n=>WAF+n+'.js');

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const app=await caches.open(C);await app.addAll(A);
  const sons=await caches.open(S);
  await Promise.allSettled(SONS.map(async u=>{if(!await sons.match(u))await sons.add(u)}));
  await self.skipWaiting();
})()));

/* apaga somente caches antigos deste aplicativo */
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys()
    .then(k=>Promise.all(k.filter(n=>n.startsWith(PREFIXO)&&n!==C&&n!==S).map(n=>caches.delete(n))))
    .then(()=>self.clients.claim())
));

self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;

  /* sons: baixa uma vez e depois usa a cópia guardada */
  if(req.url.startsWith(WAF)){
    e.respondWith(caches.open(S).then(async c=>{
      const salvo=await c.match(req);if(salvo)return salvo;
      const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r;
    }));
    return;
  }

  /* resto: tenta a internet; sem ela, usa a cópia deste app */
  e.respondWith((async()=>{
    const c=await caches.open(C);
    try{
      const r=await fetch(req);
      const fonte=/fonts\.(googleapis|gstatic)\.com/.test(req.url);
      if(r.ok||(fonte&&r.type==='opaque'))e.waitUntil(c.put(req,r.clone()));
      return r;
    }catch(erro){
      const salvo=await c.match(req,{ignoreSearch:req.mode==='navigate'});
      if(salvo)return salvo;
      if(req.mode==='navigate'){const inicio=await c.match('./');if(inicio)return inicio}
      return Response.error();
    }
  })());
});
