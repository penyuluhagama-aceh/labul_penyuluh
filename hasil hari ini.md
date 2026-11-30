# Hasil Diskusi — Sistem Laporan Bulanan Penyuluh

**Tanggal:** 23 November 2026
**Pembaruan:** 24 November 2026 — tanda tangan Pembimas di setiap lampiran + tombol unduh 1 lembar untuk penyuluh
**Pembaruan:** 26 November 2026 — aplikasi, basis data, akun, dan pengujian alur (lihat bagian 16)
**Pembaruan:** 26 November 2026 (lanjutan) — reset sandi dari admin, beranda resmi, uji ponsel semua halaman, dan panduan PDF penyuluh & pembimas (bagian 16–17)
**Status:** Konsep selesai; inti aplikasi sudah berjalan dan teruji (rincian di bagian 16)
**Penyusun:** Diskusi antara pemilik gagasan dan Buffy (Freebuff)

> Dokumen ini merangkum seluruh hasil tanya jawab, keputusan yang sudah disepakati,
> rancangan teknis, dan langkah eksekusi. Bisa langsung dibaca ulang besok sebelum mulai kerja.

---

## 1. Ringkasan Singkat

Kita akan membangun **sistem database Laporan Bulanan Penyuluh** untuk Penyuluh Agama
Kristen dan Katolik Non PNS, sebagai pengganti E-Pakris dan SIP2Kat yang berhenti karena
biaya maintenance tahunan.

Kunci penghematannya: **penyuluh tidak mengunggah file ke server kita**, cukup menempelkan
**tautan Google Drive** berisi PDF laporan bulanannya. Server kita hanya menyimpan data dan
menampilkan PDF itu lewat penampil bawaan Google Drive, sehingga biaya penyimpanan dan
bandwidth mendekati nol.

**Perkiraan biaya operasional: Rp 0** (kecuali domain sendiri, opsional ±Rp 150–200 rb/tahun).

---

## 2. Latar Belakang dan Masalah

| Hal | Keterangan |
|---|---|
| Aplikasi lama | E-Pakris (Kristen) dan SIP2Kat (Katolik) |
| Penyebab berhenti | Developer meminta biaya maintenance tahunan |
| Masalah utama | Penyimpanan file (foto kegiatan) terus membengkak |
| Skala pengguna | ±25 penyuluh Kristen + ±3 penyuluh Katolik (bisa berubah) |
| Pola kerja | 4 pertemuan/minggu → ±16 pertemuan/bulan per penyuluh |
| Kelompok binaan | Bebas (ditentukan masing-masing penyuluh) |

### Hitungan yang menjelaskan biaya lama

Dari tangkapan layar SIP2Kat, setiap realisasi mewajibkan **4 unggahan foto**
(Daftar Hadir, Materi, Foto Peserta, Foto Penyuluh):

- 28 penyuluh × 16 pertemuan = **±448 realisasi/bulan**
- × 4 foto = **±1.792 foto/bulan**
- ±500 KB/foto → **±900 MB/bulan → ±10,8 GB/tahun**

Itulah yang membuat aplikasi lama mahal. Dengan tautan Drive, 10,8 GB/tahun itu pindah ke
akun Google masing-masing penyuluh (kuota gratis 15 GB/orang), bukan ke server kita.

---

## 3. Keputusan yang Sudah Disepakati

| No | Keputusan | Keterangan |
|---|---|---|
| 1 | **1 file PDF per bulan per penyuluh** | Bukan banyak file, bukan folder |
| 2 | **Rekap dibuat sistem (Cara A)** | Tidak menggabung PDF asli dari Drive; lebih ringan dan seragam |
| 3 | **Menu Pembayaran dihapus** | Honorarium tidak termasuk lingkup |
| 4 | **Satu sistem untuk Kristen dan Katolik** | Dibedakan lewat satker, bukan dua aplikasi |
| 5 | **2 akun pembimas, terpisah per satker** | Model A: masing-masing menilai kelompoknya sendiri |
| 6 | **Foto tidak diunggah** | Diganti tautan Google Drive (PDF laporan bulanan) |
| 7 | **Tombol Diterima / Perlu Perbaikan** | Dengan catatan wajib saat mengembalikan laporan |
| 8 | **Tombol unduh laporan gabungan** | Muncul setelah semua laporan periode itu diterima |
| 9 | **TTD Pembimas di setiap lampiran** | Di bawah tabel tiap lampiran, disertai pernyataan persetujuan |
| 10 | **Kode verifikasi per penyuluh** | Contoh: `LB-KAT/2026/11/001-L2` (turunan dari nomor laporan) |
| 11 | **Tombol unduh 1 lembar di akun penyuluh** | Penyuluh mengunduh lampiran miliknya sendiri, 1 halaman |

### Catatan tentang 2 akun pembimas

Dipilih **Model A (terpisah per satker)** karena:

- Pembimas Kristen menilai 25 laporan Kristen; Pembimas Katolik menilai 3 laporan Katolik.
- Tidak ada laporan yang tertahan jika salah satu pembimas cuti/dinas luar.
- Bisa diubah menjadi "siapa cepat dia dapat" kapan saja tanpa mengubah struktur data.

---

## 4. Prinsip Desain

