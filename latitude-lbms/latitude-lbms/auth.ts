import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "./types";

// Ambil user + profile (peran). Redirect ke /login jika belum masuk.
export async function requireProfile(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("id", user.id)
    .single();

  // Jika baris profile belum ada, pakai default aman (sales) dgn email sbg nama.
  if (!profile) {
    return {
      id: user.id,
      full_name: user.email ?? "Pengguna",
      role: "sales",
      is_active: true,
    };
  }
  // Akun dinonaktifkan Owner -> tidak boleh memakai aplikasi.
  if ((profile as Profile).is_active === false) redirect("/nonaktif");
  return profile as Profile;
}
