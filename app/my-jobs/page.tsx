import { requireRole } from "@/lib/auth";
import { JobWorkflow } from "@/components/job-workflow";

export default async function MyJobsPage() {
  const { supabase, user } = await requireRole("painter");
  const today = new Date().toISOString().slice(0, 10);
  const { data: assignments } = await supabase.from("job_assignments").select("jobs(*)").eq("painter_id", user.id);
  const jobs = (assignments || [])
    .flatMap(a => Array.isArray(a.jobs) ? a.jobs : a.jobs ? [a.jobs] : [])
    .sort((a, b) => String(a.scheduled_date).localeCompare(String(b.scheduled_date)));
  return <main className="mobile-page"><header className="mobile-title"><div><small>{new Date().toLocaleDateString("ar-MA", { dateStyle: "full" })}</small><h1>مهامي</h1></div><span>{jobs.filter(j => j.scheduled_date === today).length} اليوم</span></header>
    <div className="job-cards">{jobs.map(job => <JobWorkflow key={job.id} job={job} painterId={user.id} />)}{!jobs.length && <div className="empty-state"><h2>لا توجد مهام مسندة إليك</h2><p>ستظهر المشاريع هنا فور إسنادها من طرف المالك.</p></div>}</div>
  </main>;
}
