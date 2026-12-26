"use client";

import { useState, useTransition } from "react";
import { setOrderMarketing } from "@/app/(app)/orders/actions";

export function OrderMarketingEditor({ orderId, initial }: { orderId: string; initial: string | null }) {
  const [val, setVal] = useState(initial ?? "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function save() {
    setErr(null);
    setMsg(null);
    start(async () => {
      const res = await setOrderMarketing(orderId, val);
      if (res?.error) setErr(res.error);
      else setMsg("Tersimpan ✓");
    });
  }

  return (
    <div className="card p-[18px]">
      <h3 className="mb-1 text-[14.5px] font-extrabold">Marketing / Sales order ini</h3>
      <p className="mb-3 text-[11.5px] text-ink-3">
        Isi/ubah sendiri siapa marketing project ini. Langsung masuk laporan <b>Kinerja Sales</b> (tak perlu menunggu isian customer).
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={val}
          onChange={(e) => { setVal(e.target.value); setMsg(null); }}
          placeholder="mis. Ihsan"
          className="input flex-1"
        />
        <button onClick={save} disabled={pending} className="btn btn-teal disabled:opacity-60">
          {pending ? "Menyimpan…" : "Simpan"}
        </button>
        {val && (
          <button onClick={() => setVal("")} type="button" className="btn" title="Kosongkan lalu Simpan untuk menghapus">Hapus</button>
        )}
      </div>
      {msg && <div className="mt-2 text-[12px] font-semibold text-teal-2">{msg}</div>}
      {err && <div className="mt-2 text-[12px] font-semibold text-[#a5292f]">{err}</div>}
    </div>
  );
}
