# Panduan Setup: Git, GitHub, Vercel, Supabase, dan Google Drive

Panduan ini untuk **pemilik akun** (bukan developer). Tujuannya: menyiapkan semua
sambungan sekali saja, supaya setelah ini pekerjaan membuat aplikasi bisa langsung
dikerjakan di folder proyek ini.

> **Penting:** semua langkah di sini dilakukan oleh kakak di laptop sendiri.
> Jangan pernah mengirim *secret key* atau kata sandi lewat chat.

---

## 0. Gambaran: siapa menyimpan apa

| Bagian | Perannya | Yang disimpan |
|---|---|---|
| **GitHub** | Gudang kode & riwayat perubahan | Kode aplikasi, dokumen, contoh PDF |
| **Vercel** | Menjalankan aplikasi (hosting) | Tidak menyimpan data; hanya menjalankan kode dari GitHub |
| **Supabase** | Database + login pengguna | Tabel penyuluh, laporan, status, catatan, tanda tangan (PNG) |
| **Google Drive** | Tempat PDF asli tiap penyuluh | 1 file PDF per bulan per penyuluh |

Alur kerjanya:

```
Laptop kakak  --git push-->  GitHub  --otomatis-->  Vercel (situs hidup)
                                  ^                     |
                                  |                     | membaca/menulis
                             kode diubah           Supabase (database)
```

Google Drive **tidak** disambungkan lewat API. Penyuluh cukup menempelkan tautan file,
jadi tidak ada yang perlu disinkronkan di sana (lihat bagian 8).

---

## 1. Yang perlu dipasang di laptop

1. **Git for Windows** — https://git-scm.com/download/win
   (sudah termasuk Git Bash, terminal yang dipakai di panduan ini)
2. **Node.js LTS** — https://nodejs.org (pilih versi LTS, minimal Node 20; saat ini Node 22)
3. **Visual Studio Code** (opsional, enak untuk melihat file) — https://code.visualstudio.com

Buka **Git Bash**, lalu cek semuanya terbaca:

```bash
git --version
node --version
npm --version
```

Kalau ketiganya menampilkan nomor versi, lanjut.

---

## 2. Langkah 1 — Siapkan Git di folder proyek

Buka Git Bash, masuk ke folder proyek:

```bash
cd "/c/Users/HP/PENYULUH"
```

Kenalkan diri ke Git (pakai email yang sama dengan akun GitHub, supaya riwayat
perubahan tercatat atas nama kakak):

```bash
git config --global user.name "Nama Kakak"
git config --global user.email "email-yang-dipakai-di-github@contoh.com"
```

Buat file `.gitignore` di folder ini (supaya file rahasia dan file besar tidak ikut
terkirim ke GitHub). Isinya:

```gitignore
node_modules/
.next/
out/
.env
.env.local
.env.*.local
.DS_Store
*.log
```

Lalu jalankan:

```bash
git init
git add .
git commit -m "Dokumen konsep dan contoh laporan bulanan penyuluh"
```

> Catatan: `.env.example` **boleh** ikut, karena isinya hanya nama variabel tanpa nilai
> rahasia. Yang tidak boleh ikut adalah `.env` dan `.env.local`.

---

## 3. Langkah 2 — Buat repository GitHub dan kirim kode

1. Buka https://github.com/new
2. **Repository name:** `laporan-penyuluh`
3. Pilih **Private**
4. **Jangan** centang "Add a README file" (biar tidak bentrok)
5. Klik **Create repository**

Cara termudah mengirim kode: pakai GitHub CLI.

```bash
winget install --id GitHub.cli
gh auth login          # pilih GitHub.com -> HTTPS -> login lewat browser
gh repo create laporan-penyuluh --private --source=. --remote=origin --push
```

Kalau tidak memakai GitHub CLI, cara manual:

```bash
git branch -M main
git remote add origin https://github.com/USERNAME/laporan-penyuluh.git
git push -u origin main
```

Saat diminta login, Git for Windows biasanya membuka jendela browser. Kalau yang muncul
permintaan *password*, isi dengan **Personal Access Token** (bukan kata sandi akun):

