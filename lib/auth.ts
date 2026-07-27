import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireRole(role: "owner" | "painter") {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== role) redirect(profile?.role === "painter" ? "/my-jobs" : "/dashboard");
  return { supabase, user, profile };
}
