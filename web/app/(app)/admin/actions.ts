"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DOMAIN_AKUN } from "@/lib/akun";
import { createAdminClient, kunciLayananTersedia } from "@/lib/supabase/admin";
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

export async function tambahPenyuluh(formData: FormData) {
  const { supabase } = await sesiAdmin();

  const nama = teks(formData.get("nama"));
  const nip = teks(formData.get("nip")).replace(/\s+/g, "");
  const satker = teks(formData.get("satker"));
  const wilayah = teks(formData.get("wilayah_binaan"));
  const unitKerja = teks(formData.get("unit_kerja"));

  if (!nama) {
    kembali("error", "Nama penyuluh wajib diisi.");
  }
  if (!/^\d{8,20}$/.test(nip)) {
    kembali("error", "NIP harus berupa angka 8–20 digit.");
  }
  if (satker !== "kristen" && satker !== "katolik") {
    kembali("error", "Satker tidak sah.");
  }

  const { data: sudahAda, error: errorCek } = await supabase
    .from("pengguna")
    .select("id")
    .eq("nip", nip)
    .maybeSingle();

  if (errorCek) {
    kembali("error", errorCek.message);
  }
  if (sudahAda) {
    kembali("error", `NIP ${nip} sudah terdaftar.`);
  }

  if (!kunciLayananTersedia()) {
    kembali(
      "error",
      "Pembuatan akun belum aktif: SUPABASE_SECRET_KEY belum diatur di server.",
    );
  }

  const admin = createAdminClient();
  const email = `${nip}@${DOMAIN_AKUN}`;

  const { data: dibuat, error: errorBuat } = await admin.auth.admin.createUser({
    email,
    password: "12345678",
    email_confirm: true,
    user_metadata: { nama, nip },
  });

  if (errorBuat || !dibuat?.user) {
    const pesan = errorBuat?.message ?? "Akun login gagal dibuat.";
    kembali(
      "error",
      /already|registered|exists/i.test(pesan)
        ? `NIP ${nip} sudah dipakai akun lain.`
        : pesan,
    );
  }

  const { error: errorProfil } = await admin
    .from("pengguna")
    .update({
      nama,
      satker,
      aktif: true,
      wilayah_binaan: wilayah || null,
      unit_kerja: unitKerja || null,
    })
    .eq("id", dibuat.user.id);

  if (errorProfil) {
    // Jangan tinggalkan akun login tanpa profil.
    await admin.auth.admin.deleteUser(dibuat.user.id);
    kembali("error", errorProfil.message);
  }

  revalidatePath("/admin");
  kembali(
    "ok",
    `Akun ${nama} dibuat. Nama pengguna ${nip}, kata sandi awal 12345678.`,
  );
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

export async function resetKataSandiPenyuluh(formData: FormData) {
  const { supabase } = await sesiAdmin();

  const id = teks(formData.get("id"));
  if (!id) {
    kembali("error", "Akun tidak ditemukan.");
  }

  const { data: akun, error: errorAkun } = await supabase
    .from("pengguna")
    .select("id, nama, peran")
    .eq("id", id)
    .maybeSingle();

  if (errorAkun) {
    kembali("error", errorAkun.message);
  }
  if (!akun || akun.peran !== "penyuluh") {
    kembali("error", "Hanya kata sandi akun penyuluh yang dapat direset di sini.");
  }

  if (!kunciLayananTersedia()) {
    kembali(
      "error",
      "Reset kata sandi belum aktif: SUPABASE_SECRET_KEY belum diatur di server.",
    );
  }

  const admin = createAdminClient();
  const { error: errorReset } = await admin.auth.admin.updateUserById(id, {
    password: "12345678",
  });

  if (errorReset) {
    kembali("error", errorReset.message);
  }

  revalidatePath("/admin");
  kembali("ok", `Kata sandi ${akun.nama} direset ke 12345678.`);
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
  kembali("ok", "Perubahan akun penyuluh disimpan.");
}
