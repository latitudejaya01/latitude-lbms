// Service worker minimal untuk Latitude LBMS.
// Sengaja TIDAK meng-cache halaman/aset agar aplikasi selalu versi terbaru
// (menghindari masalah tampilan lama/"stale"). Hanya untuk memenuhi syarat
// agar bisa dipasang ke layar HP (Add to Home Screen / Install).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  // Network-only: teruskan langsung ke jaringan, tanpa cache.
  event.respondWith(fetch(event.request).catch(() => Response.error()));
});
