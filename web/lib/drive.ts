/**
 * Mengambil ID file Google Drive dari beberapa bentuk tautan yang umum.
 * Contoh: drive.google.com/file/d/ID/view, drive.google.com/open?id=ID.
 */
export function driveFileId(url: string | null | undefined) {
  if (!url) return null;

  const dariPath = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  const dariQuery = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return dariPath?.[1] ?? dariQuery?.[1] ?? null;
}

/**
 * Mengubah tautan Google Drive menjadi URL pratinjau yang bisa dibuka
 * di dalam aplikasi. Bila ID file tidak ditemukan, tautan asli dikembalikan.
 */
export function drivePreviewUrl(url: string | null | undefined) {
  if (!url) return null;

  const id = driveFileId(url);
  if (!id) return url;
  return `https://drive.google.com/file/d/${id}/preview`;
}

/** Tautan yang dapat dibuka langsung di Google Drive. */
export function driveBukaUrl(url: string | null | undefined) {
  if (!url) return null;

  const id = driveFileId(url);
  if (!id) return url;
  return `https://drive.google.com/file/d/${id}/view`;
}

/** Hanya menerima tautan file Google Drive, bukan tautan folder. */
export function tautanDriveValid(url: string) {
  return /^https:\/\/(drive|docs)\.google\.com\//i.test(url) && Boolean(driveFileId(url));
}

/** Tautan ringkas untuk dicetak di PDF. */
export function tautanTanpaProtokol(url: string | null | undefined) {
  return (url ?? "-").replace(/^https?:\/\//, "").replace(/^www\./, "");
}
