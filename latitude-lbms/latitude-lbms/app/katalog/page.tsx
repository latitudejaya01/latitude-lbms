import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic"; // render saat diminta (env Supabase tersedia di runtime)

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export default async function KatalogPage() {
  const supabase = createPublicClient();
  const [{ data: catalog }, { data: testi }, { data: contact }] = await Promise.all([
    supabase.rpc("public_catalog"),
    supabase.rpc("public_testimonials"),
    supabase.rpc("get_public_contact"),
  ]);
  const company = (Array.isArray(contact) ? contact[0]?.nama : null) || "Latitude Project";
  const products = (catalog ?? []) as { nama: string; kategori: string | null; base_price: number; image_path?: string | null }[];
  const imgUrl = (p: string | null | undefined) => (p ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog/${p}` : null);
  const testimonials = (testi ?? []) as { nama: string; instansi: string | null; rating: number | null; pesan: string | null }[];

  // kelompokkan per kategori
  const groups = new Map<string, typeof products>();
  for (const p of products) {
    const k = p.kategori || "Lainnya";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <header className="bg-gradient-to-br from-[#0e1726] to-[#16304f] px-6 py-12 text-center text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/latitude-logo-white.png" alt="Latitude" className="mx-auto mb-3 h-12 w-auto" />
        <h1 className="text-[26px] font-extrabold tracking-wide">{company.toUpperCase()}</h1>
        <p className="mt-1 text-[14px] text-[#9fb0c9]">Konveksi &amp; Custom Apparel — Jersey, PDH, Kaos, Seragam &amp; lainnya</p>
        <a href="/daftar" className="mt-5 inline-block rounded-xl bg-[#2bb6a3] px-7 py-3 text-[15px] font-extrabold text-[#06201c]">Pesan Sekarang →</a>
      </header>

      <main className="mx-auto max-w-[900px] px-5 py-10">
        <h2 className="mb-1 text-[20px] font-extrabold text-[#0e1726]">Katalog Produk</h2>
        <p className="mb-6 text-[13px] text-[#4a5568]">Harga di bawah adalah estimasi mulai dari — final menyesuaikan bahan, jumlah &amp; desain.</p>

        {products.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-[#8a97ab]">Katalog sedang disiapkan. Hubungi kami untuk info produk &amp; harga.</div>
        ) : (
          [...groups.entries()].map(([kat, items]) => (
            <div key={kat} className="mb-7">
              <h3 className="mb-3 text-[13px] font-extrabold uppercase tracking-wide text-[#2bb6a3]">{kat}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((p, i) => {
                  const u = imgUrl(p.image_path);
                  return (
                    <div key={i} className="overflow-hidden rounded-xl border border-[#e7eaf0] bg-white">
                      <div className="flex h-36 items-center justify-center bg-[#eef1f6]">
                        {u ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={u} alt={p.nama} className="h-full w-full object-cover" />
                        ) : <span className="text-[26px]">👕</span>}
                      </div>
                      <div className="p-3">
                        <div className="text-[14px] font-bold text-[#1b2434]">{p.nama}</div>
                        <div className="mt-1 text-[13px] font-extrabold text-[#1b8f80]">{p.base_price > 0 ? <>mulai {rp(p.base_price)}</> : "Hubungi kami"}</div>
                        <a href={`/daftar?produk=${encodeURIComponent(p.nama)}`} className="mt-2 block rounded-lg bg-[#2bb6a3] py-1.5 text-center text-[12.5px] font-extrabold text-[#06201c]">Pesan →</a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {testimonials.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-[20px] font-extrabold text-[#0e1726]">Kata Mereka</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {testimonials.map((t, i) => (
                <div key={i} className="rounded-xl border border-[#e7eaf0] bg-white p-4">
                  <div className="mb-1 text-[13px] text-[#f0b43c]">{"★".repeat(t.rating ?? 5)}<span className="text-[#dde3ec]">{"★".repeat(5 - (t.rating ?? 5))}</span></div>
                  {t.pesan && <p className="text-[13px] text-[#2d3748]">“{t.pesan}”</p>}
                  <div className="mt-2 text-[12px] font-bold text-[#1b2434]">{t.nama}{t.instansi ? <span className="font-normal text-[#8a97ab]"> · {t.instansi}</span> : null}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 rounded-2xl bg-[#0e1726] p-7 text-center text-white">
          <div className="text-[18px] font-extrabold">Siap pesan?</div>
          <p className="mt-1 text-[13px] text-[#9fb0c9]">Isi form pemesanan online, tim kami akan menghubungi via WhatsApp.</p>
          <a href="/daftar" className="mt-4 inline-block rounded-xl bg-[#2bb6a3] px-7 py-3 text-[15px] font-extrabold text-[#06201c]">Buat Pesanan →</a>
        </div>
      </main>
      <footer className="px-6 py-8 text-center text-[12px] text-[#8a97ab]">© {company}. Konveksi &amp; custom apparel.</footer>
    </div>
  );
}