1. **Ringan**: tidak ada unggahan berkas, tidak ada penyimpanan permanen di server.
2. **Tidak memaksa mengisi**: penyuluh boleh hanya mengirim tautan PDF, atau sekalian mengisi
   rencana/realisasi untuk rekap statistik pembimas.
3. **Kunci setelah kirim**: tautan tidak bisa diubah setelah dikirim, kecuali laporan
   dikembalikan (Perlu Perbaikan).
4. **Rapi dan dapat diaudit**: setiap keputusan mencatat siapa, kapan, dan alasannya.
5. **Murah dirawat**: memakai layanan gratis, data di Postgres standar agar mudah dipindah.

---

## 5. Arsitektur Teknis (Usulan)

| Bagian | Pilihan | Biaya |
|---|---|---|
| Aplikasi web (frontend + backend) | Next.js (App Router) | Rp 0 |
| Hosting | Vercel — paket Hobby | Rp 0 |
| Database | Supabase (PostgreSQL) | Rp 0 |
| Login / autentikasi | Supabase Auth (email + kata sandi) | Rp 0 |
| Penyimpanan berkas | Google Drive masing-masing penyuluh | Rp 0 |
| Pembuatan PDF | `@react-pdf/renderer` (JS murni, jalan di Vercel) | Rp 0 |
| QR verifikasi | `qrcode` (JS) | Rp 0 |
| Domain | subdomain `xxx.vercel.app` — atau domain sendiri | Rp 0 / ±Rp 175 rb/th |

**Alternatif paling tahan mati:** Google Apps Script + Google Sheets (dijalankan dari akun
Google Kemenag). Tidak ada free tier yang bisa di-pause, tapi tampilan lebih terbatas dan
pembuatan PDF bertanda tangan lebih repot. Cadangan bila Supabase/Vercel dirasa berisiko.

### Catatan penting soal "gratis"

- Supabase free tier **di-pause** bila tidak ada aktivitas ±7 hari; bisa dihidupkan kembali,
  tapi ada jeda saat pertama dibuka.
- Free tier bisa berubah kebijakan kapan saja → simpan data pada Postgres standar.
- **Harus ada satu orang pemilik akun** (Vercel + Supabase) sebagai pengganti peran developer.
- Jangan simpan NIK/alamat rumah lengkap (UU PDP). Cukup nama, NIP, wilayah, kontak kerja.

---

## 6. Rancangan Database

Delapan "buku catatan" yang saling merujuk:

| # | Tabel | Kolom inti |
|---|---|---|
| 1 | **pengguna** | id, nama, nip, email, kata_sandi, peran (`penyuluh`/`pembimas`/`admin`), satker (`kristen`/`katolik`), wilayah_binaan, aktif |
| 2 | **periode** | id, bulan, tahun, satker, status (`buka`/`tutup`), tanggal_tutup |
| 3 | **rencana** | id, penyuluh_id, periode_id, judul, tanggal, materi, jenis (`daring`/`luring`), tempat, jumlah_umat, pokbin |
| 4 | **realisasi** | id, rencana_id (opsional), tanggal, jam_mulai, jam_selesai, materi, jenis, tempat, jumlah_umat, pokbin |
| 5 | **laporan_bulanan** | id, penyuluh_id, periode_id, **link_drive**, catatan, status, dinilai_oleh, tanggal_keputusan, jumlah_revisi, nomor_laporan, kode_verifikasi |
| 6 | **catatan_perbaikan** | id, laporan_id, penilai_id, isi, tanggal, sudah_diperbaiki |
| 7 | **tanda_tangan** | pengguna_id, gambar (PNG), jabatan, nip |
| 8 | **log_aktivitas** | id, pengguna_id, aksi, objek, waktu |

**Aturan penting**

- Satu laporan per penyuluh per periode (unik).
- `link_drive` wajib berupa tautan **file** PDF, bukan folder — supaya ekspor mudah.
- Berkas di Drive harus di-share **"Siapa saja yang memiliki link"**.
- `nomor_laporan` otomatis, contoh: `LB-KAT/2026/11/001`.

---

## 7. Alur Status

```
Draf  →  Dikirim  →  [Dibaca pembimas]  →  Diterima
                                        →  Perlu Perbaikan (catatan wajib)
                                              ↓
                                       penyuluh perbaiki → kirim ulang
                                       (revisi ke-2, ke-3, ...)
```

| Status | Bisa diubah penyuluh? | Tampil di rekap? |
|---|---|---|
| Draf | Ya | Tidak |
| Dikirim | Tidak (terkunci) | Belum |
| Diterima | Tidak | Ya |
| Perlu Perbaikan | Ya | Tidak |

---

## 8. Hak Akses per Peran

| Peran | Kewenangan |
|---|---|
| **Penyuluh** | Kelola profil, isi rencana/realisasi, tempel tautan Drive, kirim, perbaiki bila dikembalikan |
| **Pembimas** | Lihat laporan satker-nya, buka PDF, beri catatan, Diterima / Perlu Perbaikan, unduh rekap periode |
| **Admin** | Kelola pengguna, periode, satker; tandai penyuluh "tidak wajib lapor" (cuti/sakit); lihat log |

---

## 9. Aturan Tombol Unduh Laporan Gabungan

Tombol muncul di dashboard pembimas **hanya jika**:

> Semua penyuluh aktif pada periode tersebut berstatus **Diterima**,
> atau ditandai **"tidak wajib lapor"** oleh admin.

