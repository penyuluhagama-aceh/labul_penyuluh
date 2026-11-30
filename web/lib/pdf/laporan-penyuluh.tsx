import fs from "node:fs";
import path from "node:path";

import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

import { tautanTanpaProtokol } from "@/lib/drive";
import { labelPeriode, labelSatker, NAMA_BULAN } from "@/lib/format";
import type { Realisasi, Satker } from "@/lib/types";

export interface DataLaporanPenyuluh {
  penyuluh: {
    nama: string;
    nip: string | null;
    wilayah_binaan: string | null;
    unit_kerja: string | null;
    satker: Satker;
  };
  periode: { bulan: number; tahun: number };
  laporan: {
    nomor_laporan: string | null;
    kode_verifikasi: string | null;
    link_perencanaan: string | null;
    link_hasil: string | null;
    catatan: string | null;
    tanggal_keputusan: string | null;
  };
  realisasi: Realisasi[];
  pembimas: {
    nama: string;
    jabatan: string | null;
    nip: string | null;
    tempat: string | null;
    gambar: string | null;
    satker?: Satker | null;
  };
}

export const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingHorizontal: 45,
    paddingBottom: 52,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: "#111111",
  },
  kop: { flexDirection: "row", alignItems: "center" },
  kopLogo: { width: 58, height: 58, objectFit: "contain" },
  kopTeks: { flex: 1, textAlign: "center", lineHeight: 1.25 },
  kop1: { fontSize: 11.5, fontWeight: "bold", letterSpacing: 0.3 },
  kop2: { fontSize: 12.5, fontWeight: "bold", letterSpacing: 0.3 },
  kop3: { fontSize: 7.5, color: "#333333" },
  garis: {
    borderTopWidth: 2.4,
    borderBottomWidth: 1,
    borderColor: "#111111",
    height: 4,
    marginTop: 6,
    marginBottom: 11,
  },
  judulBlok: { textAlign: "center", marginBottom: 9 },
  judul: {
    fontSize: 12,
    fontWeight: "bold",
    textDecoration: "underline",
    letterSpacing: 0.4,
  },
  subjudul: { fontSize: 9.5, fontWeight: "bold", marginTop: 3 },
  periode: { fontSize: 8.5, marginTop: 3, color: "#333333" },
  identitas: {
    borderWidth: 0.6,
    borderColor: "#b9c4d2",
    paddingVertical: 3,
    paddingHorizontal: 6,
    marginBottom: 9,
  },
  barisIdentitas: { flexDirection: "row", lineHeight: 1.3 },
  lbl: { width: 82, color: "#333333" },
  titik: { width: 8 },
  nilai: { flex: 1 },
  nilaiKanan: { width: 150 },
  mono: { fontFamily: "Courier", fontSize: 7.4 },
  link: { fontFamily: "Courier", fontSize: 7.2, color: "#17365f" },
  badge: { fontSize: 7.2, fontWeight: "bold", color: "#16603a" },
  subJudul: {
    fontSize: 8.8,
    fontWeight: "bold",
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  tabel: { borderWidth: 0.5, borderColor: "#444444" },
  tr: { flexDirection: "row" },
  th: {
    backgroundColor: "#e8edf4",
    fontWeight: "bold",
    fontSize: 7.1,
    textAlign: "center",
    paddingVertical: 3,
    paddingHorizontal: 3,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#444444",
  },
  td: {
    fontSize: 7.05,
    paddingVertical: 1.9,
    paddingHorizontal: 3,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#444444",
    lineHeight: 1.2,
  },
  tdAkhir: { borderRightWidth: 0 },
  tdTengah: { textAlign: "center" },
  catatan: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 7,
    borderLeftWidth: 2.5,
    borderLeftColor: "#17365f",
    backgroundColor: "#f5f7fa",
    fontSize: 7.4,
    lineHeight: 1.45,
    textAlign: "justify",
  },
  ttdArea: { marginTop: 8, alignItems: "flex-end" },
  ttdBlok: {
    width: 200,
    marginRight: 20,
    textAlign: "center",
    fontSize: 8,
    lineHeight: 1.4,
  },
  ttdGambar: {
    height: 51,
    marginVertical: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  ttdNama: { fontSize: 8.5, fontWeight: "bold", textDecoration: "underline" },
  ttdNip: { fontSize: 7.8 },
  pernyataanTtd: {
    marginTop: 5,
    fontSize: 7.1,
    fontStyle: "italic",
    textAlign: "center",
    color: "#222222",
    lineHeight: 1.4,
  },
  footer: {
    position: "absolute",
    left: 45,
    right: 45,
    bottom: 18,
    borderTopWidth: 0.6,
    borderTopColor: "#999999",
    paddingTop: 4,
    fontSize: 6.8,
    color: "#444444",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

let logoCache: string | null = null;

export function dataUrlLogo() {
  if (!logoCache) {
    const berkas = path.join(process.cwd(), "public", "logo-kemenag.png");
    logoCache = `data:image/png;base64,${fs.readFileSync(berkas).toString("base64")}`;
  }
  return logoCache;
}

export function KopDokumen({ subjudul }: { subjudul: string }) {
  return (
    <>
      <View style={styles.kop}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image style={styles.kopLogo} src={dataUrlLogo()} />
        <View style={styles.kopTeks}>
          <Text style={styles.kop1}>KEMENTERIAN AGAMA REPUBLIK INDONESIA</Text>
          <Text style={styles.kop2}>{subjudul}</Text>
          <Text style={styles.kop3}>
            Penyuluh Agama Kristen dan Katolik Non PNS
          </Text>
        </View>
      </View>
      <View style={styles.garis} />
    </>
  );
}

/** Ukuran asli PNG dari header IHDR, agar rasio tanda tangan tidak gepeng. */
function ukuranPng(dataUrl: string) {
  try {
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    const buf = Buffer.from(base64, "base64");
    const signature = buf.subarray(0, 8).toString("hex");
    if (signature !== "89504e470d0a1a0a") return null;
    return { lebar: buf.readUInt32BE(16), tinggi: buf.readUInt32BE(20) };
  } catch {
    return null;
  }
}

/** Kotak tanda tangan 34mm x 18mm, rasio dipertahankan dan diletakkan di tengah. */
export function ukuranTtd(dataUrl: string) {
  const maksLebar = 96;
  const maksTinggi = 51;
  const asli = ukuranPng(dataUrl);
  if (!asli || asli.lebar <= 0 || asli.tinggi <= 0) {
    return { lebar: maksLebar, tinggi: maksTinggi };
  }
  const skala = Math.min(maksLebar / asli.lebar, maksTinggi / asli.tinggi);
  return { lebar: asli.lebar * skala, tinggi: asli.tinggi * skala };
}

export function tanggalPanjang(value: string | null) {
  if (!value) return "-";
  const tanggal = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(tanggal.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(tanggal);
}

export function tanggalSingkat(value: string | null) {
  if (!value) return "-";
  const tanggal = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(tanggal.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  }).format(tanggal);
}

function jam(value: string | null) {
  return value ? value.slice(0, 5) : "";
}

function namaBerkas(data: DataLaporanPenyuluh) {
  const nama = data.penyuluh.nama.replace(/[\\/:*?"<>|]+/g, "").trim();
  return `Laporan-${NAMA_BULAN[data.periode.bulan - 1]}-${data.periode.tahun}-${nama.replace(/\s+/g, "-")}.pdf`;
}

const kolom = [5, 13, 32, 8, 20, 7, 15];

export function BlokTandaTangan({
  pembimas,
  tanggal,
  pernyataan,
}: {
  pembimas: DataLaporanPenyuluh["pembimas"];
  tanggal: string;
  pernyataan: string;
}) {
  const ttd = pembimas.gambar;
  const ukuran = ttd ? ukuranTtd(ttd) : null;
  const jabatan =
    pembimas.jabatan ||
    `Pembimas Agama ${pembimas.satker ? labelSatker(pembimas.satker) : ""}`.trim();

  return (
    <>
      {/*
        Blok tanda tangan Pembimas: rata kanan, di bawah tabel.
        Gambar PNG ditempatkan di kotak tetap 34mm x 18mm (96 x 51 pt),
        di tengah, rasio asli dipertahankan (tidak gepeng).
      */}
      <View style={styles.ttdArea}>
        <View style={styles.ttdBlok}>
          <Text>
            {pembimas.tempat ? `${pembimas.tempat}, ${tanggal}` : tanggal}
          </Text>
          <Text>{jabatan}</Text>
          <View style={styles.ttdGambar}>
            {ttd && ukuran ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image
                src={ttd}
                style={{ width: ukuran.lebar, height: ukuran.tinggi }}
              />
            ) : (
              <Text style={{ fontSize: 7, color: "#777777" }}>
                (tanda tangan belum diunggah)
              </Text>
            )}
          </View>
          <Text style={styles.ttdNama}>{pembimas.nama}</Text>
          <Text style={styles.ttdNip}>NIP. {pembimas.nip ?? "-"}</Text>
        </View>
      </View>
      <Text style={styles.pernyataanTtd}>{pernyataan}</Text>
    </>
  );
}

function tabelRinci(data: DataLaporanPenyuluh) {
  return (
    <View style={styles.tabel}>
      <View style={styles.tr} fixed>
        {["No", "Tanggal", "Materi Penyuluhan", "Jenis", "Tempat", "Umat", "Jam"].map(
          (judul, index) => (
            <Text
              key={judul}
              style={[
                styles.th,
                { width: `${kolom[index]}%` },
                index === kolom.length - 1 ? styles.tdAkhir : {},
              ]}
            >
              {judul}
            </Text>
          ),
        )}
      </View>
      {data.realisasi.length === 0 ? (
        <View style={styles.tr}>
          <Text style={[styles.td, styles.tdAkhir, { width: "100%", textAlign: "center" }]}>
            Belum ada realisasi kegiatan pada periode ini.
          </Text>
        </View>
      ) : (
        data.realisasi.map((item, index) => (
          <View key={item.id} style={styles.tr} wrap={false}>
            <Text style={[styles.td, styles.tdTengah, { width: `${kolom[0]}%` }]}>
              {index + 1}
            </Text>
            <Text style={[styles.td, styles.tdTengah, { width: `${kolom[1]}%` }]}>
              {tanggalSingkat(item.tanggal)}
            </Text>
            <Text style={[styles.td, { width: `${kolom[2]}%` }]}>
              {item.materi || "-"}
            </Text>
            <Text style={[styles.td, styles.tdTengah, { width: `${kolom[3]}%` }]}>
              {item.jenis === "daring" ? "Daring" : "Luring"}
            </Text>
            <Text style={[styles.td, { width: `${kolom[4]}%` }]}>
              {item.tempat || "-"}
            </Text>
            <Text style={[styles.td, styles.tdTengah, { width: `${kolom[5]}%` }]}>
              {item.jumlah_umat}
            </Text>
            <Text
              style={[
                styles.td,
                styles.tdTengah,
                styles.tdAkhir,
                { width: `${kolom[6]}%` },
              ]}
            >
              {jam(item.jam_mulai) && jam(item.jam_selesai)
                ? `${jam(item.jam_mulai)}-${jam(item.jam_selesai)}`
                : "-"}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

export function HalamanLaporan({ data }: { data: DataLaporanPenyuluh }) {
  const totalUmat = data.realisasi.reduce(
    (jumlah, item) => jumlah + (item.jumlah_umat ?? 0),
    0,
  );
  const daring = data.realisasi.filter((item) => item.jenis === "daring").length;
  const luring = data.realisasi.length - daring;
  const kodeVerifikasi =
    data.laporan.kode_verifikasi ?? data.laporan.nomor_laporan ?? "-";
  const tanggalTtd = tanggalPanjang(data.laporan.tanggal_keputusan);

  const tautanPerencanaan = tautanTanpaProtokol(data.laporan.link_perencanaan);
  const tautanHasil = tautanTanpaProtokol(data.laporan.link_hasil);

  const barisIdentitas = [
    [
      ["Nama Penyuluh", data.penyuluh.nama],
      ["Jumlah Kegiatan", `${data.realisasi.length} kegiatan`],
    ],
    [
      ["NIP", data.penyuluh.nip ?? "-"],
      ["Umat Terbina", `${totalUmat} orang`],
    ],
    [
      ["Wilayah Binaan", data.penyuluh.wilayah_binaan ?? "-"],
      ["Daring / Luring", `${daring} / ${luring}`],
    ],
    [
      ["Unit Kerja", data.penyuluh.unit_kerja ?? "-"],
      ["Status", "DITERIMA"],
    ],
  ];

  return (
      <Page size="A4" style={styles.page}>
        <KopDokumen subjudul="LAPORAN BULANAN PENYULUH AGAMA" />

        <View style={styles.judulBlok}>
          <Text style={styles.judul}>LAPORAN BULANAN PENYULUH</Text>
          <Text style={styles.subjudul}>
            Salinan untuk {data.penyuluh.nama}
          </Text>
          <Text style={styles.periode}>
            Periode {labelPeriode(data.periode.bulan, data.periode.tahun)}
          </Text>
        </View>

        <View style={styles.identitas}>
          {barisIdentitas.map((baris) => (
            <View key={baris[0][0]} style={styles.barisIdentitas}>
              <Text style={styles.lbl}>{baris[0][0]}</Text>
              <Text style={styles.titik}>:</Text>
              <Text style={styles.nilai}>{baris[0][1]}</Text>
              <Text style={styles.lbl}>{baris[1][0]}</Text>
              <Text style={styles.titik}>:</Text>
              {baris[1][0] === "Status" ? (
                <Text style={[styles.badge, styles.nilaiKanan]}>DITERIMA</Text>
              ) : (
                <Text style={styles.nilaiKanan}>{baris[1][1]}</Text>
              )}
            </View>
          ))}
          <View style={styles.barisIdentitas}>
            <Text style={styles.lbl}>Dok. Perencanaan</Text>
            <Text style={styles.titik}>:</Text>
            <Text style={[styles.link, { flex: 1 }]}>{tautanPerencanaan}</Text>
          </View>
          <View style={styles.barisIdentitas}>
            <Text style={styles.lbl}>Dok. Hasil</Text>
            <Text style={styles.titik}>:</Text>
            <Text style={[styles.link, { flex: 1 }]}>{tautanHasil}</Text>
          </View>
          <View style={styles.barisIdentitas}>
            <Text style={styles.lbl}>Kode Verifikasi</Text>
            <Text style={styles.titik}>:</Text>
            <Text style={[styles.nilai, styles.mono]}>{kodeVerifikasi}</Text>
            <Text style={styles.lbl}>Tanggal Diterima</Text>
            <Text style={styles.titik}>:</Text>
            <Text style={styles.nilaiKanan}>{tanggalTtd}</Text>
          </View>
        </View>

        <Text style={styles.subJudul}>
          RINCIAN KEGIATAN BULAN {NAMA_BULAN[data.periode.bulan - 1]?.toUpperCase()}{" "}
          {data.periode.tahun}
        </Text>
        {tabelRinci(data)}

        <View style={styles.catatan}>
          <Text>
            <Text style={{ fontWeight: "bold" }}>Catatan Penyuluh: </Text>
            {data.laporan.catatan || "Tidak ada catatan."}
          </Text>
        </View>

        <BlokTandaTangan
          pembimas={{ ...data.pembimas, satker: data.penyuluh.satker }}
          tanggal={tanggalTtd}
          pernyataan="Dengan ditandatanganinya laporan ini, maka Pembimas menyetujui laporan penyuluhan tersebut."
        />

        <View style={styles.footer} fixed>
          <Text>Sistem Laporan Bulanan Penyuluh — Kementerian Agama RI</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Kode Verifikasi: ${kodeVerifikasi}  ·  Halaman ${pageNumber} dari ${totalPages}`
            }
          />
        </View>
      </Page>
  );
}

function LaporanPenyuluh({ data }: { data: DataLaporanPenyuluh }) {
  return (
    <Document
      title={`Laporan ${labelPeriode(data.periode.bulan, data.periode.tahun)} - ${data.penyuluh.nama}`}
      author="Kementerian Agama Republik Indonesia"
      subject="Laporan Bulanan Penyuluh"
    >
      <HalamanLaporan data={data} />
    </Document>
  );
}

export async function renderLaporanPenyuluh(data: DataLaporanPenyuluh) {
  return {
    buffer: await renderToBuffer(<LaporanPenyuluh data={data} />),
    namaBerkas: namaBerkas(data),
  };
}
