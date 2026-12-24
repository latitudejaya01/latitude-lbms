import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function serverKey() { return (process.env.MIDTRANS_SERVER_KEY || "").trim(); }
function production() { return (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true"; }
function apiBase() { return production() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com"; }

// Sinkron manual + diagnosa. Buka di browser:
//   /api/midtrans/sync?order_id=<ORDER ID dari dashboard Midtrans>
// Langsung tanya status ke Midtrans (pakai server key), lalu catat pembayaran bila sukses.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const orderId = (url.searchParams.get("order_id") || "").trim();

  const key = serverKey();
  const diag: any = {
    env: {
      hasServerKey: !!key,
      serverKeyLen: key.length,
      production: production(),
      apiBase: apiBase(),
      hasServiceRole: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
      hasSignatureKey: !!(process.env.MIDTRANS_SIGNATURE_KEY || "").trim(),
    },
  };

  if (!orderId) return NextResponse.json({ ...diag, hint: "Tambahkan ?order_id=<ORDER ID dari dashboard Midtrans>" });
  if (!key) return NextResponse.json({ ...diag, error: "MIDTRANS_SERVER_KEY belum diisi di Vercel" });

  // --- Tanya status langsung ke Midtrans ---
  const auth = Buffer.from(key + ":").toString("base64");
  let httpStatus = 0;
  let mt: any = {};
  try {
    const res = await fetch(`${apiBase()}/v2/${encodeURIComponent(orderId)}/status`, {
      method: "GET",
      headers: { Accept: "application/json", Authorization: "Basic " + auth },
    });
    httpStatus = res.status;
    mt = await res.json().catch(() => ({}));
  } catch (e: any) {
    return NextResponse.json({ ...diag, statusApi: { error: e?.message || "gagal menghubungi Midtrans" } });
  }

  diag.statusApi = {
    httpStatus,
    transaction_status: mt?.transaction_status ?? null,
    status_code: mt?.status_code ?? null,
    status_message: typeof mt?.status_message === "string" ? mt.status_message.slice(0, 160) : null,
    fraud_status: mt?.fraud_status ?? null,
    payment_type: mt?.payment_type ?? null,
    gross_amount: mt?.gross_amount ?? null,
  };

  if (httpStatus === 401) {
    return NextResponse.json({ ...diag, recorded: false, reason: "401 Unauthorized — server key belum punya izin 'cek status' (Core API). Perlu tambah izin di key Midtrans." });
  }
  if (httpStatus === 404) {
    return NextResponse.json({ ...diag, recorded: false, reason: "404 — order_id tidak ditemukan di Midtrans. Salin ulang Order ID dari dashboard." });
  }
  if (httpStatus !== 200) {
    return NextResponse.json({ ...diag, recorded: false, reason: `HTTP ${httpStatus} dari Midtrans` });
  }

  const transaction_status = mt?.transaction_status;
  const fraud_status = mt?.fraud_status;
  const success = ["settlement", "capture"].includes(transaction_status) && (fraud_status == null || fraud_status === "accept");
  if (!success) return NextResponse.json({ ...diag, recorded: false, reason: `status pembayaran: ${transaction_status}` });

  // --- Catat ke database (idempoten) ---
  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ ...diag, recorded: false, reason: "SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel" });

  const ourId = orderId.split(".")[0];
  const amount = Math.round(Number(mt?.gross_amount || 0));
  const note = `Midtrans ${orderId}`;
  const payment_type = mt?.payment_type;

  const { data: existing } = await supabase.from("payments").select("id").eq("order_id", ourId).eq("notes", note).maybeSingle();
  if (existing) return NextResponse.json({ ...diag, recorded: false, reason: "sudah pernah dicatat sebelumnya (tidak dobel)" });

  const { data: ord } = await supabase.from("orders").select("total").eq("id", ourId).maybeSingle();
  if (!ord) return NextResponse.json({ ...diag, recorded: false, reason: "order tidak ditemukan di database (cek Order ID)" });

  const { data: pays } = await supabase.from("payments").select("amount, type").eq("order_id", ourId);
  const paidBefore = ((pays || []) as any[]).filter((p) => p.type !== "refund").reduce((a, p) => a + Number(p.amount || 0), 0);
  const total = Number((ord as any)?.total || 0);
  const type = total > 0 && paidBefore + amount >= total ? "pelunasan" : "dp";
  const method = ["qris", "gopay", "shopeepay"].includes(payment_type) ? "qris" : payment_type === "credit_card" ? "kartu" : "transfer";

  const { error } = await supabase.from("payments").insert({ order_id: ourId, type, amount, method, notes: note });
  if (error) return NextResponse.json({ ...diag, recorded: false, error: error.message });

  return NextResponse.json({ ...diag, recorded: true, amount, type, method });
}
