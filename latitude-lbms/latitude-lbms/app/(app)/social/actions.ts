"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addPost(formData: FormData) {
  const supabase = createClient();
  const title = String(formData.get("title") || "").trim();
  if (!title) return { error: "Judul konten wajib diisi." };
  const { error } = await supabase.from("social_media_posts").insert({
    platform: String(formData.get("platform") || "instagram"),
    title,
    caption: String(formData.get("caption") || "") || null,
    scheduled_at: String(formData.get("scheduled_at") || "") || null,
    status: String(formData.get("status") || "draft"),
  });
  if (error) return { error: error.message };
  revalidatePath("/social");
  return { ok: true };
}

export async function updatePost(id: string, formData: FormData) {
  const supabase = createClient();
  const title = String(formData.get("title") || "").trim();
  if (!id || !title) return { error: "Judul konten wajib diisi." };
  const { error } = await supabase.from("social_media_posts").update({
    platform: String(formData.get("platform") || "instagram"),
    title,
    caption: String(formData.get("caption") || "") || null,
    scheduled_at: String(formData.get("scheduled_at") || "") || null,
    status: String(formData.get("status") || "draft"),
  }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/social");
  return { ok: true };
}

export async function deletePost(id: string) {
  const supabase = createClient();
  if (!id) return { error: "Data tidak valid." };
  const { error } = await supabase.from("social_media_posts").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/social");
  return { ok: true };
}

export async function updatePostStatus(id: string, status: string) {
  const supabase = createClient();
  const { error } = await supabase.from("social_media_posts").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/social");
  return { ok: true };
}
