import Link from "next/link";
import { Suspense } from "react";

import { LogoutButton } from "@/components/logout-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { ambilProfil } from "@/lib/auth";

async function Navigasi() {
  const { profil } = await ambilProfil();
  const peran = profil?.peran;
  const kelas = "rounded-md px-1.5 py-2 hover:bg-accent sm:px-3";

  return (
    <>
      {peran === "penyuluh" && (
        <Link href="/dashboard" className={kelas}>
          Dasbor
        </Link>
      )}
      {(peran === "pembimas" || peran === "admin") && (
        <Link href="/pembimas" className={kelas}>
          Penilaian
        </Link>
      )}
      {peran === "admin" && (
        <Link href="/admin" className={kelas}>
          Admin
        </Link>
      )}
      {peran && (
        <Link href="/akun" className={kelas}>
          Akun
        </Link>
      )}
    </>
  );
}

async function NamaPengguna() {
  const { profil } = await ambilProfil();
  return (
    <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">
      {profil?.nama ?? "Pengguna"}
    </span>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
          <Link
            href="/"
            className="whitespace-nowrap text-sm font-semibold sm:text-base"
          >
            Laporan Bulanan
          </Link>

          <nav className="flex items-center gap-0 text-xs sm:gap-1 sm:text-sm">
            <Suspense fallback={null}>
              <Navigasi />
            </Suspense>
          </nav>

          <div className="flex items-center gap-1">
            <Suspense fallback={null}>
              <NamaPengguna />
            </Suspense>
            <ThemeSwitcher />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
