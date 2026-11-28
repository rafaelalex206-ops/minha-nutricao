// Minha Nutrição — funciona offline e se atualiza sozinho na próxima abertura
const CACHE = 'minha-nutricao-v1';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Mostra o que está salvo na hora e busca a versão nova em segundo plano
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const rede = fetch(req).then(async res => {
    if (res && res.ok) {
      const c = await caches.open(CACHE);
      await c.put(req, res.clone());
    }
    return res;
  }).catch(() => null);
  e.waitUntil(rede);
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(salvo => {
      if (salvo) return salvo;
      return rede.then(res => res || (req.mode === 'navigate' ? caches.match('./index.html') : null))
        .then(res => res || Response.error());
    })
  );
});
