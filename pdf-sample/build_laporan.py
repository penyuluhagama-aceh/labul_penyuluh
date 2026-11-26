#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Pembuat CONTOH laporan bulanan penyuluh (gabungan satu periode).
Data di bawah ini fiktif, hanya untuk memperlihatkan tata letak.
Menghasilkan: build.html  -> dirender Chrome headless menjadi PDF.
"""

import html

# ----------------------------------------------------------------------------
# Konfigurasi satker & periode
# ----------------------------------------------------------------------------
SATKER = "Kantor Kementerian Agama Kabupaten Sukamaju"
JENIS = "Penyuluh Agama Katolik Non PNS"
PERIODE = "November 2026"
TANGGAL_SAH = "Sukamaju, 24 November 2026"
NOMOR = "LB-KAT/2026/11/001"
KODE_VERIFIKASI = "LB-KAT-2026-11-001"

PEMBIMAS = {
    "nama": "Drs. Fransiskus Marsel Toding, M.M.",
    "nip": "197003152000031001",
    "jabatan": "Pembimas Agama Katolik",
}

# ----------------------------------------------------------------------------
# Data penyuluh (fiktif)
# ----------------------------------------------------------------------------
MATERI = [
    "Iman Katolik Dasar: Doa Bapa Kami",
    "Sakramen Ekaristi dalam Kehidupan Sehari-hari",
    "Kitab Suci: Perumpamaan Anak yang Hilang",
    "Keluarga Katolik sebagai Gereja Rumah",
    "Kepedulian Sosial dalam Terang Ajaran Gereja",
    "Mazmur sebagai Doa Umat Beriman",
    "Peran Orang Muda Katolik di Paroki",
    "Persiapan Masa Adven dan Makna Penantian",
]

TANGGAL = [
    "Selasa, 3 Nov", "Rabu, 4 Nov", "Jumat, 6 Nov", "Sabtu, 7 Nov",
    "Selasa, 10 Nov", "Rabu, 11 Nov", "Jumat, 13 Nov", "Sabtu, 14 Nov",
    "Selasa, 17 Nov", "Rabu, 18 Nov", "Jumat, 20 Nov", "Sabtu, 21 Nov",
    "Selasa, 24 Nov", "Rabu, 25 Nov", "Jumat, 27 Nov", "Sabtu, 28 Nov",
]

PENYULUH = [
    {
        "nama": "Yohanes Baptista Simanjuntak, S.Ag",
        "nip": "198705122014031002",
        "jabatan": "Penyuluh Agama Katolik",
        "wilayah": "Kecamatan Sukamaju",
        "unit": "KUA Kecamatan Sukamaju",
        "drive": "drive.google.com/file/d/1Yb7Kq2LpR4xTn9WcVw/view",
        "kirim": "22 Nov 2026",
        "terima": "23 Nov 2026",
        "revisi": "1",
        "tempat": ["Kapel St. Yosef", "Balai Warga St. Theresia",
                   "Rumah Umat Wil. St. Paulus"],
        "umat": [32, 28, 21, 35, 30, 26, 18, 38, 34, 29, 24, 31, 36, 27, 22, 33],
        "daring": {2, 7, 11, 15},
        "jam": ["16.00-17.30", "09.00-10.30", "19.00-20.30"],
        "catatan": "Seluruh rencana kegiatan bulan ini terlaksana. Pada kegiatan "
                   "tanggal 11 November jumlah umat terbina lebih sedikit karena "
                   "bersamaan dengan kerja bakti lingkungan.",
    },
    {
        "nama": "Maria Theresia Wulandari, S.Fil",
        "nip": "199001252018022003",
        "jabatan": "Penyuluh Agama Katolik",
        "wilayah": "Kecamatan Mekarsari",
        "unit": "KUA Kecamatan Mekarsari",
        "drive": "drive.google.com/file/d/1Mk4Vd8sQz3pLn6RtXa/view",
        "kirim": "23 Nov 2026",
        "terima": "23 Nov 2026",
        "revisi": "0",
        "tempat": ["Aula Paroki St. Maria", "Rumah Umat Wil. St. Fransiskus",
                   "Balai Warga Mekarsari"],
        "umat": [25, 30, 22, 27, 33, 24, 19, 29, 31, 26, 23, 28, 34, 21, 20, 30],
        "daring": {3, 9, 13},
        "jam": ["15.00-16.30", "08.30-10.00", "18.30-20.00"],
        "catatan": "Tidak ada kendala berarti. Materi disampaikan sesuai jadwal "
                   "dan seluruh kelompok binaan aktif mengikuti pendampingan.",
    },
    {
        "nama": "Paulinus Ade Kristianto, S.Pd",
        "nip": "198811072016011004",
        "jabatan": "Penyuluh Agama Katolik",
        "wilayah": "Kecamatan Tanjung Sari",
        "unit": "KUA Kecamatan Tanjung Sari",
        "drive": "drive.google.com/file/d/1Pz9Wq5NbT2yHm4KcBd/view",
        "kirim": "24 Nov 2026",
        "terima": "24 Nov 2026",
        "revisi": "2",
        "tempat": ["Kapel St. Antonius", "Rumah Umat Wil. St. Yohanes",
                   "Aula Balai Desa Tanjung Sari"],
        "umat": [40, 36, 28, 42, 38, 31, 26, 44, 39, 35, 30, 41, 37, 33, 27, 40],
        "daring": {1, 6, 10, 14},
        "jam": ["16.30-18.00", "09.30-11.00", "19.30-21.00"],
        "catatan": "Dua kali pengembalian laporan karena tautan Drive belum "
                   "dibuka untuk umum; setelah diperbaiki laporan dinyatakan "
                   "diterima.",
    },
]


# ----------------------------------------------------------------------------
# Helper
# ----------------------------------------------------------------------------
def e(txt):
    return html.escape(str(txt))


def angka(n):
    """Format ribuan gaya Indonesia: 1453 -> 1.453"""
    return f"{n:,}".replace(",", ".")


TOTAL_HALAMAN = 2 + len(PENYULUH)


def nomor_lampiran(idx):
    """Nomor dokumen khusus satu lembar lampiran penyuluh."""
    return f"{NOMOR}-L{idx}"


def kode_lampiran(idx):
    """Kode verifikasi khusus satu lembar lampiran penyuluh."""
    return f"{KODE_VERIFIKASI}-L{idx}"


def logo_data_uri():
    import base64
    with open("../Kementerian_Agama_new_logo.png", "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    return "data:image/png;base64," + b64


def qr_data_uri(kode):
    """QR verifikasi dibuat langsung dari kode yang tercetak."""
    import base64
    import io

    try:
        import qrcode

        buf = io.BytesIO()
        qrcode.make(kode).save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode()
    except Exception:  # pustaka qrcode belum terpasang -> pakai QR contoh
        with open("qr.png", "rb") as f:
            b64 = base64.b64encode(f.read()).decode()
    return "data:image/png;base64," + b64


# Contoh blok tanda tangan. Pada aplikasi sungguhan, bagian ini memakai berkas
# gambar tanda tangan (PNG) yang diunggah sekali oleh pembimas pada profilnya.
SIGNATURE_BLOCK = """
<div class="ttd-font">Fransiskus M. Toding</div>
"""

KOP = f"""
<div class="kop">
  <img class="kop-logo" src="{logo_data_uri()}" alt="Logo Kementerian Agama">
  <div class="kop-teks">
    <div class="kop-1">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
    <div class="kop-2">KANTOR KEMENTERIAN AGAMA KABUPATEN SUKAMAJU</div>
    <div class="kop-3">Jalan Kenanga Nomor 12, Sukamaju 24567, Telepon (0215) 123456</div>
    <div class="kop-3">Laman: kemenag-sukamaju.go.id &nbsp;|&nbsp; Surel: kemenag@sukamaju.go.id</div>
  </div>
