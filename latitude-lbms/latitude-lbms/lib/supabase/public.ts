import { createServerClient } from "@supabase/ssr";

// Client Supabase TANPA cookie/sesi — untuk halaman publik yang bisa di-cache (ISR),
// mis. halaman status order publik. Hanya boleh akses data lewat fungsi SECURITY DEFINER.
export function createPublicClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => [], setAll: () => {} } }
  );
}
