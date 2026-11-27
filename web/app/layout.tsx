import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const defaultUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://simpelkk.vercel.app");

const deskripsi =
  "Sistem Informasi Manajemen Pelaporan Penyuluh (SIMPEL) Kristen dan Katolik Kanwil Kementerian Agama Provinsi Aceh.";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: {
    default: "SIMPEL KK — Kanwil Kemenag Provinsi Aceh",
    template: "%s · SIMPEL KK",
  },
  description: deskripsi,
  applicationName: "SIMPEL KK",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "SIMPEL KK",
    title: "SIMPEL KK — Kanwil Kemenag Provinsi Aceh",
    description: deskripsi,
  },
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
