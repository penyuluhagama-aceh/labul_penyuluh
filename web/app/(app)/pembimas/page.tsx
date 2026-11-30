import { Suspense } from "react";
import { redirect } from "next/navigation";

import { MenungguAktivasi } from "@/components/menunggu-aktivasi";
import { PratinjauDokumen } from "@/components/pratinjau-dokumen";
import { SkemaBelumSiap } from "@/components/skema-belum-siap";
import { StatusBadge } from "@/components/status-badge";
import { TombolRekapitulasi } from "@/components/tombol-rekapitulasi";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ambilProfil } from "@/lib/auth";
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

import { nilaiLaporan, simpanTandaTangan } from "./actions";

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
        "id, penyuluh_id, periode_id, link_drive, link_perencanaan, link_hasil, catatan, status, nomor_laporan, jumlah_revisi, dikirim_pada, tanggal_keputusan, tidak_wajib_lapor, catatan_perbaikan(id, isi, tanggal, sudah_diperbaiki)",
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
  const sedangDiperiksa = laporanList.filter(
    (laporan) => laporan.status === "dikirim",
  ).length;
  const perluPerbaikan = laporanList.filter(
    (laporan) => laporan.status === "perlu_perbaikan",
  ).length;
  const lengkap = laporanList.filter(
    (laporan) => Boolean(laporan.link_perencanaan && laporan.link_hasil),
  ).length;
  const belumKirim = Math.max(0, penyuluhList.length - sudahKirim);
  const hanyaLihat = profil.peran === "admin";

  interface TandaTanganPembimas {
    gambar: string;
    jabatan: string | null;
    nip: string | null;
    tempat: string | null;
  }

  let tandaTangan: TandaTanganPembimas | null = null;
  if (!hanyaLihat) {
    const { data } = await supabase
      .from("tanda_tangan")
      .select("*")
      .eq("pengguna_id", profil.id)
      .maybeSingle();
    tandaTangan = (data as TandaTanganPembimas | null) ?? null;
  }

  const jabatanBawaan =
    tandaTangan?.jabatan || `Pembimas Agama ${labelSatker(profil.satker)}`;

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

      {!hanyaLihat && (
        <Card>
          <CardHeader>
            <CardTitle>Tanda tangan &amp; pengesahan</CardTitle>
            <CardDescription>
              Unggah tanda tangan PNG satu kali. Tanda tangan dipakai pada
              lembar unduhan penyuluh setelah laporannya Diterima.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 lg:grid-cols-[1fr_260px]">
            <form action={simpanTandaTangan} className="space-y-3">
              <div className="grid gap-1.5">
                <Label htmlFor="gambar_ttd">Berkas tanda tangan (PNG)</Label>
                <input
                  id="gambar_ttd"
                  name="gambar"
                  type="file"
                  accept="image/png"
                  required
                  className="block w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium"
                />
                <p className="text-xs text-muted-foreground">
                  Latar transparan disarankan. Maksimal 400 KB. Bila hanya
                  mengganti jabatan atau NIP, unggah ulang berkas yang sama.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="jabatan_ttd">Jabatan</Label>
                  <Input
                    id="jabatan_ttd"
                    name="jabatan"
                    defaultValue={jabatanBawaan}
                    placeholder="Pembimas Agama Katolik"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="tempat_ttd">Kota penandatanganan</Label>
                  <Input
                    id="tempat_ttd"
                    name="tempat"
                    defaultValue={tandaTangan?.tempat ?? ""}
                    placeholder="Contoh: Sukamaju"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="nip_ttd">NIP pada tanda tangan</Label>
                <Input
                  id="nip_ttd"
                  name="nip"
                  defaultValue={tandaTangan?.nip ?? profil.nip ?? ""}
                  placeholder="NIP Pembimas"
                />
              </div>
              <Button type="submit">Simpan tanda tangan</Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Pratinjau posisi di lembar unduhan
              </p>
              <div className="rounded-md border bg-muted/30 p-3">
                <div className="ml-auto w-full max-w-[220px] text-center text-[11px] leading-relaxed">
                  <p className="text-muted-foreground">
                    {tandaTangan?.tempat
                      ? `${tandaTangan.tempat}, 24 November 2026`
                      : "24 November 2026"}
                  </p>
                  <p>{jabatanBawaan}</p>
                  <div className="my-2 flex h-[68px] items-center justify-center rounded border border-dashed border-muted-foreground/40 bg-white">
                    {tandaTangan?.gambar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tandaTangan.gambar}
                        alt="Tanda tangan Pembimas"
                        className="max-h-[64px] max-w-[128px] object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        TTD 34 &times; 18 mm
                      </span>
                    )}
                  </div>
                  <p className="font-semibold underline">{profil.nama}</p>
                  <p className="text-muted-foreground">
                    NIP. {tandaTangan?.nip ?? profil.nip ?? "-"}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Posisi tetap: blok rata kanan di bawah tabel, tepat di antara
                jabatan dan nama. Kotak gambar 34&times;18 mm, rasio PNG dijaga
                agar tidak gepeng.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-6">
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
              Dua dokumen lengkap
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">{lengkap}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="space-y-1 p-3 sm:p-4">
            <CardDescription className="text-xs sm:text-sm">
              Sedang diperiksa
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl">
              {sedangDiperiksa}
            </CardTitle>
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

      <Card>
        <CardHeader>
          <CardTitle>Rekapitulasi PDF periode</CardTitle>
          <CardDescription>
            Satu dokumen rekap resmi untuk {labelPeriode(periode.bulan, periode.tahun)}{" "}
            satker {labelSatker(periode.satker)}. PDF dibuat saat tombol ditekan,
            memuat dua tautan dokumen, status verifikasi, catatan perbaikan,
            dan tanda tangan Pembimas bila sudah tersedia.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TombolRekapitulasi periodeId={periode.id} />
        </CardContent>
      </Card>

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

                      <div className="grid gap-2 xl:grid-cols-2">
                        <PratinjauDokumen
                          judul="Dokumen Perencanaan"
                          url={
                            laporan.link_perencanaan ??
                            (laporan.link_drive && !laporan.link_hasil
                              ? laporan.link_drive
                              : null)
                          }
                        />
                        <PratinjauDokumen
                          judul="Dokumen Hasil Penyuluhan"
                          url={laporan.link_hasil ?? laporan.link_drive}
                        />
                      </div>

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
