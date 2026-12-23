import { createClient } from "@/lib/supabase/server";
import { memo } from "@/lib/cache";

export type CatalogProduct = { id: string; nama: string; base_price: number };

// Katalog produk sama untuk semua user & jarang berubah → cache 60 detik.
export async function getActiveProducts(): Promise<CatalogProduct[]> {
  return memo("active-products", 60_000, async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("products")
      .select("id, nama, base_price")
      .order("nama", { ascending: true });
    return (data ?? []).map((p: any) => ({ id: p.id as string, nama: p.nama as string, base_price: Number(p.base_price ?? 0) }));
  });
}
