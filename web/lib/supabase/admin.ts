import { createClient } from "@supabase/supabase-js";

/**
 * Klien Supabase dengan kunci layanan (service role). Hanya untuk kode server:
 * dipakai membuat akun login baru lewat Auth Admin API.
 * Jangan pernah diimpor dari komponen klien.
 */
export function kunciLayananTersedia() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
  );
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SECRET_KEY;

  if (!url || !kunci) {
    throw new Error(
      "SUPABASE_SECRET_KEY belum diatur. Tambahkan kunci layanan Supabase pada variabel lingkungan server.",
    );
  }

  return createClient(url, kunci, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
