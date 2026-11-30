export type Peran = "penyuluh" | "pembimas" | "admin";
export type Satker = "kristen" | "katolik";
export type JenisKegiatan = "daring" | "luring";
export type StatusPeriode = "buka" | "tutup";
export type StatusLaporan =
  | "draf"
  | "dikirim"
  | "diterima"
  | "perlu_perbaikan";

export interface Profil {
  id: string;
  nama: string;
  nip: string | null;
  email: string;
  peran: Peran;
  satker: Satker | null;
  wilayah_binaan: string | null;
  unit_kerja: string | null;
  aktif: boolean;
}

export interface Periode {
  id: string;
  bulan: number;
  tahun: number;
  satker: Satker;
  status: StatusPeriode;
  tanggal_tutup: string | null;
}

export interface Rencana {
  id: string;
  judul: string;
  tanggal: string;
  materi: string | null;
  jenis: JenisKegiatan;
  tempat: string | null;
  jumlah_umat: number;
  pokbin: string | null;
}

export interface Realisasi {
  id: string;
  tanggal: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  materi: string | null;
  jenis: JenisKegiatan;
  tempat: string | null;
  jumlah_umat: number;
  pokbin: string | null;
}

export interface Laporan {
  id: string;
  penyuluh_id: string;
  periode_id: string;
  link_drive: string | null;
  link_perencanaan: string | null;
  link_hasil: string | null;
  catatan: string | null;
  status: StatusLaporan;
  nomor_laporan: string | null;
  kode_verifikasi: string | null;
  jumlah_revisi: number;
  dikirim_pada: string | null;
  tanggal_keputusan: string | null;
  tidak_wajib_lapor: boolean;
}

export interface CatatanPerbaikan {
  id: string;
  isi: string;
  tanggal: string;
  sudah_diperbaiki: boolean;
}

export interface LaporanDenganCatatan extends Laporan {
  catatan_perbaikan?: CatatanPerbaikan[];
}

export interface RingkasPenyuluh {
  id: string;
  nama: string;
  nip: string | null;
}
