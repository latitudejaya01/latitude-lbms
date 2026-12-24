"use client";

import { useMemo, useState } from "react";
import { normalizePhone } from "@/lib/phone";

type Cust = { id: string; nama: string; instansi: string; whatsapp: string; kategori: string };

const TEMPLATES: { label: string; text: string }[] = [
  { label: "Promo", text: "Halo {nama} 👋\n\nAda promo spesial dari Latitude Project untuk {instansi} bulan ini. Konveksi seragam, jaket, & PDH dengan harga terbaik + gratis desain.\n\nMau kami kirimkan katalog & pricelist-nya? 😊" },
  { label: "Re-order", text: "Halo {nama} 👋\n\nTerima kasih sudah pernah order di Latitude Project. Mau order lagi untuk {instansi}? Kami siap bantu dengan kualitas yang sama 👕\n\nBalas chat ini ya, nanti kami bantu hitungkan." },
  { label: "Info", text: "Halo {nama} 👋\n\nInfo dari Latitude Project: kami buka pemesanan untuk periode berikutnya. Slot terbatas — kalau {instansi} ada rencana order, boleh amankan jadwalnya dari sekarang 🙏" },
];

function fill(text: string, c: Cust) {
  return text
    .replaceAll("{nama}", c.nama || "Kak")
    .replaceAll("{instansi}", c.instansi || "tim Anda");
}

export function BroadcastTool({ customers }: { customers: Cust[] }) {
  const [msg, setMsg] = useState(TEMPLATES[0].text);
  const [kat, setKat] = useState("semua");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sent, setSent] = useState<Set<string>>(new Set());

  const withWa = useMemo(() => customers.filter((c) => normalizePhone(c.whatsapp)), [customers]);
  const kategoriList = useMemo(() => Array.from(new Set(withWa.map((c) => c.kategori).filter(Boolean))).sort(), [withWa]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return withWa.filter((c) => {
      if (kat !== "semua" && (c.kategori || "") !== kat) return false;
      if (term && !(`${c.nama} ${c.instansi}`.toLowerCase().includes(term))) return false;
      return true;
    });
  }, [withWa, kat, q]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => selected.has(c.id));

  function toggle(id: string) {
    setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function toggleAll() {
    setSelected((s) => {
      const n = new Set(s);
      if (allFilteredSelected) filtered.forEach((c) => n.delete(c.id));
      else filtered.forEach((c) => n.add(c.id));
      return n;
    });
  }

  const selectedList = useMemo(() => customers.filter((c) => selected.has(c.id)), [customers, selected]);
  const pending = selectedList.filter((c) => !sent.has(c.id));

  function waLink(c: Cust) {
    const phone = normalizePhone(c.whatsapp);
    return `https://wa.me/${phone}?text=${encodeURIComponent(fill(msg, c))}`;
  }
  function openAndMark(c: Cust) {
    window.open(waLink(c), "_blank", "noopener,noreferrer");
    setSent((s) => new Set(s).add(c.id));
  }
  function openNext() {
    const next = pending[0];
    if (next) openAndMark(next);
  }

  const noWa = customers.length - withWa.length;

  return (
    <div className="space-y-5">
      {/* Pesan */}
      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold">1. Tulis Pesan</h2>
          <div className="flex gap-1">
            {TEMPLATES.map((t) => (
              <button key={t.label} onClick={() => setMsg(t.text)} className="rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-ink-2 hover:bg-[var(--bg-2)]">{t.label}</button>
            ))}
          </div>
        </div>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={6} className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[14px] outline-none focus:border-[#2bb6a3]" />
        <p className="mt-1.5 text-[11.5px] text-ink-3">Gunakan <code className="rounded bg-[var(--bg-2)] px-1">{"{nama}"}</code> &amp; <code className="rounded bg-[var(--bg-2)] px-1">{"{instansi}"}</code> — otomatis diganti per customer.</p>
      </div>

      {/* Pilih penerima */}
      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-extrabold">2. Pilih Penerima <span className="text-[12px] font-normal text-ink-3">({selected.size} dipilih)</span></h2>
          <div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama / instansi…" className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#2bb6a3]" />
            <select value={kat} onChange={(e) => setKat(e.target.value)} className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] outline-none">
              <option value="semua">Semua kategori</option>
              {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
        </div>
        <div className="mb-2 flex items-center gap-3 text-[12px]">
          <button onClick={toggleAll} className="rounded-md bg-[#2bb6a3] px-3 py-1.5 font-bold text-[#06201c]">{allFilteredSelected ? "Batal pilih semua" : `Pilih semua (${filtered.length})`}</button>
          {noWa > 0 && <span className="text-ink-3">{noWa} customer tanpa nomor WA (dilewati)</span>}
        </div>
        <div className="max-h-[300px] overflow-y-auto rounded-lg border border-[var(--border)]">
          {filtered.length === 0 && <div className="p-6 text-center text-[13px] text-ink-3">Tidak ada customer cocok.</div>}
          {filtered.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-3 border-b border-[var(--border)] px-3 py-2 text-[13px] last:border-0 hover:bg-[var(--bg-2)]">
              <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="h-4 w-4 accent-[#2bb6a3]" />
              <span className="flex-1">
                <b>{c.nama || "-"}</b>{c.instansi && <span className="text-ink-3"> · {c.instansi}</span>}
                {c.kategori && <span className="ml-2 rounded bg-[var(--bg-2)] px-1.5 py-0.5 text-[10px] text-ink-3">{c.kategori}</span>}
              </span>
              {sent.has(c.id) && <span className="text-[11px] font-bold text-[#167a42]">✓ terkirim</span>}
            </label>
          ))}
        </div>
      </div>

      {/* Kirim */}
      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold">3. Kirim</h2>
          <div className="text-[12px] text-ink-2">{sent.size}/{selected.size} terkirim</div>
        </div>
        {selected.size === 0 ? (
          <p className="text-[13px] text-ink-3">Pilih dulu penerimanya di atas.</p>
        ) : (
          <>
            <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-2)]">
              <div className="h-full bg-[#2bb6a3] transition-all" style={{ width: `${selected.size ? (sent.size / selected.size) * 100 : 0}%` }} />
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              <button onClick={openNext} disabled={pending.length === 0} className="rounded-xl bg-[#25D366] px-4 py-2.5 text-[14px] font-extrabold text-white disabled:opacity-50">
                {pending.length === 0 ? "Semua terkirim ✓" : `Buka WA berikutnya (${pending.length} tersisa)`}
              </button>
              {sent.size > 0 && <button onClick={() => setSent(new Set())} className="rounded-xl border border-[var(--border)] px-3 py-2.5 text-[13px] font-semibold text-ink-2">Reset status</button>}
            </div>
            <p className="mb-2 text-[11.5px] text-ink-3">Klik tombol di atas untuk membuka chat WhatsApp satu per satu (pesan sudah terisi otomatis), lalu tekan kirim di WhatsApp. Atau buka manual per baris:</p>
            <div className="max-h-[260px] space-y-1 overflow-y-auto">
              {selectedList.map((c) => (
                <div key={c.id} className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-[13px]">
                  <span className="flex-1 truncate">{c.nama}{c.instansi && <span className="text-ink-3"> · {c.instansi}</span>}</span>
                  {sent.has(c.id) && <span className="text-[11px] font-bold text-[#167a42]">✓</span>}
                  <button onClick={() => openAndMark(c)} className="rounded-md bg-[#25D366] px-2.5 py-1 text-[11.5px] font-bold text-white">Buka WA</button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
