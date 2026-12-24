"use server";

import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { normalizePhone } from "@/lib/phone";
import { sendWhatsAppViaGateway } from "@/lib/wa-gateway";
import { buildAccMessage } from "@/lib/wa-messages";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://latitude-lbms.vercel.app";

export type SendLinksResult = {
  ok: boolean;
  error?: string;
  phone?: string | null; // 62xxxx atau null jika tidak valid
  waLink?: string | null; // link wa.me siap buka (mode 1-ketuk)
  gatewayConfigured?: boolean; // apakah auto-kirim aktif
  gatewaySent?: boolean; // apakah berhasil terkirim otomatis
  gatewayError?: string | null;
};

export async function sendOrderLinksWA(orderId: string): Promise<SendLinksResult> {
  const supabase = createClient();
  const { data: o, error } = await supabase
    .from("orders")
    .select("id, work_order_no, customers(nama_pic, whatsapp)")
    .eq("id", orderId)
    .single();

  if (error || !o) return { ok: false, error: "Order tidak ditemukan." };

  // resi/kurir diambil terpisah (toleran kalau kolom belum ada)
  const { data: ship } = await supabase.from("orders").select("resi, kurir").eq("id", orderId).maybeSingle();

  const cust = (o as any).customers;
  const phone = normalizePhone(cust?.whatsapp);
  const company = await getCompany();

  const message = buildAccMessage({
    namaPic: cust?.nama_pic,
    company: company.nama,
    woNo: (o as any).work_order_no,
    site: SITE,
    id: orderId,
    resi: (ship as any)?.resi ?? null,
    kurir: (ship as any)?.kurir ?? null,
  });

  const waLink = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null;

  // Coba auto-kirim lewat gateway (kalau token diisi). Kalau belum diisi -> configured:false.
  const gw = await sendWhatsAppViaGateway(phone || "", message);

  return {
    ok: true,
    phone,
    waLink,
    gatewayConfigured: gw.configured,
    gatewaySent: gw.ok,
    gatewayError: gw.error ?? null,
  };
}