Hasilnya **satu file PDF** (contoh: 3 penyuluh = 5 halaman; 28 penyuluh ± 30 halaman).

### 9a. Unduhan untuk penyuluh (per orang)

Selain tombol gabungan di atas, penyuluh punya tombol **"Unduh laporan saya (PDF)"**
di akunnya sendiri. Aturannya:

> Tombol hanya aktif bila laporan penyuluh tersebut berstatus **Diterima**.
> Saat Draf atau Perlu Perbaikan, tombol belum ada.

Hasilnya **1 lembar khusus nama penyuluh itu**: identitas, tautan Drive, tabel kegiatan,
catatan penyuluh, kode verifikasi, serta tanda tangan dan pernyataan persetujuan Pembimas.
Tidak ada berkas yang disimpan di server — lembar ini dirender saat tombol diklik, jadi
penyuluh bisa mengunduh ulang kapan saja tanpa menambah penyimpanan.

Nama berkas yang disarankan: `Laporan-November-2026-Nama-Penyuluh.pdf`.

---

## 10. Struktur PDF Hasil (Sudah Dibuat Contohnya)

File contoh: **`contoh-laporan-bulanan-gabungan.pdf`** (5 halaman, data fiktif)

| Halaman | Isi |
|---|---|
| 1 | Kop Kementerian Agama + logo, judul, periode, **A. Rekapitulasi** (nama, NIP, wilayah, jumlah kegiatan, umat terbina, tanggal kirim, status), **B. Ringkasan** (jumlah penyuluh, kegiatan, daring/luring, umat, % penerimaan), **C. Sebaran per pekan**, catatan |
| 2 | **Lembar Pengesahan**: riwayat pemeriksaan & persetujuan, pernyataan, **QR kode verifikasi**, blok tanda tangan pembimas (jabatan, ttd, nama, NIP) |
| 3–5 | **Lampiran per penyuluh**: identitas, tautan Drive, tabel 16 kegiatan (tanggal, materi, jenis, tempat, umat, jam), catatan penyuluh, **kode verifikasi**, dan **TTD Pembimas + pernyataan persetujuan** |

Sumber pembuat contoh: `pdf-sample/build_laporan.py` (data contoh + template HTML),
dirender dengan Chrome headless. Berguna sebagai acuan tata letak saat membuat versi
sesungguhnya dengan `@react-pdf/renderer`.

**Catatan tanda tangan:** pada contoh dipakai font tulisan tangan sebagai pengganti.
Di aplikasi sungguhan: pembimas mengunggah **gambar tanda tangan PNG sekali** di profil,
lalu sistem menempelkannya + nama + NIP + tanggal + QR. Ini **bukan** tanda tangan
elektronik tersertifikasi (PSrE/BSrE), cukup untuk administrasi internal.

**Tanda tangan di setiap lampiran:** blok TTD yang sama ditempel di bawah tabel tiap
penyuluh, disertai kalimat *"Dengan ditandatanganinya laporan ini, maka Pembimas menyetujui
laporan penyuluhan tersebut."* Halaman 2 (Lembar Pengesahan) tetap dipertahankan sebagai
induk pengesahan periode, sedangkan TTD di lampiran berfungsi sebagai salinan per orang —
supaya halaman itu tetap sah bila dicetak atau dipisah dari bundelnya.

**Kode verifikasi per lampiran:** setiap lembar memakai kode turunan dari nomor laporan,
misalnya `LB-KAT/2026/11/001-L2` untuk penyuluh ke-2. Kode tercetak di tabel identitas dan
di footer, sehingga satu lembar bisa diverifikasi tanpa membuka halaman pengesahan.

---

## 11. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Penyuluh salah set izin Drive ("Terbatas") | PDF tidak bisa dibuka pembimas | Panduan bergambar + tombol "Uji Tautan" saat kirim |
| Isi file diganti setelah dinilai | Laporan tidak otentik | Kunci setelah Dikirim; simpan tanggal + jumlah revisi |
| File dihapus/dipindah pemilik | Laporan hilang | Edukasi: jangan hapus; opsi arsip menyusul |
| Drive akun organisasi membatasi embed | PDF minta login | Wajib akun Google pribadi/gratis |
| Supabase free tier di-pause | Aplikasi tidak langsung terbuka | Pemilik akun tahu cara membangunkan; alternatif Apps Script |
| Free tier berubah kebijakan | Biaya tiba-tiba muncul | Data di Postgres standar, mudah pindah |
| Data pribadi berlebihan | Risiko UU PDP | Simpan data minimum saja |

---

## 12. Langkah Eksekusi (Besok/Lusa)

### Persiapan data (dikumpulkan dulu, dari sisi pengguna)

- [ ] Daftar 25 penyuluh Kristen + 3 Katolik: nama, NIP, wilayah binaan, unit kerja
- [ ] Nama & NIP pembimas Kristen dan Katolik
- [ ] Gambar **tanda tangan** kedua pembimas (PNG)
- [ ] Teks kop instansi resmi (nama kantor, alamat, telepon, laman, surel)
- [ ] Logo Kementerian Agama resolusi tinggi (sudah ada: `Kementerian_Agama_new_logo.png`)
- [ ] Kesepakatan SOP tautan Drive: 1 PDF per bulan, nama file, izin "Siapa saja yang memiliki link"

