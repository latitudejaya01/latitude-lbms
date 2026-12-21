import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { EditCustomer } from "@/components/edit-customer";
import type { Customer } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CustomerEditPage({ params }: { params: { id: string } }) {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from("customers")
    .select("id, customer_code, nama_pic, instansi, whatsapp, instagram, lokasi, source, produk_minat, potensi_value, status, created_at")
    .eq("id", params.id)
    .single();
  if (!data) notFound();
  const c = data as Customer;

  return (
    <>
      <Topbar title={c.nama_pic} subtitle={`${c.customer_code} · ${c.instansi ?? ""}`} profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <Link href="/customers" className="mb-4 inline-block text-[13px] font-semibold text-teal-2">
          ← Kembali ke daftar customer
        </Link>
        <h2 className="mb-4 text-[20px] font-extrabold">Edit Customer</h2>
        <EditCustomer customer={c} />
      </div>
    </>
  );
}
