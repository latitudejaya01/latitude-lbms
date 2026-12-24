// Konektor WhatsApp gateway (OPSIONAL / berbayar).
// Jika env WA_GATEWAY_TOKEN belum diisi -> fitur auto-kirim mati (configured:false),
// aplikasi otomatis pakai mode tombol 1-ketuk (wa.me). Jadi aman tanpa setup apa pun.
//
// Cara mengaktifkan auto-kirim nanti (di Vercel > Settings > Environment Variables):
//   WA_GATEWAY_TOKEN    = token dari layanan gateway (mis. Fonnte)
//   WA_GATEWAY_PROVIDER = "fonnte" (default) | "custom"
//   WA_GATEWAY_URL      = (hanya untuk provider "custom") endpoint yang menerima { target, message }
//
// Nomor dikirim dalam format 62xxxx.

export type GatewayResult = { configured: boolean; ok: boolean; error?: string };

export function gatewayConfigured(): boolean {
  return !!process.env.WA_GATEWAY_TOKEN;
}

export async function sendWhatsAppViaGateway(phone: string, message: string): Promise<GatewayResult> {
  const token = process.env.WA_GATEWAY_TOKEN;
  if (!token) return { configured: false, ok: false };
  if (!phone) return { configured: true, ok: false, error: "nomor customer kosong/tidak valid" };

  const provider = (process.env.WA_GATEWAY_PROVIDER || "fonnte").toLowerCase();

  try {
    if (provider === "fonnte") {
      const res = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ target: phone, message }).toString(),
      });
      const j: any = await res.json().catch(() => ({}));
      const ok = res.ok && (j?.status === true || j?.status === "true" || !!j?.id || (Array.isArray(j?.id) && j.id.length > 0));
      return ok
        ? { configured: true, ok: true }
        : { configured: true, ok: false, error: String(j?.reason || j?.detail || j?.message || `HTTP ${res.status}`) };
    }

    // provider custom: POST JSON { target, message } ke WA_GATEWAY_URL
    const url = process.env.WA_GATEWAY_URL;
    if (!url) return { configured: true, ok: false, error: "WA_GATEWAY_URL belum diisi untuk provider custom" };
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify({ target: phone, message }),
    });
    return { configured: true, ok: res.ok, error: res.ok ? undefined : `HTTP ${res.status}` };
  } catch (e: any) {
    return { configured: true, ok: false, error: e?.message || "gagal menghubungi gateway" };
  }
}
