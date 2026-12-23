import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { SizeChartLibrary, type ChartRow } from "@/components/size-chart-library";
import { JENIS_PRODUK } from "@/lib/jenis";

export const dynamic = "force-dynamic";

export default async function SizeChartsPage() {
  const profile = await requireProfile();
  if (!["owner", "produksi", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const { data: rows } = await supabase.from("size_charts").select("jenis, path, keterangan");
  const base = (rows ?? []) as { jenis: string; path: string | null; keterangan: string | null }[];
  const paths = base.map((r) => r.path).filter((p): p is string => !!p);
  const urlByPath = new Map<string, string | null>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
    (signed ?? []).forEach((s) => urlByPath.set(s.path as string, s.signedUrl));
  }
  const byJenis = new Map(base.map((r) => [r.jenis, r]));
  const charts: ChartRow[] = JENIS_PRODUK.map((jenis) => {
    const r = byJenis.get(jenis);
    return { jenis, path: r?.path ?? null, keterangan: r?.keterangan ?? null, signedUrl: r?.path ? urlByPath.get(r.path) ?? null : null };
  });

  return (
    <>
      <Topbar title="Size Chart" subtitle="Pustaka size chart per jenis produk" profile={profile} />
      <div className="w-full max-w-[1180px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Pustaka Size Chart</h2>
          <p className="text-[13px] text-ink-2">Upload size chart sekali per jenis produk. Saat cetak Work Order, sistem otomatis memasukkan size chart yang sesuai dengan jenis pesanannya (mis. pesanan Jersey → size chart Jersey).</p>
        </div>
        <SizeChartLibrary jenisList={JENIS_PRODUK} charts={charts} />
      </div>
    </>
  );
}
