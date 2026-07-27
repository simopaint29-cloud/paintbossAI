"use client";

import { useRef, useState } from "react";
import { getDistance } from "geolib";
import { Camera, CheckCircle2, MapPin, Navigation, Pause, Play, Square } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Job = { id: string; customer_name: string; customer_phone?: string; customer_address: string; latitude: number; longitude: number; geofence_radius: number; scheduled_date: string; scheduled_start_time?: string; notes?: string; status: string };
const labels: Record<string, string> = { scheduled: "مجدولة", en_route: "في الطريق", started: "قيد التنفيذ", paused: "متوقفة مؤقتاً", completed: "مكتملة", cancelled: "ملغاة" };

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("متصفحك لا يدعم خدمة تحديد الموقع الجغرافي."));
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

function locationMessage(error: unknown) {
  const geo = error as GeolocationPositionError;
  if (geo.code === 1) return "تم رفض إذن الوصول إلى الموقع. اسمح للموقع بالوصول إلى موقعك ثم أعد المحاولة.";
  if (geo.code === 2) return "تعذر تحديد موقعك الحالي. تأكد من تشغيل خدمة الموقع.";
  if (geo.code === 3) return "استغرق تحديد الموقع وقتاً أطول من المتوقع. حاول في مكان مفتوح.";
  return error instanceof Error ? error.message : "حدث خطأ أثناء تحديد الموقع.";
}

export function JobWorkflow({ job, painterId }: { job: Job; painterId: string }) {
  const [status, setStatus] = useState(job.status);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  async function markEnRoute() {
    setBusy(true); setMessage("");
    const { error } = await supabase.rpc("transition_job", { p_job_id: job.id, p_new_status: "en_route", p_latitude: null, p_longitude: null });
    setBusy(false);
    if (error) return setMessage(error.message);
    setStatus("en_route"); setMessage("تم تحديث الحالة: في الطريق.");
  }

  async function upload(file: File, type: "before" | "after", latitude: number, longitude: number) {
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("يجب اختيار صورة لا يتجاوز حجمها 10 ميغابايت.");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `jobs/${job.id}/${painterId}/${type}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage.from("job-photos").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    const { error: rowError } = await supabase.from("job_photos").insert({ job_id: job.id, painter_id: painterId, photo_type: type, storage_path: path, latitude, longitude });
    if (rowError) throw rowError;
  }

  async function start() {
    const file = beforeRef.current?.files?.[0];
    if (!file) return setMessage("يجب التقاط صورة قبل العمل أولاً.");
    setBusy(true); setMessage("");
    try {
      const pos = await getPosition();
      if (pos.coords.accuracy > 100) throw new Error("دقة الموقع الحالية غير كافية. انتقل إلى مكان مفتوح وأعد المحاولة.");
      const distance = getDistance({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, { latitude: job.latitude, longitude: job.longitude });
      if (distance > job.geofence_radius) throw new Error(`يجب أن تكون داخل موقع العمل. أنت تبعد حالياً ${distance} متراً عن الموقع.`);
      await upload(file, "before", pos.coords.latitude, pos.coords.longitude);
      const { error } = await supabase.rpc("start_job", { p_job_id: job.id, p_latitude: pos.coords.latitude, p_longitude: pos.coords.longitude, p_distance: distance });
      if (error) throw error;
      setStatus("started"); setMessage("تم التحقق من الموقع وبدء تسجيل الوقت.");
    } catch (e) { setMessage(locationMessage(e)); } finally { setBusy(false); }
  }

  async function pauseOrResume() {
    setBusy(true);
    const fn = status === "paused" ? "resume_job" : "pause_job";
    const { error } = await supabase.rpc(fn, { p_job_id: job.id });
    setBusy(false);
    if (error) return setMessage(error.message);
    setStatus(status === "paused" ? "started" : "paused");
    setMessage(status === "paused" ? "تم استئناف العمل." : "تم إيقاف العمل مؤقتاً.");
  }

  async function complete() {
    const file = afterRef.current?.files?.[0];
    if (!file) return setMessage("يجب التقاط صورة بعد العمل قبل الإنهاء.");
    setBusy(true); setMessage("");
    try {
      const pos = await getPosition();
      const distance = getDistance({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, { latitude: job.latitude, longitude: job.longitude });
      await upload(file, "after", pos.coords.latitude, pos.coords.longitude);
      const { error } = await supabase.rpc("complete_job", { p_job_id: job.id, p_latitude: pos.coords.latitude, p_longitude: pos.coords.longitude, p_distance: distance });
      if (error) throw error;
      setStatus("completed"); setMessage("تم إنهاء العمل وتسجيل الخروج بنجاح.");
    } catch (e) { setMessage(locationMessage(e)); } finally { setBusy(false); }
  }

  return <article className="mobile-job-card">
    <div className="job-card-top"><span className={`status ${status}`}>{labels[status]}</span><strong>{job.scheduled_start_time?.slice(0, 5) || "—"}</strong></div>
    <h2>{job.customer_name}</h2><p><MapPin size={16} />{job.customer_address}</p>
    {job.notes && <div className="note">{job.notes}</div>}
    <a className="map-link" href={`https://www.openstreetmap.org/?mlat=${job.latitude}&mlon=${job.longitude}#map=18/${job.latitude}/${job.longitude}`} target="_blank" rel="noreferrer"><Navigation size={17} />فتح الموقع على الخريطة</a>
    {message && <div className={`alert ${message.includes("تم ") ? "success" : "error"}`} role="status">{message}</div>}
    <div className="workflow">
      {status === "scheduled" && <button disabled={busy} onClick={markEnRoute}><Navigation />في الطريق</button>}
      {["scheduled", "en_route"].includes(status) && <><label className="file-button"><Camera />صورة قبل العمل<input ref={beforeRef} type="file" accept="image/*" capture="environment" /></label><button className="primary-button" disabled={busy} onClick={start}><Play />بدء العمل</button></>}
      {["started", "paused"].includes(status) && <button disabled={busy} onClick={pauseOrResume}>{status === "paused" ? <Play /> : <Pause />}{status === "paused" ? "استئناف العمل" : "إيقاف مؤقت"}</button>}
      {["started", "paused"].includes(status) && <><label className="file-button"><Camera />صورة بعد العمل<input ref={afterRef} type="file" accept="image/*" capture="environment" /></label><button className="danger-button" disabled={busy} onClick={complete}><Square />إنهاء العمل</button></>}
      {status === "completed" && <div className="completed-box"><CheckCircle2 />تم إنجاز المهمة</div>}
    </div>
  </article>;
}
