"use client";

import { useState, useTransition } from "react";
import { setCustomerMarketing } from "@/app/(app)/customers/actions";

export function CustomerMarketingEditor({
  customerId,
  initial,
  orderCount,
}: {
  customerId: string;
  initial: string | null;
  orderCount: number;
}) {
  const [val, setVal] = useState(initial ?? "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function save() {
    setErr(null);
    setMsg(null);
    start(async () => {
      const res = await setCustomerMarketing(customerId, val);
      if (res?.error) setErr(res.error);
      else setMsg("Tersimpan ✓");
    });
  }

  return (
    <div className="card p-[18px]">
      <h3 className="mb-1 text-[14.5px] font-extrabold">Marketing / Sales (project dari siapa)</h3>
      <p className="mb-3 text-[11.5px] text-ink-3">
        Nama sales/marketing yang membawa project ini. Dipakai untuk laporan <b>Kinerja Sales</b>.
        {orderCount > 0
          ? ` Menyimpan akan menerapkan ke semua ${orderCount} order customer ini.`
          : " Customer ini belum punya order — isi akan tersimpan saat order pertama dibuat."}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="mis. Zhafran / Ihsan"
          className="input flex-1"
        />
        <button onClick={save} disabled={pending || orderCount === 0} className="btn btn-teal disabled:opacity-60">
          {pending ? "Menyimpan…" : "Simpan"}
        </button>
        {val && (
          <button
            onClick={() => { setVal(""); }}
            type="button"
            className="btn"
            title="Kosongkan lalu klik Simpan untuk menghapus"
          >
            Hapus
          </button>
        )}
      </div>
      {msg && <div className="mt-2 text-[12px] font-semibold text-teal-2">{msg}</div>}
      {err && <div className="mt-2 text-[12px] font-semibold text-[#a5292f]">{err}</div>}
    </div>
  );
}
