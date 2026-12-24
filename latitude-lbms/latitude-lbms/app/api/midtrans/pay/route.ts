import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { createSnap, midtransConfigured } from "@/lib/midtrans";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!midtransConfigured()) return NextResponse.json({ ok: false, configured: false, error: "Pembayaran online belum diaktifkan." });
  const { orderId, kind } = await req.json().catch(() => ({} as any));
  if (!orderId) return NextResponse.json({ ok: false, error: "orderId kosong" }, { status: 400 });

  const supabase = createPublicClient();
  const { data: inv } = await supabase.rpc("get_public_invoice", { p_id: orderId });
  if (!inv) return NextResponse.json({ ok: false, error: "Invoice tidak ditemukan" }, { status: 404 });

  const total = Number((inv as any).total || 0);
  const paid = Number((inv as any).paid || 0);
  const sisa = Math.max(0, total - paid);
  if (sisa <= 0) return NextResponse.json({ ok: false, error: "Sudah lunas" });

  let amount = kind === "dp" ? Math.max(0, Math.round(total * 0.5) - paid) : sisa;
  if (amount <= 0) amount = sisa;
  amount = Math.min(amount, sisa);

  const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://latitude-lbms.vercel.app";
  const midOrderId = `${orderId}.${Date.now().toString(36)}`; // "<uuid>.<suffix>" -> webhook ambil sebelum titik
  const r = await createSnap({
    orderId: midOrderId, gross: amount,
    name: (inv as any).nama_pic, item: `Pembayaran ${(inv as any).work_order_no}`,
    finishUrl: `${SITE}/invoice/${orderId}`,
  });
  if (!r.ok) return NextResponse.json({ ok: false, error: r.error }, { status: 502 });
  return NextResponse.json({ ok: true, redirect_url: r.redirect_url, amount });
}
