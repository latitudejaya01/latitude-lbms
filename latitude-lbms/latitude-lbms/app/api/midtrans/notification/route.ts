import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifySignature } from "@/lib/midtrans";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false }, { status: 400 });

  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status, payment_type } = body;
  if (!verifySignature(String(order_id), String(status_code), String(gross_amount), String(signature_key)))
    return NextResponse.json({ ok: false, error: "invalid signature" }, { status: 403 });

  const success = ["settlement", "capture"].includes(transaction_status) && (fraud_status === undefined || fraud_status === "accept");
  if (!success) return NextResponse.json({ ok: true, recorded: false, reason: transaction_status });

  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ ok: true, recorded: false, reason: "SERVICE_ROLE_KEY belum diisi" });

  const ourId = String(order_id).split(".")[0];
  const amount = Math.round(Number(gross_amount || 0));
  const note = `Midtrans ${order_id}`;

  // Idempotensi: jangan dobel catat
  const { data: existing } = await supabase.from("payments").select("id").eq("order_id", ourId).eq("notes", note).maybeSingle();
  if (existing) return NextResponse.json({ ok: true, recorded: false, reason: "already recorded" });

  const { data: ord } = await supabase.from("orders").select("total").eq("id", ourId).maybeSingle();
  const { data: pays } = await supabase.from("payments").select("amount, type").eq("order_id", ourId);
  const paidBefore = ((pays || []) as any[]).filter((p) => p.type !== "refund").reduce((a, p) => a + Number(p.amount || 0), 0);
  const total = Number((ord as any)?.total || 0);
  const type = total > 0 && paidBefore + amount >= total ? "pelunasan" : "dp";
  const method = ["qris", "gopay", "shopeepay"].includes(payment_type) ? "qris" : payment_type === "credit_card" ? "kartu" : "transfer";

  const { error } = await supabase.from("payments").insert({ order_id: ourId, type, amount, method, notes: note });
  if (error) return NextResponse.json({ ok: true, recorded: false, error: error.message });
  return NextResponse.json({ ok: true, recorded: true });
}
