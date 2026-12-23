"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateCustomer, deleteCustomer } from "@/app/(app)/customers/actions";
import { KATEGORI_CUSTOMER } from "@/lib/jenis";
import type { Customer } from "@/lib/types";

export function EditCustomer({ customer }: { customer: Customer }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    setSaved(false);
    start(async () => {
      const res = await updateCustomer(customer.id, fd);
      if (res?.error) setErr(res.error);
      else {
        setSaved(true);
        router.refresh();
      }
    });
  }

  const f = customer;
  return (
    <form onSubmit={onSubmit} className="card max-w-[640px] p-5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field name="nama_pic" label="Nama PIC" def={f.nama_pic} required />
        <Field name="instansi" label="Instansi" def={f.instansi ?? ""} />
        <div className="flex flex-col gap-1.5">
          <label className="label">Kategori</label>
          <select name="kategori" defaultValue={(f as any).kategori ?? ""} className="input">
            <option value="">— pilih —</option>
            {KATEGORI_CUSTOMER.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
        <Field name="whatsapp" label="No. WhatsApp" def={f.whatsapp ?? ""} />
        <Field name="instagram" label="Instagram" def={f.instagram ?? ""} />
        <Field name="lokasi" label="Lokasi" def={f.lokasi ?? ""} />
        <div className="flex flex-col gap-1.5">
          <label className="label">Sumber Lead</label>
          <select name="source" defaultValue={f.source ?? "Instagram"} className="input">
            <option>Instagram</option>
            <option>Referral</option>
            <option>WhatsApp</option>
            <option>TikTok</option>
          </select>
        </div>
        <Field name="produk_minat" label="Produk Diminati" def={f.produk_minat ?? ""} options={PRODUK_OPTS} />
        <Field name="potensi_value" label="Potensi Order (Rp)" type="number" def={String(f.potensi_value ?? 0)} />
        <div className="flex flex-col gap-1.5">
          <label className="label">Status</label>
          <select name="status" defaultValue={f.status} className="input">
            <option value="lead">Lead</option>
            <option value="follow_up">Follow-up</option>
            <option value="deal">Deal</option>
            <option value="lost">Lost</option>
          </select>
        </div>
      </div>

      {err && <div className="mt-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
      {saved && <div className="mt-3 rounded-[10px] bg-[#e5f5ec] px-3 py-2 text-[12.5px] font-semibold text-[#167a42]">Perubahan tersimpan ✓</div>}

      <div className="mt-4 flex justify-between gap-2.5">
        <button
          type="button"
          className="btn !border-[#f0c4c6] !text-[#a5292f]"
          disabled={pending}
          onClick={() => {
            if (!confirm("Hapus customer ini? Tindakan ini tidak bisa dibatalkan.")) return;
            setErr(null);
            start(async () => {
              const res = await deleteCustomer(customer.id);
              if (res?.error) setErr(res.error);
              else router.push("/customers");
            });
          }}
        >
          Hapus Customer
        </button>
        <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">
          {pending ? "Menyimpan…" : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}

const PRODUK_OPTS = ["PDH", "PDL", "Jersey", "Kaos", "Kaos Polo", "Kemeja", "Jaket", "Hoodie", "Sweater", "Rompi", "Almamater", "Seragam", "Totebag", "Topi"];

function Field({ name, label, def, type = "text", required = false, options }: { name: string; label: string; def: string; type?: string; required?: boolean; options?: string[] }) {
  const listId = options ? `edit-${name}-opts` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label className="label">{label}</label>
      <input name={name} type={type} defaultValue={def} required={required} className="input" autoComplete="off" list={listId} />
      {options && (
        <datalist id={listId}>
          {options.map((o) => <option key={o} value={o} />)}
        </datalist>
      )}
    </div>
  );
}
