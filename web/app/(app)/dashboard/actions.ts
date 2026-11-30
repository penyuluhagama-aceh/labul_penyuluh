"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { tautanDriveValid } from "@/lib/drive";
import { createClient } from "@/lib/supabase/server";

function teks(nilai: FormDataEntryValue | null) {
  return typeof nilai === "string" ? nilai.trim() : "";
}

function kosongKeNull(nilai: string) {
  return nilai.length > 0 ? nilai : null;
}

function keAngka(nilai: FormDataEntryValue | null) {
  const angka = Number.parseInt(teks(nilai), 10);
  return Number.isFinite(angka) && angka >= 0 ? angka : 0;
}

function keJenis(nilai: string): "daring" | "luring" {
  return nilai === "daring" ? "daring" : "luring";
}

function kembaliDashboard(
  periodeId: string,
  jenis: "ok" | "error",
  pesan: string,
): never {
  redirect(
    `/dashboard?periode=${encodeURIComponent(periodeId)}&${jenis}=${encodeURIComponent(pesan)}`,
  );
}

async function sesi() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }
  return { supabase, userId: data.claims.sub as string };
}

export async function tambahRencana(formData: FormData) {
  const { supabase, userId } = await sesi();

  const periodeId = teks(formData.get("periode_id"));
  const judul = teks(formData.get("judul"));
  const tanggal = teks(formData.get("tanggal"));

  if (!periodeId || !judul || !tanggal) {
    kembaliDashboard(
      periodeId,
      "error",
      "Judul dan tanggal rencana wajib diisi.",
    );
  }

  const { error } = await supabase.from("rencana").insert({
    penyuluh_id: userId,
    periode_id: periodeId,
    judul,
    tanggal,
    materi: kosongKeNull(teks(formData.get("materi"))),
    jenis: keJenis(teks(formData.get("jenis"))),
    tempat: kosongKeNull(teks(formData.get("tempat"))),
    jumlah_umat: keAngka(formData.get("jumlah_umat")),
    pokbin: kosongKeNull(teks(formData.get("pokbin"))),
  });

  if (error) {
    kembaliDashboard(periodeId, "error", error.message);
  }

  revalidatePath("/dashboard");
  kembaliDashboard(periodeId, "ok", "Rencana berhasil ditambahkan.");
}

export async function hapusRencana(formData: FormData) {
  const { supabase, userId } = await sesi();
  const periodeId = teks(formData.get("periode_id"));
  const id = teks(formData.get("id"));

  if (!id) {
    kembaliDashboard(periodeId, "error", "Rencana tidak ditemukan.");
  }

  const { error } = await supabase
    .from("rencana")
    .delete()
    .eq("id", id)
    .eq("penyuluh_id", userId);

  if (error) {
    kembaliDashboard(periodeId, "error", error.message);
  }

  revalidatePath("/dashboard");
  kembaliDashboard(periodeId, "ok", "Rencana dihapus.");
}

export async function tambahRealisasi(formData: FormData) {
  const { supabase, userId } = await sesi();

  const periodeId = teks(formData.get("periode_id"));
  const tanggal = teks(formData.get("tanggal"));
  const jamMulai = teks(formData.get("jam_mulai"));
  const jamSelesai = teks(formData.get("jam_selesai"));

  if (!periodeId || !tanggal) {
    kembaliDashboard(periodeId, "error", "Tanggal realisasi wajib diisi.");
  }

  if (jamMulai && jamSelesai && jamSelesai < jamMulai) {
    kembaliDashboard(
      periodeId,
      "error",
      "Jam selesai tidak boleh lebih awal dari jam mulai.",
    );
  }

  const { error } = await supabase.from("realisasi").insert({
    penyuluh_id: userId,
    periode_id: periodeId,
    tanggal,
    jam_mulai: kosongKeNull(jamMulai),
    jam_selesai: kosongKeNull(jamSelesai),
    materi: kosongKeNull(teks(formData.get("materi"))),
    jenis: keJenis(teks(formData.get("jenis"))),
    tempat: kosongKeNull(teks(formData.get("tempat"))),
    jumlah_umat: keAngka(formData.get("jumlah_umat")),
    pokbin: kosongKeNull(teks(formData.get("pokbin"))),
  });

  if (error) {
    kembaliDashboard(periodeId, "error", error.message);
  }

  revalidatePath("/dashboard");
  kembaliDashboard(periodeId, "ok", "Realisasi berhasil ditambahkan.");
}

