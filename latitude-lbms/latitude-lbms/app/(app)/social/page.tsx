import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { AddPost, PostStatus } from "@/components/social-forms";
import { ConfirmDelete } from "@/components/confirm-delete";
import { deletePost } from "@/app/(app)/social/actions";
import { tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

const PLAT_C: Record<string, string> = {
  instagram: "bg-teal/15 text-teal-2",
  tiktok: "bg-[#f0e9fc] text-[#7c3aed]",
  facebook: "bg-[#e7f0fc] text-[#235aa8]",
  lainnya: "bg-[#eef1f6] text-ink-2",
};

export default async function SocialPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("social_media_posts")
    .select("id, platform, title, caption, scheduled_at, status")
    .order("scheduled_at", { ascending: false });
  const rows = (data ?? []) as any[];

  const counts = {
    terjadwal: rows.filter((r) => r.status === "terjadwal" || r.status === "draft" || r.status === "review").length,
    published: rows.filter((r) => r.status === "published").length,
  };

  return (
    <>
      <Topbar title="Social Media" subtitle="Kalender konten" profile={profile} />
      <div className="w-full max-w-[1360px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Social Media Management</h2>
            <p className="text-[13px] text-ink-2">Rencanakan & pantau konten.</p>
          </div>
          <AddPost />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="card p-[18px]"><div className="text-[12.5px] font-bold text-ink-2">Dalam Antrian</div><div className="mt-2 text-[22px] font-extrabold">{counts.terjadwal}</div></div>
          <div className="card p-[18px]"><div className="text-[12.5px] font-bold text-ink-2">Published</div><div className="mt-2 text-[22px] font-extrabold text-teal-2">{counts.published}</div></div>
          <div className="card p-[18px]"><div className="text-[12.5px] font-bold text-ink-2">Total Konten</div><div className="mt-2 text-[22px] font-extrabold">{rows.length}</div></div>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                <th className="px-[14px] py-3">Tanggal</th>
                <th className="px-[14px] py-3">Platform</th>
                <th className="px-[14px] py-3">Judul / Caption</th>
                <th className="px-[14px] py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border)] align-top">
                  <td className="px-[14px] py-3">{tgl(p.scheduled_at)}</td>
                  <td className="px-[14px] py-3"><span className={"badge capitalize " + (PLAT_C[p.platform] ?? "bg-[#eef1f6]")}>{p.platform}</span></td>
                  <td className="px-[14px] py-3"><b>{p.title}</b>{p.caption && <div className="text-[11.5px] text-ink-3">{p.caption}</div>}</td>
                  <td className="px-[14px] py-3"><div className="flex items-center gap-3"><PostStatus id={p.id} status={p.status} /><ConfirmDelete action={deletePost.bind(null, p.id)} confirmText={`Hapus konten "${p.title}"?`} /></div></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="px-[14px] py-10 text-center text-ink-3">Belum ada konten.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
