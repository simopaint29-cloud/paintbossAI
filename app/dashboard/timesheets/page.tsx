import { requireRole } from "@/lib/auth";

export default async function TimesheetsPage() {
  const { supabase } = await requireRole("owner");
  const { data: logs } = await supabase.from("time_logs").select("*,profiles!time_logs_painter_id_fkey(full_name),jobs(customer_name),break_logs(total_minutes)").order("clock_in", { ascending: false }).limit(100);
  return <main className="page"><header className="page-header"><div><h1>سجلات الدوام</h1><p>ساعات العمل والاستراحات الموثقة بالموقع</p></div></header><section className="panel"><div className="table-wrap"><table><thead><tr><th>الفنان</th><th>المشروع</th><th>الدخول</th><th>الخروج</th><th>الاستراحة</th><th>الصافي</th><th>مسافة الدخول</th></tr></thead><tbody>
    {logs?.map(log => <tr key={log.id}><td>{log.profiles?.full_name}</td><td>{log.jobs?.customer_name}</td><td>{log.clock_in ? new Date(log.clock_in).toLocaleString("ar-MA") : "—"}</td><td>{log.clock_out ? new Date(log.clock_out).toLocaleString("ar-MA") : "قيد العمل"}</td><td>{log.break_logs?.reduce((s: number, b: { total_minutes: number }) => s + (b.total_minutes || 0), 0)} د</td><td>{log.total_minutes || 0} د</td><td>{log.check_in_distance ?? "—"} م</td></tr>)}
    {!logs?.length && <tr><td colSpan={7} className="empty">لا توجد سجلات دوام.</td></tr>}
  </tbody></table></div></section></main>;
}
