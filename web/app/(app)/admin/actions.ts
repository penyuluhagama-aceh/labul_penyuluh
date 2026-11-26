"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

function teks(nilai: FormDataEntryValue | null) {
  return typeof nilai === "string" ? nilai.trim() : "";
}

function kembali(jenis: "ok" | "error", pesan: string): never {
  redirect(`/admin?${jenis}=${encodeURIComponent(pesan)}`);
}

async function sesiAdmin() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const { data: profil, error: errorProfil } = await supabase
    .from("pengguna")
    .select("peran, aktif")
    .eq("id", data.claims.sub as string)
    .maybeSingle();

  if (errorProfil) {
    kembali("error", errorProfil.message);
  }
  if (!profil || profil.peran !== "admin" || !profil.aktif) {
    redirect("/dashboard");
  }

  return { supabase, userId: data.claims.sub as string };
}

export async function buatPeriode(formData: FormData) {
  const { supabase } = await sesiAdmin();

  const bulan = Number.parseInt(teks(formData.get("bulan")), 10);
  const tahun = Number.parseInt(teks(formData.get("tahun")), 10);
  const satker = teks(formData.get("satker"));

  if (!(bulan >= 1 && bulan <= 12)) {
    kembali("error", "Bulan harus antara 1 dan 12.");
  }
  if (!(tahun >= 2000 && tahun <= 2100)) {
    kembali("error", "Tahun tidak sah.");
  }
  if (satker !== "kristen" && satker !== "katolik") {
    kembali("error", "Satker tidak sah.");
  }

  const { error } = await supabase.from("periode").insert({
    bulan,
    tahun,
    satker,
    status: "buka",
  });

  if (error) {
    if (error.code === "23505") {
      kembali("error", "Periode tersebut sudah ada untuk satker ini.");
    }
    kembali("error", error.message);
  }

  revalidatePath("/admin");
  revalidatePath("/pembimas");
  kembali("ok", "Periode baru ditambahkan dan berstatus buka.");
}

export async function ubahStatusPeriode(formData: FormData) {
  const { supabase } = await sesiAdmin();

  const id = teks(formData.get("id"));
  const status = teks(formData.get("status"));

  if (!id || (status !== "buka" && status !== "tutup")) {
    kembali("error", "Data periode tidak sah.");
  }

  const { error } = await supabase
    .from("periode")
    .update({
      status,
      tanggal_tutup:
        status === "tutup" ? new Date().toISOString().slice(0, 10) : null,
    })
    .eq("id", id);

  if (error) {
    kembali("error", error.message);
  }

  revalidatePath("/admin");
  revalidatePath("/pembimas");
  kembali("ok", status === "tutup" ? "Periode ditutup." : "Periode dibuka.");
}

export async function ubahAkunPenyuluh(formData: FormData) {
  const { supabase, userId } = await sesiAdmin();

  const id = teks(formData.get("id"));
  const aktif = teks(formData.get("aktif")) === "true";
  const satker = teks(formData.get("satker"));

  if (!id) {
    kembali("error", "Akun tidak ditemukan.");
  }
  if (id === userId) {
    kembali("error", "Akun sendiri tidak dapat diubah dari sini.");
  }
  if (satker !== "kristen" && satker !== "katolik") {
    kembali("error", "Satker tidak sah.");
  }

  const { data: akun, error: errorAkun } = await supabase
    .from("pengguna")
    .select("id, peran")
    .eq("id", id)
    .maybeSingle();

  if (errorAkun) {
    kembali("error", errorAkun.message);
  }
  if (!akun || akun.peran !== "penyuluh") {
    kembali("error", "Hanya akun penyuluh yang dapat diubah di sini.");
  }

  const { error } = await supabase
    .from("pengguna")
    .update({ aktif, satker })
    .eq("id", id);

  if (error) {
    kembali("error", error.message);
  }

  revalidatePath("/admin");
  revalidatePath("/pembimas");
  kembali(
    "ok",
    aktif ? "Akun penyuluh diaktifkan." : "Akun penyuluh dinonaktifkan.",
  );
}