</div>
<div class="garis-ganda"></div>
"""


def footer(hal, kode=KODE_VERIFIKASI, total=TOTAL_HALAMAN):
    return f"""
  <div class="footer">
    <span>Sistem Laporan Bulanan Penyuluh &mdash; {e(SATKER)}</span>
    <span>Kode Verifikasi: {e(kode)} &nbsp;&middot;&nbsp; Halaman {hal} dari {total}</span>
  </div>
"""


# ----------------------------------------------------------------------------
# Halaman 1 - Kop, rekap
# ----------------------------------------------------------------------------
def pecahan_pekan():
    """Tabel sebaran kegiatan per pekan (4 pekan x 4 pertemuan)."""
    nama_pekan = ["Pekan I", "Pekan II", "Pekan III", "Pekan IV"]
    baris = ""
    for w in range(4):
        awal, akhir = TANGGAL[w * 4], TANGGAL[w * 4 + 3]
        idx = range(w * 4, w * 4 + 4)
        daring = sum(1 for p in PENYULUH for i in idx if i in p["daring"])
        umat = sum(p["umat"][i] for p in PENYULUH for i in idx)
        kegiatan = len(PENYULUH) * 4
        baris += f"""
      <tr>
        <td class="c"><strong>{nama_pekan[w]}</strong></td>
        <td class="c">{e(awal.split(', ')[1])} &ndash; {e(akhir.split(', ')[1])}</td>
        <td class="c">{kegiatan}</td>
        <td class="c">{daring} / {kegiatan - daring}</td>
        <td class="c">{angka(umat)}</td>
        <td class="c">100%</td>
      </tr>"""
    return baris


def hal_1():
    total_kegiatan = sum(len(p["umat"]) for p in PENYULUH)
    total_umat = sum(sum(p["umat"]) for p in PENYULUH)
    total_daring = sum(len(p["daring"]) for p in PENYULUH)
    total_luring = total_kegiatan - total_daring

    baris = ""
    for i, p in enumerate(PENYULUH, 1):
        baris += f"""
      <tr>
        <td class="c">{i}</td>
        <td><strong>{e(p['nama'])}</strong><br><span class="kecil">NIP. {e(p['nip'])}</span></td>
        <td>{e(p['wilayah'])}</td>
        <td class="c">{len(p['umat'])}</td>
        <td class="c">{angka(sum(p['umat']))}</td>
        <td class="c">{e(p['kirim'])}</td>
        <td class="c"><span class="badge">DITERIMA</span></td>
      </tr>"""

    return f"""
