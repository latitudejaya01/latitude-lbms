import { NextResponse } from "next/server";
import { getCompany } from "@/lib/company";
import { buildDigest } from "@/lib/digest";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendWhatsAppViaGateway } from "@/lib/wa-gateway";
import { sendEmail } from "@/lib/mailer";
import { normalizePhone } from "@/lib/phone";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  // Keamanan: bila CRON_SECRET diisi, wajib cocok (atau dipanggil Vercel Cron).
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const url = new URL(req.url);
    const auth = req.headers.get("authorization");
    const ok = auth === `Bearer ${secret}` || url.searchParams.get("key") === secret || !!req.headers.get("x-vercel-cron");
    if (!ok) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY belum diisi — auto-ringkasan belum aktif." });

  const company = await getCompany();
  const digest = await buildDigest(supabase as any, company.nama);

  const sent: any[] = [];
  const phone = normalizePhone((company as any).kontak);
  if (phone) { const g = await sendWhatsAppViaGateway(phone, digest.text); if (g.configured) sent.push({ channel: "wa", ok: g.ok, error: g.error ?? null }); }
  if (company.email) { const e = await sendEmail(company.email, `Ringkasan Harian — ${company.nama}`, digest.text); if (e.configured) sent.push({ channel: "email", ok: e.ok, error: e.error ?? null }); }

  return NextResponse.json({ ok: true, counts: { orderTelat: digest.orderTelat, deadlineDekat: digest.deadlineDekat, followUp: digest.followUp, piutang: digest.piutang, stokMenipis: digest.stokMenipis }, sent, note: sent.length ? undefined : "Tidak ada channel aktif (isi WA_GATEWAY_TOKEN dan/atau RESEND_API_KEY untuk auto-kirim)." });
}
