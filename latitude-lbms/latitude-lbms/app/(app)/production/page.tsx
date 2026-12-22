import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { CreateJobButton, JobEditor } from "@/components/production-controls";
import { ProductionKanban, type KanbanJob } from "@/components/production-kanban";
import { tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUS_C: Record<string, string> = {
  antrian: "bg-[#eef1f6] text-ink-2",
  berjalan: "bg-[#e7f0fc] text-[#235aa8]",
  qc: "bg-[#fbf1dc] text-[#8a5e13]",
  selesai: "bg-[#e5f5ec] text-[#167a42]",
  tertunda: "bg-[#fbe7e8] text-[#a5292f]",
};
const QC_C: Record<string, string> = {
  belum: "bg-[#eef1f6] text-ink-2",
  proses: "bg-[#fbf1dc] text-[#8a5e13]",
  lolos: "bg-[#e5f5ec] text-[#167a42]",
  revisi: "bg-[#fbf1dc] text-[#8a5e13]",
  gagal: "bg-[#fbe7e8] text-[#a5292f]",
};

export default async function ProductionPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const canManage = profile.role === "owner" || profile.role === "produksi";

  const [{ data: jobs }, { data: orders }] = await Promise.all([
    supabase
      .from("production_jobs")
      .select("id, order_id, status, progress_pct, current_stage, qc, kendala, deadline, orders(work_order_no, total, customers(instansi, nama_pic))")
      .order("deadline", { ascending: true }),
    supabase
      .from("orders")
      .select("id, work_order_no, deadline, status, customers(instansi, nama_pic)")
      .in("status", ["produksi", "quality_control", "packaging"]),
  ]);

  const jobList = (jobs ?? []) as any[];
  const jobOrderIds = new Set(jobList.map((j) => j.order_id));
  const needJob = (orders ?? []).filter((o: any) => !jobOrderIds.has(o.id));

  const kanbanJobs: KanbanJob[] = jobList.map((j) => ({
    id: j.id,
    status: j.status,
    progress_pct: j.progress_pct ?? 0,
    current_stage: j.current_stage ?? null,
    kendala: j.kendala ?? null,
    qc: j.qc ?? "belum",
    deadline: j.deadline ?? null,
    wo: j.orders?.work_order_no ?? "-",
    customer: j.orders?.customers?.instansi ?? j.orders?.customers?.nama_pic ?? "-",
  }));

  return (
    <>
      <Topbar title="Produksi" subtitle="Pengerjaan & quality control" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <h2 className="mb-1 text-[20px] font-extrabold">Manajemen Produksi</h2>
        <p className="mb-4 text-[13px] text-ink-2">Monitoring progres & QC tiap pekerjaan.</p>

        {needJob.length > 0 && (
          <div className="card mb-4 p-4">
            <h3 className="mb-2 text-[13px] font-extrabold">Order siap diproduksi (belum ada job)</h3>
            <div className="flex flex-col gap-2">
              {needJob.map((o: any) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--subtle)] px-3 py-2 text-[13px]">
                  <span>
                    <b>{o.work_order_no}</b> · {o.customers?.instansi ?? o.customers?.nama_pic} · deadline {tgl(o.deadline)}
                  </span>
                  {canManage && <CreateJobButton orderId={o.id} deadline={o.deadline} />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Papan Kanban */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-layout-kanban text-teal" aria-hidden="true" /> Papan Produksi</h3>
            {canManage && <span className="text-[11.5px] text-ink-3">Seret kartu antar kolom untuk ubah status</span>}
          </div>
          {kanbanJobs.length > 0 ? (
            <ProductionKanban jobs={kanbanJobs} canManage={canManage} />
          ) : (
            <div className="card p-6 text-center text-[13px] text-ink-3">Belum ada job produksi untuk ditampilkan di papan.</div>
          )}
        </div>

        <h3 className="mb-2 mt-6 flex items-center gap-2 text-[14.5px] font-extrabold"><i className="ti ti-table text-teal" aria-hidden="true" /> Detail Produksi</h3>
        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">WO</th>
                <th className="px-[14px] py-3">Pelanggan</th>
                <th className="px-[14px] py-3">Progres</th>
                <th className="px-[14px] py-3">Status</th>
                <th className="px-[14px] py-3">QC</th>
                <th className="px-[14px] py-3">Deadline</th>
                <th className="px-[14px] py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {jobList.map((j) => (
                <tr key={j.id} className="border-t border-[var(--border)] align-top">
                  <td className="px-[14px] py-3 font-bold">{j.orders?.work_order_no}</td>
                  <td className="px-[14px] py-3">{j.orders?.customers?.instansi ?? j.orders?.customers?.nama_pic}</td>
                  <td className="px-[14px] py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-[#eef1f6]">
                        <div className="h-full rounded-full bg-teal" style={{ width: `${j.progress_pct}%` }} />
                      </div>
                      <span className="text-[12px] font-bold">{j.progress_pct}%</span>
                    </div>
                    {j.current_stage && <div className="mt-1 text-[11.5px] text-ink-3">{j.current_stage}</div>}
                    {j.kendala && <div className="mt-1 text-[11.5px] text-[#a5292f]">⚠ {j.kendala}</div>}
                  </td>
                  <td className="px-[14px] py-3"><span className={"badge " + (STATUS_C[j.status] ?? "bg-[#eef1f6]")}>{j.status}</span></td>
                  <td className="px-[14px] py-3"><span className={"badge " + (QC_C[j.qc] ?? "bg-[#eef1f6]")}>{j.qc}</span></td>
                  <td className="px-[14px] py-3">{tgl(j.deadline)}</td>
                  <td className="px-[14px] py-3">{canManage ? <JobEditor job={j} /> : <span className="text-ink-3">—</span>}</td>
                </tr>
              ))}
              {jobList.length === 0 && (
                <tr><td colSpan={7} className="px-[14px] py-10 text-center text-ink-3">Belum ada job produksi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