<div class="page">
  {KOP}

  <div class="judul-blok">
    <div class="judul">LAPORAN BULANAN PENYULUH</div>
    <div class="subjudul">{e(JENIS)}</div>
    <div class="periode">Periode: {e(PERIODE)}</div>
  </div>

  <p class="pengantar">
    Bersama ini disampaikan rekapitulasi Laporan Bulanan {e(JENIS)} untuk periode
    {e(PERIODE)} pada {e(SATKER)}. Seluruh laporan telah diperiksa melalui aplikasi dan
    dinyatakan <strong>diterima</strong> oleh Pembimas. Laporan ini dihasilkan secara otomatis
    oleh Sistem Laporan Bulanan Penyuluh dan menjadi dokumen rekap resmi periode tersebut.
  </p>

  <div class="sub-judul">A. REKAPITULASI LAPORAN PENYULUH</div>
  <table class="tbl rekap">
    <thead>
      <tr>
        <th style="width:6%">No</th>
        <th style="width:27%">Nama Penyuluh</th>
        <th style="width:18%">Wilayah Binaan</th>
        <th style="width:9%">Jumlah<br>Kegiatan</th>
        <th style="width:10%">Umat<br>Terbina</th>
        <th style="width:13%">Tanggal Kirim</th>
        <th style="width:17%">Status</th>
      </tr>
    </thead>
    <tbody>{baris}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3" class="c"><strong>Jumlah</strong></td>
        <td class="c"><strong>{total_kegiatan}</strong></td>
        <td class="c"><strong>{angka(total_umat)}</strong></td>
        <td colspan="2"></td>
      </tr>
    </tfoot>
  </table>

  <div class="sub-judul">B. RINGKASAN PERIODE {e(PERIODE.upper())}</div>
  <table class="tbl stat">
    <tr>
      <td><div class="stat-angka">{len(PENYULUH)}</div><div class="stat-label">Penyuluh Wajib Lapor</div></td>
      <td><div class="stat-angka">{total_kegiatan}</div><div class="stat-label">Total Kegiatan</div></td>
      <td><div class="stat-angka">{total_daring} / {total_luring}</div><div class="stat-label">Kegiatan Daring / Luring</div></td>
      <td><div class="stat-angka">{angka(total_umat)}</div><div class="stat-label">Total Umat Terbina</div></td>
      <td><div class="stat-angka">100%</div><div class="stat-label">Tingkat Penerimaan</div></td>
    </tr>
  </table>

  <div class="sub-judul">C. SEBARAN KEGIATAN PER PEKAN</div>
  <table class="tbl pekan">
    <thead>
      <tr>
        <th style="width:14%">Pekan</th>
        <th style="width:22%">Rentang Tanggal</th>
        <th style="width:16%">Kegiatan</th>
        <th style="width:16%">Daring / Luring</th>
        <th style="width:16%">Umat Terbina</th>
        <th style="width:16%">Keterisian</th>
      </tr>
    </thead>
    <tbody>{pecahan_pekan()}
    </tbody>
  </table>

  <div class="kotak-catatan">
    <strong>Catatan:</strong> Seluruh {len(PENYULUH)} laporan penyuluh pada periode ini telah
    disahkan pada 24 November 2026. Rincian kegiatan masing-masing penyuluh beserta tautan
    dokumen asli (Google Drive) dimuat pada bagian Lampiran dokumen ini.
  </div>

  {footer(1)}
