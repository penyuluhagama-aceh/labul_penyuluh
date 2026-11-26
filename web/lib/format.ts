export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export function labelPeriode(bulan: number, tahun: number) {
  return `${NAMA_BULAN[bulan - 1] ?? bulan} ${tahun}`;
}

export function labelSatker(satker: string | null) {
  if (satker === "kristen") return "Kristen";
  if (satker === "katolik") return "Katolik";
  return "-";
}

export function formatTanggal(value: string | null | undefined) {
  if (!value) return "-";
  const tanggal = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(tanggal.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
    tanggal,
  );
}

export function formatJam(value: string | null | undefined) {
  if (!value) return "-";
  return value.slice(0, 5);
}

export function formatJamRentang(
  mulai: string | null | undefined,
  selesai: string | null | undefined,
) {
  if (!mulai && !selesai) return "-";
  return `${formatJam(mulai)} - ${formatJam(selesai)}`;
}

export function formatTanggalWaktu(value: string | null | undefined) {
  if (!value) return "-";
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(tanggal);
}

export function hariIni() {
  const sekarang = new Date();
  const offset = sekarang.getTimezoneOffset();
  return new Date(sekarang.getTime() - offset * 60_000)
    .toISOString()
    .slice(0, 10);
}
