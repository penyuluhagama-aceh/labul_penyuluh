import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

const peran = [
  {
    judul: "Penyuluh",
    isi: "Isi rencana dan realisasi kegiatan, tempel tautan Google Drive, lalu kirim laporan bulanan.",
  },
  {
    judul: "Pembimas",
    isi: "Periksa laporan satker Anda, buka PDF, dan beri keputusan Diterima atau Perlu Perbaikan.",
  },
  {
    judul: "Admin",
    isi: "Kelola periode laporan, akun penyuluh, dan status keaktifan akun.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-10 px-5 py-10">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <Image
            src="/logo-simpel.jpg"
            alt="Logo SIMPEL KK"
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-border"
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-sm font-semibold">SIMPEL KK</span>
            <span className="hidden text-[10px] text-muted-foreground sm:block">
              Kanwil Kemenag Provinsi Aceh
            </span>
          </span>
        </Link>
        <Button asChild size="sm" variant="outline">
          <Link href="/auth/login">Masuk</Link>
        </Button>
      </header>

      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Sistem Informasi Manajemen Pelaporan Penyuluh (SIMPEL) Kristen dan
          Katolik
        </h1>
        <p className="font-medium">
          Kanwil Kementerian Agama Provinsi Aceh
        </p>
        <p className="text-muted-foreground">
          Satu tempat untuk menyusun rencana dan realisasi kegiatan, mengirim
          laporan bulanan lewat tautan Google Drive, dan menilainya sesuai
          satker.
        </p>
        <Button asChild>
          <Link href="/auth/login">Masuk ke aplikasi</Link>
        </Button>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {peran.map((item) => (
          <div
            key={item.judul}
            className="rounded-xl border bg-card p-4 text-card-foreground shadow"
          >
            <h2 className="font-semibold">{item.judul}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{item.isi}</p>
          </div>
        ))}
      </section>

      <footer className="mt-auto border-t pt-4 text-xs text-muted-foreground">
        SIMPEL KK — Kanwil Kementerian Agama Provinsi Aceh · Penyuluh Agama
        Kristen dan Katolik Non PNS
      </footer>
    </main>
  );
}
