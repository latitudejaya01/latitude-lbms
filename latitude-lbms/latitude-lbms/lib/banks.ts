// Daftar bank & e-wallet Indonesia untuk pilihan cepat saat catat pembayaran.
export const BANKS: { grup: string; items: string[] }[] = [
  { grup: "Bank Umum", items: ["BCA", "Mandiri", "BRI", "BNI", "BSI (Bank Syariah Indonesia)", "CIMB Niaga", "Permata", "Danamon", "BTN", "Bank Mega", "Panin", "OCBC NISP", "Maybank", "BTPN / Jenius", "UOB", "DBS Indonesia", "HSBC Indonesia", "Bank Muamalat", "KB Bukopin", "Bank Sinarmas", "Citibank"] },
  { grup: "Bank Digital", items: ["Bank Jago", "SeaBank", "Allo Bank", "Bank Neo Commerce (BNC)", "blu by BCA Digital", "Superbank", "Bank Saqu"] },
  { grup: "Bank Daerah (BPD)", items: ["Bank DKI", "BJB (Jabar Banten)", "Bank Jateng", "Bank Jatim", "Bank Sumut", "Bank Nagari", "Bank Riau Kepri", "Bank Kalbar", "Bank Sulselbar", "BPD Bali", "Bank Lampung", "Bank Papua"] },
  { grup: "E-Wallet", items: ["GoPay", "OVO", "DANA", "ShopeePay", "LinkAja"] },
];
