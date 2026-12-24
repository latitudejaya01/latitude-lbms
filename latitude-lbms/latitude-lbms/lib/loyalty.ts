// Tier membership otomatis dari total belanja customer (tanpa tabel poin).
export function loyaltyTier(totalBelanja: number): { name: string; color: string; emoji: string; next?: number } {
  const t = Number(totalBelanja || 0);
  if (t >= 15000000) return { name: "Gold", color: "#caa23a", emoji: "🥇" };
  if (t >= 5000000) return { name: "Silver", color: "#8a95a6", emoji: "🥈", next: 15000000 };
  if (t > 0) return { name: "Bronze", color: "#b07a4e", emoji: "🥉", next: 5000000 };
  return { name: "Pelanggan Baru", color: "#5b6880", emoji: "✨", next: 1 };
}
