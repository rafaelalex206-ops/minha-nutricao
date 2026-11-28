// Minha Nutrição — funciona offline e pega a versão nova sempre que houver internet
const CACHE = 'minha-nutricao-v2';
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

async function guardar(req, res) {
  if (res && res.ok) { const c = await caches.open(CACHE); await c.put(req, res.clone()); }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Página do app: tenta a internet primeiro (versão mais nova); sem internet, usa a salva
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => guardar(req, res))
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
        .then(r => r || Response.error())
    );
    return;
  }

  // Ícones e arquivos: mostra o salvo na hora e atualiza em segundo plano
  const rede = fetch(req).then(res => guardar(req, res)).catch(() => null);
  e.waitUntil(rede);
  e.respondWith(
    caches.match(req, { ignoreSearch: true })
      .then(salvo => salvo || rede.then(res => res || Response.error()))
  );
});
