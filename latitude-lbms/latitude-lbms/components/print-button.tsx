"use client";

export function PrintBar({ title }: { title: string }) {
  return (
    <div className="no-print mx-auto mb-3 flex max-w-[820px] items-center justify-between px-2">
      <div className="text-[14px] font-extrabold text-navy">{title}</div>
      <div className="flex gap-2">
        <button className="btn" onClick={() => window.close()}>
          Tutup
        </button>
        <button className="btn btn-teal" onClick={() => window.print()}>
          ⎙ Cetak / Simpan PDF
        </button>
      </div>
    </div>
  );
}
