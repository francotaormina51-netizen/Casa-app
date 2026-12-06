/* Casa: tiene l'app sul telefono, così si apre anche con poca rete */
const VERSIONE = 'casa-9f4deb304021';
const FILE = ["./", "./index.html", "./catalogo.json", "./vendor/supabase.js", "./manifest.webmanifest", "./img/altro.png", "./img/bagno.png", "./img/calendario.png", "./img/cibo.png", "./img/cucina.png", "./img/faccende.png", "./img/icona-192.png", "./img/icona-512.png", "./img/icona-app.png", "./img/lavanderia.png", "./img/pasti.png", "./img/pulizie.png", "./img/scorte.png", "./img/spesa.png", "./img/spesefisse.png", "./img/todo.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('casa-') && k !== VERSIONE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return; // dati e accesso passano sempre dalla rete
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      const copia = r.clone();
      caches.open(VERSIONE).then(c => c.put('./index.html', copia));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