export async function hapusRealisasi(formData: FormData) {
  const { supabase, userId } = await sesi();
  const periodeId = teks(formData.get("periode_id"));
  const id = teks(formData.get("id"));

  if (!id) {
    kembaliDashboard(periodeId, "error", "Realisasi tidak ditemukan.");
  }

  const { error } = await supabase
    .from("realisasi")
    .delete()
    .eq("id", id)
    .eq("penyuluh_id", userId);

  if (error) {
    kembaliDashboard(periodeId, "error", error.message);
  }

  revalidatePath("/dashboard");
  kembaliDashboard(periodeId, "ok", "Realisasi dihapus.");
}

export async function simpanLaporan(formData: FormData) {
  const { supabase, userId } = await sesi();

  const periodeId = teks(formData.get("periode_id"));
  const mode = teks(formData.get("mode")) === "kirim" ? "kirim" : "draf";
  const linkPerencanaan = teks(formData.get("link_perencanaan"));
  const linkHasil = teks(formData.get("link_hasil"));
  const catatan = teks(formData.get("catatan"));

  if (!periodeId) {
    kembaliDashboard("", "error", "Periode laporan tidak ditemukan.");
  }

  if (linkPerencanaan && !tautanDriveValid(linkPerencanaan)) {
    kembaliDashboard(
      periodeId,
      "error",
      "Tautan dokumen perencanaan harus berupa tautan file Google Drive.",
    );
  }

  if (linkHasil && !tautanDriveValid(linkHasil)) {
    kembaliDashboard(
      periodeId,
      "error",
      "Tautan dokumen hasil penyuluhan harus berupa tautan file Google Drive.",
    );
  }

  if (mode === "kirim" && !linkPerencanaan) {
    kembaliDashboard(
      periodeId,
      "error",
      "Tautan dokumen perencanaan wajib diisi sebelum mengirim laporan.",
    );
  }

  if (mode === "kirim" && !linkHasil) {
    kembaliDashboard(
      periodeId,
      "error",
      "Tautan dokumen hasil penyuluhan wajib diisi sebelum mengirim laporan.",
    );
  }

  const { data: laporan, error: errorLaporan } = await supabase
    .from("laporan_bulanan")
    .select("id, status")
    .eq("penyuluh_id", userId)
    .eq("periode_id", periodeId)
    .maybeSingle();

  if (errorLaporan) {
    kembaliDashboard(periodeId, "error", errorLaporan.message);
  }

  if (laporan && (laporan.status === "dikirim" || laporan.status === "diterima")) {
    kembaliDashboard(
      periodeId,
      "error",
      "Laporan sudah dikirim dan terkunci. Tunggu pembimas mengembalikannya bila perlu perbaikan.",
    );
  }

  const isi = {
    link_perencanaan: kosongKeNull(linkPerencanaan),
    link_hasil: kosongKeNull(linkHasil),
    catatan: kosongKeNull(catatan),
  };

  if (!laporan) {
    const { error } = await supabase.from("laporan_bulanan").insert({
      penyuluh_id: userId,
      periode_id: periodeId,
      status: "draf",
      ...isi,
    });
    if (error) {
      kembaliDashboard(periodeId, "error", error.message);
    }
  }

  const { error } = await supabase
    .from("laporan_bulanan")
    .update({
      ...isi,
      ...(mode === "kirim" ? { status: "dikirim" } : {}),
    })
    .eq("penyuluh_id", userId)
    .eq("periode_id", periodeId);

  if (error) {
    kembaliDashboard(periodeId, "error", error.message);
  }

  revalidatePath("/dashboard");
  kembaliDashboard(
    periodeId,
    "ok",
    mode === "kirim" ? "Laporan berhasil dikirim." : "Draf laporan disimpan.",
  );
}