### Fase 1 — Fondasi

- [ ] Buat akun Vercel + Supabase (gratis)
- [ ] Inisialisasi proyek Next.js + Tailwind, simpan di Git
- [ ] Hubungkan ke Supabase, isi `.env.local`
- [ ] Buat 8 tabel + relasi, aktifkan Row Level Security per satker

### Fase 2 — Login dan peran

- [ ] Login email + kata sandi lewat Supabase Auth
- [ ] Middleware pembatas peran (penyuluh / pembimas / admin)
- [ ] Penyuluh hanya melihat datanya sendiri; pembimas hanya satker-nya

### Fase 3 — Halaman Penyuluh

- [ ] Profil (nama, NIP, wilayah, unit kerja)
- [ ] Pilih periode → isi rencana & realisasi (16 entri), dengan tombol **"Salin minggu lalu"**
- [ ] Tempel tautan Drive + tombol **"Uji Tautan"**
- [ ] Simpan draf → Kirim (status terkunci)
- [ ] Tombol **"Unduh laporan saya (PDF)"** — aktif setelah laporan berstatus Diterima

### Fase 4 — Halaman Pembimas

- [ ] Dashboard: kartu Sudah/Belum kirim, filter periode & satker
- [ ] Daftar laporan + buka PDF lewat `drive.google.com/file/d/{ID}/preview`
- [ ] Tombol **Diterima** dan **Perlu Perbaikan** (catatan wajib)
- [ ] Riwayat revisi per laporan

### Fase 5 — Ekspor PDF & verifikasi

- [ ] Generator PDF mengikuti tata letak `contoh-laporan-bulanan-gabungan.pdf`
- [ ] TTD + pernyataan persetujuan di tiap lampiran, kode verifikasi per penyuluh
- [ ] Tanda tangan PNG pembimas + QR + nomor laporan
- [ ] Halaman publik `/verifikasi/{kode}` untuk memeriksa keaslian

### Fase 6 — Uji coba dan peluncuran

- [ ] Uji dengan 3 penyuluh (1 Kristen, 1 Katolik, 1 skenario perbaikan)
- [ ] Deploy ke Vercel, pasang domain bila ada
- [ ] Panduan 1 halaman untuk penyuluh (cara buat PDF, cara share Drive, cara tempel tautan)

---

## 13. Yang Masih Perlu Diputuskan

1. **Nama sistem** — tetap "Laporan Bulanan Penyuluh", atau nama lain?
2. **Domain** — pakai subdomain gratisan atau beli domain sendiri?
3. **Peran admin** — apakah dipisah dari pembimas, atau pembimas sekaligus admin?
4. **Isi rencana/realisasi** — wajib diisi, atau opsional (boleh hanya tautan PDF)?
5. **Tenggat pengiriman** — tanggal berapa setiap bulan, dan apakah periode otomatis terkunci?
6. **Nomor laporan** — format resmi yang diinginkan kantor (contoh di atas masih usulan).

---

## 14. Berkas di Folder Ini

| Berkas | Keterangan |
|---|---|
| `Konsep_Project_Laporan_Bulanan_Penyuluh.pdf` | Konsep awal (masih memakai unggah foto) |
| `laporan-bulanan-contoh.pdf` | Contoh format laporan per penyuluh |
| `contoh-laporan-bulanan-gabungan.pdf` | **Hasil baru**: contoh rekap gabungan + pengesahan (5 halaman, tiap lampiran bertanda tangan) |
| `contoh-unduhan-penyuluh-2.pdf` | **Baru**: contoh 1 lembar unduhan penyuluh (lampiran + TTD + pernyataan + kode verifikasi) |
| `pdf-sample/build_laporan.py` | Sumber pembuat contoh PDF (data fiktif + template; gabungan & per penyuluh) |
| `tampilan *.jpg` | Tangkapan layar aplikasi SIP2Kat lama sebagai acuan fitur |
| `hal 1.jpg` | Halaman login SIP2Kat |
| `Kementerian_Agama_new_logo.png` | Logo untuk kop laporan |
| `Panduan_Setup_Git_Vercel_Supabase.md` | Panduan langkah demi langkah menyiapkan GitHub, Vercel, Supabase, dan SOP tautan Drive |
| `Panduan_Penyuluh.pdf` | **Baru**: panduan 6 halaman bergambar untuk penyuluh (masuk, rencana, realisasi, PDF + tautan Drive, status, kendala, daftar periksa) |
| `Panduan_Pembimas.pdf` | **Baru**: panduan 5 halaman bergambar untuk pembimas (penilaian, catatan wajib, status, lampiran contoh catatan dan alur) |
| `panduan/penyuluh.html`, `panduan/pembimas.html` | Sumber HTML kedua panduan; PDF dibuat ulang lewat Chrome headless |
| `panduan/gambar/*.png` | 11 tangkapan layar aplikasi untuk panduan; nama dan NIP penyuluh disamarkan |

---

## 15. Perubahan dari Konsep Awal

Konsep awal mewajibkan **unggah foto kegiatan**. Setelah dihitung, itu penyebab utama
pembengkakan biaya. Keputusan baru: **foto diganti tautan Google Drive**. Dengan begitu
aplikasi menjadi lebih sederhana, lebih murah, dan lebih tahan lama — tanpa kehilangan
bukti kegiatan, karena dokumen asli tetap tersimpan di akun masing-masing penyuluh.

