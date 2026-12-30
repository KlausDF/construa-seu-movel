// Funciona sem internet: guarda os arquivos do app no aparelho.
const V = 'csm-v1-2026-12-20b';
const VF = 'csm-fotos-1';   // fotos dos modelos: ficam guardadas entre as versões do app; foto refeita muda o ?f= no app.js
const ARQ = ['./', 'index.html', 'app.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'preco.js', 'comparar.js', 'ajuda.js', 'manual.js', 'lib/three.min.js', 'pdf.js', 'tour.js', 'manifest.webmanifest',
  'lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== VF).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (/\/fotos\/[^/]+\.jpg$/.test(new URL(e.request.url).pathname)) { e.respondWith(caches.open(VF).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  // rede primeiro (pega a versão nova), cache se estiver sem internet
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
