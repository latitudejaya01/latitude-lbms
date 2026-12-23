import { createClient } from "@/lib/supabase/server";
import { memo } from "@/lib/cache";

export type Company = {
  nama: string;
  tagline: string;
  alamat: string;
  kota: string;
  kontak: string;
  email: string;
  instagram: string;
  bank_name: string;
  bank_no: string;
  bank_atasnama: string;
  signup_code: string;
  target_bulanan: number;
  komisi_persen: number;
};

const FALLBACK: Company = {
  nama: "Latitude Project",
  tagline: "Konveksi & Custom Apparel",
  alamat: "Kavling BBM Asri, RT 03 RW 04 No. 2A, Sukmajaya",
  kota: "Kota Depok, Jawa Barat 16412",
  kontak: "+62 896-3817-0918",
  email: "latitudeapparelidn@gmail.com",
  instagram: "@latitudeprjct",
  bank_name: "BCA",
  bank_no: "7475208617",
  bank_atasnama: "IHSAN FADHILAH",
  signup_code: "",
  target_bulanan: 0,
  komisi_persen: 0,
};

export async function getCompany(): Promise<Company> {
  // Pengaturan perusahaan sama untuk semua user & jarang berubah → cache 60 detik.
  return memo("company-settings", 60_000, _getCompany);
}

async function _getCompany(): Promise<Company> {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("company_settings")
      .select("nama, tagline, alamat, kota, kontak, email, instagram, bank_name, bank_no, bank_atasnama, signup_code, target_bulanan, komisi_persen")
      .eq("id", 1)
      .single();
    if (!data) return FALLBACK;
    return {
      nama: data.nama ?? FALLBACK.nama,
      tagline: data.tagline ?? FALLBACK.tagline,
      alamat: data.alamat ?? "",
      kota: data.kota ?? "",
      kontak: data.kontak ?? "",
      email: data.email ?? "",
      instagram: data.instagram ?? "",
      bank_name: data.bank_name ?? "",
      bank_no: data.bank_no ?? "",
      bank_atasnama: data.bank_atasnama ?? "",
      signup_code: data.signup_code ?? "",
      target_bulanan: Number(data.target_bulanan ?? 0),
      komisi_persen: Number(data.komisi_persen ?? 0),
    };
  } catch {
    return FALLBACK;
  }
}
