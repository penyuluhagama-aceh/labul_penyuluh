import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/types";

/**
 * Mengambil sesi login + baris profil pengguna.
 * Redirect ke halaman login bila belum ada sesi.
 * `profil` bernilai null bila baris belum dibuat (mis. sign-up lama).
 * `error` diisi bila query gagal, biasanya karena skema database belum dibuat.
 */
export async function ambilProfil() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const claims = data.claims;
  const userId = claims.sub as string;
  const email = (claims.email as string | undefined) ?? null;

  const { data: profil, error: profilError } = await supabase
    .from("pengguna")
    .select(
      "id, nama, nip, email, peran, satker, wilayah_binaan, unit_kerja, aktif",
    )
    .eq("id", userId)
    .maybeSingle();

  return {
    supabase,
    userId,
    email,
    profil: (profil as Profil | null) ?? null,
    error: profilError?.message ?? null,
  };
}
