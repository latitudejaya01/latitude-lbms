"use client";

import { useState, useTransition } from "react";
import { updateUserRole, toggleUserActive } from "@/app/(app)/users/actions";
import { ROLE_LABEL } from "@/lib/nav";
import type { UserRole } from "@/lib/types";

type Row = { id: string; full_name: string; role: UserRole; is_active: boolean };
const ROLES: UserRole[] = ["owner", "finance", "marketing", "sales", "produksi", "gudang"];

export function UsersManager({ rows, meId }: { rows: Row[]; meId: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function changeRole(id: string, role: string) {
    setMsg(null);
    start(async () => {
      const res = await updateUserRole(id, role);
      setMsg(res?.error ? "Gagal: " + res.error : "Peran diperbarui ✓");
    });
  }
  function toggle(id: string, active: boolean) {
    setMsg(null);
    start(async () => {
      const res = await toggleUserActive(id, active);
      setMsg(res?.error ? "Gagal: " + res.error : active ? "Diaktifkan ✓" : "Dinonaktifkan ✓");
    });
  }

  return (
    <div className="card overflow-x-auto">
      {msg && <div className="border-b border-[var(--border)] px-4 py-2 text-[12.5px] text-ink-2">{msg}</div>}
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
            <th className="px-[14px] py-3">Nama</th>
            <th className="px-[14px] py-3">Peran</th>
            <th className="px-[14px] py-3">Status</th>
            <th className="px-[14px] py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <tr key={u.id} className="border-t border-[var(--border)]">
              <td className="px-[14px] py-3 font-bold">
                {u.full_name}
                {u.id === meId && <span className="ml-2 text-[11px] font-normal text-ink-3">(kamu)</span>}
              </td>
              <td className="px-[14px] py-3">
                <select
                  className="input !w-auto !py-1.5 text-[12.5px]"
                  defaultValue={u.role}
                  disabled={pending}
                  onChange={(e) => changeRole(u.id, e.target.value)}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                  ))}
                </select>
              </td>
              <td className="px-[14px] py-3">
                <span className={"badge " + (u.is_active ? "bg-[#e5f5ec] text-[#167a42]" : "bg-[#fbe7e8] text-[#a5292f]")}>
                  {u.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </td>
              <td className="px-[14px] py-3 text-right">
                <button
                  className="btn !py-1.5 text-[12px] disabled:opacity-60"
                  disabled={pending || u.id === meId}
                  onClick={() => toggle(u.id, !u.is_active)}
                >
                  {u.is_active ? "Nonaktifkan" : "Aktifkan"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
