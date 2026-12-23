"use client";

import { useState, useTransition } from "react";
import { addCustomer } from "@/app/(app)/customers/actions";
import { KATEGORI_CUSTOMER } from "@/lib/jenis";

// Saran produk (bisa dipilih ATAU diketik manual)
const PRODUK_OPTS = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi"];

export function AddCustomer() {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addCustomer(fd);
      if (res?.error) setErr(res.error);
      else setOpen(false);
    });
  }

  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)}>
        + Tambah Customer
      </button>
      {open && (
        <div
          className="modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-3 sm:p-10"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <form
            onSubmit={onSubmit}
            className="w-full max-w-[560px] modal-pop rounded-2xl bg-[var(--elev)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Tambah Customer Baru</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
              <Field name="nama_pic" label="Nama PIC" required />
              <Field name="instansi" label="Instansi" />
              <div className="flex flex-col gap-1.5">
                <label className="label">Kategori</label>
                <select name="kategori" className="input" defaultValue="">
                  <option value="">— pilih —</option>
                  {KATEGORI_CUSTOMER.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <Field name="whatsapp" label="No. WhatsApp" />
              <Field name="instagram" label="Instagram" />
              <Field name="lokasi" label="Lokasi" />
              <div className="flex flex-col gap-1.5">
                <label className="label">Sumber Lead</label>
                <select name="source" className="input">
                  <option>Instagram</option>
                  <option>Referral</option>
                  <option>WhatsApp</option>
                  <option>TikTok</option>
                </select>
              </div>
              <Field name="produk_minat" label="Produk Diminati" options={PRODUK_OPTS} />
              <Field name="potensi_value" label="Potensi Order (Rp)" type="number" />
              <div className="flex flex-col gap-1.5">
                <label className="label">Status</label>
                <select name="status" className="input">
                  <option value="lead">Lead</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="deal">Deal</option>
                </select>
              </div>
            </div>
            {err && (
              <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">
                {err}
              </div>
            )}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                Batal
              </button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">
                {pending ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Field({ name, label, type = "text", required = false, options }: { name: string; label: string; type?: string; required?: boolean; options?: string[] }) {
  const listId = options ? `${name}-opts` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label className="label">{label}</label>
      <input name={name} type={type} required={required} className="input" autoComplete="off" list={listId} />
      {options && (
        <datalist id={listId}>
          {options.map((o) => <option key={o} value={o} />)}
        </datalist>
      )}
    </div>
  );
}
