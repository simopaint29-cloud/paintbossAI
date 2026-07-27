import { Paintbrush, ShieldCheck } from "lucide-react";
import { login } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="logo"><Paintbrush size={26} /><span>PaintBoss</span></div>
        <div className="auth-heading">
          <h1>مرحباً بعودتك</h1>
          <p>سجّل الدخول لإدارة مشاريع وفرق الدهان</p>
        </div>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form action={login} className="form-stack">
          <label>البريد الإلكتروني<input name="email" type="email" required autoComplete="email" placeholder="name@company.com" /></label>
          <label>كلمة المرور<input name="password" type="password" required minLength={6} autoComplete="current-password" /></label>
          <button className="primary-button" type="submit">تسجيل الدخول</button>
        </form>
        <p className="secure-note"><ShieldCheck size={16} /> اتصال آمن ومشفّر عبر Supabase</p>
      </section>
    </main>
  );
}
