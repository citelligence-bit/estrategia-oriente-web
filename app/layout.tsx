import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Estrateg.IA Oriente · Conferencia de Inteligencia Artificial",
  description:
    "Conferencia de Inteligencia Artificial, Innovación y Transformación Territorial. Rionegro, Antioquia, 2027. Inscríbete y recibe tu pase con QR.",
  icons: { icon: "/iso.png" },
  openGraph: {
    title: "Estrateg.IA Oriente",
    description: "Cómo la IA impulsa el presente y transforma el futuro. Rionegro, Antioquia · 2027.",
    images: ["/head.jpg"],
    locale: "es_CO",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#02050F", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=Inter:wght@400;500;600&family=Michroma&family=JetBrains+Mono:wght@500;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