</div>
"""


# ----------------------------------------------------------------------------
# Halaman 2 - Lembar pengesahan
# ----------------------------------------------------------------------------
def hal_2():
    baris = ""
    for i, p in enumerate(PENYULUH, 1):
        rev = "&ndash;" if p["revisi"] == "0" else p["revisi"] + " kali"
        baris += f"""
      <tr>
        <td class="c">{i}</td>
        <td>{e(p['nama'])}</td>
        <td class="c">{e(p['kirim'])}</td>
        <td class="c">{e(p['terima'])}</td>
        <td class="c">{rev}</td>
      </tr>"""

    return f"""
<div class="page">
  {KOP}

  <div class="judul-blok">
    <div class="judul">LEMBAR PENGESAHAN</div>
    <div class="subjudul">Laporan Bulanan {e(JENIS)}</div>
    <div class="periode">Periode: {e(PERIODE)} &nbsp;&middot;&nbsp; Nomor: {e(NOMOR)}</div>
  </div>

  <p class="pengantar">
    Laporan Bulanan {e(JENIS)} pada {e(SATKER)} untuk periode {e(PERIODE)}
    beserta seluruh lampiran di dalamnya telah diperiksa kelengkapannya, kesesuaian isinya,
    serta kesesuaian tautan dokumen asli. Dengan ini laporan tersebut
    <strong>disahkan</strong> untuk dipergunakan sebagaimana mestinya.
  </p>

  <div class="sub-judul">A. RIWAYAT PEMERIKSAAN DAN PERSETUJUAN</div>
  <table class="tbl riwayat">
    <thead>
      <tr>
        <th style="width:6%">No</th>
        <th style="width:44%">Nama Penyuluh</th>
        <th style="width:16%">Tanggal Kirim</th>
        <th style="width:17%">Tanggal Diterima</th>
        <th style="width:17%">Perbaikan</th>
      </tr>
    </thead>
    <tbody>{baris}
    </tbody>
  </table>

  <div class="sub-judul">B. PERNYATAAN</div>
  <ol class="pernyataan">
    <li>Dokumen ini dihasilkan oleh Sistem Laporan Bulanan Penyuluh berdasarkan data yang
        diisi oleh masing-masing penyuluh dan telah diverifikasi oleh Pembimas.</li>
    <li>Dokumen asli setiap penyuluh (berkas PDF pada Google Drive) tetap menjadi arsip
        penyuluh yang bersangkutan dan dapat diakses melalui tautan pada bagian Lampiran.</li>
    <li>Keabsahan dokumen ini dapat diperiksa melalui kode verifikasi
        <strong>{e(KODE_VERIFIKASI)}</strong> yang tercantum pada dokumen ini.</li>
  </ol>

  <div class="ttd-area">
    <div class="ttd-kiri">
      <div class="ttd-kode">Kode Verifikasi</div>
      <img class="qr" src="{qr_data_uri(KODE_VERIFIKASI)}" alt="QR verifikasi">
      <div class="ttd-kode">{e(NOMOR)}</div>
    </div>
    <div class="ttd-kanan">
      <div>{e(TANGGAL_SAH)}</div>
      <div>{e(PEMBIMAS['jabatan'])}</div>
      <div class="ttd-gambar">{SIGNATURE_BLOCK}</div>
      <div class="ttd-nama">{e(PEMBIMAS['nama'])}</div>
      <div class="ttd-nip">NIP. {e(PEMBIMAS['nip'])}</div>
    </div>
  </div>

  {footer(2)}
