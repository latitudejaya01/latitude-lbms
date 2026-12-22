"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

const ROLES = ["owner", "finance", "marketing", "sales", "produksi", "gudang"];

export async function updateUserRole(userId: string, role: string) {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner yang dapat mengubah peran." };
  if (!ROLES.includes(role)) return { error: "Peran tidak valid." };
  if (userId === me.id && role !== "owner") {
    return { error: "Kamu tidak bisa menurunkan peran akun sendiri." };
  }
  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/users");
  return { ok: true };
}

export async function toggleUserActive(userId: string, active: boolean) {
  const me = await requireProfile();
  if (me.role !== "owner") return { error: "Hanya Owner." };
  if (userId === me.id && !active) return { error: "Kamu tidak bisa menonaktifkan akun sendiri." };
  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath("/users");
  return { ok: true };
}
