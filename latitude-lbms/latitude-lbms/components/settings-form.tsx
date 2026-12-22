"use client";

import { useState, useTransition } from "react";
import { saveCompany } from "@/app/(app)/settings/actions";
import type { Company } from "@/lib/company";

function Field({ name, label, defaultValue, placeholder }: { name: string; label: string; defaultValue?: string; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="label">{label}</label>
      <input name={name} defaultValue={defaultValue ?? ""} placeholder={placeholder} className="input" />
    </div>
  );
}

export function SettingsForm({ company }: { company: Company }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setMsg(null);
    start(async () => {
      const res = await saveCompany(fd);
      setMsg(res?.error ? "Gagal: " + res.error : "Tersimpan ✓ — dokumen WO & Invoice akan memakai data ini.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Identitas Perusahaan</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field name="nama" label="Nama Perusahaan" defaultValue={company.nama} />
          <Field name="tagline" label="Tagline" defaultValue={company.tagline} placeholder="Konveksi & Custom Apparel" />
          <div className="sm:col-span-2"><Field name="alamat" label="Alamat" defaultValue={company.alamat} /></div>
          <Field name="kota" label="Kota / Kode Pos" defaultValue={company.kota} />
          <Field name="kontak" label="Kontak / WhatsApp" defaultValue={company.kontak} />
          <Field name="email" label="Email" defaultValue={company.email} />
          <Field name="instagram" label="Instagram" defaultValue={company.instagram} placeholder="@latitude.project" />
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Rekening Pembayaran</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <Field name="bank_name" label="Nama Bank" defaultValue={company.bank_name} placeholder="BCA" />
          <Field name="bank_no" label="Nomor Rekening" defaultValue={company.bank_no} />
          <Field name="bank_atasnama" label="Atas Nama" defaultValue={company.bank_atasnama} />
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">Tampil di WO & Invoice saat dikirim ke customer.</p>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Target & Komisi</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field name="target_bulanan" label="Target Omzet Bulanan (Rp)" defaultValue={company.target_bulanan ? String(company.target_bulanan) : ""} placeholder="contoh: 20000000" />
          <Field name="komisi_persen" label="Komisi Sales (%)" defaultValue={company.komisi_persen ? String(company.komisi_persen) : ""} placeholder="contoh: 2.5" />
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">Target muncul di Dashboard sebagai progress. Komisi dipakai di menu Kinerja Sales (estimasi dari omzet).</p>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Keamanan Pendaftaran</h3>
        <Field name="signup_code" label="Kode Undangan (untuk daftar akun tim)" defaultValue={company.signup_code} placeholder="contoh: LATITUDE2026" />
        <p className="mt-2 text-[11.5px] text-ink-3">
          Tim yang mau daftar harus memasukkan kode ini. Kosongkan untuk <b>menutup pendaftaran</b> sepenuhnya.
          Ganti kode kapan saja agar hanya orang yang kamu beri kode yang bisa mendaftar.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">
          {pending ? "Menyimpan…" : "Simpan Pengaturan"}
        </button>
        {msg && <span className="text-[12.5px] text-ink-2">{msg}</span>}
      </div>
    </form>
  );
}
