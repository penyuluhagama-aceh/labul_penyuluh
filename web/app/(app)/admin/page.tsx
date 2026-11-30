import { Suspense } from "react";
import { redirect } from "next/navigation";

import { ConfirmButton } from "@/components/confirm-button";
import { PetunjukGeser } from "@/components/petunjuk-geser";
import { SkemaBelumSiap } from "@/components/skema-belum-siap";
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
import { ambilProfil } from "@/lib/auth";
import { formatTanggal, labelPeriode, labelSatker } from "@/lib/format";
import type { Periode, Satker } from "@/lib/types";

import {
  buatPeriode,
  imporPenyuluh,
  resetKataSandiPenyuluh,
  tambahPenyuluh,
  ubahAkunPenyuluh,
  ubahStatusPeriode,
} from "./actions";

type Props = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

type AkunPenyuluh = {
  id: string;
  nama: string;
  nip: string | null;
  satker: Satker | null;
  aktif: boolean;
};

const kelasSelect =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const namaBulan = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    new Date(2026, i, 1),
  ),
);

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<Memuat />}>
      <Konten searchParams={searchParams} />
    </Suspense>
  );
}

function Memuat() {
  return <p className="text-sm text-muted-foreground">Memuat data admin…</p>;
}

async function Konten({ searchParams }: Props) {
  const sp = await searchParams;
  const { supabase, profil, error } = await ambilProfil();

  if (error) return <SkemaBelumSiap pesan={error} />;
  if (!profil || profil.peran !== "admin" || !profil.aktif) {
    redirect("/dashboard");
  }

  const [periodeRes, akunRes] = await Promise.all([
    supabase
      .from("periode")
      .select("id, bulan, tahun, satker, status, tanggal_tutup")
      .order("tahun", { ascending: false })
      .order("bulan", { ascending: false })
      .order("satker", { ascending: true }),
    supabase
      .from("pengguna")
      .select("id, nama, nip, satker, aktif")
      .eq("peran", "penyuluh")
      .order("satker", { ascending: true })
      .order("nama", { ascending: true }),
  ]);

  const galat = periodeRes.error ?? akunRes.error;
  if (galat) return <SkemaBelumSiap pesan={galat.message} />;

  const periodeList = (periodeRes.data ?? []) as Periode[];
  const akunList = (akunRes.data ?? []) as AkunPenyuluh[];
  const tahunSekarang = new Date().getFullYear();
  const aktifJumlah = akunList.filter((akun) => akun.aktif).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Administrasi</h1>
        <p className="text-sm text-muted-foreground">
          Kelola periode laporan dan status akun penyuluh.
        </p>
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
          <CardTitle>Periode laporan</CardTitle>
          <CardDescription>
            Satu periode per satker. Periode tutup tidak dapat diisi penyuluh.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form
            action={buatPeriode}
            className="grid items-end gap-3 sm:grid-cols-4"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="bulan">Bulan</Label>
              <select
                id="bulan"
                name="bulan"
                className={kelasSelect}
                defaultValue={new Date().getMonth() + 1}
              >
                {namaBulan.map((nama, index) => (
                  <option key={nama} value={index + 1}>
                    {nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="tahun">Tahun</Label>
              <Input
                id="tahun"
                name="tahun"
                type="number"
                min={2000}
                max={2100}
                defaultValue={tahunSekarang}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="satker">Satker</Label>
              <select
                id="satker"
                name="satker"
                className={kelasSelect}
                defaultValue="kristen"
              >
                <option value="kristen">Kristen</option>
                <option value="katolik">Katolik</option>
              </select>
            </div>
            <Button type="submit">Tambah periode</Button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Periode</th>
                  <th className="py-2 pr-3 font-medium">Satker</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Ditutup</th>
                  <th className="py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {periodeList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-4 text-sm text-muted-foreground"
                    >
                      Belum ada periode. Tambahkan periode pertama di atas.
                    </td>
                  </tr>
                ) : (
                  periodeList.map((periode) => (
                    <tr key={periode.id} className="border-b last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {labelPeriode(periode.bulan, periode.tahun)}
                      </td>
                      <td className="py-2 pr-3">
                        {labelSatker(periode.satker)}
                      </td>
                      <td className="py-2 pr-3 capitalize">
                        {periode.status}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {periode.tanggal_tutup
                          ? formatTanggal(periode.tanggal_tutup)
                          : "-"}
                      </td>
                      <td className="py-2">
                        <form action={ubahStatusPeriode}>
                          <input type="hidden" name="id" value={periode.id} />
                          <input
                            type="hidden"
                            name="status"
                            value={periode.status === "buka" ? "tutup" : "buka"}
                          />
                          <Button type="submit" variant="outline" size="sm">
                            {periode.status === "buka" ? "Tutup" : "Buka"}
                          </Button>
                        </form>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PetunjukGeser />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Akun penyuluh</CardTitle>
          <CardDescription>
            {akunList.length} penyuluh terdaftar, {aktifJumlah} aktif. Nama
            pengguna login adalah NIP, kata sandi awal 12345678.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Tambah akun penyuluh
            </summary>
            <form
              action={tambahPenyuluh}
              className="mt-4 grid gap-3 md:grid-cols-2"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="nama_baru">Nama lengkap</Label>
                <Input id="nama_baru" name="nama" required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="nip_baru">NIP (nama pengguna)</Label>
                <Input
                  id="nip_baru"
                  name="nip"
                  inputMode="numeric"
                  pattern="\d{8,20}"
                  title="NIP berupa angka 8–20 digit"
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="satker_baru">Satker</Label>
                <select
                  id="satker_baru"
                  name="satker"
                  className={kelasSelect}
                  defaultValue="kristen"
                >
                  <option value="kristen">Kristen</option>
                  <option value="katolik">Katolik</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="wilayah_baru">Wilayah binaan</Label>
                <Input id="wilayah_baru" name="wilayah_binaan" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="unit_baru">Unit kerja</Label>
                <Input id="unit_baru" name="unit_kerja" />
              </div>
              <div className="flex items-end">
                <Button type="submit">Buat akun</Button>
              </div>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">
              Akun langsung aktif dengan kata sandi awal 12345678. Nama pengguna
              login adalah NIP yang diisi.
            </p>
          </details>

          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Impor banyak akun dari Excel
            </summary>
            <form
              action={imporPenyuluh}
              encType="multipart/form-data"
              className="mt-4 space-y-3"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="berkas_excel">Berkas Excel (.xlsx)</Label>
                <Input
                  id="berkas_excel"
                  name="berkas"
                  type="file"
                  accept=".xlsx"
                  required
                />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Button type="submit">Impor akun</Button>
                <a
                  href="/api/template-penyuluh"
                  className="text-sm font-medium underline underline-offset-4"
                >
                  Unduh templat Excel
                </a>
              </div>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">
              Satu baris untuk satu penyuluh: Nama Lengkap, NIP, Satker, Wilayah
              Binaan, Unit Kerja. Nama pengguna memakai NIP dan kata sandi awal
              12345678. Baris yang NIP-nya sudah terdaftar dilewati dan
              dilaporkan, baris lain tetap diproses.
            </p>
          </details>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Nama</th>
                  <th className="py-2 pr-3 font-medium">NIP</th>
                  <th className="py-2 pr-3 font-medium">Satker</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {akunList.map((akun) => (
                  <tr key={akun.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {akun.nama}
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs whitespace-nowrap">
                      {akun.nip ?? "-"}
                    </td>
                    <td className="py-2 pr-3">
                      <form
                        action={ubahAkunPenyuluh}
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="id" value={akun.id} />
                        <input
                          type="hidden"
                          name="aktif"
                          value={String(akun.aktif)}
                        />
                        <select
                          name="satker"
                          defaultValue={akun.satker ?? "kristen"}
                          className="h-8 rounded-md border border-input bg-transparent px-2 text-sm"
                        >
                          <option value="kristen">Kristen</option>
                          <option value="katolik">Katolik</option>
                        </select>
                        <Button type="submit" variant="ghost" size="sm">
                          Simpan
                        </Button>
                      </form>
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={
                          akun.aktif
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        }
                      >
                        {akun.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="py-2">
                      <div className="flex items-center gap-1 whitespace-nowrap">
                        <form action={ubahAkunPenyuluh}>
                          <input type="hidden" name="id" value={akun.id} />
                          <input
                            type="hidden"
                            name="satker"
                            value={akun.satker ?? "kristen"}
                          />
                          <input
                            type="hidden"
                            name="aktif"
                            value={String(!akun.aktif)}
                          />
                          <Button type="submit" variant="outline" size="sm">
                            {akun.aktif ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                        </form>
                        <form action={resetKataSandiPenyuluh}>
                          <input type="hidden" name="id" value={akun.id} />
                          <ConfirmButton
                            type="submit"
                            variant="ghost"
                            size="sm"
                            pesan={`Reset kata sandi ${akun.nama} menjadi 12345678?`}
                          >
                            Reset sandi
                          </ConfirmButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PetunjukGeser />
        </CardContent>
      </Card>
    </div>
  );
}
