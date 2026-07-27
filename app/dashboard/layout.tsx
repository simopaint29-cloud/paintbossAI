import { OwnerShell } from "@/components/owner-shell";
import { requireRole } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("owner");
  return <OwnerShell name={profile.full_name}>{children}</OwnerShell>;
}
