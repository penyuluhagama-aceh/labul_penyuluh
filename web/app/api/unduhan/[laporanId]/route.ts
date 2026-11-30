import type { NextRequest } from "next/server";

import { renderLaporanPenyuluh } from "@/lib/pdf/laporan-penyuluh";
import { createClient } from "@/lib/supabase/server";
import type {
  Laporan,
  Periode,
  Profil,
  Realisasi,
  Satker,
} from "@/lib/types";

type Konteks = { params: Promise<{ laporanId: string }> };

function gagal(pesan: string, status: number) {
  return new Response(pesan, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(_permintaan: NextRequest, konteks: Konteks) {
  const { laporanId } = await konteks.params;

  const supabase = await createClient();
  const { data: sesi, error: errorSesi } = await supabase.auth.getClaims();
  if (errorSesi || !sesi?.claims) {
    return gagal("Sesi login tidak ditemukan. Silakan masuk kembali.", 401);
  }
  const userId = sesi.claims.sub as string;

  const { data: profilData } = await supabase
    .from("pengguna")
    .select("id, nama, nip, email, peran, satker, wilayah_binaan, unit_kerja, aktif")
    .eq("id", userId)
    .maybeSingle();
  const profil = profilData as Profil | null;

  if (!profil || !profil.aktif) {
    return gagal("Akun Anda belum aktif.", 403);
  }
  if (profil.peran !== "penyuluh" || !profil.satker) {
    return gagal("Unduhan ini hanya tersedia untuk akun penyuluh.", 403);
  }

  const { data: laporanData, error: errorLaporan } = await supabase
    .from("laporan_bulanan")
    .select(
      "id, penyuluh_id, periode_id, link_drive, link_perencanaan, link_hasil, catatan, status, nomor_laporan, kode_verifikasi, jumlah_revisi, dikirim_pada, tanggal_keputusan, tidak_wajib_lapor, dinilai_oleh",
    )
    .eq("id", laporanId)
    .maybeSingle();

  if (errorLaporan) {
    return gagal(`Gagal membaca laporan: ${errorLaporan.message}`, 500);
  }
  if (!laporanData) {
    return gagal("Laporan tidak ditemukan.", 404);
  }

  const laporan = laporanData as Laporan;
  if (laporan.penyuluh_id !== userId) {
    return gagal("Laporan ini bukan milik akun Anda.", 403);
  }
  if (laporan.status !== "diterima") {
    return gagal(
      "Laporan belum diterima Pembimas. Unduhan tersedia setelah laporan diterima.",
      409,
    );
  }

  const dinilaiOleh = (laporanData as { dinilai_oleh?: string | null })
    .dinilai_oleh;

  const kueriPembimas = supabase
    .from("pengguna")
    .select("id, nama, nip");

  const [periodeRes, realisasiRes, pembimasRes] = await Promise.all([
    supabase
      .from("periode")
      .select("id, bulan, tahun, satker, status, tanggal_tutup")
      .eq("id", laporan.periode_id)
      .maybeSingle(),
    supabase
      .from("realisasi")
      .select(
        "id, tanggal, jam_mulai, jam_selesai, materi, jenis, tempat, jumlah_umat, pokbin",
      )
      .eq("penyuluh_id", userId)
      .eq("periode_id", laporan.periode_id)
      .order("tanggal", { ascending: true }),
    // Utamakan Pembimas yang menilai laporan ini, agar tanda tangannya tepat.
    (dinilaiOleh
      ? kueriPembimas.eq("id", dinilaiOleh)
      : kueriPembimas
          .eq("satker", profil.satker)
          .eq("peran", "pembimas")
          .eq("aktif", true)
          .limit(1)
    ).maybeSingle(),
  ]);

  if (periodeRes.error || realisasiRes.error) {
    return gagal(
      `Gagal menyiapkan data laporan: ${(periodeRes.error ?? realisasiRes.error)?.message}`,
      500,
    );
  }
  if (!periodeRes.data) {
    return gagal("Periode laporan tidak ditemukan.", 404);
  }

  const pembimas = pembimasRes.data as {
    id: string;
    nama: string;
    nip: string | null;
  } | null;

  if (!pembimas) {
    return gagal(
      "Akun Pembimas untuk satker Anda belum tersedia. Hubungi admin.",
      409,
    );
  }

  const { data: ttdData, error: errorTtd } = await supabase
    .from("tanda_tangan")
    .select("*")
    .eq("pengguna_id", pembimas.id)
    .maybeSingle();

  if (errorTtd) {
    return gagal(`Gagal membaca tanda tangan: ${errorTtd.message}`, 500);
  }

  const tandaTangan = ttdData as {
    gambar: string;
    jabatan: string | null;
    nip: string | null;
    tempat?: string | null;
  } | null;

  if (!tandaTangan?.gambar) {
    return gagal(
      "Tanda tangan Pembimas belum diunggah. Hubungi Pembimas agar mengunggah tanda tangan PNG di halaman Penilaian.",
      409,
    );
  }

  const { buffer, namaBerkas } = await renderLaporanPenyuluh({
    penyuluh: {
      nama: profil.nama,
      nip: profil.nip,
      wilayah_binaan: profil.wilayah_binaan,
      unit_kerja: profil.unit_kerja,
      satker: profil.satker as Satker,
    },
    periode: periodeRes.data as Periode,
    laporan: {
      nomor_laporan: laporan.nomor_laporan,
      kode_verifikasi: laporan.kode_verifikasi,
      link_perencanaan: laporan.link_perencanaan,
      link_hasil: laporan.link_hasil ?? laporan.link_drive,
      catatan: laporan.catatan,
      tanggal_keputusan: laporan.tanggal_keputusan,
    },
    realisasi: (realisasiRes.data ?? []) as Realisasi[],
    pembimas: {
      nama: pembimas.nama,
      jabatan: tandaTangan.jabatan,
      nip: tandaTangan.nip ?? pembimas.nip,
      tempat: tandaTangan.tempat ?? null,
      gambar: tandaTangan.gambar,
    },
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${namaBerkas.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(namaBerkas)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
