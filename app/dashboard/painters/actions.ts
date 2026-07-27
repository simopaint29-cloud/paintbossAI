"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function createPainter(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: owner } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (owner?.role !== "owner") throw new Error("غير مصرح");
  const full_name = String(formData.get("full_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name, role: "painter" } });
  if (error || !data.user) redirect(`/dashboard/painters?error=${encodeURIComponent(error?.message || "تعذر إنشاء الحساب")}`);
  await admin.from("profiles").upsert({ id: data.user.id, full_name, email, phone, role: "painter", is_active: true });
  revalidatePath("/dashboard/painters");
  redirect("/dashboard/painters?success=تم إنشاء حساب الفنان");
}
