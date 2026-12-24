import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { TemplateManager, type Tpl } from "@/components/template-manager";

export const dynamic = "force-dynamic";

export default async function SpecTemplatesPage() {
  const profile = await requireProfile();
  if (!["owner", "sales", "produksi"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  const res = await supabase.from("design_templates").select("id, nama, base_path, jahit, bordir").order("created_at", { ascending: false });
  const needSql = !!res.error;
  const rows = (res.data ?? []) as any[];

  // signed URL base image
  const paths = rows.map((r) => r.base_path).filter(Boolean) as string[];
  const byPath = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("designs").createSignedUrls(paths, 3600);
    for (const s of (signed ?? []) as any[]) if (s?.path && s?.signedUrl) byPath.set(s.path, s.signedUrl);
  }
  const templates: Tpl[] = rows.map((r) => ({
    id: r.id, nama: r.nama, base_path: r.base_path ?? null,
    baseUrl: r.base_path ? (byPath.get(r.base_path) ?? null) : null,
    jahit: Array.isArray(r.jahit) ? r.jahit : [],
    bordir: Array.isArray(r.bordir) ? r.bordir : [],
  }));

  return (
    <>
      <Topbar title="Template Desain per Jenis Produk" subtitle="Base line-art + default jahit & bordir, dipakai ulang tiap order" profile={profile} />
      <div className="w-full max-w-[900px] p-6">
        {needSql && (
          <div className="mb-4 rounded-xl border border-[#f0c0bf] bg-[#fdf1f1] p-4 text-[13px]">
            <b>Perlu 1 langkah SQL dulu.</b> Jalankan migration <code>0024_design_templates.sql</code> di Supabase → SQL Editor agar fitur template aktif. Setelah itu refresh halaman ini.
          </div>
        )}
        <TemplateManager templates={templates} />
      </div>
    </>
  );
}
