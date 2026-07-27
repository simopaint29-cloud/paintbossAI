import { createJob } from "../actions";
import { requireRole } from "@/lib/auth";

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase } = await requireRole("owner");
  const [{ data: painters }, { error }] = await Promise.all([
    supabase.from("profiles").select("id,full_name").eq("role", "painter").eq("is_active", true).order("full_name"),
    searchParams,
  ]);
  return <main className="page"><header className="page-header"><div><h1>إنشاء مشروع</h1><p>حدد العميل والموقع والفنان المسؤول</p></div></header>
    <section className="panel form-panel">{error && <div className="alert error">{error}</div>}<form action={createJob} className="form-grid">
      <label>اسم العميل<input name="customer_name" required minLength={2} /></label><label>الهاتف<input name="customer_phone" type="tel" /></label>
      <label className="wide">العنوان<input name="customer_address" required minLength={5} /></label>
      <label>خط العرض<input name="latitude" type="number" step="any" required placeholder="33.5731" /></label><label>خط الطول<input name="longitude" type="number" step="any" required placeholder="-7.5898" /></label>
      <label>نطاق الموقع بالمتر<input name="geofence_radius" type="number" defaultValue={100} min={20} max={1000} required /></label>
      <label>الفنان<select name="painter_id" required><option value="">اختر الفنان</option>{painters?.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>
      <label>التاريخ<input name="scheduled_date" type="date" required /></label><label>وقت البدء<input name="scheduled_start_time" type="time" /></label>
      <label className="wide">ملاحظات<textarea name="notes" rows={4} /></label>
      <button className="primary-button" type="submit">حفظ المشروع</button>
    </form></section></main>;
}
