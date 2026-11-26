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
        <span className="text-sm font-semibold">Laporan Bulanan Penyuluh</span>
        <Button asChild size="sm" variant="outline">
          <Link href="/auth/login">Masuk</Link>
        </Button>
      </header>

      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Laporan bulanan penyuluh agama Kristen dan Katolik
        </h1>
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
        Penyuluh Agama Kristen dan Katolik Non PNS
      </footer>
    </main>
  );
}
