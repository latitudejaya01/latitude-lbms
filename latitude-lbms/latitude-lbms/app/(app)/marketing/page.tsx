import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddProspect, AddCampaign, ProspectStatus } from "@/components/marketing-forms";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CampaignEditButton } from "@/components/campaign-edit-button";
import { deleteCampaign, deleteProspect } from "@/app/(app)/marketing/actions";
import { rpc, tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const [{ data: prospects }, { data: campaigns }] = await Promise.all([
    supabase.from("prospects").select("id, nama, tipe, kontak, status, next_followup").order("next_followup", { ascending: true }),
    supabase.from("marketing_campaigns").select("id, nama, channel, budget, status, start_date, end_date").order("created_at", { ascending: false }),
  ]);
  const ps = (prospects ?? []) as any[];
  const cs = (campaigns ?? []) as any[];

  const funnel = [
    { l: "Prospek", n: ps.length, c: "#2f6fd0" },
    { l: "Pendekatan", n: ps.filter((p) => p.status === "pendekatan").length, c: "#2bb6a3" },
    { l: "Negosiasi", n: ps.filter((p) => p.status === "negosiasi").length, c: "#e7b24c" },
    { l: "Deal", n: ps.filter((p) => p.status === "deal").length, c: "#1f9d57" },
  ];
  const fmax = Math.max(...funnel.map((f) => f.n), 1);

  return (
    <>
      <Topbar title="Marketing" subtitle="Prospek & kampanye" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Marketing Management</h2>
            <p className="text-[13px] text-ink-2">Database prospek kampus/organisasi/perusahaan & kampanye.</p>
          </div>
          <div className="flex gap-2"><AddCampaign /><AddProspect /></div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Funnel Konversi</h3>
            <div className="flex flex-col gap-2">
              {funnel.map((f) => (
                <div key={f.l} className="flex items-center gap-3">
                  <span className="w-24 flex-none text-[12.5px] font-bold text-ink-2">{f.l}</span>
                  <div className="flex h-8 items-center rounded-lg px-3 font-extrabold text-white" style={{ width: `${(f.n / fmax) * 100}%`, minWidth: 54, background: f.c }}>
                    {f.n}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Kampanye</h3>
            <table className="w-full text-[13px]">
              <tbody>
                {cs.map((c) => (
                  <tr key={c.id} className="border-t border-[var(--border)] first:border-0">
                    <td className="py-2.5"><b>{c.nama}</b><div className="text-[11.5px] text-ink-3">{c.channel}</div></td>
                    <td className="py-2.5 text-right">{rpc(c.budget)}</td>
                    <td className="py-2.5 text-right"><span className="badge bg-[#e7f0fc] text-[#235aa8]">{c.status}</span></td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <CampaignEditButton c={c} />
                      <ConfirmDelete action={deleteCampaign.bind(null, c.id)} confirmText={`Hapus kampanye "${c.nama}"?`} />
                    </td>
                  </tr>
                ))}
                {cs.length === 0 && <tr><td className="py-6 text-center text-ink-3">Belum ada kampanye.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-x-auto">
          <div className="border-b border-[var(--border)] px-[18px] py-[15px]"><h3 className="text-[14.5px] font-extrabold">Database Prospek</h3></div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Prospek</th>
                <th className="px-[14px] py-3">Tipe</th>
                <th className="px-[14px] py-3">Kontak</th>
                <th className="px-[14px] py-3">Follow-up</th>
                <th className="px-[14px] py-3">Status</th>
                <th className="px-[14px] py-3"></th>
              </tr>
            </thead>
            <tbody>
              {ps.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border)]">
                  <td className="px-[14px] py-3 font-bold">{p.nama}</td>
                  <td className="px-[14px] py-3 capitalize text-ink-2">{p.tipe}</td>
                  <td className="px-[14px] py-3">{p.kontak}</td>
                  <td className="px-[14px] py-3">{tgl(p.next_followup)}</td>
                  <td className="px-[14px] py-3"><ProspectStatus id={p.id} status={p.status} /></td>
                  <td className="px-[14px] py-3 text-right"><ConfirmDelete action={deleteProspect.bind(null, p.id)} confirmText={`Hapus prospek "${p.nama}"?`} /></td>
                </tr>
              ))}
              {ps.length === 0 && <tr><td colSpan={6} className="px-[14px] py-10 text-center text-ink-3">Belum ada prospek.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
