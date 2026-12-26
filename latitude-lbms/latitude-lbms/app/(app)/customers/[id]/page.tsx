import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { EditCustomer } from "@/components/edit-customer";
import { CustomerMarketingEditor } from "@/components/customer-marketing-editor";
import { WaButton } from "@/components/wa-button";
import { FollowUpPanel } from "@/components/followup-panel";
import { CopyLinkButton } from "@/components/copy-link-button";
import { CopyTextButton } from "@/components/copy-text-button";
import { loyaltyTier } from "@/lib/loyalty";
import { getCompany } from "@/lib/company";
import { rp, tgl } from "@/lib/format";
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

  // Kategori (toleran: kolom baru 0018) untuk prefill form edit
  const { data: kc } = await supabase.from("customers").select("kategori").eq("id", params.id).maybeSingle();
  if (kc) (c as any).kategori = (kc as any).kategori ?? null;

  const { data: orderData } = await supabase
    .from("orders")
    .select("id, work_order_no, status, order_date, deadline, total, admin_marketing")
    .eq("customer_id", params.id)
    .order("order_date", { ascending: false });
  const orders = (orderData ?? []) as { id: string; work_order_no: string; status: string; order_date: string; deadline: string | null; total: number; admin_marketing?: string | null }[];
  const totalBelanja = orders.reduce((a, o) => a + Number(o.total ?? 0), 0);
  // Marketing saat ini: utamakan kolom customer (toleran), fallback order terbaru yang terisi
  let custMarketing: string | null = null;
  { const { data: cm } = await supabase.from("customers").select("marketing").eq("id", params.id).maybeSingle(); custMarketing = (String((cm as any)?.marketing ?? "").trim()) || null; }
  const currentMarketing = custMarketing ?? ((orders.find((o) => (o.admin_marketing ?? "").trim())?.admin_marketing ?? "").trim() || null);

  // Data follow-up (toleran: kolom baru 0022)
  const { data: fu } = await supabase.from("customers").select("last_follow_up, next_follow_up, follow_up_note").eq("id", params.id).maybeSingle();
  const followUpC = {
    id: c.id,
    nama_pic: c.nama_pic,
    instansi: c.instansi ?? null,
    whatsapp: c.whatsapp ?? null,
    produk_minat: (c as any).produk_minat ?? null,
    status: c.status,
    last_follow_up: (fu as any)?.last_follow_up ?? null,
    next_follow_up: (fu as any)?.next_follow_up ?? null,
    follow_up_note: (fu as any)?.follow_up_note ?? null,
  };

  const company = await getCompany();
  const waText =
    `Halo ${c.nama_pic || "Kak"} 👋\n\nDari *${company.nama}*. ` +
    `Terima kasih sudah mempercayakan kebutuhan konveksinya kepada kami 🙏`;

  return (
    <>
      <Topbar title={c.nama_pic} subtitle={`${c.customer_code} · ${c.instansi ?? ""}`} profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/customers" className="inline-block text-[13px] font-semibold text-teal-2">
            ← Kembali ke daftar customer
          </Link>
          {c.whatsapp && (
            <WaButton phone={c.whatsapp} text={waText} label="💬 Chat WhatsApp" variant="teal" />
          )}
        </div>
        <h2 className="mb-4 text-[20px] font-extrabold">Edit Customer</h2>
        <EditCustomer customer={c} />

        <div className="mt-6">
          <CustomerMarketingEditor customerId={c.id} initial={currentMarketing} orderCount={orders.length} />
        </div>

        <div className="mt-6 card flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {(() => { const t = loyaltyTier(totalBelanja); return (
              <span className="rounded-full px-3 py-1.5 text-[12.5px] font-extrabold text-white" style={{ background: t.color }}>{t.emoji} {t.name}</span>
            ); })()}
            <div className="text-[12px] text-ink-2">Total belanja <b className="text-ink">{rp(totalBelanja)}</b> · {orders.length} order</div>
          </div>
          <CopyLinkButton path={`/portal/${c.id}`} label="🔗 Link Portal Pelanggan" />
        </div>

        <div className="mt-3 card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-ink-3">Kode Referral</div>
              <div className="text-[16px] font-extrabold text-teal-2">{c.customer_code}</div>
            </div>
            <CopyTextButton
              className="btn btn-teal text-[12px]"
              label="📋 Salin ajakan referral"
              text={`Halo! Aku langganan konveksi di ${company.nama}. Kalau kamu mau pesan (seragam, jersey, kaos, dll), pakai kode referral *${c.customer_code}* ya biar sama-sama dapat benefit 🙌 Pesan di: latitude-lbms.vercel.app/daftar`}
            />
          </div>
          <p className="mt-2 text-[11px] text-ink-3">Bagikan kode ini ke customer agar mereka mengajak teman. Sebutkan kodenya saat teman memesan untuk dicatat sebagai referral.</p>
        </div>

        <div className="mt-6">
          <h3 className="mb-2 text-[14.5px] font-extrabold">Follow-up WhatsApp</h3>
          <FollowUpPanel c={followUpC} company={company.nama} />
        </div>

        <div className="mt-6 card">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-[18px] py-[15px]">
            <h3 className="text-[14.5px] font-extrabold">Riwayat Order</h3>
            <div className="text-[12px] text-ink-2">
              {orders.length} order · total belanja <b className="text-ink">{rp(totalBelanja)}</b>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
                  <th className="px-[14px] py-3">Work Order</th>
                  <th className="px-[14px] py-3">Tanggal</th>
                  <th className="px-[14px] py-3">Status</th>
                  <th className="px-[14px] py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-[var(--border)] hover:bg-teal/5">
                    <td className="px-[14px] py-3 font-bold">
                      <Link href={`/orders/${o.id}`} className="text-teal-2 hover:underline">{o.work_order_no}</Link>
                    </td>
                    <td className="px-[14px] py-3 text-ink-2">{tgl(o.order_date)}</td>
                    <td className="px-[14px] py-3">{o.status}</td>
                    <td className="px-[14px] py-3 text-right font-bold">{rp(o.total)}</td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={4} className="px-[14px] py-8 text-center text-ink-3">Belum ada order dari customer ini.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