</div>
"""


# ----------------------------------------------------------------------------
# Halaman 3-5 - Lampiran per penyuluh
# ----------------------------------------------------------------------------
def hal_penyuluh(p, idx, hal, total=TOTAL_HALAMAN, salinan=False):
    jumlah = len(p["umat"])
    kode = kode_lampiran(idx)
    if salinan:
        judul = "LAPORAN BULANAN PENYULUH"
        sub = (
            f"Salinan untuk {p['nama']} &nbsp;&middot;&nbsp; "
            f"Periode {e(PERIODE)}"
        )
    else:
        judul = f"LAMPIRAN &mdash; LAPORAN PENYULUH {idx} DARI {len(PENYULUH)}"
        sub = f"Laporan Bulanan {e(JENIS)} &nbsp;&middot;&nbsp; Periode {e(PERIODE)}"
    total_umat = sum(p["umat"])
    daring = len(p["daring"])

    baris = ""
    for i in range(jumlah):
        jenis = "Daring" if i in p["daring"] else "Luring"
        tempat = p["tempat"][i % len(p["tempat"])]
        jam = p["jam"][i % len(p["jam"])]
        baris += f"""
      <tr>
        <td class="c">{i + 1}</td>
        <td class="c">{e(TANGGAL[i])}</td>
        <td>{e(MATERI[i % len(MATERI)])}</td>
        <td class="c">{jenis}</td>
        <td>{e(tempat)}</td>
        <td class="c">{p['umat'][i]}</td>
        <td class="c">{e(jam)}</td>
      </tr>"""

    return f"""
<div class="page">
  <div class="lampiran-head">
    <div class="lampiran-judul">{judul}</div>
    <div class="lampiran-sub">{sub}</div>
  </div>

  <table class="identitas">
    <tr>
      <td class="lbl">Nama Penyuluh</td><td class="titik">:</td><td><strong>{e(p['nama'])}</strong></td>
      <td class="lbl">Jumlah Kegiatan</td><td class="titik">:</td><td>{jumlah} kegiatan</td>
    </tr>
    <tr>
      <td class="lbl">NIP</td><td class="titik">:</td><td>{e(p['nip'])}</td>
      <td class="lbl">Umat Terbina</td><td class="titik">:</td><td>{total_umat} orang</td>
    </tr>
    <tr>
      <td class="lbl">Wilayah Binaan</td><td class="titik">:</td><td>{e(p['wilayah'])}</td>
      <td class="lbl">Daring / Luring</td><td class="titik">:</td><td>{daring} / {jumlah - daring}</td>
    </tr>
    <tr>
      <td class="lbl">Unit Kerja</td><td class="titik">:</td><td>{e(p['unit'])}</td>
      <td class="lbl">Status</td><td class="titik">:</td><td><span class="badge">DITERIMA</span></td>
    </tr>
    <tr>
      <td class="lbl">Tautan Drive</td><td class="titik">:</td>
      <td colspan="4" class="link">{e(p['drive'])}</td>
    </tr>
    <tr>
      <td class="lbl">Kode Verifikasi</td><td class="titik">:</td><td class="mono">{e(kode)}</td>
      <td class="lbl">Tanggal Diterima</td><td class="titik">:</td><td>{e(p['terima'])}</td>
    </tr>
  </table>

  <div class="sub-judul kecil-judul">RINCIAN KEGIATAN BULAN {e(PERIODE.upper())}</div>
  <table class="tbl rinci">
    <thead>
      <tr>
        <th style="width:5%">No</th>
        <th style="width:13%">Tanggal</th>
        <th style="width:33%">Materi Penyuluhan</th>
        <th style="width:8%">Jenis</th>
        <th style="width:19%">Tempat</th>
        <th style="width:8%">Umat</th>
        <th style="width:14%">Jam</th>
      </tr>
    </thead>
    <tbody>{baris}
    </tbody>
  </table>

  <div class="catatan-penyuluh">
    <span class="lbl-catatan">Catatan Penyuluh:</span> {e(p['catatan'])}
  </div>

  <div class="ttd-lampiran">
    <div class="ttd-lampiran-blok">
      <div>{e(TANGGAL_SAH)}</div>
      <div>{e(PEMBIMAS['jabatan'])}</div>
      <div class="ttd-gambar">{SIGNATURE_BLOCK}</div>
      <div class="ttd-nama">{e(PEMBIMAS['nama'])}</div>
      <div class="ttd-nip">NIP. {e(PEMBIMAS['nip'])}</div>
    </div>
  </div>
  <div class="pernyataan-ttd">
    Dengan ditandatanganinya laporan ini, maka Pembimas menyetujui laporan
    penyuluhan tersebut.
  </div>

  {footer(hal, kode, total)}
