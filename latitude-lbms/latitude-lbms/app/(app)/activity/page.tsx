import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";

export const dynamic = "force-dynamic";

const ICON: Record<string, { e: string; c: string }> = {
  buat: { e: "➕", c: "bg-[#e5f5ec] text-[#167a42]" },
  ubah: { e: "✏️", c: "bg-[#e7f0fc] text-[#235aa8]" },
  hapus: { e: "🗑️", c: "bg-[#fbe7e8] text-[#a5292f]" },
  bayar: { e: "💰", c: "bg-[#fbf1dc] text-[#8a5e13]" },
  status: { e: "🔄", c: "bg-[#f3e8fc] text-[#7b3fa0]" },
};

function waktu(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function ActivityPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();

  const { data } = await supabase
    .from("activity_log")
    .select("id, user_name, action, entity, label, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as any[];

  return (
    <>
      <Topbar title="Riwayat Aktivitas" subtitle="Catatan siapa melakukan apa & kapan" profile={profile} />
      <div className="w-full max-w-[900px] p-6">
        <h2 className="mb-1 text-[20px] font-extrabold">Riwayat Aktivitas</h2>
        <p className="mb-4 text-[13px] text-ink-2">200 aktivitas terakhir. Membantu memantau tindakan tim pada data.</p>

        <div className="card divide-y divide-[var(--border)]">
          {rows.map((r) => {
            const ic = ICON[r.action] ?? { e: "•", c: "bg-[#eef1f6] text-ink-2" };
            return (
              <div key={r.id} className="flex items-start gap-3 px-[18px] py-3">
                <span className={"flex h-8 w-8 flex-none items-center justify-center rounded-lg text-[14px] " + ic.c}>{ic.e}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px]">
                    <b>{r.user_name ?? "Seseorang"}</b>{" "}
                    <span className="text-ink-2">{r.action} {r.entity}</span>
                  </div>
                  <div className="truncate text-[12.5px] text-ink-2">{r.label}</div>
                </div>
                <div className="flex-none text-[11px] text-ink-3">{waktu(r.created_at)}</div>
              </div>
            );
          })}
          {rows.length === 0 && (
            <div className="px-[18px] py-12 text-center text-[13px] text-ink-3">Belum ada aktivitas tercatat. Riwayat mulai terisi setelah SQL 0009 dijalankan & tim beraktivitas.</div>
          )}
        </div>
      </div>
    </>
  );
}
