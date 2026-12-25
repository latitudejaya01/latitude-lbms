import { createClient } from "@/lib/supabase/server";
import { getInsights } from "@/lib/insights";
import { getFinance } from "@/lib/finance";

export const dynamic = "force-dynamic";

const rp = (n: number) => "Rp " + Math.round(Number(n || 0)).toLocaleString("id-ID");

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const question = String(body?.question || "").trim();
  const history = Array.isArray(body?.history) ? body.history : [];
  if (!question) return Response.json({ text: "Silakan ketik pertanyaan." });

  const [ins, fin] = await Promise.all([getInsights(), getFinance()]);
  const today = new Date().toISOString().slice(0, 10);
  let lateList: string[] = [];
  try {
    const { data: lateO } = await supabase.from("orders").select("work_order_no, deadline").lt("deadline", today).not("status", "in", "(pelunasan_pengiriman,aftersales)").order("deadline").limit(10);
    lateList = ((lateO ?? []) as any[]).map((o) => `${o.work_order_no} (${o.deadline})`);
  } catch { /* ignore */ }

  const ctx = {
    omzet: ins.totals.omzet, jumlah_order: ins.totals.orders, customer: ins.totals.customers, lead: ins.totals.leads, konversi_persen: ins.conversion,
    pendapatan_diakui: fin.pendapatanDiakui, piutang: fin.piutang, utang: fin.utang, kas_masuk: fin.kasMasuk, kas_keluar: fin.kasKeluar,
    laba_indikatif: fin.pendapatanDiakui - fin.hppKas - fin.opex,
    produk_terlaris: ins.topProducts.map((p) => `${p.name}: ${p.qty} pcs`),
    bahan_menipis: ins.lowStock.map((l) => l.nama),
    order_telat: lateList,
    deadline_dekat: ins.deadlineAlerts.map((a) => `${a.wo}: ${a.daysLeft} hari lagi`),
  };

  const key = process.env.ANTHROPIC_API_KEY;
  if (key) {
    const sys = "Anda 'Asisten Latitude', asisten bisnis untuk konveksi Latitude Project. Jawab ringkas, ramah, dan membantu dalam Bahasa Indonesia, HANYA berdasarkan DATA yang diberikan. Jangan pernah mengarang angka. Jika pertanyaan di luar data, jawab sebisanya dan arahkan ke menu terkait aplikasi.";
    const messages = [
      ...history.slice(-6).map((m: any) => ({ role: m.role === "user" ? "user" : "assistant", content: String(m.text || "") })),
      { role: "user", content: `DATA TERKINI (JSON):\n${JSON.stringify(ctx, null, 2)}\n\nPERTANYAAN: ${question}` },
    ];
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest", max_tokens: 700, system: sys, messages }),
      });
      if (res.ok) { const d = await res.json(); const text = d?.content?.[0]?.text; if (text) return Response.json({ source: "ai", text }); }
    } catch { /* fall through to rule-based */ }
  }

  return Response.json({ source: "rule", text: answerRule(question, ctx) });
}

function answerRule(q: string, c: any): string {
  const s = q.toLowerCase();
  const has = (...k: string[]) => k.some((x) => s.includes(x));
  if (has("telat", "terlambat", "lewat deadline")) return c.order_telat.length ? `Ada ${c.order_telat.length} order telat:\n• ${c.order_telat.join("\n• ")}` : "Tidak ada order yang telat saat ini. ✅";
  if (has("deadline", "mepet", "segera")) return c.deadline_dekat.length ? `Order mendekati deadline:\n• ${c.deadline_dekat.join("\n• ")}` : "Tidak ada deadline mepet dalam waktu dekat.";
  if (has("omzet", "penjualan", "revenue")) return `Total omzet (penjualan): ${rp(c.omzet)} dari ${c.jumlah_order} order.`;
  if (has("piutang", "belum bayar", "tagihan")) return `Total piutang (belum dibayar): ${rp(c.piutang)}.`;
  if (has("utang", "hutang")) return `Total utang (mis. ke vendor): ${rp(c.utang)}.`;
  if (has("laba", "profit", "untung", "rugi")) return `Laba bersih indikatif: ${rp(c.laba_indikatif)} (pendapatan diakui ${rp(c.pendapatan_diakui)}).`;
  if (has("kas", "arus kas", "cash")) return `Kas masuk ${rp(c.kas_masuk)}, kas keluar ${rp(c.kas_keluar)}, selisih ${rp(c.kas_masuk - c.kas_keluar)}.`;
  if (has("stok", "bahan", "material")) return c.bahan_menipis.length ? `Bahan menipis: ${c.bahan_menipis.join(", ")}. Segera restock ya.` : "Semua stok bahan aman. ✅";
  if (has("produk", "terlaris", "laris", "best")) return c.produk_terlaris.length ? `Produk terlaris:\n• ${c.produk_terlaris.join("\n• ")}` : "Belum ada data produk.";
  if (has("customer", "pelanggan", "lead", "prospek", "konversi")) return `Total customer: ${c.customer}, calon (lead): ${c.lead}, konversi: ${c.konversi_persen}%.`;
  if (has("ringkas", "overview", "kondisi", "bisnis", "hari ini", "gimana", "bagaimana")) return `Ringkasan bisnis: omzet ${rp(c.omzet)} (${c.jumlah_order} order), piutang ${rp(c.piutang)}, laba indikatif ${rp(c.laba_indikatif)}. Order telat: ${c.order_telat.length}, bahan menipis: ${c.bahan_menipis.length}.`;
  return `Aku bisa bantu soal: omzet/penjualan, order telat, deadline, piutang, utang, laba, arus kas, stok bahan, produk terlaris, dan customer/lead.\n\nContoh: "order mana yang telat?", "berapa omzet & laba?", "bahan apa yang menipis?".\n\n(Untuk jawaban AI naratif yang lebih pintar & bebas, aktifkan ANTHROPIC_API_KEY di environment Vercel.)`;
}
