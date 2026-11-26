import { Suspense } from "react";
import { redirect } from "next/navigation";

import { MenungguAktivasi } from "@/components/menunggu-aktivasi";
import { SkemaBelumSiap } from "@/components/skema-belum-siap";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ambilProfil } from "@/lib/auth";
import { drivePreviewUrl } from "@/lib/drive";
import {
  formatTanggalWaktu,
  labelPeriode,
  labelSatker,
} from "@/lib/format";
import type {
  LaporanDenganCatatan,
  Periode,
  RingkasPenyuluh,
} from "@/lib/types";

import { nilaiLaporan } from "./actions";

type Props = {
  searchParams: Promise<{ periode?: string; error?: string; ok?: string }>;
};

const kelasSelect =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<Memuat />}>
      <Konten searchParams={searchParams} />
    </Suspense>
  );
}

function Memuat() {
  return <p className="text-sm text-muted-foreground">Memuat laporan…</p>;
}

async function Konten({ searchParams }: Props) {
  const sp = await searchParams;
  const { supabase, email, profil, error } = await ambilProfil();

  if (error) return <SkemaBelumSiap pesan={error} />;
  if (!profil) return <MenungguAktivasi email={email} />;
  if (!profil.aktif) return <MenungguAktivasi nama={profil.nama} email={email} />;
  if (profil.peran === "penyuluh") redirect("/dashboard");

  const admin = profil.peran === "admin";

  if (!admin && !profil.satker) {
    return (
      <MenungguAktivasi
        nama={profil.nama}
        email={email}
        pesan="Satker Anda belum diatur admin. Hubungi admin untuk melengkapi profil."
      />
    );
  }

  // Admin melihat periode kedua satker; pembimas hanya satker-nya (juga dibatasi RLS).
  let kueriPeriode = supabase
    .from("periode")
    .select("id, bulan, tahun, satker, status, tanggal_tutup");
  if (!admin) kueriPeriode = kueriPeriode.eq("satker", profil.satker);

  const { data: periodeData, error: errorPeriode } = await kueriPeriode
    .order("tahun", { ascending: false })
    .order("bulan", { ascending: false });

  if (errorPeriode) return <SkemaBelumSiap pesan={errorPeriode.message} />;

  const periodeList = (periodeData ?? []) as Periode[];
  const periode =
    periodeList.find((item) => item.id === sp.periode) ?? periodeList[0];

  if (!periode) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Belum ada periode</CardTitle>
          <CardDescription>
            {admin
              ? "Belum ada periode laporan. Buat periode untuk satker kristen maupun katolik."
              : `Admin belum membuat periode laporan untuk satker ${labelSatker(profil.satker)}.`}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const [penyuluhRes, laporanRes] = await Promise.all([
    supabase
      .from("pengguna")
      .select("id, nama, nip")
      .eq("satker", periode.satker)
      .eq("peran", "penyuluh")
      .eq("aktif", true)
      .order("nama", { ascending: true }),
    supabase
      .from("laporan_bulanan")
      .select(
        "id, penyuluh_id, periode_id, link_drive, catatan, status, nomor_laporan, jumlah_revisi, dikirim_pada, tanggal_keputusan, tidak_wajib_lapor, catatan_perbaikan(id, isi, tanggal, sudah_diperbaiki)",
      )
      .eq("periode_id", periode.id),
  ]);

  const galat = penyuluhRes.error ?? laporanRes.error;
  if (galat) return <SkemaBelumSiap pesan={galat.message} />;

  const penyuluhList = (penyuluhRes.data ?? []) as RingkasPenyuluh[];
  const laporanList = (laporanRes.data ?? []) as LaporanDenganCatatan[];
  const petaLaporan = new Map(
    laporanList.map((laporan) => [laporan.penyuluh_id, laporan]),
  );

  const sudahKirim = laporanList.filter(
    (laporan) => laporan.status !== "draf",
  ).length;
  const diterima = laporanList.filter(
    (laporan) => laporan.status === "diterima",
  ).length;
  const perluPerbaikan = laporanList.filter(
    (laporan) => laporan.status === "perlu_perbaikan",
  ).length;
  const belumKirim = Math.max(0, penyuluhList.length - sudahKirim);
  const hanyaLihat = profil.peran === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Penilaian Laporan
          </h1>
          <p className="text-sm text-muted-foreground">
            Satker {labelSatker(periode.satker)} ·{" "}
            {labelPeriode(periode.bulan, periode.tahun)}
          </p>
        </div>

        <form method="get" className="flex items-end gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor="periode">Periode</Label>
            <select
              id="periode"
              name="periode"
              defaultValue={periode.id}
              className={kelasSelect}
            >
              {periodeList.map((item) => (
                <option key={item.id} value={item.id}>
                  {labelPeriode(item.bulan, item.tahun)}
                  {admin ? ` · ${labelSatker(item.satker)}` : ""} (
                  {item.status === "buka" ? "buka" : "tutup"})
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="outline">
            Tampilkan
          </Button>
        </form>
      </div>

      {hanyaLihat && (
        <div className="rounded-md border bg-muted px-4 py-3 text-sm text-muted-foreground">
          Mode admin: Anda dapat melihat laporan, tetapi penilaian hanya dapat
          dilakukan akun pembimas.
        </div>
      )}

      {sp.error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {sp.error}
        </div>
      )}
      {sp.ok && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {sp.ok}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Card>
          <CardHeader className="space-y-1 p-3 sm:p-4">
            <CardDescription className="text-xs sm:text-sm">
              Total penyuluh
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">
              {penyuluhList.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="space-y-1 p-3 sm:p-4">
            <CardDescription className="text-xs sm:text-sm">
              Belum kirim
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">{belumKirim}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="space-y-1 p-3 sm:p-4">
            <CardDescription className="text-xs sm:text-sm">
              Diterima
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">{diterima}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="space-y-1 p-3 sm:p-4">
            <CardDescription className="text-xs sm:text-sm">
              Perlu perbaikan
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">
              {perluPerbaikan}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {penyuluhList.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Belum ada penyuluh aktif</CardTitle>
            <CardDescription>
              Admin belum mengaktifkan akun penyuluh untuk satker ini.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {penyuluhList.map((penyuluh) => {
            const laporan = petaLaporan.get(penyuluh.id);
            const catatanList = [...(laporan?.catatan_perbaikan ?? [])].sort(
              (a, b) =>
                new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime(),
            );

            return (
              <Card key={penyuluh.id} className="flex h-full flex-col">
                <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base leading-tight">
                        {penyuluh.nama}
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs">
                        {penyuluh.nip ? `NIP ${penyuluh.nip}` : "NIP -"}
                      </CardDescription>
                    </div>
                    <div className="shrink-0">
                      <StatusBadge status={laporan?.status ?? "belum"} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-2 p-4 pt-0 text-sm sm:gap-3 sm:p-6 sm:pt-0">
                  {laporan ? (
                    <>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {laporan.nomor_laporan && (
                          <span className="font-mono">
                            {laporan.nomor_laporan}
                          </span>
                        )}
                        {laporan.dikirim_pada && (
                          <span>
                            Dikirim {formatTanggalWaktu(laporan.dikirim_pada)}
                          </span>
                        )}
                        {laporan.jumlah_revisi > 0 && (
                          <span>Revisi ke-{laporan.jumlah_revisi}</span>
                        )}
                        {laporan.tidak_wajib_lapor && (
                          <span>Tidak wajib lapor</span>
                        )}
                      </div>

                      {laporan.link_drive ? (
                        <a
                          href={
                            drivePreviewUrl(laporan.link_drive) ??
                            laporan.link_drive
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block font-medium underline underline-offset-4"
                        >
                          Buka PDF di Google Drive
                        </a>
                      ) : (
                        <p className="text-muted-foreground">
                          Tautan Drive belum diisi.
                        </p>
                      )}

                      {laporan.catatan && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-muted-foreground">
                            Catatan penyuluh
                          </p>
                          <p className="rounded-md bg-muted px-3 py-2">
                            {laporan.catatan}
                          </p>
                        </div>
                      )}

                      {catatanList.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Riwayat catatan
                          </p>
                          {catatanList.map((catatan) => (
                            <div
                              key={catatan.id}
                              className="rounded-md border px-3 py-2"
                            >
                              <p>{catatan.isi}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {formatTanggalWaktu(catatan.tanggal)}
                                {catatan.sudah_diperbaiki
                                  ? " · sudah diperbaiki"
                                  : ""}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto space-y-2 border-t pt-3">
                      {!hanyaLihat && laporan.status === "dikirim" ? (
                        <form action={nilaiLaporan} className="space-y-2">
                          <input
                            type="hidden"
                            name="laporan_id"
                            value={laporan.id}
                          />
                          <input
                            type="hidden"
                            name="periode_id"
                            value={periode.id}
                          />
                          <div className="grid gap-1.5">
                            <Label htmlFor={`catatan-${laporan.id}`}>
                              Catatan untuk penyuluh
                            </Label>
                            <Textarea
                              id={`catatan-${laporan.id}`}
                              name="catatan"
                              rows={3}
                              placeholder="Wajib diisi bila memilih Perlu Perbaikan."
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                            <Button
                              type="submit"
                              name="keputusan"
                              value="diterima"
                            >
                              Diterima
                            </Button>
                            <Button
                              type="submit"
                              name="keputusan"
                              value="perlu_perbaikan"
                              variant="outline"
                            >
                              Perlu Perbaikan
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <p className="text-muted-foreground">
                          {teksStatus(laporan)}
                        </p>
                      )}
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground">
                      Belum mengirim laporan untuk periode ini.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function teksStatus(laporan: LaporanDenganCatatan) {
  if (laporan.status === "draf") {
    return "Penyuluh masih menyiapkan draf laporan.";
  }
  if (laporan.status === "diterima") {
    return `Sudah diterima pada ${formatTanggalWaktu(laporan.tanggal_keputusan)}.`;
  }
  if (laporan.status === "perlu_perbaikan") {
    return `Dikembalikan untuk perbaikan pada ${formatTanggalWaktu(laporan.tanggal_keputusan)}.`;
  }
  return "Laporan sudah dikirim.";
}