> GitHub → foto profil → **Settings** → **Developer settings** →
> **Personal access tokens** → **Fine-grained tokens** → **Generate new token** →
> beri akses ke repository `laporan-penyuluh`, izin **Contents: Read and write**.

Setelah berhasil, buka halaman repo di GitHub — semua file sudah terlihat di sana.

---

## 4. Langkah 3 — Buat project Supabase

1. Buka https://supabase.com/dashboard → **New project**
2. **Name:** `laporan-penyuluh`
3. **Database Password:** buat kata sandi kuat, **simpan di tempat aman**
   (password ini tidak dipakai aplikasi sehari-hari, tapi diperlukan untuk pemulihan)
4. **Region:** Southeast Asia (Singapore) — paling dekat ke Indonesia
5. **Plan:** Free
6. Klik **Create new project**, tunggu ±2 menit sampai statusnya hijau

Setelah selesai, catat tiga hal dari menu **Project Settings → API Keys**
(atau tombol **Connect** di dashboard):

| Yang dicatat | Bentuknya | Dipakai di mana |
|---|---|---|
| **Project URL** | `https://xxxxx.supabase.co` | aplikasi (boleh publik) |
| **Publishable key** | `sb_publishable_...` | aplikasi (boleh publik, dilindungi RLS) |
| **Secret key** | `sb_secret_...` | **hanya server**, jangan pernah ditaruh di browser |

> **Catatan penting 2026:** Supabase sedang mempensiunkan kunci lama `anon` dan
> `service_role` (akhir 2026). Kalau di dashboard kakak masih tertulis `anon key`,
> itu tetap bisa dipakai, tapi lebih baik pakai **publishable key** yang baru.

**Jangan** bagikan **Secret key**. Kalau tidak sengaja terkirim ke mana pun,
langsung klik **Rotate** di halaman yang sama.

---

## 5. Langkah 4 — Siapkan aplikasi Next.js

Jalankan di Git Bash, dari folder proyek:

```bash
cd "/c/Users/HP/PENYULUH"
npx create-next-app@latest web -e with-supabase --use-npm
cd web
```

Kalau muncul pertanyaan (TypeScript, ESLint, Turbopack, dan sebagainya), terima pilihan
bawaannya saja dengan menekan **Enter**.

Template `with-supabase` sudah berisi: Next.js App Router, TypeScript, Tailwind,
penanganan login berbasis cookie, serta file `lib/supabase/client.ts` (browser) dan
`lib/supabase/server.ts` (server). Jadi tidak perlu menyusun dari nol.

Buat file `.env.local` di dalam folder `web` (bukan di folder induk), isinya:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
```

Kalau nanti ada operasi yang butuh hak penuh (misalnya membuat akun penyuluh sekaligus),
tambahkan **hanya** di server:

```dotenv
SUPABASE_SECRET_KEY=sb_secret_xxxxxxxx
```

Jalankan untuk mencoba di laptop:

```bash
npm run dev
```

Buka http://localhost:3000 — kalau halaman muncul tanpa error, sambungan Supabase
sudah benar. Hentikan dengan `Ctrl + C`.

> Aplikasi sengaja ditaruh di subfolder `web`. Folder induk tetap menyimpan dokumen,
> konsep, dan contoh PDF. Nanti di Vercel, subfolder ini ditunjuk sebagai **Root Directory**.

---

## 6. Langkah 5 — Hubungkan Vercel ke GitHub

1. Buka https://vercel.com/new
2. Pilih **Import Git Repository** → izinkan Vercel membaca repo GitHub kakak
3. Pilih repo `laporan-penyuluh`
4. Di halaman **Configure Project**:
   - **Framework Preset:** Next.js (otomatis)
   - **Root Directory:** klik **Edit** → pilih folder **`web`** ← jangan dilewatkan
   - **Build and Output Settings:** biarkan default
5. Buka **Environment Variables**, tambahkan dua baris (sama seperti `.env.local`):

   | Name | Value | Environments |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxxx.supabase.co` | Production, Preview, Development |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Production, Preview, Development |

6. Klik **Deploy**, tunggu 1–2 menit
7. Dapatkan alamat situs, misalnya `https://laporan-penyuluh.vercel.app`

