// Template chat follow-up CRM — profesional & otomatis dipersonalisasi (nama, instansi, minat).
export type FollowUpTemplate = { key: string; label: string; text: string };

export function followUpTemplates(o: {
  namaPic?: string | null;
  instansi?: string | null;
  company: string;
  produkMinat?: string | null;
}): FollowUpTemplate[] {
  const hi = `Halo ${o.namaPic || "Kak"} 👋`;
  const co = o.company;
  const minat = o.produkMinat ? ` untuk ${o.produkMinat}` : "";
  const inst = o.instansi ? ` ${o.instansi}` : "";

  return [
    {
      key: "kenalan",
      label: "👋 Sapaan lead baru",
      text:
        `${hi}\n\nPerkenalkan, saya dari *${co}* — konveksi & apparel yang bisa bantu kebutuhan${minat || " seragam, jersey, kaos komunitas, dan lainnya"}${inst ? ` untuk${inst}` : ""}.\n\n` +
        `Boleh saya bantu kirimkan info produk, bahan, dan harganya? Kalau ada rencana pengadaan, dengan senang hati kami buatkan penawaran terbaik 🙌`,
    },
    {
      key: "followup_penawaran",
      label: "💬 Follow-up penawaran",
      text:
        `${hi}\n\nMau follow up penawaran dari *${co}* sebelumnya${minat} 🙏\n\n` +
        `Gimana Kak, ada yang bisa kami bantu jelaskan lagi soal bahan, harga, atau estimasi pengerjaan? Kami siap sesuaikan dengan budget & kebutuhan${inst || " tim"} 🙌`,
    },
    {
      key: "masih_berminat",
      label: "🤔 Menyapa lead (masih berminat?)",
      text:
        `${hi}\n\nSekadar menyapa 🙏 Apakah rencana pengadaan${minat} masih berjalan?\n\n` +
        `Kalau butuh referensi desain atau update harga terbaru, boleh saya kirimkan. Kapan pun siap, tim *${co}* bantu wujudkan 😊`,
    },
    {
      key: "reorder",
      label: "🔁 Ajak order lagi (customer lama)",
      text:
        `${hi}\n\nTerima kasih sudah pernah mempercayakan pesanan ke *${co}* 🙏\n\n` +
        `Kalau${inst || " Kakak"} ada kebutuhan baru — seragam, jersey, kaos event/angkatan — kami siap bantu lagi dengan kualitas yang sama. Ada rencana dalam waktu dekat? 🙌`,
    },
    {
      key: "promo",
      label: "🎁 Penawaran promo",
      text:
        `${hi}\n\nAda kabar baik dari *${co}* 🎉 Kami sedang ada penawaran spesial${minat}.\n\n` +
        `Cocok banget buat pengadaan${inst || " komunitas/instansi"}. Mau saya kirimkan detail & harga promonya? 😊`,
    },
    {
      key: "testimoni",
      label: "⭐ Terima kasih + minta testimoni",
      text:
        `${hi}\n\nTerima kasih sudah order di *${co}* 🙏 Semoga hasilnya memuaskan!\n\n` +
        `Kalau berkenan, boleh bantu kami dengan ulasan singkat / testimoni ya — sangat berarti buat kami 🌟 Ditunggu order berikutnya! 🙌`,
    },
  ];
}