Perubahan lain: menu **Pembayaran dihapus**, dan alur verifikasi disederhanakan langsung
ke pembimas (tanpa lapisan admin/verifikator terpisah).

### Pembaruan 24 November 2026

- Tanda tangan Pembimas kini ada di **setiap lampiran penyuluh**, bukan hanya di Lembar
  Pengesahan, lengkap dengan pernyataan persetujuan di bawahnya.
- Setiap lembar lampiran punya **kode verifikasi sendiri**, sehingga sah bila dicetak atau
  dipisah dari bundel periode.
- Penyuluh dapat **mengunduh 1 lembar** laporan miliknya dari akunnya setelah laporan
  diterima; halaman pengesahan periode tetap menjadi induk dokumen gabungan.

---

## 16. Hasil Implementasi — 26 November 2026

Bagian ini mencatat apa yang sudah benar-benar dibuat, dipasang, dan diuji, sebagai
pembeda dari rancangan di bagian 1–15.

### 16.1 Status singkat

| Bagian | Status |
|---|---|
| Aplikasi Next.js (`web/`) | Selesai, build & lint bersih |
| Skema 8 tabel + RLS | **Terpasang di Supabase**, terverifikasi |
| Akun pengguna | 3 staf + 21 penyuluh aktif |
| Dasbor penyuluh | Selesai (rencana, realisasi, kirim laporan, kunci) |
| Halaman penilaian pembimas | Selesai (Diterima / Perlu Perbaikan + catatan) |
| Halaman admin | Selesai (periode, status akun, buat akun baru) |
| Halaman akun (ganti kata sandi) | Selesai |
| Ekspor PDF, tanda tangan, QR verifikasi | **Belum dikerjakan** |

### 16.2 Basis data

- Migrasi `supabase/migrations/20261126000000_skema_awal_laporan_bulanan.sql` berisi:
  8 tabel (`pengguna`, `periode`, `rencana`, `realisasi`, `laporan_bulanan`,
  `catatan_perbaikan`, `tanda_tangan`, `log_aktivitas`), 31 policy RLS, function bantu
  (`peran_saya`, `satker_saya`, `adminkah`, `pembimaskah`, `penyuluhkah`, `satu_satker`,
  `periode_boleh_diisi`), trigger nomor laporan, serta pengisian profil otomatis saat sign-up.
- Migrasi sudah dijalankan dan diverifikasi: 8 tabel dapat dibaca dengan sesi admin,
  permintaan tanpa sesi ditolak (`42501`), dan pemisahan satker terbukti pada pengujian.
- Nomor laporan otomatis terbukti: `LB-KRIS/2026/11/001` dan `LB-KAT/2026/11/001`.
- GRANT untuk `service_role` ditambahkan ke migrasi (dan sudah dijalankan di database)
  agar kunci layanan bisa dipakai skrip administrasi.

### 16.3 Akun dan kata sandi

- Akun staf: `admin`, `pemkris`, `pemkat` dengan peran dan satker masing-masing.
- 21 penyuluh dari `data penyuluh.xlsx`: 19 Kristen + 2 Katolik. Nama pengguna = **NIP**.
- Kata sandi awal penyuluh: `12345678`; kata sandi staf diberikan terpisah (tidak ditulis
  di dokumen ini).
- Supabase Auth memerlukan email, sehingga nama pengguna dipetakan ke email internal
  `<nama>@labul.penyuluh.id` (lihat `web/lib/akun.ts`). Pengguna hanya mengetik nama pengguna.
- Halaman `/akun` memungkinkan semua peran mengganti kata sandi (verifikasi kata sandi lama,
  minimal 8 karakter).

### 16.4 Fitur yang sudah ada

| Halaman | Isi |
|---|---|
| `/auth/login` | Login nama pengguna + kata sandi, pesan galat berbahasa Indonesia |
| `/` | Beranda resmi: penjelasan singkat, tombol Masuk, dan tiga kartu peran (Penyuluh, Pembimas, Admin) |
| `/dashboard` | Profil, pemilih periode, kartu laporan (status/nomor/tautan Drive), catatan pembimas, tabel & form rencana/realisasi, simpan draf / kirim |
| `/pembimas` | Filter periode, statistik, kartu per penyuluh, tautan pratinjau Drive, Diterima / Perlu Perbaikan (catatan wajib), riwayat catatan; admin hanya-lihat |
| `/admin` | Buat/buka/tutup periode, ubah satker & status akun, **buat akun penyuluh baru** (nama, NIP, satker, wilayah, unit kerja), **reset kata sandi** penyuluh ke 12345678 |
| `/akun` | Ubah kata sandi |

Aturan yang berlaku:

- Laporan terkunci setelah dikirim; tombol hapus dan form tambah rencana/realisasi
  disembunyikan saat laporan dikirim/diterima.
- Pembimas Kristen hanya melihat dan menilai penyuluh Kristen; Katolik sebaliknya.
  Admin melihat kedua satker.
- Akun baru buatan admin langsung aktif dan bisa dipakai login dengan kata sandi awal.

### 16.5 Hasil pengujian

Diuji di browser (Chrome headless, sesi login nyata) dan lewat API dengan token tiap peran.

