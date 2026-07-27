"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  async function submit(formData: FormData) {
    const email = String(formData.get("email") || "");
    const redirectTo = `${window.location.origin}/auth/callback?next=/update-password`;
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo });
    setMessage(error ? "تعذر إرسال الرابط. تحقق من البريد وحاول مجدداً." : "تم إرسال رابط استعادة كلمة المرور.");
  }
  return <main className="auth-page"><section className="auth-card"><h1>استعادة كلمة المرور</h1><p>أدخل بريدك وسنرسل إليك رابطاً آمناً.</p>{message && <div className="alert">{message}</div>}<form action={submit} className="form-stack"><label>البريد الإلكتروني<input name="email" type="email" required /></label><button className="primary-button">إرسال الرابط</button></form></section></main>;
}
