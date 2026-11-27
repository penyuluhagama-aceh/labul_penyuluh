import Image from "next/image";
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
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <Image
              src="/logo-simpel.jpg"
              alt="Logo SIMPEL KK"
              width={40}
              height={40}
              priority
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-border sm:h-10 sm:w-10"
            />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="whitespace-nowrap text-sm font-semibold sm:text-base">
                SIMPEL KK
              </span>
              <span className="hidden truncate text-[10px] text-muted-foreground sm:block">
                Kanwil Kemenag Provinsi Aceh
              </span>
            </span>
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