| Skenario | Hasil |
|---|---|
| Login 4 peran (admin, pemkris, pemkat, penyuluh) | Berhasil |
| Penyuluh Kristen: rencana → realisasi → kirim → nomor `LB-KRIS/2026/11/001` | Berhasil |
| Pemkris menilai Diterima; penyuluh melihat status akhir | Berhasil |
| Penyuluh Katolik (ELIYANI): rencana → realisasi → kirim → nomor `LB-KAT/2026/11/001` | Berhasil |
| Pemkat melihat hanya satker Katolik, menilai Diterima | Berhasil |
| Pemkris mencoba melihat laporan Katolik | Ditolak (0 baris) |
| Penyuluh mengubah laporan setelah dikirim | Ditolak |
| Admin membuat akun penyuluh, login dengan akun baru | Berhasil |
| Admin menonaktifkan/mengaktifkan akun | Berhasil |
| Admin mereset kata sandi penyuluh (sandi diubah → direset → login `12345678`) | Berhasil |
| Ganti kata sandi: sandi lama salah, konfirmasi beda, sukses, login sandi baru | Sesuai harapan |
| Tampilan ponsel 390px, 12 halaman (beranda, auth, dasbor, pembimas, admin, akun) | Semua `clientWidth`/`scrollWidth` 390, tanpa luapan; tanpa error runtime |
| Tabel admin 390px setelah perbaikan | Wadah 308px, isi 520px & 822px (benar-benar bisa digeser), tinggi baris 85px → 49px |

Data uji (rencana, realisasi, laporan, catatan) sudah dibersihkan. Yang tersisa hanya
periode November 2026 untuk kedua satker berstatus buka.

### 16.6 Perbaikan tampilan hasil pemeriksaan browser

- Navigasi mengikuti peran: penyuluh melihat “Dasbor”, pembimas “Penilaian”, admin
  “Penilaian + Admin”; semua peran mendapat tautan “Akun”.
- Catatan penyuluh di kartu penilaian diberi label.
- Petunjuk “Geser tabel ke samping…” muncul di bawah tabel pada layar <640px.
- Nama aplikasi tidak terlipat di ponsel; tombol Logout menjadi ikon di layar kecil.
- Pesan simpan akun admin tidak lagi menyebut aktif/nonaktif bila hanya satker yang diubah.
- Kartu penilaian pembimas dipadatkan di ponsel: statistik dua kolom, tombol penilaian
  menempel di kaki kartu agar tidak perlu menggulir jauh.
- Tabel admin diberi lebar minimum (periode 520px, akun 640px) dan nama/NIP satu baris,
  sehingga petunjuk geser sesuai kenyataan (sebelumnya tabel menyempit dan membungkus teks).
- Beranda bawaan Supabase/Next.js (“The fastest way to build apps…”) diganti beranda
  aplikasi berbahasa Indonesia; diuji 390px tanpa luapan.

### 16.7 Konfigurasi dan operasional

- `web/.env.local` berisi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  dan `SUPABASE_SECRET_KEY` (khusus server, untuk membuat akun dari halaman admin).
- **Vercel** perlu variabel `SUPABASE_SECRET_KEY` (Production/Preview) dan Root Directory
  diarahkan ke `web`.
- Tanpa `SUPABASE_SECRET_KEY`, halaman admin menampilkan pesan bahwa pembuatan akun belum aktif.
- File `data penyuluh.xlsx` dan `supabase.txt` tidak di-commit (sudah masuk `.gitignore`).

### 16.8 Commit terkait

| Commit | Isi |
|---|---|
| `f39e681` | Aplikasi Next.js + skema awal |
| `b2ac2b0` | Dasbor penyuluh + halaman penilaian |
| `ea7c763` | Login nama pengguna + akun awal staf & penyuluh |
| `bab00a6` | Halaman admin (periode, status akun) |
| `b9ad12f` | Perbaikan tampilan hasil pemeriksaan browser |
| `602c37d` | Buat akun penyuluh dari halaman admin |
| `0faed4b` | Petunjuk geser tabel untuk ponsel |
| `7f7a166` | Halaman ubah kata sandi |
| `5091bac` | Reset kata sandi penyuluh dari halaman admin |
| `d663d59` | Kartu penilaian dipadatkan di ponsel |
| `7a63aa0` | Beranda resmi + tabel admin bisa digeser |

### 16.9 Yang belum dikerjakan

- Generator PDF (gabungan periode & 1 lembar per penyuluh) sesuai contoh di bagian 10.
- Tanda tangan PNG pembimas, QR verifikasi, dan halaman publik `/verifikasi/{kode}`.
- Tombol “Uji Tautan” Drive dan “Salin minggu lalu” pada form rencana/realisasi.
- Tombol unduh rekap di halaman pembimas (syarat: semua laporan diterima).
- Peringatan otomatis di dasbor bila pengguna masih memakai kata sandi awal.
- Halaman lupa kata sandi mandiri untuk akun beremail internal. Sementara ini alurnya lewat
  admin (tombol Reset sandi); usulan berikutnya: formulir permintaan + daftar permintaan di
  halaman admin, memakai `log_aktivitas` tanpa tabel baru.

---

## 17. Panduan Cetak (PDF)

Dua panduan dibuat dari HTML lalu dicetak ke PDF dengan Chrome, sehingga bisa diperbarui
kapan saja tanpa aplikasi tambahan.

