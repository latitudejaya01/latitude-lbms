import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { buildDigest } from "@/lib/digest";
import { Topbar } from "@/components/topbar";
import { DigestActions } from "@/components/digest-actions";
import { normalizePhone } from "@/lib/phone";

export const dynamic = "force-dynamic";

export default async function DigestPage() {
  const profile = await requireProfile();
  if (!["owner", "sales", "marketing"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const company = await getCompany();
  const d = await buildDigest(supabase as any, company.nama);
  const phone = normalizePhone((company as any).kontak);
  const waLink = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(d.text)}` : null;

  const items = [
    { label: "Order Telat", val: d.orderTelat, color: "#ef6a6a" },
    { label: "Deadline ≤ 2 hari", val: d.deadlineDekat, color: "#eab54a" },
    { label: "Follow-up jatuh tempo", val: d.followUp, color: "#5aa0ef" },
    { label: "Piutang jatuh tempo", val: d.piutang, color: "#a98cf0" },
    { label: "Stok menipis", val: d.stokMenipis, color: "#2bb6a3" },
  ];
  const semuaAman = items.every((i) => i.val === 0);
  const tgl = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

  return (
    <>
      <Topbar title="Ringkasan Harian" subtitle="Rekap penting hari ini" profile={profile} />
      <div className="w-full max-w-[900px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Ringkasan Hari Ini</h2>
          <p className="text-[13px] text-ink-3">{tgl}</p>
        </div>

        {semuaAman ? (
          <div className="card mb-4 border-l-4" style={{ borderColor: "#2bb6a3" }}>
            <div className="text-[15px] font-extrabold">Semua aman 🎉</div>
            <p className="text-[12.5px] text-ink-3">Tidak ada yang mendesak hari ini.</p>
          </div>
        ) : (
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            {items.filter((i) => i.val > 0).map((i) => (
              <div key={i.label} className="card">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
                  <span className="text-[11.5px] font-semibold text-ink-2">{i.label}</span>
                </div>
                <div className="mt-1 text-[26px] font-extrabold" style={{ color: i.color }}>{i.val}</div>
              </div>
            ))}
          </div>
        )}

        <div className="card mb-4">
          <h3 className="mb-2 text-[13px] font-extrabold">Teks ringkasan (siap dibagikan)</h3>
          <pre className="whitespace-pre-wrap rounded-lg bg-[var(--soft)] p-3 text-[12px] leading-relaxed text-ink">{d.text}</pre>
          <div className="mt-3"><DigestActions waLink={waLink} text={d.text} /></div>
        </div>

        <div className="rounded-xl border border-[#cdeee8] bg-[#e7f7f4] px-4 py-3 text-[12px] text-[#215c54]">
          <b>Auto-kirim tiap pagi (opsional):</b> ringkasan ini bisa dikirim otomatis jam 07:00 ke WhatsApp/email owner tanpa buka aplikasi.
          Aktifkan dengan mengisi di Vercel: <b>SUPABASE_SERVICE_ROLE_KEY</b> + salah satu channel
          (<b>RESEND_API_KEY</b> untuk email gratis, atau <b>WA_GATEWAY_TOKEN</b> untuk WhatsApp). Tanpa itu, cukup buka halaman ini tiap pagi.
        </div>
      </div>
    </>
  );
}
