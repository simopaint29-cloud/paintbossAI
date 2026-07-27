import { createPainter } from "./actions";
import { requireRole } from "@/lib/auth";

export default async function PaintersPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const { supabase } = await requireRole("owner");
  const params = await searchParams;
  const { data: painters } = await supabase.from("profiles").select("id,full_name,email,phone,is_active,created_at").eq("role", "painter").order("created_at", { ascending: false });
  return <main className="page"><header className="page-header"><div><h1>الفنانون والفرق</h1><p>إنشاء حسابات الفنيين ومتابعة حالتهم</p></div></header>
    {params.error && <div className="alert error">{params.error}</div>}{params.success && <div className="alert success">{params.success}</div>}
    <div className="two-columns"><section className="panel form-panel"><h2>فنان جديد</h2><form action={createPainter} className="form-stack">
      <label>الاسم الكامل<input name="full_name" required minLength={2} /></label><label>البريد الإلكتروني<input name="email" type="email" required /></label><label>الهاتف<input name="phone" type="tel" /></label><label>كلمة مرور مؤقتة<input name="password" type="password" required minLength={8} /></label><button className="primary-button">إنشاء الحساب</button>
    </form></section><section className="panel"><div className="panel-header"><h2>الفريق الحالي</h2></div><div className="people-list">{painters?.map(p => <article key={p.id}><div className="avatar">{p.full_name.slice(0, 1)}</div><div><strong>{p.full_name}</strong><small>{p.email} · {p.phone || "بدون هاتف"}</small></div><span className={p.is_active ? "status started" : "status cancelled"}>{p.is_active ? "نشط" : "موقوف"}</span></article>)}{!painters?.length && <p className="empty">لا يوجد فنانون بعد.</p>}</div></section></div>
  </main>;
}
