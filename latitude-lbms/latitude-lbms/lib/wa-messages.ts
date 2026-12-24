// Teks pesan WA (dipakai server action & halaman order). File biasa (bukan "use server").

// Pesan setelah Work Order di-ACC: berisi link Work Order, Invoice, Status pesanan, & Lacak paket.
// (Approval desain dikirim terpisah / menyusul.)
export function buildAccMessage(opts: {
  namaPic?: string | null;
  company: string;
  woNo: string;
  site: string;
  id: string;
  resi?: string | null;
  kurir?: string | null;
}): string {
  const wo = `${opts.site}/wo/${opts.id}`;
  const inv = `${opts.site}/invoice/${opts.id}`;
  const track = `${opts.site}/track/${opts.id}`;

  const paketLine = opts.resi
    ? `🚚 *Lacak paket*${opts.kurir ? ` (${opts.kurir})` : ""} — resi ${opts.resi}:\nhttps://cekresi.com/?noresi=${encodeURIComponent(String(opts.resi))}\n\n`
    : `🚚 *Lacak paket:* otomatis muncul di halaman status begitu pesanan dikirim.\n\n`;

  return (
    `Halo ${opts.namaPic || "Kak"} 👋\n\n` +
    `Work Order *${opts.woNo}* dari *${opts.company}* sudah kami ACC ✅. Berikut link penting untuk Kakak:\n\n` +
    `📋 *Work Order* (cek & setujui):\n${wo}\n\n` +
    `🧾 *Invoice / tagihan:*\n${inv}\n\n` +
    `📦 *Status pesanan (real-time):*\n${track}\n\n` +
    paketLine +
    `Kalau ada yang ingin ditanyakan, balas chat ini ya. Terima kasih 🙏`
  );
}