| Berkas | Untuk | Isi pokok |
|---|---|---|
| `Panduan_Penyuluh.pdf` (6 hlm) | Penyuluh | Masuk dengan NIP, ganti sandi, dasbor, rencana, realisasi, menyiapkan PDF, membagikan tautan Drive, mengirim, arti status, perbaikan, tanya jawab, daftar periksa |
| `Panduan_Pembimas.pdf` (5 hlm) | Pembimas Kristen/Katolik | Masuk, halaman penilaian, membuka PDF, Diterima / Perlu Perbaikan + catatan wajib, riwayat revisi, status, akun admin hanya-lihat, ponsel, tanya jawab, lampiran contoh catatan dan alur |

Cara membuat ulang setelah HTML diubah (dari folder proyek):

```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$PWD/Panduan_Penyuluh.pdf" "file://$PWD/panduan/penyuluh.html"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$PWD/Panduan_Pembimas.pdf" "file://$PWD/panduan/pembimas.html"
```

Catatan:

- Kedua panduan memakai kop Kementerian Agama (`Kementerian_Agama_new_logo.png`), ukuran A4,
  margin 15–16 mm, dan tanpa header/footer bawaan Chrome.
- Tangkapan layar diambil dari aplikasi yang berjalan (Chrome headless) sesi penyuluh dan
  pembimas Kristen, memakai data uji yang kemudian dihapus. Nama dan NIP penyuluh pada gambar
  diganti "Contoh Nama Penyuluh" dan NIP bertanda `x` agar tidak memuat data pribadi.
- Gambar disimpan di `panduan/gambar/` dan dirujuk relatif dari HTML; bila gambar diganti,
  cetak ulang kedua PDF dengan perintah di atas.
- Kolom “Alamat aplikasi” sengaja dikosongkan agar diisi tangan atau ditambahkan setelah
  alamat Vercel final; ubah di `panduan/*.html` lalu cetak ulang.
- Hasil cetak diperiksa per halaman (6 + 5 halaman, tanpa halaman kosong maupun gambar
  terpotong). Tabel status panduan penyuluh muat utuh dalam satu halaman; daftar periksa
  penyuluh dan lampiran alur pembimas berada di halaman terakhir sebagai lembar ringkas.
- Bila panduan dibagikan lewat WhatsApp, kirim berkas PDF-nya langsung (bukan tautan HTML).

---

## 18. Situs Produksi di Vercel

Aplikasi sudah tayang dan dipakai lewat alamat bawaan Vercel; domain sendiri belum dipakai.

| Hal | Nilai |
|---|---|
| Alamat | https://labulpenyuluh.vercel.app |
| Proyek / tim | `labul_penyuluh` di tim `penyuluh-aceh` |
| Commit tayang | `ff78b78` (dua dokumen + rekapitulasi PDF) |
| Root Directory | `web` |
| Framework / Node | Next.js / 22.x |
| Production Branch | `main` |

Penyebab situs sempat 404 di semua alamat: Root Directory proyek masih di akar repo dan
framework belum terdeteksi, sehingga Vercel hanya menyalin isi repo sebagai berkas statis
(bahkan `web/package.json` dan PDF panduan bisa diunduh publik) dan tidak ada route Next.js
yang dibangun. Setelah Root Directory diubah ke `web` dan framework diset Next.js, build
benar dan berkas repo tidak lagi tersaji.

Variabel lingkungan di Vercel (Production, Preview, Development): `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`. Sebelumnya tidak ada satu pun
variabel, sehingga aplikasi akan gagal walau build sukses.

Token Vercel untuk alat bantu deploy disimpan di `web/.env.local` sebagai `VERCEL_TOKEN`
(berkas ini di-ignore Git; nilai token tidak dicatat di dokumen ini).

Domain `labul.penyuluh.id` dilepas dari proyek Vercel karena DNS-nya masih di CloudHost
(A record `162.0.227.145`, server cPanel dengan sertifikat self-signed). Bila nanti dipakai,
tambahkan lagi domainnya di Vercel lalu arahkan A record ke `216.198.79.1` dan `64.29.17.1`.

Belum dikerjakan: Site URL dan Redirect URLs di Supabase Authentication masih perlu diisi
`https://labulpenyuluh.vercel.app/**`; uji login dan alur penyuluh sampai rekapitulasi PDF di
situs live juga belum dilakukan.

Verifikasi singkat: `/` dan `/auth/login` menjawab 200 dengan judul "SIMPEL KK — Kanwil Kemenag
Provinsi Aceh", `/dashboard` menjawab 307 ke `/auth/login`, dan berkas repo seperti
`/Kementerian_Agama_new_logo.png` menjawab 404.

### 18.1 Konfigurasi Auth Supabase (diperiksa lewat Management API)

Personal access token Supabase disimpan di `web/.env.local` sebagai `SUPABASE_ACCESS_TOKEN`
(di-ignore Git). Dengan token itu konfigurasi Auth dibaca langsung dari API, bukan dari tangkapan
layar:

| Setelan | Nilai terbaca |
|---|---|
| `site_url` | `https://labulpenyuluh.vercel.app` |
| `uri_allow_list` | `https://labulpenyuluh.vercel.app/**` |
| `mailer_autoconfirm` | `false` (konfirmasi email aktif) |
| `external_email_enabled` | `true` |
| `disable_signup` | `false` (halaman `/auth/sign-up` masih terbuka) |
| `jwt_exp` | 3600 detik |