Setelah ini **setiap `git push` ke GitHub otomatis memperbarui situs**. Kalau ingin
mencoba perubahan sebelum tayang, buat branch/PR — Vercel memberi alamat pratinjau
sendiri.

> Kalau lupa menambah environment variable, deploy ulang: tab **Deployments** →
> tombol titik tiga pada deploy terakhir → **Redeploy**. Perubahan env tidak berlaku
> pada deploy yang sudah jalan.

---

## 7. Langkah 6 — Beri tahu Supabase alamat situs kakak

Supabase perlu tahu domain mana yang sah, supaya tautan login tidak balik ke localhost.

1. Supabase → **Authentication** → **URL Configuration**
2. **Site URL:** `https://laporan-penyuluh.vercel.app`
3. **Redirect URLs** — tambahkan dua baris:
   - `https://laporan-penyuluh.vercel.app/**`
   - `http://localhost:3000/**`
4. **Authentication → Providers → Email:** pastikan aktif
5. Untuk uji coba cepat, matikan **Confirm email** (agar akun uji langsung bisa masuk).
   **Nyalakan kembali sebelum dipakai penyuluh sungguhan.**

Kalau nanti punya domain sendiri, ganti kedua isian di atas dengan domain baru.

---

## 8. Langkah 7 — Isi database (8 tabel)

Urutan tabel dan kolomnya sudah ada di bagian 6 dokumen `hasil hari ini.md`.
Ada dua cara mengisinya:

**Cara A — lewat dashboard (paling mudah, untuk awal):**

1. Supabase → **SQL Editor** → **New query**
2. Tempel skrip SQL (nanti saya siapkan lengkapnya), klik **Run**
3. Cek di **Table Editor** apakah 8 tabel muncul

**Cara B — lewat Supabase CLI (lebih rapi, disarankan jangka panjang):**

```bash
npm install -g supabase
supabase login
cd "/c/Users/HP/PENYULUH/web"
supabase link --project-ref xxxxx      # lihat ref di Project Settings > General
supabase db push                       # menjalankan file di supabase/migrations/*.sql
```

Dengan cara B, setiap perubahan struktur database tersimpan sebagai file dan ikut
ter-commit ke GitHub — jadi bisa diulang dan diperiksa riwayatnya.

**Wajib: Row Level Security (RLS).** Setiap tabel harus punya RLS aktif, dengan aturan:
penyuluh hanya melihat barisnya sendiri, pembimas hanya satker-nya (Kristen/Katolik),
admin boleh semua. Tanpa RLS, siapa pun yang punya *publishable key* bisa membaca
seluruh data. Skrip RLS akan saya buatkan bersama tabelnya.

**Cadangan data:** Free tier Supabase tidak menyediakan backup harian otomatis.
Lakukan **Database → Backups** secara berkala, atau ekspor tabel penting ke CSV
(**Table Editor → Export**) setiap akhir bulan.

---

## 9. Langkah 8 — Google Drive (tanpa sinkronisasi)

Di sistem ini Drive **tidak** dihubungkan lewat API dan tidak ada berkas yang diunggah
ke server kita. Penyuluh hanya menempelkan tautan. Yang perlu disepakati (SOP 1 halaman
untuk penyuluh):

1. **Satu file PDF per bulan**, bukan banyak file, bukan folder.
2. Nama file seragam: `Laporan-November-2026-Nama-Penyuluh.pdf`.
3. Klik kanan file → **Share** → **General access** → **Anyone with the link** → **Viewer**.
4. Salin tautan, bentuknya seperti:
   `https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=sharing`
5. Tempel tautan itu di kolom "Tautan Drive" pada aplikasi, lalu klik **Uji Tautan**.

Catatan teknis untuk aplikasi (sudah tercatat di dokumen konsep):

- Sistem hanya menerima tautan **file** (`/file/d/ID`), bukan tautan folder (`/drive/folders/...`).
- Untuk ditampilkan di dalam halaman, sistem mengubahnya menjadi
  `https://drive.google.com/file/d/ID/preview`.
