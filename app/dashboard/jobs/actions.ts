"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  customer_name: z.string().min(2),
  customer_phone: z.string().optional(),
  customer_address: z.string().min(5),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  geofence_radius: z.coerce.number().min(20).max(1000),
  scheduled_date: z.string().min(1),
  scheduled_start_time: z.string().optional(),
  notes: z.string().optional(),
  painter_id: z.string().uuid(),
});

export async function createJob(formData: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/dashboard/jobs/new?error=يرجى التحقق من جميع الحقول");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { painter_id, ...job } = parsed.data;
  const { data, error } = await supabase.from("jobs").insert({ ...job, status: "scheduled", created_by: user.id }).select("id").single();
  if (error || !data) redirect(`/dashboard/jobs/new?error=${encodeURIComponent(error?.message || "تعذر إنشاء المشروع")}`);
  const { error: assignmentError } = await supabase.from("job_assignments").insert({ job_id: data.id, painter_id });
  if (assignmentError) redirect(`/dashboard/jobs/new?error=${encodeURIComponent(assignmentError.message)}`);
  revalidatePath("/dashboard");
  redirect("/dashboard/jobs");
}
