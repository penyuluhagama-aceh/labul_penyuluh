/**
 * Penjaga Supabase lapisan kedua (cadangan bila cron GitHub Actions gagal).
 *
 * Dipanggil oleh Vercel Cron (lihat vercel.json). Tujuannya sama dengan
 * .github/workflows/keep-alive.yml: menjalankan query nyata ke database supaya
 * project Free Plan tidak dijeda karena tidak ada aktivitas ±7 hari.
 *
 * Semua tabel mencabut izin `anon`, jadi publishable key memang dijawab
 * HTTP 401 (permission denied). Jawaban itu tetap berarti permintaan sampai ke
 * database, jadi dianggap "hidup".
 */

type HasilJaga = {
  ok: boolean;
  kode?: number;
  pesan: string;
};

function jawab(hasil: HasilJaga, status = 200) {
  return Response.json(hasil, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(permintaan: Request) {
  // Bila CRON_SECRET diisi di Vercel, hanya Vercel Cron yang boleh memanggil.
  const rahasia = process.env.CRON_SECRET;
  if (rahasia) {
    const kepala = permintaan.headers.get("authorization") ?? "";
    if (kepala !== `Bearer ${rahasia}`) {
      return jawab({ ok: false, pesan: "Tidak diizinkan." }, 401);
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !kunci) {
    return jawab(
      { ok: false, pesan: "NEXT_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY belum diisi." },
      500,
    );
  }

  try {
    const respons = await fetch(
      `${url}/rest/v1/laporan_bulanan?select=id&limit=1`,
      {
        headers: { apikey: kunci, Authorization: `Bearer ${kunci}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
      },
    );

    const isi = await respons.text();

    if (/invalid api key|no api key/i.test(isi)) {
      return jawab(
        { ok: false, kode: respons.status, pesan: "Publishable key ditolak Supabase." },
        502,
      );
    }

    // 200 = query berhasil; 401 = permintaan sampai ke database lalu ditolak RLS.
    if (respons.ok || respons.status === 401) {
      return jawab({
        ok: true,
        kode: respons.status,
        pesan: "Database Supabase menerima permintaan.",
      });
    }

    return jawab(
      {
        ok: false,
        kode: respons.status,
        pesan: `Supabase menjawab HTTP ${respons.status}.`,
      },
      502,
    );
  } catch {
    return jawab(
      { ok: false, pesan: "Tidak dapat menghubungi Supabase." },
      502,
    );
  }
}
