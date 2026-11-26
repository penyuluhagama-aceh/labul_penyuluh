"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

function teks(nilai: FormDataEntryValue | null) {
  return typeof nilai === "string" ? nilai : "";
}

function kembali(jenis: "ok" | "error", pesan: string): never {
  redirect(`/akun?${jenis}=${encodeURIComponent(pesan)}`);
}

export async function ubahKataSandi(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const email = data.claims.email as string | undefined;
  const lama = teks(formData.get("kata_sandi_lama"));
  const baru = teks(formData.get("kata_sandi_baru"));
  const ulangi = teks(formData.get("ulangi_kata_sandi"));

  if (!email) {
    kembali("error", "Sesi tidak memuat email akun. Silakan masuk ulang.");
  }
  if (!lama || !baru || !ulangi) {
    kembali("error", "Semua kolom kata sandi wajib diisi.");
  }
  if (baru.length < 8) {
    kembali("error", "Kata sandi baru minimal 8 karakter.");
  }
  if (baru !== ulangi) {
    kembali("error", "Ulangi kata sandi baru tidak sama.");
  }
  if (baru === lama) {
    kembali("error", "Kata sandi baru harus berbeda dari kata sandi saat ini.");
  }

  // Pastikan pemilik akun memang tahu kata sandi lama.
  const pemeriksa = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { error: errorMasuk } = await pemeriksa.auth.signInWithPassword({
    email,
    password: lama,
  });

  if (errorMasuk) {
    kembali(
      "error",
      /rate|too many/i.test(errorMasuk.message)
        ? "Terlalu banyak percobaan. Coba lagi beberapa saat."
        : "Kata sandi saat ini salah.",
    );
  }

  const { error: errorUbah } = await supabase.auth.updateUser({
    password: baru,
  });

  if (errorUbah) {
    kembali(
      "error",
      errorUbah.message.includes("should be different")
        ? "Kata sandi baru harus berbeda dari kata sandi sebelumnya."
        : errorUbah.message,
    );
  }

  revalidatePath("/akun");
  kembali("ok", "Kata sandi berhasil diperbarui. Gunakan kata sandi baru saat masuk berikutnya.");
}
