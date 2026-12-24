import { createClient } from "@supabase/supabase-js";
// Client service-role (OPSIONAL) untuk tugas terjadwal tanpa login. Aktif bila SUPABASE_SERVICE_ROLE_KEY diisi.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
