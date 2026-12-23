"use client";

type Fin = { label: string; omzet: number; masuk: number; keluar: number; laba: number };
type Yr = { tahun: string; omzet: number; masuk: number; keluar: number; laba: number };
type Prod = { produk: string; qty: number; omzet: number };
type Cust = { nama: string; instansi: string; status: string; order: number; belanja: number };

export type ReportData = {
  company: string;
  instagram: string;
  email: string;
  months: Fin[];
  years: Yr[];
  produk: Prod[];
  topCust: Cust[];
  segmen: { kategori: string; omzet: number; order: number; customer: number }[];
  statusCount: Record<string, number>;
  kpi: { totalOmzet: number; aov: number; repeatRate: number; konversi: number; pipeline: number; totalCustomer: number; totalOrder: number; busiest: string };
  insights: string[];
};

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const rpFull = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const rpShort = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return "Rp " + (n / 1e9).toFixed(1).replace(".", ",") + " M";
  if (a >= 1e6) return "Rp " + (n / 1e6).toFixed(1).replace(".", ",") + " jt";
  if (a >= 1e3) return "Rp " + Math.round(n / 1e3) + " rb";
  return "Rp " + Math.round(n);
};

function buildHtml(d: ReportData): string {
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const maxOmzet = Math.max(1, ...d.months.map((m) => m.omzet));
  const maxProduk = Math.max(1, ...d.produk.map((p) => p.omzet));
  const maxStatus = Math.max(1, ...Object.values(d.statusCount));
  const statusColor: Record<string, string> = { deal: "#2bb6a3", lead: "#6aa8ff", follow_up: "#f0b43c", lost: "#e06a6a" };

  const kpiCard = (label: string, target: number, prefix: string, suffix: string, accent: string) =>
    `<div class="kpi reveal"><div class="kpi-l">${esc(label)}</div><div class="kpi-v" style="color:${accent}"><span class="count" data-target="${target}" data-prefix="${prefix}" data-suffix="${suffix}">0</span></div></div>`;

  const monthCols = d.months.map((m) => {
    const h = Math.round((m.omzet / maxOmzet) * 100);
    return `<div class="col-wrap"><div class="col-val">${m.omzet ? rpShort(m.omzet) : ""}</div><div class="col" style="--h:${h}%" title="${esc(m.label)}: ${rpFull(m.omzet)}"></div><div class="col-lbl">${esc(m.label.replace(" ", "\n"))}</div></div>`;
  }).join("");

  const prodBars = d.produk.slice(0, 8).map((p, i) => {
    const w = Math.round((p.omzet / maxProduk) * 100);
    return `<div class="bar-row reveal" style="--d:${i * 0.07}s"><div class="bar-lbl">${esc(p.produk)} <span class="muted">(${p.qty} pcs)</span></div><div class="bar-track"><div class="bar-fill" style="--w:${w}%"></div></div><div class="bar-num">${rpShort(p.omzet)}</div></div>`;
  }).join("") || `<p class="muted">Belum ada data produk.</p>`;

  const maxSeg = Math.max(1, ...d.segmen.map((s) => s.omzet));
  const segBars = d.segmen.slice(0, 8).map((s, i) => {
    const w = Math.round((s.omzet / maxSeg) * 100);
    return `<div class="bar-row reveal" style="--d:${i * 0.07}s"><div class="bar-lbl">${esc(s.kategori)} <span class="muted">(${s.order} order)</span></div><div class="bar-track"><div class="bar-fill" style="--w:${w}%;background:linear-gradient(90deg,#6aa8ff,#2f6fd0)"></div></div><div class="bar-num">${rpShort(s.omzet)}</div></div>`;
  }).join("") || `<p class="muted">Belum ada data.</p>`;

  const statusBars = Object.entries(d.statusCount).map(([k, v], i) => {
    const w = Math.round((v / maxStatus) * 100);
    const c = statusColor[k] ?? "#8a97ab";
    return `<div class="bar-row reveal" style="--d:${i * 0.07}s"><div class="bar-lbl" style="text-transform:capitalize">${esc(k.replace("_", " "))}</div><div class="bar-track"><div class="bar-fill" style="--w:${w}%;background:${c}"></div></div><div class="bar-num">${v}</div></div>`;
  }).join("") || `<p class="muted">Belum ada data customer.</p>`;

  const yearRows = d.years.map((y) => `<tr><td class="b">${esc(y.tahun)}</td><td class="r">${rpFull(y.omzet)}</td><td class="r up">${rpFull(y.masuk)}</td><td class="r dn">${rpFull(y.keluar)}</td><td class="r b ${y.laba < 0 ? "dn" : ""}">${rpFull(y.laba)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted" style="text-align:center;padding:18px">Belum ada data.</td></tr>`;

  const monthRows = d.months.map((m) => `<tr><td class="b">${esc(m.label)}</td><td class="r">${rpFull(m.omzet)}</td><td class="r up">${rpFull(m.masuk)}</td><td class="r dn">${rpFull(m.keluar)}</td><td class="r b ${m.laba < 0 ? "dn" : ""}">${rpFull(m.laba)}</td></tr>`).join("");

  const custRows = d.topCust.slice(0, 12).map((c, i) => `<tr><td class="muted">${i + 1}</td><td class="b">${esc(c.nama)}</td><td>${esc(c.instansi || "-")}</td><td style="text-transform:capitalize">${esc(c.status)}</td><td class="r">${c.order}</td><td class="r b">${rpFull(c.belanja)}</td></tr>`).join("") || `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px">Belum ada data.</td></tr>`;

  const insightItems = d.insights.map((s, i) => `<li class="reveal" style="--d:${i * 0.06}s"><span class="ins-dot">▸</span><span>${s}</span></li>`).join("");

  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Laporan Kinerja — ${esc(d.company)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--navy:#0e1726;--navy2:#13213a;--teal:#2bb6a3;--ink:#1b2434;--ink2:#4a5568;--ink3:#8a97ab;--line:#e7eaf0;--bg:#eef1f6;--up:#167a42;--dn:#cf3b43}
html{scroll-behavior:smooth}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);background:var(--bg);line-height:1.55}
.page{max-width:900px;margin:0 auto;background:#fff;box-shadow:0 10px 60px rgba(16,24,40,.12)}
header{background:linear-gradient(135deg,var(--navy),var(--navy2) 60%,#16304f);color:#fff;padding:46px 48px 40px;position:relative;overflow:hidden}
header::after{content:"";position:absolute;right:-80px;top:-80px;width:280px;height:280px;border-radius:50%;background:radial-gradient(circle,rgba(43,182,163,.33),transparent 70%)}
.tag{display:inline-block;background:rgba(43,182,163,.2);color:#8fe9db;font-size:12px;font-weight:800;letter-spacing:.1em;padding:6px 14px;border-radius:20px;text-transform:uppercase}
header h1{font-size:30px;margin:16px 0 4px;letter-spacing:-.4px;font-weight:800}
header .sub{color:#aebdd4;font-size:14px}
header .meta{margin-top:14px;font-size:12.5px;color:#8ea2c0}
main{padding:34px 48px 10px}
.sec-h{font-size:12px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--teal);margin:34px 0 14px;padding-bottom:9px;border-bottom:2px solid var(--line);position:relative}
.sec-h::after{content:"";position:absolute;left:0;bottom:-2px;width:60px;height:2px;background:var(--teal)}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.kpi{background:linear-gradient(160deg,#fff,#f6f8fb);border:1px solid var(--line);border-radius:16px;padding:18px 16px}
.kpi-l{font-size:11.5px;font-weight:700;color:var(--ink2);text-transform:uppercase;letter-spacing:.03em}
.kpi-v{font-size:23px;font-weight:800;margin-top:6px;letter-spacing:-.5px}
.card{border:1px solid var(--line);border-radius:16px;padding:20px;margin-bottom:16px;background:#fff}
.chart{display:flex;align-items:flex-end;gap:8px;height:220px;padding-top:16px}
.col-wrap{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}
.col-val{font-size:9.5px;font-weight:700;color:var(--ink2);white-space:nowrap}
.col{width:70%;max-width:34px;height:var(--h);min-height:2px;background:linear-gradient(180deg,var(--teal),#1b8f80);border-radius:6px 6px 0 0;transform:scaleY(0);transform-origin:bottom;transition:transform 1s cubic-bezier(.2,.8,.2,1)}
.col.in{transform:scaleY(1)}
.col-lbl{font-size:9px;color:var(--ink3);text-align:center;white-space:pre-line;line-height:1.1}
.bar-row{display:grid;grid-template-columns:1fr 46%;grid-template-areas:"lbl num" "track track";align-items:center;gap:4px 10px;margin-bottom:12px}
.bar-lbl{grid-area:lbl;font-size:12.5px;font-weight:600}
.bar-num{grid-area:num;text-align:right;font-size:12px;font-weight:800;color:var(--navy2)}
.bar-track{grid-area:track;height:10px;background:#eef1f6;border-radius:6px;overflow:hidden}
.bar-fill{height:100%;width:0;background:linear-gradient(90deg,var(--teal),#1b8f80);border-radius:6px;transition:width 1s cubic-bezier(.2,.8,.2,1) var(--d,0s)}
.bar-fill.in{width:var(--w)}
.muted{color:var(--ink3)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{background:var(--navy);color:#fff;text-align:left;padding:9px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.03em}
th.r,td.r{text-align:right}
td{padding:8px 12px;border-bottom:1px solid var(--line)}
tr:nth-child(even) td{background:#fafbfc}
td.b{font-weight:700}.td.r{text-align:right}
.up{color:var(--up)}.dn{color:var(--dn)}
.ins{list-style:none;display:flex;flex-direction:column;gap:9px}
.ins li{display:flex;gap:10px;font-size:13.5px;background:#f6f9fb;border:1px solid var(--line);border-left:3px solid var(--teal);border-radius:0 10px 10px 0;padding:11px 14px}
.ins-dot{color:var(--teal);font-weight:800}
.reveal{opacity:0;transform:translateY(14px);transition:opacity .6s ease var(--d,0s),transform .6s cubic-bezier(.2,.8,.2,1) var(--d,0s)}
.reveal.in{opacity:1;transform:none}
footer{padding:24px 48px 40px;color:var(--ink3);font-size:11.5px;border-top:1px solid var(--line);margin-top:20px}
.pill{display:inline-flex;gap:7px;flex-wrap:wrap;margin-top:8px}
.pill span{background:#eef6f5;color:#15776b;border-radius:20px;padding:4px 11px;font-size:11.5px;font-weight:700}
@media print{body{background:#fff}.page{box-shadow:none;max-width:100%}.reveal{opacity:1;transform:none}.col{transform:scaleY(1)}.bar-fill{width:var(--w)}}
@media (max-width:620px){.kpis,.grid2{grid-template-columns:1fr 1fr}main,header,footer{padding-left:22px;padding-right:22px}}
@media (prefers-reduced-motion:reduce){.reveal{opacity:1;transform:none}.col{transition:none;transform:scaleY(1)}.bar-fill{transition:none;width:var(--w)}}
</style></head>
<body><div class="page">
<header>
  <span class="tag">Laporan Kinerja Bisnis</span>
  <h1>${esc(d.company)}</h1>
  <div class="sub">Ringkasan Keuangan, Produk, Customer &amp; Produksi</div>
  <div class="meta">Dibuat ${today}${d.instagram ? " · " + esc(d.instagram) : ""}${d.email ? " · " + esc(d.email) : ""}</div>
</header>
<main>
  <div class="sec-h">Ringkasan Utama</div>
  <div class="kpis">
    ${kpiCard("Total Omzet", d.kpi.totalOmzet, "Rp ", "", "#1b8f80")}
    ${kpiCard("Rata-rata / Order", d.kpi.aov, "Rp ", "", "#2f6fd0")}
    ${kpiCard("Repeat Order", d.kpi.repeatRate, "", "%", "#167a42")}
    ${kpiCard("Konversi Deal", d.kpi.konversi, "", "%", "#c7891a")}
  </div>
  <div class="pill"><span>${d.kpi.totalOrder} order</span><span>${d.kpi.totalCustomer} customer</span>${d.kpi.pipeline > 0 ? `<span>Pipeline ${rpShort(d.kpi.pipeline)}</span>` : ""}${d.kpi.busiest ? `<span>Tersibuk: ${esc(d.kpi.busiest)}</span>` : ""}</div>

  <div class="sec-h">Omzet 12 Bulan Terakhir</div>
  <div class="card"><div class="chart" id="monthChart">${monthCols}</div></div>

  <div class="sec-h">Produk Terlaris &amp; Komposisi Customer</div>
  <div class="grid2">
    <div class="card"><div class="bar-lbl" style="margin-bottom:12px;font-weight:800">🏆 Produk Terlaris (omzet)</div>${prodBars}</div>
    <div class="card"><div class="bar-lbl" style="margin-bottom:12px;font-weight:800">👥 Komposisi Customer</div>${statusBars}</div>
  </div>

  <div class="sec-h">Segmen Customer (Omzet per Kategori)</div>
  <div class="card">${segBars}</div>

  <div class="sec-h">Analisis &amp; Rekomendasi</div>
  <ul class="ins">${insightItems}</ul>

  <div class="sec-h">Keuangan — Per Tahun</div>
  <div class="card" style="padding:0;overflow:hidden"><table><thead><tr><th>Tahun</th><th class="r">Omzet</th><th class="r">Kas Masuk</th><th class="r">Kas Keluar</th><th class="r">Laba Kas</th></tr></thead><tbody>${yearRows}</tbody></table></div>

  <div class="sec-h">Keuangan — Per Bulan (12 bln)</div>
  <div class="card" style="padding:0;overflow:hidden"><table><thead><tr><th>Bulan</th><th class="r">Omzet</th><th class="r">Kas Masuk</th><th class="r">Kas Keluar</th><th class="r">Laba Kas</th></tr></thead><tbody>${monthRows}</tbody></table></div>

  <div class="sec-h">Customer Teratas (per belanja)</div>
  <div class="card" style="padding:0;overflow:hidden"><table><thead><tr><th>#</th><th>Nama</th><th>Instansi</th><th>Status</th><th class="r">Order</th><th class="r">Total Belanja</th></tr></thead><tbody>${custRows}</tbody></table></div>
</main>
<footer>Laporan ini dihasilkan otomatis dari data ${esc(d.company)} (LBMS) pada ${today}. Angka bersifat indikatif untuk kebutuhan internal. © ${esc(d.company)}.</footer>
</div>
<script>
(function(){
 var fmt=function(n){return n.toLocaleString("id-ID")};
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");
   if(e.target.classList.contains("count")){var t=+e.target.dataset.target||0,p=e.target.dataset.prefix||"",s=e.target.dataset.suffix||"",st=performance.now(),dur=1200;
     var step=function(now){var k=Math.min(1,(now-st)/dur);var v=Math.round(t*(1-Math.pow(1-k,3)));e.target.textContent=p+fmt(v)+s;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);}
   io.unobserve(e.target);}})},{threshold:.2});
 document.querySelectorAll(".reveal,.count,.col,.bar-fill").forEach(function(el){io.observe(el)});
})();
</script>
</body></html>`;
}

export function ReportHtml({ data, filename = "laporan-latitude" }: { data: ReportData; filename?: string }) {
  function download() {
    const html = buildHtml(data);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const d = new Date();
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    a.href = url;
    a.download = `${filename}-${stamp}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <button onClick={download} className="rounded-xl bg-navy px-4 py-2.5 text-[13px] font-extrabold text-white hover:bg-navy-2">
      ⬇ Unduh Laporan Profesional (HTML)
    </button>
  );
}