- Berkas tetap milik penyuluh dan memakai kuota Google mereka (gratis 15 GB).
- Pakai akun Google pribadi/gratis. Akun organisasi kadang memblokir penampil embed.
- Edukasi penyuluh: **jangan menghapus atau memindahkan file** setelah laporan diterima.

Tidak ada langkah setup Google Cloud, service account, atau kunci API yang diperlukan
untuk cara ini.

---

## 10. Checklist — tanda setup selesai

- [ ] `git --version`, `node --version`, `npm --version` berjalan
- [ ] Repo GitHub `laporan-penyuluh` (private) berisi file proyek
- [ ] Project Supabase dibuat, URL + publishable key tercatat
- [ ] Aplikasi Next.js ada di folder `web`, `npm run dev` menampilkan halaman
- [ ] Situs Vercel hidup dengan Root Directory `web`
- [ ] Dua environment variable terpasang di Vercel
- [ ] Site URL + Redirect URLs Supabase sudah memakai alamat Vercel
- [ ] 8 tabel dibuat dan RLS aktif
- [ ] SOP Drive disepakati, 1 PDF per bulan

**Yang perlu dikatakan ke saya (Buffy) setelah selesai** — cukup statusnya, bukan isi rahasianya:

- "Aplikasi sudah ada di folder `web`, `npm run dev` jalan"
- "`.env.local` sudah diisi" (jangan tempel nilai kuncinya di chat)
- Alamat situs Vercel, kalau sudah ada
- Bagian mana yang macet, beserta pesan error-nya (salin teksnya)

---

## 11. Kalau ada masalah

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `git push` minta password terus | GitHub tidak menerima kata sandi akun | Pakai Personal Access Token, atau `gh auth login` |
| Situs Vercel error "supabaseUrl is required" | Env var belum ada / belum di-redeploy | Tambah env, lalu **Redeploy** |
| Halaman 404 di Vercel | Root Directory belum diset `web` | Settings → General → Root Directory |
| Login balik ke `localhost:3000` | Site URL Supabase masih localhost | Perbaiki URL Configuration |
| Data selalu kosong padahal tabel ada | RLS aktif tapi policy belum dibuat | Tambah policy SELECT sesuai peran |
| Supabase tidak bisa dibuka setelah seminggu | Free tier di-pause karena tidak ada aktivitas | Buka dashboard → **Restore project**, tunggu beberapa menit |
| Deploy gagal "Node version" | Versi Node di Vercel tidak cocok | Settings → General → Node.js Version → pilih 22.x |
| File `.env` tidak sengaja ter-commit | `.gitignore` belum ada saat commit | Hapus dari repo, **rotate** kunci Supabase, baru commit ulang |

---

## 12. Setelah setup selesai

Urutan pengerjaan mengikuti bagian 12 dokumen konsep:

1. **Fase 1** — skrip 8 tabel + RLS, halaman login
2. **Fase 2** — pembatasan peran (penyuluh / pembimas / admin)
3. **Fase 3** — halaman penyuluh: profil, rencana/realisasi, tautan Drive, kirim laporan
4. **Fase 4** — dashboard pembimas: terima / perlu perbaikan
5. **Fase 5** — ekspor PDF (tata letak sudah ada contohnya) + halaman verifikasi
6. **Fase 6** — uji coba 3 penyuluh, lalu peluncuran

Begitu checklist bagian 10 selesai, saya bisa langsung mulai dari Fase 1 di folder ini.

---

## 13. Ringkasan perintah (untuk disalin)

```bash
# --- Git lokal ---
cd "/c/Users/HP/PENYULUH"
git config --global user.name "Nama Kakak"
git config --global user.email "email@contoh.com"
git init
git add .
git commit -m "Dokumen konsep dan contoh laporan bulanan penyuluh"

# --- Kirim ke GitHub ---
gh auth login
gh repo create laporan-penyuluh --private --source=. --remote=origin --push

# --- Aplikasi Next.js + Supabase ---
npx create-next-app@latest web -e with-supabase --use-npm
cd web
# buat .env.local berisi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev

# --- Setelah Vercel terpasang, setiap perubahan cukup: ---
git add .
git commit -m "Pesan perubahan"
git push
```
