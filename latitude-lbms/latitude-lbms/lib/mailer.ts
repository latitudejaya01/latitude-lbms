// Pengirim email (OPSIONAL). Aktif bila RESEND_API_KEY diisi di Vercel. Gratis s/d 100 email/hari di Resend.
export async function sendEmail(to: string, subject: string, text: string): Promise<{ configured: boolean; ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { configured: false, ok: false };
  const from = process.env.MAIL_FROM || "Latitude LBMS <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return { configured: true, ok: res.ok, error: res.ok ? undefined : `HTTP ${res.status}` };
  } catch (e: any) { return { configured: true, ok: false, error: e?.message || "gagal kirim email" }; }
}
