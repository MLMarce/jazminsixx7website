import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/contexts/ToastContext";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata: Metadata = {
  title: "Jazmin Sixx | Perfil Oficial & Experiencias Exclusivas",
  description:
    "Perfil oficial, galería fotográfica exclusiva, servicios personalizados y canales de contacto directos.",
  openGraph: {
    title: "Jazmin Sixx | Perfil Oficial & Experiencias Exclusivas",
    description:
      "Descubrí la galería exclusiva, servicios personalizados y canales oficiales de contacto.",
    type: "website",
    locale: "es_AR",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#04070d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased selection:bg-cyan-400/30 selection:text-white">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
