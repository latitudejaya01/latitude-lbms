// Service worker dinonaktifkan: menyebabkan masalah navigasi di PWA.
// File ini sengaja kosong (tanpa handler fetch) dan akan membersihkan dirinya.
// Aplikasi tetap bisa dipasang ke layar HP (lewat manifest) tanpa service worker.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) {}
      await self.clients.claim();
      const regs = await self.registration;
      try { await self.registration.unregister(); } catch (e) {}
    })()
  );
});
// Tidak ada handler "fetch" → service worker tidak pernah mengganggu permintaan.
