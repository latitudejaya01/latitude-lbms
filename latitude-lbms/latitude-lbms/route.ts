import { createClient } from "@/lib/supabase/server";
import { getInsights } from "@/lib/insights";
import { getFinance } from "@/lib/finance";

export const dynamic = "force-dynamic";

export async function POST() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const [ins, fin] = await Promise.all([getInsights(), getFinance()]);
  const ruleText = ins.recommendations.map((r) => "• " + r).join("\n");

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return Response.json({
      source: "rule",
      text: ruleText,
      note: "Analisis berbasis aturan. Tambahkan ANTHROPIC_API_KEY di environment untuk analisis AI naratif.",
    });
  }

  const ctx = {
    omzet: ins.totals.omzet,
    jumlah_order: ins.totals.orders,
    customer: ins.totals.customers,
    lead: ins.totals.leads,
    conversion_persen: ins.conversion,
    pendapatan_diakui: fin.pendapatanDiakui,
    laba_bersih_indikatif: fin.pendapatanDiakui - fin.hppKas - fin.opex,
    kas_masuk: fin.kasMasuk,
    kas_keluar: fin.kasKeluar,
    piutang: fin.piutang,
    utang: fin.utang,
    produk_terlaris: ins.topProducts.map((p) => `${p.name}: ${p.qty} pcs`),
    order_mendekati_deadline: ins.deadlineAlerts.map((a) => `${a.wo} (${a.daysLeft} hari)`),
    bahan_menipis: ins.lowStock.map((l) => l.nama),
  };

  const prompt =
    "Anda analis bisnis untuk konveksi 'Latitude Project'. Berdasarkan data JSON berikut, " +
    "tulis analisis singkat kondisi bisnis (3-4 kalimat) lalu 3-5 rekomendasi strategis yang konkret dan dapat ditindaklanjuti. " +
    "Gunakan Bahasa Indonesia, ringkas, dan fokus ke keuntungan, arus kas, produksi tepat waktu, dan pertumbuhan penjualan.\n\nDATA:\n" +
    JSON.stringify(ctx, null, 2);

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
        max_tokens: 800,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) {
      return Response.json({ source: "rule", text: ruleText, note: "Analisis AI gagal (HTTP " + res.status + "). Menampilkan analisis aturan." });
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text ?? ruleText;
    return Response.json({ source: "ai", text });
  } catch {
    return Response.json({ source: "rule", text: ruleText, note: "Analisis AI tidak tersedia. Menampilkan analisis aturan." });
  }
}
