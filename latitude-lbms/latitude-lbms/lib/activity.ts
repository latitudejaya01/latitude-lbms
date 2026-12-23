import { createClient } from "@/lib/supabase/server";

// Catat aktivitas ke audit log. Best-effort: jika gagal, tidak mengganggu aksi utama.
export async function logActivity(action: string, entity: string, label: string) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    let name: string | null = null;
    if (user) {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
      name = (data?.full_name as string) ?? null;
    }
    await supabase.from("activity_log").insert({ user_id: user?.id ?? null, user_name: name, action, entity, label });
  } catch {
    /* abaikan */
  }
}
