import { Paintbrush } from "lucide-react";
import { logout } from "@/app/login/actions";
import { requireRole } from "@/lib/auth";

export default async function PainterLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("painter");
  return <div className="painter-app"><header className="painter-header"><div className="logo"><Paintbrush size={22} /><span>PaintBoss</span></div><div><strong>{profile.full_name}</strong><form action={logout}><button>خروج</button></form></div></header>{children}</div>;
}
