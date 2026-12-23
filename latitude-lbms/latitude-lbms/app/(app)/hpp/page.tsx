import { requireProfile } from "@/lib/auth";
import { Topbar } from "@/components/topbar";
import { HppCalculator } from "@/components/hpp-calculator";

export const dynamic = "force-dynamic";

export default async function HppPage() {
  const profile = await requireProfile();
  return (
    <>
      <Topbar title="Kalkulator HPP" subtitle="Hitung modal & harga jual" profile={profile} />
      <div className="w-full max-w-[1000px] p-6">
        <div className="mb-[18px]">
          <h2 className="text-[20px] font-extrabold">Kalkulator HPP &amp; Harga Jual</h2>
          <p className="text-[13px] text-ink-2">Hitung modal per pcs dan dapatkan saran harga jual sesuai margin yang kamu mau — biar penawaran cepat &amp; tidak rugi.</p>
        </div>
        <HppCalculator />
      </div>
    </>
  );
}