</div>
"""


# ----------------------------------------------------------------------------
# Rakit dokumen
# ----------------------------------------------------------------------------
CSS = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: Arial, Helvetica, sans-serif;
  font-size: 9pt;
  color: #111;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.page {
  width: 210mm;
  height: 296mm;
  padding: 13mm 16mm 14mm 16mm;
  position: relative;
  page-break-after: always;
  overflow: hidden;
}
.page:last-child { page-break-after: auto; }

/* ---------- KOP ---------- */
.kop { display: flex; align-items: center; gap: 5mm; }
.kop-logo { width: 21mm; height: 21mm; object-fit: contain; }
.kop-teks { flex: 1; text-align: center; line-height: 1.25; }
.kop-1 { font-size: 12.5pt; font-weight: bold; letter-spacing: 0.3px; }
.kop-2 { font-size: 13.5pt; font-weight: bold; letter-spacing: 0.3px; }
.kop-3 { font-size: 7.8pt; color: #333; }
.garis-ganda {
  border-top: 2.6px solid #111;
  border-bottom: 1px solid #111;
  height: 3px;
  margin: 2mm 0 5mm 0;
}

/* ---------- JUDUL ---------- */
.judul-blok { text-align: center; margin-bottom: 5mm; }
.judul {
  font-size: 13pt; font-weight: bold; text-decoration: underline;
  letter-spacing: 0.4px;
}
.subjudul { font-size: 10.5pt; font-weight: bold; margin-top: 1mm; }
.periode { font-size: 9pt; margin-top: 1.2mm; color: #333; }

.pengantar {
  font-size: 9pt; line-height: 1.55; text-align: justify;
  margin: 0 0 4mm 0;
}

.sub-judul {
  font-size: 9.2pt; font-weight: bold; margin: 4mm 0 2mm 0;
  letter-spacing: 0.2px;
}
.kecil-judul { margin-top: 3.5mm; }

/* ---------- TABEL ---------- */
.tbl { width: 100%; border-collapse: collapse; font-size: 8.4pt; }
.tbl th, .tbl td { border: 0.7px solid #444; padding: 1.6mm 1.5mm; vertical-align: middle; }
.tbl thead th {
  background: #e8edf4; font-weight: bold; text-align: center;
  font-size: 8.2pt; line-height: 1.2;
}
.tbl tbody td { line-height: 1.3; }
.tbl tfoot td { background: #f4f6f9; font-size: 8.4pt; padding: 1.4mm; }
.c { text-align: center; }
.kecil { font-size: 7.4pt; color: #444; }

.badge {
  display: inline-block; padding: 0.7mm 2.2mm; border-radius: 1.5mm;
  background: #dff0e2; color: #16603a; border: 0.7px solid #8dc6a2;
  font-size: 7.2pt; font-weight: bold; letter-spacing: 0.4px;
}

/* ---------- STATISTIK ---------- */
.stat td {
  border: 0.7px solid #b9c4d2; text-align: center; padding: 3mm 1mm;
  background: #fbfcfe; width: 20%;
}
.stat-angka { font-size: 15pt; font-weight: bold; color: #17365f; }
.stat-label { font-size: 7.2pt; color: #444; margin-top: 1mm; }

.kotak-catatan {
  margin-top: 6mm; padding: 3mm 4mm; border-left: 3px solid #17365f;
  background: #f5f7fa; font-size: 8.4pt; line-height: 1.5; text-align: justify;
}

/* ---------- PENGESAHAN ---------- */
.pernyataan { font-size: 8.6pt; line-height: 1.55; margin: 0 0 0 5mm; padding: 0; }
.pernyataan li { margin-bottom: 1.6mm; text-align: justify; }

.ttd-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 10mm; }
.ttd-kiri { text-align: center; }
.ttd-kode { font-size: 7pt; color: #333; margin: 1.5mm 0; letter-spacing: 0.3px; }
.qr { width: 26mm; height: 26mm; display: block; margin: 0 auto; }
.ttd-kanan { text-align: center; font-size: 9pt; line-height: 1.5; margin-right: 6mm; }
.ttd-gambar { margin: 0.5mm 0 0 0; }
.ttd-font {
  font-family: "Segoe Script", "Brush Script MT", cursive;
  font-size: 17pt; color: #102a56; transform: rotate(-4deg);
  display: inline-block; line-height: 1.1; margin: 2mm 0;
}
.tbl.pekan { font-size: 8.4pt; }
.tbl.pekan td { padding: 1.6mm 1.5mm; }
.ttd-nama { font-weight: bold; text-decoration: underline; font-size: 9pt; }
.ttd-nip { font-size: 8.4pt; }

/* ---------- LAMPIRAN ---------- */
.lampiran-head {
  border-bottom: 1.6px solid #111; padding-bottom: 2mm; margin-bottom: 4mm;
}
.lampiran-judul { font-size: 10pt; font-weight: bold; letter-spacing: 0.3px; }
.lampiran-sub { font-size: 7.8pt; color: #333; margin-top: 1mm; }

.identitas { width: 100%; border-collapse: collapse; font-size: 8.3pt; margin-bottom: 2mm; }
.identitas td { padding: 0.9mm 1mm; vertical-align: top; }
.identitas .lbl { width: 20%; color: #333; }
.identitas .titik { width: 1.5%; }
.identitas .link { color: #17365f; font-family: "Courier New", monospace; font-size: 7.8pt; }

.tbl.rinci { font-size: 7.9pt; }
.tbl.rinci td { padding: 1.25mm 1.4mm; line-height: 1.25; }
.tbl.rinci thead th { padding: 1.3mm 1mm; }

.catatan-penyuluh {
  margin-top: 3.5mm; padding: 2.5mm 3mm; background: #f5f7fa;
  border-left: 2.5px solid #17365f; font-size: 7.9pt; line-height: 1.5;
  text-align: justify;
}
.lbl-catatan { font-weight: bold; }

.mono { font-family: "Courier New", monospace; font-size: 7.9pt; }

/* ---------- TTD PER LAMPIRAN ---------- */
.ttd-lampiran { display: flex; justify-content: flex-end; margin-top: 3.5mm; }
.ttd-lampiran-blok {
  text-align: center; font-size: 8.2pt; line-height: 1.45; margin-right: 5mm;
}
.ttd-lampiran-blok .ttd-font { font-size: 14pt; margin: 1mm 0; }
.ttd-lampiran-blok .ttd-nama { font-size: 8.6pt; }
.ttd-lampiran-blok .ttd-nip { font-size: 7.8pt; }
.pernyataan-ttd {
  margin-top: 2mm; font-size: 7.4pt; font-style: italic; text-align: center;
  color: #222; line-height: 1.4;
}

/* ---------- FOOTER ---------- */
.footer {
  position: absolute; left: 16mm; right: 16mm; bottom: 7mm;
  border-top: 0.7px solid #999; padding-top: 1.4mm;
  font-size: 7pt; color: #444;
  display: flex; justify-content: space-between;
}
"""


def build():
    halaman = [hal_1(), hal_2()]
    for i, p in enumerate(PENYULUH, 1):
        halaman.append(hal_penyuluh(p, i, 2 + i))

    doc = f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Contoh Laporan Bulanan Penyuluh - {e(PERIODE)}</title>
<style>{CSS}</style>
</head>
<body>
{''.join(halaman)}
</body>
</html>
"""
    with open("build.html", "w", encoding="utf-8") as f:
        f.write(doc)
    print("build.html ditulis:", len(doc), "karakter,", len(halaman), "halaman")


def build_salinan(idx):
    """Satu lembar lampiran, untuk diunduh penyuluh dari akunnya sendiri."""
    p = PENYULUH[idx - 1]
    doc = f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Laporan Bulanan {e(p['nama'])} - {e(PERIODE)}</title>
<style>{CSS}</style>
</head>
<body>
{hal_penyuluh(p, idx, 1, total=1, salinan=True)}
</body>
</html>
"""
    nama = f"build-penyuluh-{idx}.html"
    with open(nama, "w", encoding="utf-8") as f:
        f.write(doc)
    print(nama, "ditulis:", len(doc), "karakter, 1 halaman")


if __name__ == "__main__":
    build()
    build_salinan(2)
