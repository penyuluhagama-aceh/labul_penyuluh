import ExcelJS from "exceljs";

import type { Satker } from "@/lib/types";

/**
 * Baca/tulis daftar penyuluh dari berkas Excel (.xlsx).
 * Dipakai halaman admin untuk mengimpor banyak akun sekaligus dan
 * menyediakan templat kosong yang bisa langsung diisi.
 */

export interface BarisPenyuluh {
  /** Nomor baris asli di Excel, untuk pesan kesalahan. */
  baris: number;
  nama: string;
  nip: string;
  satker: Satker;
  wilayah: string | null;
  unitKerja: string | null;
}

export interface MasalahBaris {
  baris: number;
  pesan: string;
}

export interface HasilBaca {
  baris: BarisPenyuluh[];
  masalah: MasalahBaris[];
}

const JUDUL_KOLOM = {
  nama: ["nama", "namalengkap", "namapenyuluh"],
  nip: ["nip", "nipbaru", "nomorindukpegawai"],
  satker: ["satker", "satuankerja", "agama"],
  wilayah: ["wilayah", "wilayahbinaan"],
  unitKerja: ["unitkerja", "unit", "unitkerjabinaan"],
} as const;

function normalKolom(nilai: string) {
  return nilai.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function selTeks(nilai: unknown): string {
  if (nilai === null || nilai === undefined) return "";
  if (typeof nilai === "string") return nilai.trim();
  if (typeof nilai === "number") return String(nilai);
  if (typeof nilai === "boolean") return nilai ? "true" : "false";
  if (nilai instanceof Date) return nilai.toISOString().slice(0, 10);
  if (typeof nilai === "object") {
    const objek = nilai as {
      richText?: { text: string }[];
      text?: string;
      result?: unknown;
    };
    if (Array.isArray(objek.richText)) {
      return objek.richText.map((bagian) => bagian.text).join("").trim();
    }
    if (typeof objek.text === "string") return objek.text.trim();
    if (objek.result !== undefined) return selTeks(objek.result);
  }
  return String(nilai).trim();
}

function bacaSatker(nilai: string): Satker | null {
  const bersih = normalKolom(nilai);
  if (!bersih) return null;
  if (bersih.startsWith("kris") || bersih === "k" || bersih === "protestan") {
    return "kristen";
  }
  if (bersih.startsWith("kat") || bersih === "katholik") return "katolik";
  return null;
}

/** Cari baris judul: baris pertama yang memuat kolom "nip" dan "nama". */
function cariBarisJudul(lembar: ExcelJS.Worksheet) {
  const batas = Math.min(lembar.rowCount, 20);
  for (let nomor = 1; nomor <= batas; nomor += 1) {
    const baris = lembar.getRow(nomor);
    const judul = new Set<string>();
    baris.eachCell({ includeEmpty: false }, (sel) => {
      judul.add(normalKolom(selTeks(sel.value)));
    });
    const punyaNip = JUDUL_KOLOM.nip.some((k) => judul.has(k));
    const punyaNama = JUDUL_KOLOM.nama.some((k) => judul.has(k));
    if (punyaNip && punyaNama) return nomor;
  }
  return null;
}

function petaKolom(lembar: ExcelJS.Worksheet, barisJudul: number) {
  const peta: Partial<Record<keyof typeof JUDUL_KOLOM, number>> = {};
  const judul = lembar.getRow(barisJudul);
  judul.eachCell({ includeEmpty: false }, (sel, kolom) => {
    const teks = normalKolom(selTeks(sel.value));
    for (const kunci of Object.keys(JUDUL_KOLOM) as (keyof typeof JUDUL_KOLOM)[]) {
      if (peta[kunci] === undefined && JUDUL_KOLOM[kunci].some((k) => k === teks)) {
        peta[kunci] = kolom;
      }
    }
  });
  return peta;
}

/**
 * Baca daftar penyuluh dari isi berkas Excel. Baris yang tidak sah tidak
 * membatalkan seluruh berkas: dikumpulkan di `masalah` agar bisa dilaporkan.
 */
export async function bacaDaftarPenyuluh(data: ArrayBuffer): Promise<HasilBaca> {
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.load(data);

  const lembar =
    buku.worksheets.find((l) => cariBarisJudul(l) !== null) ?? buku.worksheets[0];

  if (!lembar) {
    return {
      baris: [],
      masalah: [{ baris: 0, pesan: "Berkas Excel tidak memiliki lembar data." }],
    };
  }

  const barisJudul = cariBarisJudul(lembar);
  if (!barisJudul) {
    return {
      baris: [],
      masalah: [
        {
          baris: 0,
          pesan:
            "Judul kolom tidak ditemukan. Baris pertama harus memuat kolom Nama dan NIP.",
        },
      ],
    };
  }

  const kolom = petaKolom(lembar, barisJudul);
  if (kolom.nip === undefined || kolom.nama === undefined) {
    return {
      baris: [],
      masalah: [
        { baris: barisJudul, pesan: "Kolom Nama dan NIP wajib ada." },
      ],
    };
  }

  const hasil: BarisPenyuluh[] = [];
  const masalah: MasalahBaris[] = [];
  const nipTerpakai = new Map<string, number>();

  for (let nomor = barisJudul + 1; nomor <= lembar.rowCount; nomor += 1) {
    const baris = lembar.getRow(nomor);
    const ambil = (kunci: keyof typeof JUDUL_KOLOM) => {
      const posisi = kolom[kunci];
      return posisi === undefined ? "" : selTeks(baris.getCell(posisi).value);
    };

    const nama = ambil("nama");
    const nipMentah = ambil("nip");
    const satkerTeks = ambil("satker");
    const wilayah = ambil("wilayah");
    const unitKerja = ambil("unitKerja");

    if (!nama && !nipMentah && !satkerTeks) continue; // baris kosong

    if (!nama) {
      masalah.push({ baris: nomor, pesan: "Nama belum diisi." });
      continue;
    }

    const selNip = baris.getCell(kolom.nip as number).value;
    if (typeof selNip === "number" && Math.abs(selNip) > 9_999_999_999_999) {
      masalah.push({
        baris: nomor,
        pesan:
          "NIP terlalu panjang untuk format angka. Ubah kolom NIP ke format Teks.",
      });
      continue;
    }

    const nip = nipMentah.replace(/\s+/g, "");
    if (!/^\d{8,20}$/.test(nip)) {
      masalah.push({
        baris: nomor,
        pesan: `NIP "${nipMentah}" tidak sah (harus angka 8–20 digit).`,
      });
      continue;
    }

    const satker = bacaSatker(satkerTeks);
    if (!satker) {
      masalah.push({
        baris: nomor,
        pesan: `Satker "${satkerTeks}" tidak dikenal (isi Kristen atau Katolik).`,
      });
      continue;
    }

    const sebelumnya = nipTerpakai.get(nip);
    if (sebelumnya) {
      masalah.push({
        baris: nomor,
        pesan: `NIP ${nip} ganda dengan baris ${sebelumnya}.`,
      });
      continue;
    }
    nipTerpakai.set(nip, nomor);

    hasil.push({
      baris: nomor,
      nama,
      nip,
      satker,
      wilayah: wilayah || null,
      unitKerja: unitKerja || null,
    });
  }

  return { baris: hasil, masalah };
}

/** Templat Excel kosong siap diisi admin. */
export async function buatTemplatePenyuluh(): Promise<ArrayBuffer> {
  const buku = new ExcelJS.Workbook();
  buku.creator = "SIMPEL KK";
  buku.created = new Date();

  const data = buku.addWorksheet("Data Penyuluh");
  data.columns = [
    { header: "Nama Lengkap", key: "nama", width: 32 },
    { header: "NIP", key: "nip", width: 22 },
    { header: "Satker", key: "satker", width: 14 },
    { header: "Wilayah Binaan", key: "wilayah", width: 26 },
    { header: "Unit Kerja", key: "unit", width: 28 },
  ];

  const judul = data.getRow(1);
  judul.font = { bold: true };
  judul.alignment = { vertical: "middle" };
  judul.height = 22;

  // Kolom NIP harus teks agar angka 18 digit tidak berubah menjadi notasi ilmiah.
  data.getColumn("nip").numFmt = "@";
  data.getColumn("satker").numFmt = "@";

  data.views = [{ state: "frozen", ySplit: 1 }];
  data.autoFilter = { from: "A1", to: "E1" };

  for (let nomor = 2; nomor <= 200; nomor += 1) {
    data.getCell(`B${nomor}`).numFmt = "@";
    data.getCell(`C${nomor}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ['"Kristen,Katolik"'],
      showErrorMessage: true,
      errorTitle: "Satker",
      error: "Isi dengan Kristen atau Katolik.",
    };
  }

  const petunjuk = buku.addWorksheet("Petunjuk");
  petunjuk.columns = [{ width: 100 }];
  const barisPetunjuk = [
    "PETUNJUK PENGISIAN",
    "",
    "1. Isi data pada lembar \"Data Penyuluh\". Satu baris untuk satu penyuluh.",
    "2. Jangan mengubah atau menghapus baris judul (baris 1).",
    "3. Nama Lengkap: nama penyuluh tanpa gelar.",
    "4. NIP: angka 8–20 digit. Kolom ini sudah berformat Teks, jadi angka panjang aman.",
    "5. Satker: pilih Kristen atau Katolik dari daftar.",
    "6. Wilayah Binaan dan Unit Kerja boleh dikosongkan.",
    "7. Baris kosong diabaikan; NIP ganda akan dilewati dan dilaporkan.",
    "",
    "Setelah diisi: simpan sebagai Excel (.xlsx), lalu unggah di halaman Admin.",
    "Nama pengguna login setiap penyuluh sama dengan NIP.",
    "Kata sandi awal: 12345678 (minta pengguna segera menggantinya).",
  ];
  barisPetunjuk.forEach((teks, indeks) => {
    const baris = petunjuk.getRow(indeks + 1);
    baris.getCell(1).value = teks;
    baris.alignment = { wrapText: true, vertical: "middle" };
    if (indeks === 0) baris.font = { bold: true };
  });
  petunjuk.getRow(1).height = 20;

  const isi = await buku.xlsx.writeBuffer();
  return isi as ArrayBuffer;
}
