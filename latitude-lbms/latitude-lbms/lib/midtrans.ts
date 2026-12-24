import crypto from "crypto";

// Integrasi Midtrans (OPSIONAL). Aktif bila MIDTRANS_SERVER_KEY diisi di Vercel.
// Sandbox default; set MIDTRANS_IS_PRODUCTION="true" untuk live.
function serverKey() { return (process.env.MIDTRANS_SERVER_KEY || "").trim(); }
export function midtransConfigured() { return !!serverKey(); }
export function midtransProduction() { return (process.env.MIDTRANS_IS_PRODUCTION || "").trim().toLowerCase() === "true"; }
function apiBase() { return midtransProduction() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com"; }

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
    const res = await fetch(apiBase() + "/snap/v1/transactions", {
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

export function verifySignature(orderId: string, statusCode: string, grossAmount: string, signature: string): boolean {
  // Midtrans baru menandatangani notifikasi dengan Signature Secret Key; sistem lama pakai Server Key.
  // Coba keduanya agar kompatibel.
  const candidates = [process.env.MIDTRANS_SIGNATURE_KEY, process.env.MIDTRANS_SERVER_KEY]
    .map((k) => (k || "").trim())
    .filter(Boolean);
  for (const key of candidates) {
    const h = crypto.createHash("sha512").update(orderId + statusCode + grossAmount + key).digest("hex");
    if (h === signature) return true;
  }
  return false;
}
