"use client";

import * as XLSX from "xlsx";

type Col = { key: string; label: string };

export function ExportListButton({
  rows,
  columns,
  filename,
  title,
  label = "⬇ Excel",
}: {
  rows: Record<string, any>[];
  columns: Col[];
  filename: string;
  title: string;
  label?: string;
}) {
  function download() {
    const header = columns.map((c) => c.label);
    const body = rows.map((r) => columns.map((c) => r[c.key] ?? ""));
    const ws = XLSX.utils.aoa_to_sheet([[title], [], header, ...body]);
    ws["!cols"] = columns.map(() => ({ wch: 18 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, filename.replace("{date}", stamp));
  }
  return (
    <button type="button" onClick={download} className="btn">{label}</button>
  );
}
