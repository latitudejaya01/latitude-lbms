import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTransactionStatus, verifySignature } from "@/lib/midtrans";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => null);
  if (!body || !body.order_id) return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });

  const orderId = String(body.order_id);

  // Verifikasi OTORITATIF: tanya status transaksi langsung ke Midtrans (pakai server key).
  // Tidak bergantung pada signature key, jadi lebih andal. Fallback ke signature bila status API gagal.
  const st = await getTransactionStatus(orderId);
  let transaction_status = body.transaction_status;
  let fraud_status = body.fraud_status;
  let gross = body.gross_amount;
  let payment_type = body.payment_type;
  let verified = false;

  if (st.ok) {
    transaction_status = st.status;
    fraud_status = st.fraud;
    gross = st.gross ?? gross;
    payment_type = st.paymentType ?? payment_type;
    verified = true;
  } else if (verifySignature(orderId, String(body.status_code), String(body.gross_amount), String(body.signature_key))) {
    verified = true;
  }

  // Balas 200 agar Midtrans berhenti retry, walau tak bisa diverifikasi (tidak mencatat apa pun).
  if (!verified) return NextResponse.json({ ok: true, recorded: false, reason: "unverified" });

  const success = ["settlement", "capture"].includes(transaction_status) && (fraud_status == null || fraud_status === "accept");
  if (!success) return NextResponse.json({ ok: true, recorded: false, reason: transaction_status });

  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ ok: true, recorded: false, reason: "SUPABASE_SERVICE_ROLE_KEY belum diisi" });

  const ourId = orderId.split(".")[0];
  const amount = Math.round(Number(gross || 0));
  const note = `Midtrans ${orderId}`;

  const { data: existing } = await supabase.from("payments").select("id").eq("order_id", ourId).eq("notes", note).maybeSingle();
  if (existing) return NextResponse.json({ ok: true, recorded: false, reason: "already recorded" });

  const { data: ord } = await supabase.from("orders").select("total").eq("id", ourId).maybeSingle();
  if (!ord) return NextResponse.json({ ok: true, recorded: false, reason: "order not found" });
  const { data: pays } = await supabase.from("payments").select("amount, type").eq("order_id", ourId);
  const paidBefore = ((pays || []) as any[]).filter((p) => p.type !== "refund").reduce((a, p) => a + Number(p.amount || 0), 0);
  const total = Number((ord as any)?.total || 0);
  const type = total > 0 && paidBefore + amount >= total ? "pelunasan" : "dp";
  const method = ["qris", "gopay", "shopeepay"].includes(payment_type) ? "qris" : payment_type === "credit_card" ? "kartu" : "transfer";

  const { error } = await supabase.from("payments").insert({ order_id: ourId, type, amount, method, notes: note });
  if (error) return NextResponse.json({ ok: true, recorded: false, error: error.message });
  return NextResponse.json({ ok: true, recorded: true });
}
