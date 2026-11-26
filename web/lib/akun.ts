/**
 * Login aplikasi memakai "nama pengguna" (admin, pemkris, pemkat, atau NIP),
 * sedangkan Supabase Auth memerlukan email. Nama pengguna dipetakan ke email
 * internal dengan domain tetap di bawah ini.
 */
export const DOMAIN_AKUN = "labul.penyuluh.id";

/** Ubah nama pengguna menjadi email internal; email asli dibiarkan apa adanya. */
export function emailDariUsername(masukan: string) {
  const bersih = masukan.trim().toLowerCase();
  if (!bersih) return "";
  return bersih.includes("@") ? bersih : `${bersih}@${DOMAIN_AKUN}`;
}

/** Kembalikan nama pengguna dari email internal; email lain ditampilkan utuh. */
export function usernameDariEmail(email: string | null | undefined) {
  if (!email) return "";
  const pisah = email.toLowerCase().split("@");
  if (pisah.length !== 2) return email;
  const [nama, domain] = pisah;
  return domain === DOMAIN_AKUN ? nama : email;
}
