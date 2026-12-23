// Service worker minimal untuk Latitude LBMS.
// TIDAK meng-cache dan TIDAK mengganggu permintaan ke domain lain
// (mis. font ikon / Google Fonts dari CDN). Hanya ada agar aplikasi bisa
// dipasang ke layar HP. Aplikasi selalu memuat versi terbaru dari jaringan.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Lewatkan: permintaan ke domain lain (CDN font/ikon) & non-GET → biarkan
  // browser menanganinya sendiri tanpa campur tangan service worker.
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Same-origin: teruskan ke jaringan apa adanya (tanpa cache).
  event.respondWith(fetch(event.request).catch(() => Response.error()));
});
