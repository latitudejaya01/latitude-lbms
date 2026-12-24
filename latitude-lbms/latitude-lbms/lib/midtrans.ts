import crypto from "crypto";

// Integrasi Midtrans (OPSIONAL). Aktif bila MIDTRANS_SERVER_KEY diisi di Vercel.
function serverKey() { return (process.env.MIDTRANS_SERVER_KEY || "").trim(); }
export function midtransConfigured() { return !!serverKey(); }
export function midtransProduction() { return (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true"; }
function appBase() { return midtransProduction() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com"; }
function apiBase() { return midtransProduction() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com"; }

export async function createSnap(opts: { orderId: string; gross: number; name?: string; item?: string; finishUrl?: string }): Promise<{ ok: boolean; token?: string; redirect_url?: string; error?: string }> {
  const key = serverKey();
  if (!key) return { ok: false, error: "MIDTRANS_SERVER_KEY belum diisi" };
  const auth = Buffer.from(key + ":").toString("base64");
  const gross = Math.round(opts.gross);
  const body: any = {
    transaction_details: { order_id: opts.orderId, gross_amount: gross },
    item_details: [{ id: "bayar", price: gross, quantity: 1, name: (opts.item || "Pembayaran").slice(0, 50) }],
    customer_details: { first_name: (opts.name || "Pelanggan").slice(0, 50) },
  };
  if (opts.finishUrl) body.callbacks = { finish: opts.finishUrl };
  try {
    const res = await fetch(appBase() + "/snap/v1/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: "Basic " + auth },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let j: any = {}; try { j = JSON.parse(text); } catch { /* non-json */ }
    if (!res.ok) {
      const detail = Array.isArray(j?.error_messages) ? j.error_messages.join(", ") : (j?.error_message || (text ? text.slice(0, 160) : ""));
      return { ok: false, error: `HTTP ${res.status}${detail ? ": " + detail : ""}` };
    }
    return { ok: true, token: j.token, redirect_url: j.redirect_url };
  } catch (e: any) { return { ok: false, error: e?.message || "gagal menghubungi Midtrans" }; }
}

// Tanya status transaksi langsung ke Midtrans (pakai server key). Otoritatif & tidak butuh signature.
export async function getTransactionStatus(orderId: string): Promise<{ ok: boolean; status?: string; fraud?: string; gross?: string; paymentType?: string; error?: string }> {
  const key = serverKey();
  if (!key) return { ok: false, error: "no server key" };
  const auth = Buffer.from(key + ":").toString("base64");
  try {
    const res = await fetch(`${apiBase()}/v2/${encodeURIComponent(orderId)}/status`, {
      method: "GET",
      headers: { Accept: "application/json", Authorization: "Basic " + auth },
    });
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true, status: j.transaction_status, fraud: j.fraud_status, gross: j.gross_amount, paymentType: j.payment_type };
  } catch (e: any) { return { ok: false, error: e?.message || "gagal cek status" }; }
}

export function verifySignature(orderId: string, statusCode: string, grossAmount: string, signature: string): boolean {
  const candidates = [process.env.MIDTRANS_SIGNATURE_KEY, process.env.MIDTRANS_SERVER_KEY]
    .map((k) => (k || "").trim())
    .filter(Boolean);
  for (const key of candidates) {
    const h = crypto.createHash("sha512").update(orderId + statusCode + grossAmount + key).digest("hex");
    if (h === signature) return true;
  }
  return false;
}
