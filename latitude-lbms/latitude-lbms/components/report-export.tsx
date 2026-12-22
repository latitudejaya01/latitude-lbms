"use client";

import * as XLSX from "xlsx";

export type ReportRow = {
  label: string;
  omzet: number;
  masuk: number;
  keluar: number;
  laba: number;
};

export function ReportExport({ rows, title }: { rows: ReportRow[]; title: string }) {
  function downloadExcel() {
    const header = ["Bulan", "Omzet Order", "Kas Masuk", "Kas Keluar", "Laba Kas"];
    const body = rows.map((r) => [r.label, r.omzet, r.masuk, r.keluar, r.laba]);
    const total = [
      "TOTAL",
      rows.reduce((a, r) => a + r.omzet, 0),
      rows.reduce((a, r) => a + r.masuk, 0),
      rows.reduce((a, r) => a + r.keluar, 0),
      rows.reduce((a, r) => a + r.laba, 0),
    ];
    const ws = XLSX.utils.aoa_to_sheet([[title], [], header, ...body, total]);
    ws["!cols"] = [{ wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan");
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `laporan-keuangan-${stamp}.xlsx`);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={downloadExcel} className="btn btn-teal">⬇ Download Excel</button>
      <button type="button" onClick={() => window.print()} className="btn">🖨 Cetak / PDF</button>
    </div>
  );
}
