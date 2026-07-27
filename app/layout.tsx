import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaintBoss | إدارة فرق الدهان",
  description: "منصة عربية لإدارة مشاريع الدهان والفرق الميدانية",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