Formulir lupa sandi memakai `window.location.origin + /auth/update-password`, sehingga di situs
live tautannya menjadi `https://labulpenyuluh.vercel.app/auth/update-password` dan sudah tercakup
pola `/**`. Tidak perlu build ulang karena setelan ini berlaku di sisi server Supabase.

Catatan: email pemilik akun Supabase (`penyuluhagamakristenaceh@gmail.com`) bukan pengguna
aplikasi. Ke-24 akun Auth semuanya berdomain `@labul.penyuluh.id`.

---

## 19. Impor Akun Penyuluh dari Excel (Admin)

Halaman admin dapat membuat akun penyuluh satu per satu (formulir lama, tetap ada) atau
banyak sekaligus lewat berkas Excel. Nama pengguna selalu NIP, kata sandi awal 12345678.

| Bagian | Berkas |
|---|---|
| Pembaca & pembuat templat `.xlsx` | `web/lib/excel-penyuluh.ts` |
| Aksi impor | `web/app/(app)/admin/actions.ts` (fungsi `imporPenyuluh`) |
| Unduh templat | `web/app/api/template-penyuluh/route.ts` (GET, hanya admin aktif) |
| Antarmuka | `web/app/(app)/admin/page.tsx` (bagian kedua di kartu Akun penyuluh) |

Kolom templat: Nama Lengkap, NIP, Satker, Wilayah Binaan, Unit Kerja. Kolom NIP berformat
Teks dan kolom Satker memakai daftar pilihan Kristen/Katolik. Lembar kedua berisi petunjuk.
Pustaka baru: `exceljs`.

Perilaku impor:

- Satu baris = satu akun. Baris kosong diabaikan; baris judul dicari di 20 baris pertama.
- Baris bermasalah dilewati (tidak membatalkan seluruh berkas), lalu diringkas di pesan atas halaman: NIP bukan 8-20 digit, nama kosong, satker tidak dikenal, NIP ganda di dalam berkas, NIP sudah terdaftar, atau NIP tersimpan sebagai angka panjang.
- Akun dibuat lewat Auth Admin API dengan email NIP@labul.penyuluh.id dan email_confirm true, lalu profil di tabel pengguna diisi (nama, satker, aktif, wilayah, unit kerja). Bila pengisian profil gagal, akun login dihapus kembali agar tidak ada akun tanpa profil.
- Berkas dibatasi 2 MB dan hanya .xlsx.

Uji yang dilakukan: templat dibuat lalu dibaca ulang (0 baris, 0 masalah); berkas contoh
berisi baris sah dan baris cacat menghasilkan tepat baris sah yang diharapkan serta lima
pesan masalah yang sesuai (NIP bukan angka, satker kosong, satker salah, NIP ganda, NIP
angka panjang). `npx tsc --noEmit`, ESLint, dan `npm run build` lulus.

### 19.1 Uji impor sungguhan lewat halaman admin (30 November 2026)

Impor dijalankan langsung lewat halaman `/admin` di server lokal (Chrome headless) memakai
admin sementara. Berkas uji berisi 2 baris sah dan 2 baris cacat:

| Skenario | Hasil |
|---|---|
| Unggah `.xlsx` lewat formulir “Impor banyak akun dari Excel” | Berhasil, halaman menampilkan pesan hijau |
| Dua baris sah (Kristen & Katolik) | Dua akun dibuat, profil `peran=penyuluh`, `aktif=true`, satker/wilayah/unit kerja sesuai |
| NIP bukan angka | Baris dilewati, pesan menyebut nomor baris dan sebabnya |
| NIP ganda di dalam berkas | Baris kedua dilewati, pesan menunjuk baris asal |
| Login akun hasil impor (NIP + sandi awal `12345678`) | Berhasil |

Seluruh akun uji (2 penyuluh + 1 admin sementara) dihapus kembali setelah pengujian, dan
tidak ada profil tersisa.

## 20. Logo Situs dan Logo Laporan (30 November 2026)

Logo situs diganti dengan berkas `LOGO SIMPEL KK.jpeg` (logo SK/SIMPEL KK terbaru):

- Header beranda dan header dalam aplikasi (`/logo-simpel.jpg`) memakai logo baru.
- Favicon (`web/app/icon.jpg`) dan gambar pratinjau tautan (`web/app/opengraph-image.jpg`) ikut disamakan.
- Gambar dioptimalkan: 512x512 untuk header/ikon (sekitar 19 KB) dan 1024x1024 untuk Open Graph (sekitar 47 KB).
- Commit `e68eaf2`; situs live sudah memakai berkas logo baru (checksum cocok).

Logo pada laporan bulanan penyuluh TIDAK diubah. Kop `web/lib/pdf/laporan-penyuluh.tsx`
tetap memakai `web/public/logo-kemenag.png` (logo Kementerian Agama), dan berkas tersebut
tidak disentuh. Rekapitulasi PDF juga tidak memakai logo situs.

Teks sebutan penyuluh (footer, kop PDF, panduan) diseragamkan tanpa "Non PNS" pada commit
`63aea07`; panduan PDF dicetak ulang. Build produksi `npm run build` lulus setelah perubahan logo.
