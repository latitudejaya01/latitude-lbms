import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { Topbar } from "@/components/topbar";
import { FollowUpPanel, type FollowUpCustomer } from "@/components/followup-panel";

export const dynamic = "force-dynamic";

const COLS = "id, nama_pic, instansi, whatsapp, produk_minat, status, last_follow_up, next_follow_up, follow_up_note";

export default async function FollowUpPage() {
  const profile = await requireProfile();
  if (!["owner", "sales", "marketing"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();
  const company = await getCompany();

  // Toleran bila kolom follow-up belum dibuat (SQL 0022 belum dijalankan)
  let custs: FollowUpCustomer[] = [];
  let needSql = false;
  {
    const { data, error } = await supabase.from("customers").select(COLS).order("created_at", { ascending: false });
    if (error) {
      needSql = true;
      const { data: base } = await supabase.from("customers").select("id, nama_pic, instansi, whatsapp, produk_minat, status").order("created_at", { ascending: false });
      custs = ((base ?? []) as any[]).map((c) => ({ ...c, last_follow_up: null, next_follow_up: null, follow_up_note: null }));
    } else {
      custs = (data ?? []) as any[];
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const used = new Set<string>();
  const take = (pred: (c: FollowUpCustomer) => boolean) =>
    custs.filter((c) => !used.has(c.id) && pred(c)).map((c) => (used.add(c.id), c));

  // Prioritas (urut): jatuh tempo -> lead baru -> sedang follow-up -> customer lama (reorder)
  const jatuhTempo = take((c) => !!c.next_follow_up && c.next_follow_up <= today && c.status !== "lost" && c.status !== "deal");
  const leadBaru = take((c) => c.status === "lead" && !c.last_follow_up);
  const sedang = take((c) => c.status === "follow_up" || c.status === "lead");
  const reorder = take((c) => c.status === "deal");

  const Section = ({ title, hint, color, rows }: { title: string; hint: string; color: string; rows: FollowUpCustomer[] }) => (
    <div className="mb-5">
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
        <h3 className="text-[14px] font-extrabold text-[var(--navy)]">{title}</h3>
        <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-bold text-ink-3">{rows.length}</span>
        <span className="hidden text-[11.5px] text-ink-3 sm:inline">· {hint}</span>
      </div>
      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-5 text-center text-[12.5px] text-ink-3">Tidak ada.</div>
      ) : (
        <div className="grid gap-2.5 md:grid-cols-2">
          {rows.map((c) => <FollowUpPanel key={c.id} c={c} company={company.nama} />)}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Topbar title="Follow-up WA" subtitle="Hubungi & rawat customer secara teratur" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Follow-up Customer</h2>
          <p className="text-[13px] text-ink-3">Pilih template chat yang pas → kirim via WhatsApp 1 ketukan → catat hasilnya biar tidak ada yang terlewat.</p>
        </div>

        {needSql && (
          <div className="mb-4 rounded-xl border border-[#f0d7a0] bg-[#fdf6e7] px-4 py-3 text-[12.5px] text-[#8a6412]">
            <b>Catatan:</b> fitur pencatatan jadwal & catatan follow-up butuh <b>SQL 0022</b> dijalankan di Supabase.
            Template chat tetap bisa dipakai sekarang; pencatatan hasil aktif setelah SQL dijalankan.
          </div>
        )}

        <Section title="🔴 Perlu dihubungi (jadwal jatuh tempo)" hint="sudah waktunya di-follow-up lagi" color="#e05b4a" rows={jatuhTempo} />
        <Section title="🟡 Lead baru belum dihubungi" hint="sapa & kenalkan" color="#eab54a" rows={leadBaru} />
        <Section title="🔵 Sedang di-follow-up" hint="dorong sampai closing" color="#5aa0ef" rows={sedang} />
        <Section title="🟢 Customer lama (ajak order lagi)" hint="reorder & repeat" color="#2bb6a3" rows={reorder} />

        {custs.length === 0 && (
          <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center text-ink-3">
            Belum ada customer. Data akan muncul otomatis dari form pendaftaran atau input manual di menu Customer.
          </div>
        )}
      </div>
    </>
  );
}
