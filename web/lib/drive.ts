/**
 * Mengubah tautan Google Drive menjadi URL pratinjau yang bisa dibuka
 * di tab baru. Bila ID file tidak ditemukan, tautan asli dikembalikan.
 */
export function drivePreviewUrl(url: string | null | undefined) {
  if (!url) return null;

  const dariPath = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  const dariQuery = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  const id = dariPath?.[1] ?? dariQuery?.[1];

  if (!id) return url;
  return `https://drive.google.com/file/d/${id}/preview`;
}

export function tautanDriveValid(url: string) {
  return /^https:\/\/(drive|docs)\.google\.com\//i.test(url);
}
