import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Юбилей — Елена & Ерлан",
  description: "Поделитесь фото и видео с нашего торжества · Мерекеміздің фото және видеоларымен бөлісіңіз",
  robots: "noindex, nofollow",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#C9A84C",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen" style={{ background: "var(--cream)" }}>
        {children}
      </body>
    </html>
  );
}
