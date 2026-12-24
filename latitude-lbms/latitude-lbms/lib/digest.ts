// Ringkasan harian: hitung hal-hal penting hari ini dari database.
import type { SupabaseClient } from "@supabase/supabase-js";

const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

export type Digest = {
  tanggal: string;
  orderTelat: number;
  deadlineDekat: number;
  followUp: number;
  piutang: number;
  piutangNilai: number;
  stokMenipis: number;
  stokNama: string[];
  text: string;
};

const rp = (n: number) => "Rp " + Math.round(Number(n || 0)).toLocaleString("id-ID");

export async function buildDigest(supabase: SupabaseClient, companyName: string): Promise<Digest> {
  const today = new Date().toISOString().slice(0, 10);
  const d2 = new Date(); d2.setDate(d2.getDate() + 2);
  const in2 = d2.toISOString().slice(0, 10);

  const [{ data: orders }, { data: pays }] = await Promise.all([
    supabase.from("orders").select("id, status, deadline, total, due_date").order("order_date", { ascending: false }),
    supabase.from("payments").select("order_id, amount"),
  ]);
  const paidBy = new Map<string, number>();
  for (const p of (pays ?? []) as any[]) paidBy.set(p.order_id, (paidBy.get(p.order_id) ?? 0) + Number(p.amount ?? 0));
  const active = ((orders ?? []) as any[]).filter((o) => !DELIVERED.includes(o.status));

  const orderTelat = active.filter((o) => o.deadline && o.deadline < today).length;
  const deadlineDekat = active.filter((o) => o.deadline && o.deadline >= today && o.deadline <= in2).length;
  const piutangList = active.filter((o) => (o.due_date ? o.due_date <= today : false) && (paidBy.get(o.id) ?? 0) < Number(o.total ?? 0));
  const piutang = piutangList.length;
  const piutangNilai = piutangList.reduce((a, o) => a + (Number(o.total ?? 0) - (paidBy.get(o.id) ?? 0)), 0);

  // Follow-up jatuh tempo (toleran kolom 0022)
  let followUp = 0;
  { const { data } = await supabase.from("customers").select("next_follow_up, status"); if (data) followUp = (data as any[]).filter((c) => c.next_follow_up && c.next_follow_up <= today && c.status !== "lost" && c.status !== "deal").length; }

  // Stok menipis (toleran)
  let stokMenipis = 0; const stokNama: string[] = [];
  {
    const [{ data: mats }, { data: inv }] = await Promise.all([
      supabase.from("materials").select("id, nama"),
      supabase.from("inventory").select("material_id, qty_on_hand, min_stock"),
    ]);
    if (mats && inv) {
      const im = new Map<string, { q: number; m: number }>();
      for (const i of inv as any[]) im.set(i.material_id, { q: Number(i.qty_on_hand ?? 0), m: Number(i.min_stock ?? 0) });
      for (const m of mats as any[]) { const s = im.get(m.id); if (s && s.q <= s.m) { stokMenipis++; if (stokNama.length < 6) stokNama.push(m.nama); } }
    }
  }

  const tgl = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  const semuaAman = orderTelat + deadlineDekat + followUp + piutang + stokMenipis === 0;

  const text =
    `*Ringkasan Harian — ${companyName}*\n${tgl}\n\n` +
    (semuaAman
      ? `Semua aman — tidak ada yang mendesak hari ini. 🎉`
      : `${orderTelat > 0 ? `🔴 Order telat: *${orderTelat}*\n` : ""}` +
        `${deadlineDekat > 0 ? `🟡 Deadline ≤ 2 hari: *${deadlineDekat}*\n` : ""}` +
        `${followUp > 0 ? `💬 Follow-up jatuh tempo: *${followUp}*\n` : ""}` +
        `${piutang > 0 ? `💰 Piutang jatuh tempo: *${piutang}* (${rp(piutangNilai)})\n` : ""}` +
        `${stokMenipis > 0 ? `📦 Stok menipis: *${stokMenipis}*${stokNama.length ? ` (${stokNama.join(", ")})` : ""}\n` : ""}`) +
    `\nBuka aplikasi: latitude-lbms.vercel.app`;

  return { tanggal: today, orderTelat, deadlineDekat, followUp, piutang, piutangNilai, stokMenipis, stokNama, text };
}
