import { requireRole } from "@/lib/auth";

export default async function GalleryPage() {
  const { supabase } = await requireRole("owner");
  const { data: photos } = await supabase.from("job_photos").select("*,jobs(customer_name),profiles(full_name)").order("captured_at", { ascending: false }).limit(60);
  const signed = await Promise.all((photos || []).map(async p => ({ ...p, url: (await supabase.storage.from("job-photos").createSignedUrl(p.storage_path, 3600)).data?.signedUrl })));
  return <main className="page"><header className="page-header"><div><h1>معرض الصور</h1><p>صور قبل وبعد التنفيذ محفوظة بشكل خاص</p></div></header><section className="photo-grid">{signed.map(photo => <article className="photo-card" key={photo.id}>{photo.url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={photo.url} alt={`صورة ${photo.photo_type}`} />}<div><strong>{photo.jobs?.customer_name}</strong><p>{photo.profiles?.full_name} · {photo.photo_type === "before" ? "قبل العمل" : photo.photo_type === "after" ? "بعد العمل" : "تقدم العمل"}</p></div></article>)}{!signed.length && <p className="empty panel">لا توجد صور بعد.</p>}</section></main>;
}
