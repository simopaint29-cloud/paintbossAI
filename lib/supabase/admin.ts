import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRole) throw new Error("SUPABASE_SERVICE_ROLE_KEY غير موجود");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
