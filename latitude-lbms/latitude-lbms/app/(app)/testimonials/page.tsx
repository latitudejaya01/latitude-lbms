import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { TestimonialActions } from "@/components/testimonial-row";
import { tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TestimonialsPage() {
  const profile = await requireProfile();
  if (!["owner", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const { data } = await supabase.from("testimonials").select("id, nama, instansi, rating, pesan, approved, created_at").order("created_at", { ascending: false });
  const rows = (data ?? []) as any[];
  const belum = rows.filter((r) => !r.approved).length;

  return (
    <>
      <Topbar title="Testimoni" subtitle="Ulasan customer" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Testimoni Customer</h2>
          <p className="text-[13px] text-ink-2">Setujui testimoni agar tampil di halaman katalog publik. {belum > 0 && <b>{belum} menunggu persetujuan.</b>} Link untuk customer: <code className="rounded bg-[var(--subtle)] px-1.5 py-0.5">/feedback</code></p>
        </div>

        <div className="space-y-3">
          {rows.map((t) => (
            <div key={t.id} className={"card p-4 " + (t.approved ? "" : "border-l-4 border-l-[#f0b43c]")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[13px] text-[#f0b43c]">{"★".repeat(t.rating ?? 5)}<span className="text-[#dde3ec]">{"★".repeat(5 - (t.rating ?? 5))}</span></div>
                  {t.pesan && <p className="mt-1 text-[13.5px] text-ink">“{t.pesan}”</p>}
                  <div className="mt-1 text-[12px] font-bold">{t.nama}{t.instansi ? <span className="font-normal text-ink-3"> · {t.instansi}</span> : null} <span className="font-normal text-ink-3">· {tgl(t.created_at)}</span></div>
                </div>
              </div>
              <div className="mt-3"><TestimonialActions id={t.id} approved={t.approved} /></div>
            </div>
          ))}
          {rows.length === 0 && <div className="card p-10 text-center text-ink-3">Belum ada testimoni. Bagikan link <b>/feedback</b> ke customer setelah pesanan selesai.</div>}
        </div>
      </div>
    </>
  );
}
