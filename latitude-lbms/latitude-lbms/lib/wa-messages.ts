// Teks pesan WA (dipakai server action & halaman order). File biasa (bukan "use server").

// Pesan setelah Work Order di-ACC: berisi link status + link approval desain.
export function buildAccMessage(opts: {
  namaPic?: string | null;
  company: string;
  woNo: string;
  trackUrl: string;
  approvalUrl: string;
}): string {
  return (
    `Halo ${opts.namaPic || "Kak"} 👋\n\n` +
    `Work Order *${opts.woNo}* dari *${opts.company}* sudah kami ACC ✅. Berikut 2 link penting untuk Kakak:\n\n` +
    `📦 *Cek status pesanan (real-time):*\n${opts.trackUrl}\n\n` +
    `🎨 *Approval desain* — mohon dicek & disetujui dulu sebelum produksi:\n${opts.approvalUrl}\n\n` +
    `Kalau ada yang ingin ditanyakan, balas chat ini ya. Terima kasih 🙏`
  );
}
