import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";

const labels: Record<string, string> = { scheduled: "مجدولة", en_route: "في الطريق", started: "قيد التنفيذ", paused: "متوقفة مؤقتاً", completed: "مكتملة", cancelled: "ملغاة" };

export default async function JobsPage() {
  const { supabase } = await requireRole("owner");
  const { data: jobs } = await supabase.from("jobs").select("*,job_assignments(profiles(full_name))").order("scheduled_date", { ascending: false });
  return <main className="page"><header className="page-header"><div><h1>المشاريع</h1><p>إدارة المواعيد، المواقع وحالة التنفيذ</p></div><Link className="primary-button inline" href="/dashboard/jobs/new"><Plus size={18} /> مشروع جديد</Link></header>
    <section className="panel"><div className="table-wrap"><table><thead><tr><th>العميل</th><th>العنوان</th><th>التاريخ</th><th>الفريق</th><th>الحالة</th></tr></thead><tbody>
      {jobs?.map(job => <tr key={job.id}><td>{job.customer_name}</td><td>{job.customer_address}</td><td>{job.scheduled_date}</td><td>{job.job_assignments?.map((a: { profiles: { full_name: string } | null }) => a.profiles?.full_name).filter(Boolean).join("، ") || "غير محدد"}</td><td><span className={`status ${job.status}`}>{labels[job.status]}</span></td></tr>)}
      {!jobs?.length && <tr><td colSpan={5} className="empty">لا توجد مشاريع.</td></tr>}
    </tbody></table></div></section></main>;
}
