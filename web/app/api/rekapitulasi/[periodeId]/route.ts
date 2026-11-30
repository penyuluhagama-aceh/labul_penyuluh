import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createAdminClient, kunciLayananTersedia } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { renderRekapitulasi, type BarisRekap } from "@/lib/pdf/rekapitulasi";
import type {
  Laporan,
  Periode,
  Profil,
  Satker,
  StatusLaporan,
} from "@/lib/types";

type Konteks = { params: Promise<{ periodeId: string }> };

type LaporanRekap = Laporan & {
  dinilai_oleh: string | null;
  catatan_perbaikan?: { isi: string; tanggal: string }[];
};

type PembimasRingkas = {
  id: string;
  nama: string;
  nip: string | null;
  unit_kerja: string | null;
  wilayah_binaan: string | null;
  aktif?: boolean;
};

type TandaTangan = {
  gambar: string;
  jabatan: string | null;
  nip: string | null;
  tempat: string | null;
};

function gagal(pesan: string, status: number) {
  return new Response(pesan, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function cariPembimas(
  client: SupabaseClient,
  satker: Satker,
  dinilaiOleh: string | null,
) {
  if (dinilaiOleh) {
    const { data } = await client
      .from("pengguna")
      .select("id, nama, nip")
      .eq("id", dinilaiOleh)
      .eq("peran", "pembimas")
      .maybeSingle();
    if (data) return data as { id: string; nama: string; nip: string | null };
  }

  const { data } = await client
    .from("pengguna")
    .select("id, nama, nip")
    .eq("satker", satker)
    .eq("peran", "pembimas")
    .eq("aktif", true)
    .order("nama", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (data as { id: string; nama: string; nip: string | null } | null) ?? null;
}

export async function GET(permintaan: NextRequest, konteks: Konteks) {
  const { periodeId } = await konteks.params;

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

  if (profil.peran !== "admin" && !profil.satker) {
    return gagal("Satker akun Anda belum diatur.", 403);
  }

  const { data: periodeData, error: errorPeriode } = await supabase
    .from("periode")
    .select("id, bulan, tahun, satker, status, tanggal_tutup")
    .eq("id", periodeId)
    .maybeSingle();

  if (errorPeriode) {
    return gagal(`Gagal membaca periode: ${errorPeriode.message}`, 500);
  }
  if (!periodeData) {
    return gagal("Periode tidak ditemukan atau bukan hak akses Anda.", 404);
  }

  const periode = periodeData as Periode;
  if (profil.peran !== "admin" && periode.satker !== profil.satker) {
    return gagal("Anda tidak berhak mengakses periode satker lain.", 403);
  }

  const [laporanRes, penyuluhRes] = await Promise.all([
    supabase
      .from("laporan_bulanan")
      .select(
        "id, penyuluh_id, periode_id, link_drive, link_perencanaan, link_hasil, catatan, status, nomor_laporan, kode_verifikasi, jumlah_revisi, dikirim_pada, tanggal_keputusan, tidak_wajib_lapor, dinilai_oleh, catatan_perbaikan(isi, tanggal)",
      )
      .eq("periode_id", periode.id),
    supabase
      .from("pengguna")
      .select("id, nama, nip, unit_kerja, wilayah_binaan, aktif")
      .eq("satker", periode.satker)
      .eq("peran", "penyuluh")
      .order("nama", { ascending: true }),
  ]);

  const galat = laporanRes.error ?? penyuluhRes.error;
  if (galat) {
    return gagal(`Gagal menyiapkan rekapitulasi: ${galat.message}`, 500);
  }

  const laporanList = (laporanRes.data ?? []) as unknown as LaporanRekap[];
  const penyuluhList = (penyuluhRes.data ?? []) as PembimasRingkas[];
  const petaLaporan = new Map(
    laporanList.map((laporan) => [laporan.penyuluh_id, laporan]),
  );
  const penyuluhRekap = penyuluhList.filter(
    (penyuluh) => penyuluh.aktif !== false || petaLaporan.has(penyuluh.id),
  );

  const idPenyuluh = penyuluhRekap.map((penyuluh) => penyuluh.id);
  let realisasiList: {
    penyuluh_id: string;
    jenis: string;
    jumlah_umat: number;
  }[] = [];

  if (idPenyuluh.length > 0) {
    const { data: realisasiData, error: errorRealisasi } = await supabase
      .from("realisasi")
      .select("penyuluh_id, jenis, jumlah_umat")
      .eq("periode_id", periode.id)
      .in("penyuluh_id", idPenyuluh);

    if (errorRealisasi) {
      return gagal(
        `Gagal membaca kegiatan penyuluh: ${errorRealisasi.message}`,
        500,
      );
    }
    realisasiList = realisasiData ?? [];
  }

  const petaKegiatan = new Map<
    string,
    { kegiatan: number; umat: number; daring: number }
  >();
  for (const realisasi of realisasiList) {
    const ringkas = petaKegiatan.get(realisasi.penyuluh_id) ?? {
      kegiatan: 0,
      umat: 0,
      daring: 0,
    };
    ringkas.kegiatan += 1;
    ringkas.umat += realisasi.jumlah_umat ?? 0;
    if (realisasi.jenis === "daring") ringkas.daring += 1;
    petaKegiatan.set(realisasi.penyuluh_id, ringkas);
  }

  const baris: BarisRekap[] = penyuluhRekap.map((penyuluh) => {
    const laporan = petaLaporan.get(penyuluh.id);
    const kegiatan = petaKegiatan.get(penyuluh.id) ?? {
      kegiatan: 0,
      umat: 0,
      daring: 0,
    };
    const catatan = [...(laporan?.catatan_perbaikan ?? [])]
      .sort(
        (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime(),
      )
      .map((item) => item.isi);

    return {
      id: penyuluh.id,
      nama: penyuluh.nama,
      nip: penyuluh.nip,
      unit_kerja: penyuluh.unit_kerja,
      wilayah_binaan: penyuluh.wilayah_binaan,
      nomor_laporan: laporan?.nomor_laporan ?? null,
      kode_verifikasi: laporan?.kode_verifikasi ?? null,
      status: (laporan?.status ?? "belum") as StatusLaporan | "belum",
      link_perencanaan:
        laporan?.link_perencanaan ??
        (laporan?.link_drive && !laporan?.link_hasil ? laporan.link_drive : null),
      link_hasil: laporan?.link_hasil ?? laporan?.link_drive ?? null,
      catatan: laporan?.catatan ?? null,
      jumlah_revisi: laporan?.jumlah_revisi ?? 0,
      dikirim_pada: laporan?.dikirim_pada ?? null,
      tanggal_keputusan: laporan?.tanggal_keputusan ?? null,
      kegiatan: kegiatan.kegiatan,
      umat: kegiatan.umat,
      daring: kegiatan.daring,
      luring: kegiatan.kegiatan - kegiatan.daring,
      catatan_perbaikan: catatan,
    };
  });

  const dinilaiOleh =
    laporanList.find((laporan) => laporan.dinilai_oleh)?.dinilai_oleh ?? null;

  // Penyuluh tidak dapat membaca profil Pembimas karena RLS. Untuk menyusun
  // blok tanda tangan pada dokumen resmi, gunakan kunci layanan server hanya
  // untuk membaca profil dan tanda tangan Pembimas (bukan data laporan lain).
  let klienPembimas: SupabaseClient = supabase;
  if (profil.peran === "penyuluh") {
    if (kunciLayananTersedia()) {
      klienPembimas = createAdminClient();
    } else {
      klienPembimas = supabase;
    }
  }

  let pembimas = await cariPembimas(
    klienPembimas,
    periode.satker,
    dinilaiOleh,
  );

  if (!pembimas && klienPembimas !== supabase) {
    pembimas = await cariPembimas(supabase, periode.satker, dinilaiOleh);
  }

  let tandaTangan: TandaTangan | null = null;
  if (pembimas) {
    const { data: ttdData } = await klienPembimas
      .from("tanda_tangan")
      .select("gambar, jabatan, nip, tempat")
      .eq("pengguna_id", pembimas.id)
      .maybeSingle();
    tandaTangan = (ttdData as TandaTangan | null) ?? null;
  } else if (dinilaiOleh) {
    // Cadangan bila kunci layanan tidak tersedia: RLS tanda_tangan masih
    // mengizinkan pembacaan untuk pengguna pada satker yang sama.
    const { data: ttdData } = await supabase
      .from("tanda_tangan")
      .select("gambar, jabatan, nip, tempat")
      .eq("pengguna_id", dinilaiOleh)
      .maybeSingle();
    tandaTangan = (ttdData as TandaTangan | null) ?? null;
  }

  const tanggalDokumen =
    baris
      .map((item) => item.tanggal_keputusan)
      .filter((nilai): nilai is string => Boolean(nilai))
      .sort()
      .at(-1) ??
    baris
      .map((item) => item.dikirim_pada)
      .filter((nilai): nilai is string => Boolean(nilai))
      .sort()
      .at(-1) ??
    new Date().toISOString();

  const kodeSatker = periode.satker === "katolik" ? "KAT" : "KRIS";
  const kodeVerifikasi = `REKAP-${kodeSatker}/${periode.tahun}/${String(
    periode.bulan,
  ).padStart(2, "0")}`;

  const { buffer, namaBerkas } = await renderRekapitulasi({
    periode: {
      bulan: periode.bulan,
      tahun: periode.tahun,
      satker: periode.satker,
    },
    baris,
    kodeVerifikasi,
    tanggalDokumen,
    pembimas: {
      nama: pembimas?.nama ?? `Pembimas Agama ${periode.satker}`,
      jabatan: tandaTangan?.jabatan ?? null,
      nip: tandaTangan?.nip ?? pembimas?.nip ?? null,
      tempat: tandaTangan?.tempat ?? null,
      gambar: tandaTangan?.gambar ?? null,
      satker: periode.satker,
    },
  });

  const unduh = permintaan.nextUrl.searchParams.get("mode") === "unduh";
  const namaAman = namaBerkas.replace(/[^\x20-\x7e]/g, "_");

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${unduh ? "attachment" : "inline"}; filename="${namaAman}"; filename*=UTF-8''${encodeURIComponent(namaBerkas)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
