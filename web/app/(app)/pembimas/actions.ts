"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

function teks(nilai: FormDataEntryValue | null) {
  return typeof nilai === "string" ? nilai.trim() : "";
}

function kembaliPembimas(
  periodeId: string,
  jenis: "ok" | "error",
  pesan: string,
): never {
  redirect(
    `/pembimas?periode=${encodeURIComponent(periodeId)}&${jenis}=${encodeURIComponent(pesan)}`,
  );
}

export async function nilaiLaporan(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }
  const userId = data.claims.sub as string;

  const laporanId = teks(formData.get("laporan_id"));
  const periodeId = teks(formData.get("periode_id"));
  const keputusan = teks(formData.get("keputusan"));
  const catatan = teks(formData.get("catatan"));

  if (!laporanId || !periodeId) {
    kembaliPembimas(periodeId, "error", "Laporan tidak ditemukan.");
  }

  if (keputusan !== "diterima" && keputusan !== "perlu_perbaikan") {
    kembaliPembimas(periodeId, "error", "Keputusan penilaian tidak sah.");
  }

  if (keputusan === "perlu_perbaikan" && !catatan) {
    kembaliPembimas(
      periodeId,
      "error",
      "Catatan wajib diisi saat mengembalikan laporan untuk perbaikan.",
    );
  }

  const { data: laporan, error: errorLaporan } = await supabase
    .from("laporan_bulanan")
    .select("id, status")
    .eq("id", laporanId)
    .maybeSingle();

  if (errorLaporan) {
    kembaliPembimas(periodeId, "error", errorLaporan.message);
  }

  if (!laporan) {
    kembaliPembimas(periodeId, "error", "Laporan tidak ditemukan.");
  }

  if (laporan.status !== "dikirim") {
    kembaliPembimas(
      periodeId,
      "error",
      "Laporan ini sudah dinilai atau belum dikirim.",
    );
  }

  const { error: errorUpdate } = await supabase
    .from("laporan_bulanan")
    .update({ status: keputusan })
    .eq("id", laporanId);

  if (errorUpdate) {
    kembaliPembimas(periodeId, "error", errorUpdate.message);
  }

  if (catatan) {
    const { error: errorCatatan } = await supabase
      .from("catatan_perbaikan")
      .insert({
        laporan_id: laporanId,
        penilai_id: userId,
        isi: catatan,
      });

    if (errorCatatan) {
      kembaliPembimas(
        periodeId,
        "error",
        `Status laporan sudah diperbarui, tetapi catatan gagal disimpan: ${errorCatatan.message}`,
      );
    }
  }

  revalidatePath("/pembimas");
  kembaliPembimas(
    periodeId,
    "ok",
    keputusan === "diterima"
      ? "Laporan ditandai Diterima."
      : "Laporan dikembalikan untuk perbaikan.",
  );
}
