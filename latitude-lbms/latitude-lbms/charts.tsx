import { rpc } from "@/lib/format";

// Grafik area (tren) — SVG murni, dirender di server, tanpa dependensi.
export function AreaChart({ points }: { points: { label: string; value: number }[] }) {
  const w = 540;
  const h = 150;
  const padX = 10;
  const top = 12;
  const bottom = 24;
  const n = Math.max(points.length, 1);
  const max = Math.max(1, ...points.map((p) => p.value));
  const x = (i: number) => padX + (i * (w - 2 * padX)) / Math.max(1, n - 1);
  const y = (v: number) => top + (1 - v / max) * (h - top - bottom);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${x(0).toFixed(1)},${(h - bottom).toFixed(1)} ${line} ${x(n - 1).toFixed(1)},${(h - bottom).toFixed(1)}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" preserveAspectRatio="none" role="img" aria-label="Tren penjualan">
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2bb6a3" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2bb6a3" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={padX} x2={w - padX} y1={top + g * (h - top - bottom)} y2={top + g * (h - top - bottom)} stroke="#1c2740" strokeWidth="1" />
      ))}
      {points.length > 1 && <polygon className="chart-area" points={area} fill="url(#areaFill)" />}
      {points.length > 1 && <polyline className="chart-line" points={line} fill="none" stroke="#2bb6a3" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {points.map((p, i) => (
        <circle key={i} className="chart-dot" style={{ animationDelay: `${0.6 + i * 0.08}s` }} cx={x(i)} cy={y(p.value)} r="3.2" fill="var(--surface)" stroke="#2bb6a3" strokeWidth="2" />
      ))}
      {points.map((p, i) => (
        <text key={"t" + i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="10.5" fill="#7f8ea6">{p.label}</text>
      ))}
    </svg>
  );
}

// Daftar bar horizontal — untuk status order / perbandingan.
export function BarList({ items }: { items: { label: string; value: number; display?: string; color?: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <div key={it.label}>
          <div className="mb-1.5 flex items-center justify-between text-[12px]">
            <span className="text-ink-2">{it.label}</span>
            <span className="font-bold text-ink">{it.display ?? it.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
            <div className="bar-fill h-2 rounded-full" style={{ width: `${Math.max(3, (it.value / max) * 100)}%`, background: it.color ?? "#2bb6a3" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Donut sederhana untuk komposisi (mis. arus kas).
export function CashflowBars({ masuk, keluar }: { masuk: number; keluar: number }) {
  return (
    <BarList
      items={[
        { label: "Kas Masuk", value: masuk, display: rpc(masuk), color: "#2bb6a3" },
        { label: "Kas Keluar", value: keluar, display: rpc(keluar), color: "#ef6b6b" },
      ]}
    />
  );
}
