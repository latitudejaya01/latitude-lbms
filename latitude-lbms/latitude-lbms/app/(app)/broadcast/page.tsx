import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { BroadcastTool } from "@/components/broadcast-tool";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const profile = await requireProfile();
  if (!["owner", "marketing", "sales"].includes(profile.role)) redirect("/dashboard");
  const supabase = createClient();

  // Ambil customer (toleran: kolom kategori baru di 0018)
  let custs: any[] = [];
  const full = await supabase.from("customers").select("id, nama_pic, instansi, whatsapp, kategori").order("nama_pic");
  if (full.error) {
    const basic = await supabase.from("customers").select("id, nama_pic, instansi, whatsapp").order("nama_pic");
    custs = (basic.data ?? []) as any[];
  } else {
    custs = (full.data ?? []) as any[];
  }

  const customers = custs.map((c) => ({
    id: c.id as string,
    nama: (c.nama_pic as string) || "",
    instansi: (c.instansi as string) || "",
    whatsapp: (c.whatsapp as string) || "",
    kategori: (c.kategori as string) || "",
  }));

  return (
    <>
      <Topbar title="Broadcast WhatsApp" subtitle="Kirim pesan massal ke banyak customer — gratis, 1 klik per chat" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <BroadcastTool customers={customers} />
      </div>
    </>
  );
}
