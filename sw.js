/* Service worker CBT Smart Learning — membuat aplikasi bisa diinstal & membuka tampilan dasar saat sinyal lemah.
   Data ujian (Supabase) TIDAK pernah disimpan di cache: selalu langsung ke server. */
const VERSION = 'cbt-pwa-v12';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'esm.sh', 'unpkg.com'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/supabase\.(co|in)$/.test(url.hostname) || url.pathname.includes('/rest/v1') || url.pathname.includes('/auth/v1') || url.pathname.includes('/realtime/')) return; // data selalu dari server
  // halaman: utamakan jaringan agar pembaruan aplikasi langsung terpakai; cadangan dari cache bila offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  // berkas statis milik aplikasi & pustaka CDN: tampilkan dari cache lalu perbarui di latar belakang
  if (url.origin === location.origin || CDN.includes(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
  }
});
