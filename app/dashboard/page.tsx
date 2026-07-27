import { BriefcaseBusiness, CheckCircle2, Clock3, Coffee, MapPin, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";

const labels: Record<string, string> = { scheduled: "مجدولة", en_route: "في الطريق", started: "قيد التنفيذ", paused: "متوقفة مؤقتاً", completed: "مكتملة", cancelled: "ملغاة" };

export default async function DashboardPage() {
  const { supabase, profile } = await requireRole("owner");
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: jobs }, { data: logs }, { count: painters }] = await Promise.all([
    supabase.from("jobs").select("*, job_assignments(profiles(full_name))").order("scheduled_date", { ascending: true }).limit(12),
    supabase.from("time_logs").select("total_minutes,clock_in,clock_out").gte("clock_in", `${today}T00:00:00`),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "painter").eq("is_active", true),
  ]);
  const active = jobs?.filter(j => ["en_route", "started", "paused"].includes(j.status)).length || 0;
  const completed = jobs?.filter(j => j.status === "completed" && j.scheduled_date === today).length || 0;
  const minutes = logs?.reduce((sum, item) => sum + (item.total_minutes || 0), 0) || 0;
  return <main className="page">
    <header className="page-header"><div><h1>مرحباً، {profile.full_name}</h1><p>إليك ملخص أعمالك الميدانية اليوم</p></div><span className="live-dot">● تحديث مباشر</span></header>
    <section className="metrics">
      <article><BriefcaseBusiness /><span>المشاريع النشطة</span><strong>{active}</strong></article>
      <article><CheckCircle2 /><span>المكتملة اليوم</span><strong>{completed}</strong></article>
      <article><Users /><span>الفنانون النشطون</span><strong>{painters || 0}</strong></article>
      <article><Clock3 /><span>ساعات العمل اليوم</span><strong>{(minutes / 60).toFixed(1)}</strong></article>
    </section>
    <section className="panel">
      <div className="panel-header"><div><h2>أحدث المشاريع</h2><p>الحالة والموقع والفريق المسؤول</p></div><a className="text-link" href="/dashboard/jobs">عرض الكل</a></div>
      <div className="table-wrap"><table><thead><tr><th>العميل</th><th>العنوان</th><th>الموعد</th><th>الحالة</th><th>نطاق الموقع</th></tr></thead><tbody>
        {jobs?.map(job => <tr key={job.id}><td><strong>{job.customer_name}</strong></td><td><MapPin size={15} /> {job.customer_address}</td><td>{job.scheduled_date} {job.scheduled_start_time?.slice(0, 5)}</td><td><span className={`status ${job.status}`}>{labels[job.status]}</span></td><td>{job.geofence_radius} متر</td></tr>)}
        {!jobs?.length && <tr><td colSpan={5} className="empty">لا توجد مشاريع بعد. ابدأ بإنشاء أول مشروع.</td></tr>}
      </tbody></table></div>
    </section>
    <section className="quick-grid"><article className="mini-panel"><Coffee /><div><strong>إدارة الاستراحات</strong><p>تُخصم الاستراحات المكتملة تلقائياً من وقت العمل.</p></div></article><article className="mini-panel"><MapPin /><div><strong>التحقق الجغرافي</strong><p>لا يبدأ العمل إلا داخل النطاق المحدد للمشروع.</p></div></article></section>
  </main>;
}
