"use client";

import * as XLSX from "xlsx";

export type Sheet = {
  name: string;
  title: string;
  columns: { key: string; label: string }[];
  rows: Record<string, any>[];
};

export function ReportWorkbook({
  sheets,
  filename,
  label = "⬇ Download Analisis Lengkap (Excel)",
}: {
  sheets: Sheet[];
  filename: string;
  label?: string;
}) {
  function download() {
    const wb = XLSX.utils.book_new();
    for (const s of sheets) {
      const header = s.columns.map((c) => c.label);
      const body = s.rows.map((r) => s.columns.map((c) => r[c.key] ?? ""));
      const ws = XLSX.utils.aoa_to_sheet([[s.title], [], header, ...body]);
      ws["!cols"] = s.columns.map(() => ({ wch: 20 }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    XLSX.writeFile(wb, filename.replace("{date}", new Date().toISOString().slice(0, 10)));
  }
  return (
    <button type="button" onClick={download} className="btn btn-teal">{label}</button>
  );
}
