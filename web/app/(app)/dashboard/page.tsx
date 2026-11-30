import { Suspense } from "react";
import { redirect } from "next/navigation";

import { ConfirmButton } from "@/components/confirm-button";
import { KartuDokumen } from "@/components/kartu-dokumen";
import { MenungguAktivasi } from "@/components/menunggu-aktivasi";
import { PetunjukGeser } from "@/components/petunjuk-geser";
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
import { usernameDariEmail } from "@/lib/akun";
import { ambilProfil } from "@/lib/auth";
import {
  formatJamRentang,
  formatTanggal,
  formatTanggalWaktu,
  hariIni,
  labelPeriode,
  labelSatker,
} from "@/lib/format";
import type {
  CatatanPerbaikan,
  Laporan,
  Periode,
  Realisasi,
  Rencana,
} from "@/lib/types";

import {
  hapusRealisasi,
  hapusRencana,
  simpanLaporan,
  tambahRealisasi,
  tambahRencana,
} from "./actions";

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
  return <p className="text-sm text-muted-foreground">Memuat dashboard…</p>;
}

async function Konten({ searchParams }: Props) {
  const sp = await searchParams;
  const { supabase, userId, email, profil, error } = await ambilProfil();

  if (error) return <SkemaBelumSiap pesan={error} />;
  if (!profil) return <MenungguAktivasi email={email} />;
  if (!profil.aktif) return <MenungguAktivasi nama={profil.nama} email={email} />;

  if (profil.peran === "pembimas") redirect("/pembimas");
  if (profil.peran === "admin") {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle>Akun admin</CardTitle>
          <CardDescription>
            Dashboard penyuluh hanya untuk akun penyuluh. Gunakan halaman
            penilaian untuk melihat laporan, dan halaman admin untuk mengelola
            periode serta akun penyuluh.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <a href="/pembimas">Buka halaman penilaian</a>
          </Button>
          <Button asChild variant="outline">
            <a href="/admin">Buka administrasi</a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!profil.satker) {
    return (
      <MenungguAktivasi
        nama={profil.nama}
        email={email}
        pesan="Satker Anda belum diatur admin. Hubungi admin untuk melengkapi profil."
      />
    );
  }

  const { data: periodeData, error: errorPeriode } = await supabase
    .from("periode")
    .select("id, bulan, tahun, satker, status, tanggal_tutup")
    .eq("satker", profil.satker)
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
            Admin belum membuat periode laporan untuk satker{" "}
            {labelSatker(profil.satker)}. Hubungi admin untuk membuka periode.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const [rencanaRes, realisasiRes, laporanRes] = await Promise.all([
    supabase
      .from("rencana")
      .select(
        "id, judul, tanggal, materi, jenis, tempat, jumlah_umat, pokbin",
      )
      .eq("penyuluh_id", userId)
      .eq("periode_id", periode.id)
      .order("tanggal", { ascending: true }),
    supabase
      .from("realisasi")
      .select(
        "id, tanggal, jam_mulai, jam_selesai, materi, jenis, tempat, jumlah_umat, pokbin",
      )
      .eq("penyuluh_id", userId)
      .eq("periode_id", periode.id)
      .order("tanggal", { ascending: true }),
    supabase
      .from("laporan_bulanan")
      .select(
        "id, penyuluh_id, periode_id, link_drive, link_perencanaan, link_hasil, catatan, status, nomor_laporan, kode_verifikasi, jumlah_revisi, dikirim_pada, tanggal_keputusan, tidak_wajib_lapor",
      )
      .eq("penyuluh_id", userId)
      .eq("periode_id", periode.id)
      .maybeSingle(),
  ]);

  const galat = rencanaRes.error ?? realisasiRes.error ?? laporanRes.error;
  if (galat) return <SkemaBelumSiap pesan={galat.message} />;

  const rencanaList = (rencanaRes.data ?? []) as Rencana[];
  const realisasiList = (realisasiRes.data ?? []) as Realisasi[];
  const laporan = (laporanRes.data as Laporan | null) ?? null;
  const terkunci =
    laporan?.status === "dikirim" || laporan?.status === "diterima";

  let catatanList: CatatanPerbaikan[] = [];
  if (laporan) {
    const { data } = await supabase
      .from("catatan_perbaikan")
      .select("id, isi, tanggal, sudah_diperbaiki")
      .eq("laporan_id", laporan.id)
      .order("tanggal", { ascending: false });
    catatanList = (data ?? []) as CatatanPerbaikan[];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="max-w-2xl text-xl font-bold tracking-tight sm:text-2xl">
            Sistem Informasi Manajemen Pelaporan Penyuluh (SIMPEL) Kristen dan
            Katolik
          </h1>
          <p className="text-sm font-medium">
            Kanwil Kementerian Agama Provinsi Aceh
          </p>
          <p className="text-sm text-muted-foreground">
            Kelola rencana, realisasi, dan laporan bulanan Anda.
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
                  {labelPeriode(item.bulan, item.tahun)} (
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

      <Card>
        <CardHeader>
          <CardTitle>Profil penyuluh</CardTitle>
          <CardDescription>Data kepegawaian dan wilayah binaan.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Nama</p>
            <p className="font-medium">{profil.nama}</p>
          </div>
          <div>
            <p className="text-muted-foreground">NIP</p>
            <p className="font-medium">{profil.nip ?? "-"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Satker</p>
            <p className="font-medium">{labelSatker(profil.satker)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Unit kerja</p>
            <p className="font-medium">{profil.unit_kerja ?? "-"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-muted-foreground">Wilayah binaan</p>
            <p className="font-medium">{profil.wilayah_binaan ?? "-"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-muted-foreground">Nama pengguna</p>
            <p className="font-medium">{usernameDariEmail(profil.email)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Laporan {labelPeriode(periode.bulan, periode.tahun)}</CardTitle>
          <CardDescription>
            Lengkapi dua tautan dokumen PDF Google Drive, lalu kirim satu
            laporan bulanan untuk dinilai pembimas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <StatusBadge status={laporan?.status ?? "belum"} />
            {laporan?.nomor_laporan && (
              <span className="font-mono text-xs text-muted-foreground">
                {laporan.nomor_laporan}
              </span>
            )}
            {laporan?.dikirim_pada && (
              <span className="text-muted-foreground">
                Dikirim {formatTanggalWaktu(laporan.dikirim_pada)}
              </span>
            )}
            {laporan?.jumlah_revisi ? (
              <span className="text-muted-foreground">
                Revisi ke-{laporan.jumlah_revisi}
              </span>
            ) : null}
          </div>

          {laporan?.status === "diterima" && (
            <div className="space-y-3 rounded-md border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm">
                  <a href={`/api/unduhan/${laporan.id}`}>
                    Unduh bukti penyuluhan (PDF)
                  </a>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Unduhan bukti berisi 1 lembar yang sudah ditandatangani
                Pembimas. Rekapitulasi di bawah memuat identitas, dua tautan
                dokumen, status verifikasi, dan catatan.
              </p>
              <TombolRekapitulasi periodeId={periode.id} />
            </div>
          )}

          {catatanList.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Catatan pembimas</p>
              {catatanList.map((catatan) => (
                <div
                  key={catatan.id}
                  className="rounded-md border bg-muted/40 px-3 py-2 text-sm"
                >
                  <p>{catatan.isi}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatTanggalWaktu(catatan.tanggal)}
                    {catatan.sudah_diperbaiki ? " · sudah diperbaiki" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}

          {terkunci ? (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <KartuDokumen
                  judul="Dokumen Perencanaan"
                  deskripsi="Rencana penyuluhan yang sudah disusun untuk periode ini."
                  name="link_perencanaan"
                  defaultValue={laporan?.link_perencanaan ?? null}
                  terkunci
                />
                <KartuDokumen
                  judul="Dokumen Hasil Penyuluhan"
                  deskripsi="Laporan pelaksanaan penyuluhan pada periode ini."
                  name="link_hasil"
                  defaultValue={laporan?.link_hasil ?? laporan?.link_drive ?? null}
                  terkunci
                />
              </div>
              <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                {laporan?.status === "diterima"
                  ? "Laporan sudah diterima pembimas dan tidak dapat diubah."
                  : "Laporan sudah dikirim dan terkunci. Tunggu pembimas mengembalikannya bila perlu perbaikan."}
              </p>
            </div>
          ) : (
            <form action={simpanLaporan} className="space-y-4">
              <input type="hidden" name="periode_id" value={periode.id} />
              <div className="grid gap-3 md:grid-cols-2">
                <KartuDokumen
                  judul="Dokumen Perencanaan"
                  deskripsi="Unggah PDF perencanaan ke Google Drive, lalu tempel tautannya di sini."
                  name="link_perencanaan"
                  defaultValue={laporan?.link_perencanaan ?? null}
                />
                <KartuDokumen
                  judul="Dokumen Hasil Penyuluhan"
                  deskripsi="Unggah PDF hasil penyuluhan ke Google Drive, lalu tempel tautannya di sini."
                  name="link_hasil"
                  defaultValue={laporan?.link_hasil ?? laporan?.link_drive ?? null}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Pastikan kedua file dibagikan dengan opsi “Siapa saja yang
                memiliki tautan”. Draf boleh disimpan meski salah satu tautan
                belum diisi; kedua tautan wajib lengkap saat mengirim.
              </p>
              <div className="grid gap-1.5">
                <Label htmlFor="catatan_laporan">Catatan penyuluh</Label>
                <Textarea
                  id="catatan_laporan"
                  name="catatan"
                  rows={3}
                  defaultValue={laporan?.catatan ?? ""}
                  placeholder="Catatan singkat mengenai laporan bulan ini (opsional)."
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" name="mode" value="draf" variant="outline">
                  Simpan draf
                </Button>
                <Button type="submit" name="mode" value="kirim">
                  Kirim laporan
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rencana kegiatan</CardTitle>
          <CardDescription>
            Rencana pertemuan pada periode ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Tanggal</th>
                  <th className="py-2 pr-3 font-medium">Judul</th>
                  <th className="py-2 pr-3 font-medium">Materi</th>
                  <th className="py-2 pr-3 font-medium">Jenis</th>
                  <th className="py-2 pr-3 font-medium">Tempat</th>
                  <th className="py-2 pr-3 font-medium">Umat</th>
                  <th className="py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rencanaList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-4 text-sm text-muted-foreground"
                    >
                      Belum ada rencana pada periode ini.
                    </td>
                  </tr>
                ) : (
                  rencanaList.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td className="py-2 pr-3">{item.judul}</td>
                      <td className="py-2 pr-3">{item.materi ?? "-"}</td>
                      <td className="py-2 pr-3 capitalize">{item.jenis}</td>
                      <td className="py-2 pr-3">{item.tempat ?? "-"}</td>
                      <td className="py-2 pr-3">{item.jumlah_umat}</td>
                      <td className="py-2">
                        {terkunci ? (
                          <span className="text-muted-foreground">-</span>
                        ) : (
                          <form action={hapusRencana}>
                            <input
                              type="hidden"
                              name="periode_id"
                              value={periode.id}
                            />
                            <input type="hidden" name="id" value={item.id} />
                            <ConfirmButton
                              type="submit"
                              variant="ghost"
                              size="sm"
                              pesan="Hapus rencana ini?"
                            >
                              Hapus
                            </ConfirmButton>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PetunjukGeser />

          {!terkunci && (
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Tambah rencana
            </summary>
            <form
              action={tambahRencana}
              className="mt-4 grid gap-3 md:grid-cols-2"
            >
              <input type="hidden" name="periode_id" value={periode.id} />
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_judul">Judul</Label>
                <Input id="rencana_judul" name="judul" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_tanggal">Tanggal</Label>
                <Input
                  id="rencana_tanggal"
                  name="tanggal"
                  type="date"
                  required
                  defaultValue={hariIni()}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_materi">Materi</Label>
                <Input id="rencana_materi" name="materi" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_jenis">Jenis</Label>
                <select
                  id="rencana_jenis"
                  name="jenis"
                  className={kelasSelect}
                  defaultValue="luring"
                >
                  <option value="luring">Luring</option>
                  <option value="daring">Daring</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_tempat">Tempat</Label>
                <Input id="rencana_tempat" name="tempat" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_umat">Jumlah umat</Label>
                <Input
                  id="rencana_umat"
                  name="jumlah_umat"
                  type="number"
                  min={0}
                  defaultValue={0}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rencana_pokbin">Pokbin</Label>
                <Input id="rencana_pokbin" name="pokbin" />
              </div>
              <div className="flex items-end">
                <Button type="submit">Tambah rencana</Button>
              </div>
            </form>
          </details>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Realisasi kegiatan</CardTitle>
          <CardDescription>
            Kegiatan yang sudah terlaksana pada periode ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Tanggal</th>
                  <th className="py-2 pr-3 font-medium">Jam</th>
                  <th className="py-2 pr-3 font-medium">Materi</th>
                  <th className="py-2 pr-3 font-medium">Jenis</th>
                  <th className="py-2 pr-3 font-medium">Tempat</th>
                  <th className="py-2 pr-3 font-medium">Umat</th>
                  <th className="py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {realisasiList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-4 text-sm text-muted-foreground"
                    >
                      Belum ada realisasi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  realisasiList.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {formatTanggal(item.tanggal)}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {formatJamRentang(item.jam_mulai, item.jam_selesai)}
                      </td>
                      <td className="py-2 pr-3">{item.materi ?? "-"}</td>
                      <td className="py-2 pr-3 capitalize">{item.jenis}</td>
                      <td className="py-2 pr-3">{item.tempat ?? "-"}</td>
                      <td className="py-2 pr-3">{item.jumlah_umat}</td>
                      <td className="py-2">
                        {terkunci ? (
                          <span className="text-muted-foreground">-</span>
                        ) : (
                          <form action={hapusRealisasi}>
                            <input
                              type="hidden"
                              name="periode_id"
                              value={periode.id}
                            />
                            <input type="hidden" name="id" value={item.id} />
                            <ConfirmButton
                              type="submit"
                              variant="ghost"
                              size="sm"
                              pesan="Hapus realisasi ini?"
                            >
                              Hapus
                            </ConfirmButton>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PetunjukGeser />

          {!terkunci && (
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Tambah realisasi
            </summary>
            <form
              action={tambahRealisasi}
              className="mt-4 grid gap-3 md:grid-cols-2"
            >
              <input type="hidden" name="periode_id" value={periode.id} />
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_tanggal">Tanggal</Label>
                <Input
                  id="realisasi_tanggal"
                  name="tanggal"
                  type="date"
                  required
                  defaultValue={hariIni()}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="realisasi_mulai">Jam mulai</Label>
                  <Input
                    id="realisasi_mulai"
                    name="jam_mulai"
                    type="time"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="realisasi_selesai">Jam selesai</Label>
                  <Input
                    id="realisasi_selesai"
                    name="jam_selesai"
                    type="time"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_materi">Materi</Label>
                <Input id="realisasi_materi" name="materi" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_jenis">Jenis</Label>
                <select
                  id="realisasi_jenis"
                  name="jenis"
                  className={kelasSelect}
                  defaultValue="luring"
                >
                  <option value="luring">Luring</option>
                  <option value="daring">Daring</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_tempat">Tempat</Label>
                <Input id="realisasi_tempat" name="tempat" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_umat">Jumlah umat</Label>
                <Input
                  id="realisasi_umat"
                  name="jumlah_umat"
                  type="number"
                  min={0}
                  defaultValue={0}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="realisasi_pokbin">Pokbin</Label>
                <Input id="realisasi_pokbin" name="pokbin" />
              </div>
              <div className="flex items-end">
                <Button type="submit">Tambah realisasi</Button>
              </div>
            </form>
          </details>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
