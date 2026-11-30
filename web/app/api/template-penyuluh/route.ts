import { buatTemplatePenyuluh } from "@/lib/excel-penyuluh";
import { createClient } from "@/lib/supabase/server";

/** Unduh templat Excel impor akun penyuluh. Hanya untuk admin yang aktif. */
export async function GET() {
  const supabase = await createClient();
  const { data: sesi, error: errorSesi } = await supabase.auth.getClaims();

  if (errorSesi || !sesi?.claims) {
    return new Response("Sesi login tidak ditemukan.", { status: 401 });
  }

  const { data: profil } = await supabase
    .from("pengguna")
    .select("peran, aktif")
    .eq("id", sesi.claims.sub as string)
    .maybeSingle();

  if (!profil?.aktif || profil.peran !== "admin") {
    return new Response("Hanya admin yang dapat mengunduh templat ini.", {
      status: 403,
    });
  }

  const isi = await buatTemplatePenyuluh();

  return new Response(isi, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="template-akun-penyuluh.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
