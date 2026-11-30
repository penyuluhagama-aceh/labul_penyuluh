"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DOMAIN_AKUN } from "@/lib/akun";
import {
  bacaDaftarPenyuluh,
  type HasilBaca,
  type MasalahBaris,
} from "@/lib/excel-penyuluh";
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

const BATAS_BERKAS_EXCEL = 2 * 1024 * 1024; // 2 MB cukup untuk ratusan baris

function ringkasMasalah(daftar: MasalahBaris[]) {
  const tampil = daftar
    .slice(0, 5)
    .map((masalah) =>
      masalah.baris > 0
        ? `baris ${masalah.baris}: ${masalah.pesan}`
        : masalah.pesan,
    )
    .join("; ");
  const sisa = daftar.length - 5;
  return sisa > 0 ? `${tampil}; dan ${sisa} baris lain` : tampil;
}

/**
 * Impor banyak akun penyuluh sekaligus dari berkas Excel. Satu baris = satu
 * akun. Nama pengguna memakai NIP dan kata sandi awal 12345678, sama seperti
 * formulir tambah satu akun. Baris bermasalah dilewati, bukan membatalkan semua.
 */
export async function imporPenyuluh(formData: FormData) {
  await sesiAdmin();

  const berkas = formData.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) {
    kembali("error", "Pilih berkas Excel (.xlsx) yang sudah diisi.");
  }
  if (!/\.xlsx$/i.test(berkas.name)) {
    kembali("error", "Berkas harus berformat Excel .xlsx (bukan .xls atau .csv).");
  }
  if (berkas.size > BATAS_BERKAS_EXCEL) {
    kembali("error", "Ukuran berkas melebihi 2 MB. Pisahkan menjadi beberapa berkas.");
  }
  if (!kunciLayananTersedia()) {
    kembali(
      "error",
      "Impor akun belum aktif: SUPABASE_SECRET_KEY belum diatur di server.",
    );
  }

  let hasil: HasilBaca;
  try {
    hasil = await bacaDaftarPenyuluh(await berkas.arrayBuffer());
  } catch {
    kembali(
      "error",
      "Berkas tidak dapat dibaca. Pastikan berkas benar-benar Excel .xlsx dan tidak rusak.",
    );
  }

  if (hasil.baris.length === 0 && hasil.masalah.length === 0) {
    kembali("error", "Tidak ada baris data di dalam berkas.");
  }

  const admin = createAdminClient();
  const gagal: MasalahBaris[] = [...hasil.masalah];
  const daftarNip = hasil.baris.map((baris) => baris.nip);
  const nipTerdaftar = new Set<string>();

  if (daftarNip.length > 0) {
    const { data: sudahAda, error: errorCek } = await admin
      .from("pengguna")
      .select("nip")
      .in("nip", daftarNip);

    if (errorCek) {
      kembali("error", `Gagal memeriksa NIP yang sudah terdaftar: ${errorCek.message}`);
    }
    for (const akun of sudahAda ?? []) {
      if (akun.nip) nipTerdaftar.add(akun.nip);
    }
  }

  let jumlahDibuat = 0;

  for (const baris of hasil.baris) {
    if (nipTerdaftar.has(baris.nip)) {
      gagal.push({
        baris: baris.baris,
        pesan: `NIP ${baris.nip} (${baris.nama}) sudah terdaftar.`,
      });
      continue;
    }

    const email = `${baris.nip}@${DOMAIN_AKUN}`;
    const { data: dibuat, error: errorBuat } = await admin.auth.admin.createUser({
      email,
      password: "12345678",
      email_confirm: true,
      user_metadata: { nama: baris.nama, nip: baris.nip },
    });

    if (errorBuat || !dibuat?.user) {
      const pesan = errorBuat?.message ?? "Akun login gagal dibuat.";
      gagal.push({
        baris: baris.baris,
        pesan: /already|registered|exists/i.test(pesan)
          ? `NIP ${baris.nip} sudah dipakai akun lain.`
          : pesan,
      });
      continue;
    }

    const { error: errorProfil } = await admin
      .from("pengguna")
      .update({
        nama: baris.nama,
        satker: baris.satker,
        aktif: true,
        wilayah_binaan: baris.wilayah,
        unit_kerja: baris.unitKerja,
      })
      .eq("id", dibuat.user.id);

    if (errorProfil) {
      // Jangan tinggalkan akun login tanpa profil.
      await admin.auth.admin.deleteUser(dibuat.user.id);
      gagal.push({ baris: baris.baris, pesan: errorProfil.message });
      continue;
    }

    jumlahDibuat += 1;
    nipTerdaftar.add(baris.nip);
  }

  revalidatePath("/admin");
  revalidatePath("/pembimas");

  const bagian = [`${jumlahDibuat} akun dibuat`];
  if (jumlahDibuat > 0) {
    bagian.push("kata sandi awal 12345678");
  }
  if (gagal.length > 0) {
    bagian.push(`${gagal.length} baris dilewati — ${ringkasMasalah(gagal)}`);
  }

  const pesanAkhir = bagian.join(". ").slice(0, 900);
  kembali(jumlahDibuat > 0 ? "ok" : "error", pesanAkhir);
}
