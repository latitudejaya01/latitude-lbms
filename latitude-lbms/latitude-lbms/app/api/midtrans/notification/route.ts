import { NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTransactionStatus } from "@/lib/midtrans";
export const dynamic = "force-dynamic";

function sha512(s: string) { return crypto.createHash("sha512").update(s).digest("hex"); }

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => null);
  if (!body || !body.order_id) return NextResponse.json({ ok: false, error: "bad request" }, { status: 400 });

  const orderId = String(body.order_id);
  const statusCode = String(body.status_code ?? "");
  const grossAmount = String(body.gross_amount ?? "");
  const receivedSig = String(body.signature_key ?? "");

  // --- Verifikasi via SIGNATURE (utama) ---
  // signature = sha512(order_id + status_code + gross_amount + KEY)
  // Midtrans (akses key granular) menandatangani pakai Signature Secret Key.
  const sigKey = (process.env.MIDTRANS_SIGNATURE_KEY || "").trim();
  const srvKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
  const base = orderId + statusCode + grossAmount;
  const compSig = sigKey ? sha512(base + sigKey) : "";
  const compSrv = srvKey ? sha512(base + srvKey) : "";
  let verified = receivedSig !== "" && (receivedSig === compSig || receivedSig === compSrv);

  let transaction_status = body.transaction_status;
  let fraud_status = body.fraud_status;
  let gross = body.gross_amount;
  let payment_type = body.payment_type;

  // --- Fallback: Status API (hanya jika server key punya izin; di sandbox ini 403) ---
  if (!verified) {
    const st = await getTransactionStatus(orderId);
    if (st.ok) {
      transaction_status = st.status;
      fraud_status = st.fraud;
      gross = st.gross ?? gross;
      payment_type = st.paymentType ?? payment_type;
      verified = true;
    }
  }

  // Balas 200 selalu agar Midtrans berhenti retry. Sertakan diagnosa bila belum terverifikasi.
  if (!verified) {
    return NextResponse.json({
      ok: true, recorded: false, reason: "unverified",
      debug: {
        order_id: orderId, status_code: statusCode, gross_amount: grossAmount,
        received_sig_prefix: receivedSig.slice(0, 16),
        computed_with_signature_key: compSig.slice(0, 16),
        computed_with_server_key: compSrv.slice(0, 16),
        hasSignatureKey: !!sigKey, hasServerKey: !!srvKey,
      },
    });
  }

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
  return NextResponse.json({ ok: true, recorded: true, amount, type, method });
}
