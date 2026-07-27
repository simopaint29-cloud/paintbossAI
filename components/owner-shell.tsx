import Link from "next/link";
import { BriefcaseBusiness, Clock3, Images, LayoutDashboard, LogOut, Paintbrush, Users } from "lucide-react";
import { logout } from "@/app/login/actions";

const links = [
  ["/dashboard", "لوحة التحكم", LayoutDashboard],
  ["/dashboard/jobs", "المشاريع", BriefcaseBusiness],
  ["/dashboard/painters", "الفنانون", Users],
  ["/dashboard/timesheets", "سجلات الدوام", Clock3],
  ["/dashboard/gallery", "معرض الصور", Images],
] as const;

export function OwnerShell({ children, name }: { children: React.ReactNode; name: string }) {
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/dashboard" className="logo"><Paintbrush size={25} /><span>PaintBoss</span></Link>
      <nav>{links.map(([href, label, Icon]) => <Link key={href} href={href}><Icon size={19} />{label}</Link>)}</nav>
      <div className="sidebar-user"><div className="avatar">{name.slice(0, 1)}</div><div><strong>{name}</strong><small>مالك المنشأة</small></div></div>
      <form action={logout}><button className="logout"><LogOut size={18} />تسجيل الخروج</button></form>
    </aside>
    <div className="main-area">{children}</div>
  </div>;
}
