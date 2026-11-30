import type { NextRequest } from "next/server";

import { driveFileId, tautanDriveValid } from "@/lib/drive";
import { createClient } from "@/lib/supabase/server";

type HasilPeriksa = {
  ok: boolean;
  pesan: string;
};

function jawab(hasil: HasilPeriksa, status = 200) {
  return Response.json(hasil, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Memeriksa satu tautan Google Drive hanya saat pengguna menekan tombol.
 * Tidak ada polling atau pemeriksaan berkala dari halaman.
 */
export async function GET(permintaan: NextRequest) {
  const supabase = await createClient();
  const { data: sesi, error: errorSesi } = await supabase.auth.getClaims();
  if (errorSesi || !sesi?.claims) {
    return jawab({ ok: false, pesan: "Sesi login tidak ditemukan." }, 401);
  }

  const { data: profil } = await supabase
    .from("pengguna")
    .select("aktif")
    .eq("id", sesi.claims.sub as string)
    .maybeSingle();

  if (!profil?.aktif) {
    return jawab({ ok: false, pesan: "Akun Anda belum aktif." }, 403);
  }

  const url = permintaan.nextUrl.searchParams.get("url")?.trim() ?? "";
  if (!url) {
    return jawab({ ok: false, pesan: "Tautan masih kosong." });
  }

  if (!tautanDriveValid(url)) {
    return jawab({
      ok: false,
      pesan:
        "Tautan tidak valid. Gunakan tautan file Google Drive (bukan tautan folder).",
    });
  }

  const id = driveFileId(url);
  if (!id) {
    return jawab({ ok: false, pesan: "ID file Google Drive tidak ditemukan." });
  }

  try {
    // Alamat unduh ini membedakan file publik dari file yang masih dibatasi.
    const respons = await fetch(
      `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`,
      {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; SIMPEL-KK/1.0; +https://kemenag.go.id)",
        },
      },
    );

    // Jangan membaca isi PDF; cukup periksa status/arah pengalihan.
    await respons.body?.cancel();

    const arah = respons.headers.get("location") ?? "";

    if (respons.status >= 300 && respons.status < 400) {
      if (arah.includes("accounts.google.com")) {
        return jawab({
          ok: false,
          pesan:
            "Dokumen tidak dapat diakses publik. Ubah berbagi Drive menjadi “Siapa saja yang memiliki tautan”.",
        });
      }
      if (arah.includes("usercontent.google.com") || arah.includes("drive.google.com")) {
        return jawab({ ok: true, pesan: "Dokumen dapat dibuka." });
      }
      return jawab({
        ok: false,
        pesan: "Google Drive mengalihkan tautan ke halaman lain. Periksa izin berbagi file.",
      });
    }

    if (respons.ok) {
      const tipe = respons.headers.get("content-type") ?? "";
      if (tipe.includes("text/html")) {
        return jawab({
          ok: false,
          pesan:
            "File meminta login. Pastikan izin berbagi “Siapa saja yang memiliki tautan”.",
        });
      }
      return jawab({ ok: true, pesan: "Dokumen dapat dibuka." });
    }

    if (respons.status === 404) {
      return jawab({ ok: false, pesan: "File tidak ditemukan di Google Drive." });
    }

    return jawab({
      ok: false,
      pesan: `Dokumen tidak dapat dibuka (status ${respons.status}). Periksa izin berbagi file.`,
    });
  } catch {
    return jawab({
      ok: false,
      pesan:
        "Tidak dapat menghubungi Google Drive. Periksa koneksi lalu coba lagi.",
    });
  }
}
