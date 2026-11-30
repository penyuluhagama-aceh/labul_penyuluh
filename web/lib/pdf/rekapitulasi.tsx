import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";

import {
  BlokTandaTangan,
  KopDokumen,
  styles as dasar,
  tanggalPanjang,
  tanggalSingkat,
} from "@/lib/pdf/laporan-penyuluh";
import { labelPeriode, labelSatker, NAMA_BULAN } from "@/lib/format";
import { tautanTanpaProtokol } from "@/lib/drive";
import type { Satker, StatusLaporan } from "@/lib/types";

export interface BarisRekap {
  id: string;
  nama: string;
  nip: string | null;
  unit_kerja: string | null;
  wilayah_binaan: string | null;
  nomor_laporan: string | null;
  kode_verifikasi: string | null;
  status: StatusLaporan | "belum";
  link_perencanaan: string | null;
  link_hasil: string | null;
  catatan: string | null;
  jumlah_revisi: number;
  dikirim_pada: string | null;
  tanggal_keputusan: string | null;
  kegiatan: number;
  umat: number;
  daring: number;
  luring: number;
  catatan_perbaikan: string[];
}

export interface DataRekapitulasi {
  periode: { bulan: number; tahun: number; satker: Satker };
  baris: BarisRekap[];
  kodeVerifikasi: string;
  tanggalDokumen: string | null;
  pembimas: {
    nama: string;
    jabatan: string | null;
    nip: string | null;
    tempat: string | null;
    gambar: string | null;
    satker: Satker | null;
  };
}

const gaya = StyleSheet.create({
  ringkas: {
    flexDirection: "row",
    borderWidth: 0.6,
    borderColor: "#b9c4d2",
    marginBottom: 9,
  },
  kotak: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#b9c4d2",
  },
  kotakAkhir: { borderRightWidth: 0 },
  angka: { fontSize: 15, fontWeight: "bold", color: "#17365f" },
  label: { fontSize: 6.4, color: "#444444", marginTop: 1, textAlign: "center" },
  tabel: { borderWidth: 0.5, borderColor: "#444444", marginBottom: 8 },
  tr: { flexDirection: "row" },
  th: {
    backgroundColor: "#e8edf4",
    fontWeight: "bold",
    fontSize: 6.4,
    textAlign: "center",
    paddingVertical: 3,
    paddingHorizontal: 2,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#444444",
  },
  td: {
    fontSize: 6.4,
    paddingVertical: 1.8,
    paddingHorizontal: 2,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#444444",
    lineHeight: 1.2,
  },
  tdAkhir: { borderRightWidth: 0 },
  tengah: { textAlign: "center" },
  nama: { fontWeight: "bold", fontSize: 6.6 },
  kecil: { fontSize: 5.8, color: "#444444" },
  status: { fontSize: 6.2, fontWeight: "bold", textAlign: "center" },
  link: { fontFamily: "Courier", fontSize: 5.5, color: "#17365f" },
  catatan: {
    fontSize: 6.2,
    lineHeight: 1.3,
    color: "#222222",
  },
  subjudul: {
    fontSize: 8.4,
    fontWeight: "bold",
    letterSpacing: 0.2,
    marginTop: 2,
    marginBottom: 4,
  },
  pengantar: {
    fontSize: 7.8,
    lineHeight: 1.45,
    textAlign: "justify",
    marginBottom: 8,
  },
  pernyataan: {
    fontSize: 7.6,
    lineHeight: 1.45,
    marginBottom: 3,
    textAlign: "justify",
  },
  riwayatTabel: { borderWidth: 0.5, borderColor: "#444444", marginBottom: 10 },
  ttdArea: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  kodeBlok: { width: 155, textAlign: "center" },
  kode: { fontFamily: "Courier", fontSize: 7.5, marginBottom: 3 },
  kodeKecil: { fontSize: 6.6, color: "#444444", marginTop: 3 },
  kopPengesahan: { marginBottom: 3 },
});

const WARNA_STATUS: Record<string, string> = {
  diterima: "#16603a",
  dikirim: "#17365f",
  perlu_perbaikan: "#8a4b00",
  draf: "#555555",
  belum: "#777777",
};

const LABEL_STATUS: Record<string, string> = {
  diterima: "DITERIMA",
  dikirim: "DIKIRIM",
  perlu_perbaikan: "PERLU PERBAIKAN",
  draf: "DRAF",
  belum: "BELUM KIRIM",
};

function tautanCetak(url: string | null) {
  if (!url) return "-";
  return tautanTanpaProtokol(url)
    .replace(/\//g, "/\u200b")
    .replace(/_/g, "_\u200b");
}

function kodeRekap(periode: DataRekapitulasi["periode"]) {
  const satker = periode.satker === "katolik" ? "KAT" : "KRIS";
  return `REKAP-${satker}/${periode.tahun}/${String(periode.bulan).padStart(2, "0")}`;
}

function barisKosong(teks: string) {
  return (
    <View style={gaya.tr}>
      <Text
        style={[
          gaya.td,
          gaya.tdAkhir,
          { width: "100%", textAlign: "center", color: "#666666" },
        ]}
      >
        {teks}
      </Text>
    </View>
  );
}

function Statistik({ data }: { data: DataRekapitulasi }) {
  const total = data.baris.length;
  const diterima = data.baris.filter((b) => b.status === "diterima").length;
  const perlu = data.baris.filter((b) => b.status === "perlu_perbaikan").length;
  const kegiatan = data.baris.reduce((n, b) => n + b.kegiatan, 0);
  const umat = data.baris.reduce((n, b) => n + b.umat, 0);
  const persen = total > 0 ? Math.round((diterima / total) * 100) : 0;

  const kotak = [
    ["Penyuluh", String(total)],
    ["Diterima", String(diterima)],
    ["Perlu Perbaikan", String(perlu)],
    ["Kegiatan", String(kegiatan)],
    ["Umat Terbina", String(umat)],
    ["Penerimaan", `${persen}%`],
  ] as const;

  return (
    <View style={gaya.ringkas}>
      {kotak.map(([label, nilai], index) => (
        <View
          key={label}
          style={[gaya.kotak, index === kotak.length - 1 ? gaya.kotakAkhir : {}]}
        >
          <Text style={gaya.angka}>{nilai}</Text>
          <Text style={gaya.label}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function HalamanRekap({ data }: { data: DataRekapitulasi }) {
  const kode = data.kodeVerifikasi || kodeRekap(data.periode);
  const adaCatatan = data.baris.some((b) => b.catatan_perbaikan.length > 0);
  const kolom = [4, 20, 19, 8, 7, 8, 8, 13, 13];

  return (
    <Page size="A4" style={dasar.page}>
      <KopDokumen subjudul="KANTOR WILAYAH KEMENTERIAN AGAMA PROVINSI ACEH" />

      <View style={dasar.judulBlok}>
        <Text style={dasar.judul}>REKAPITULASI LAPORAN BULANAN PENYULUH</Text>
        <Text style={dasar.subjudul}>
          Penyuluh Agama {labelSatker(data.periode.satker)} Non PNS
        </Text>
        <Text style={dasar.periode}>
          Periode {labelPeriode(data.periode.bulan, data.periode.tahun)} · Kode{" "}
          {kode}
        </Text>
      </View>

      <Text style={gaya.pengantar}>
        Dokumen ini merupakan rekapitulasi laporan bulanan penyuluh yang
        dihasilkan dari data aplikasi. Setiap penyuluh menyampaikan dua dokumen:
        dokumen perencanaan dan dokumen hasil penyuluhan, yang tautan aslinya
        tercantum pada bagian C. Status verifikasi dan catatan perbaikan
        mengikuti data terakhir pada sistem.
      </Text>

      <Text style={gaya.subjudul}>A. RINGKASAN PERIODE</Text>
      <Statistik data={data} />

      <Text style={gaya.subjudul}>B. REKAPITULASI LAPORAN PENYULUH</Text>
      <View style={gaya.tabel}>
        <View style={gaya.tr} fixed>
          {[
            "No",
            "Nama Penyuluh / NIP",
            "Unit Kerja",
            "Kegiatan",
            "Umat",
            "Daring",
            "Luring",
            "Tanggal Kirim",
            "Status",
          ].map((judul, index) => (
            <Text
              key={judul}
              style={[
                gaya.th,
                { width: `${kolom[index]}%` },
                index === kolom.length - 1 ? gaya.tdAkhir : {},
              ]}
            >
              {judul}
            </Text>
          ))}
        </View>

        {data.baris.length === 0
          ? barisKosong("Belum ada laporan penyuluh pada periode ini.")
          : data.baris.map((baris, index) => (
              <View key={baris.id} style={gaya.tr} wrap={false}>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[0]}%` }]}>
                  {index + 1}
                </Text>
                <View style={[gaya.td, { width: `${kolom[1]}%` }]}>
                  <Text style={gaya.nama}>{baris.nama}</Text>
                  <Text style={gaya.kecil}>NIP. {baris.nip ?? "-"}</Text>
                </View>
                <View style={[gaya.td, { width: `${kolom[2]}%` }]}>
                  <Text>{baris.unit_kerja ?? "-"}</Text>
                  {baris.wilayah_binaan ? (
                    <Text style={gaya.kecil}>{baris.wilayah_binaan}</Text>
                  ) : null}
                </View>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[3]}%` }]}>
                  {baris.kegiatan}
                </Text>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[4]}%` }]}>
                  {baris.umat}
                </Text>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[5]}%` }]}>
                  {baris.daring}
                </Text>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[6]}%` }]}>
                  {baris.luring}
                </Text>
                <Text style={[gaya.td, gaya.tengah, { width: `${kolom[7]}%` }]}>
                  {baris.dikirim_pada ? tanggalSingkat(baris.dikirim_pada) : "-"}
                </Text>
                <Text
                  style={[
                    gaya.td,
                    gaya.status,
                    gaya.tdAkhir,
                    {
                      width: `${kolom[8]}%`,
                      color: WARNA_STATUS[baris.status] ?? "#555555",
                    },
                  ]}
                >
                  {LABEL_STATUS[baris.status] ?? baris.status}
                </Text>
              </View>
            ))}
      </View>

      <Text style={gaya.subjudul}>
        C. KELENGKAPAN DOKUMEN DAN TAUTAN ASLI
      </Text>
      <View style={gaya.tabel}>
        <View style={gaya.tr} fixed>
          {["No", "Nama Penyuluh", "Dokumen Perencanaan", "Dokumen Hasil"].map(
            (judul, index) => (
              <Text
                key={judul}
                style={[
                  gaya.th,
                  { width: `${[4, 24, 36, 36][index]}%` },
                  index === 3 ? gaya.tdAkhir : {},
                ]}
              >
                {judul}
              </Text>
            ),
          )}
        </View>

        {data.baris.length === 0
          ? barisKosong("Belum ada dokumen yang dapat direkap.")
          : data.baris.map((baris, index) => (
              <View key={baris.id} style={gaya.tr} wrap={false}>
                <Text style={[gaya.td, gaya.tengah, { width: "4%" }]}>
                  {index + 1}
                </Text>
                <View style={[gaya.td, { width: "24%" }]}>
                  <Text style={gaya.nama}>{baris.nama}</Text>
                  <Text style={gaya.kecil}>
                    {baris.nomor_laporan ?? "Nomor belum terbit"}
                  </Text>
                </View>
                <Text style={[gaya.td, gaya.link, { width: "36%" }]}>
                  {tautanCetak(baris.link_perencanaan)}
                </Text>
                <Text
                  style={[gaya.td, gaya.link, gaya.tdAkhir, { width: "36%" }]}
                >
                  {tautanCetak(baris.link_hasil)}
                </Text>
              </View>
            ))}
      </View>

      {adaCatatan && (
        <>
          <Text style={gaya.subjudul}>D. CATATAN PERBAIKAN</Text>
          <View style={gaya.tabel}>
            <View style={gaya.tr} fixed>
              {["No", "Nama Penyuluh", "Catatan Pembimas"].map(
                (judul, index) => (
                  <Text
                    key={judul}
                    style={[
                      gaya.th,
                      { width: `${[4, 24, 72][index]}%` },
                      index === 2 ? gaya.tdAkhir : {},
                    ]}
                  >
                    {judul}
                  </Text>
                ),
              )}
            </View>
            {data.baris
              .filter((baris) => baris.catatan_perbaikan.length > 0)
              .map((baris, index) => (
                <View key={baris.id} style={gaya.tr} wrap={false}>
                  <Text style={[gaya.td, gaya.tengah, { width: "4%" }]}>
                    {index + 1}
                  </Text>
                  <View style={[gaya.td, { width: "24%" }]}>
                    <Text style={gaya.nama}>{baris.nama}</Text>
                    <Text style={gaya.kecil}>
                      {LABEL_STATUS[baris.status] ?? baris.status}
                    </Text>
                  </View>
                  <View style={[gaya.td, gaya.tdAkhir, { width: "72%" }]}>
                    {baris.catatan_perbaikan.map((isi, nomor) => (
                      <Text key={`${baris.id}-${nomor}`} style={gaya.catatan}>
                        {baris.catatan_perbaikan.length > 1
                          ? `${nomor + 1}. ${isi}`
                          : isi}
                      </Text>
                    ))}
                  </View>
                </View>
              ))}
          </View>
        </>
      )}

      <View style={dasar.footer} fixed>
        <Text>Rekapitulasi Laporan Bulanan Penyuluh — Kementerian Agama RI</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Kode: ${kode}  ·  Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>
  );
}

function HalamanPengesahan({ data }: { data: DataRekapitulasi }) {
  const kode = data.kodeVerifikasi || kodeRekap(data.periode);
  const tanggal = tanggalPanjang(data.tanggalDokumen);

  return (
    <Page size="A4" style={dasar.page}>
      <KopDokumen subjudul="KANTOR WILAYAH KEMENTERIAN AGAMA PROVINSI ACEH" />

      <View style={dasar.judulBlok}>
        <Text style={dasar.judul}>LEMBAR PENGESAHAN</Text>
        <Text style={dasar.subjudul}>
          Rekapitulasi Laporan Bulanan Penyuluh Agama{" "}
          {labelSatker(data.periode.satker)}
        </Text>
        <Text style={dasar.periode}>
          Periode {labelPeriode(data.periode.bulan, data.periode.tahun)} · Kode{" "}
          {kode}
        </Text>
      </View>

      <Text style={gaya.pengantar}>
        Rekapitulasi laporan bulanan penyuluh pada periode{" "}
        {labelPeriode(data.periode.bulan, data.periode.tahun)} beserta seluruh
        data dokumen perencanaan dan dokumen hasil penyuluhan telah diperiksa
        kelengkapannya melalui aplikasi. Dokumen ini disahkan untuk dipergunakan
        sebagaimana mestinya, dengan status verifikasi sebagaimana tercantum
        pada halaman rekapitulasi.
      </Text>

      <Text style={gaya.subjudul}>A. RIWAYAT PENGIRIMAN DAN VERIFIKASI</Text>
      <View style={gaya.riwayatTabel}>
        <View style={gaya.tr}>
          {[
            "No",
            "Nama Penyuluh",
            "Tanggal Kirim",
            "Tanggal Keputusan",
            "Perbaikan",
            "Status",
          ].map((judul, index) => (
            <Text
              key={judul}
              style={[
                gaya.th,
                { width: `${[4, 30, 14, 16, 11, 25][index]}%` },
                index === 5 ? gaya.tdAkhir : {},
              ]}
            >
              {judul}
            </Text>
          ))}
        </View>
        {data.baris.length === 0 ? (
          barisKosong("Belum ada laporan pada periode ini.")
        ) : (
          data.baris.map((baris, index) => (
            <View key={baris.id} style={gaya.tr} wrap={false}>
              <Text style={[gaya.td, gaya.tengah, { width: "4%" }]}>
                {index + 1}
              </Text>
              <Text style={[gaya.td, gaya.nama, { width: "30%" }]}>
                {baris.nama}
              </Text>
              <Text style={[gaya.td, gaya.tengah, { width: "14%" }]}>
                {baris.dikirim_pada ? tanggalSingkat(baris.dikirim_pada) : "-"}
              </Text>
              <Text style={[gaya.td, gaya.tengah, { width: "16%" }]}>
                {baris.tanggal_keputusan
                  ? tanggalSingkat(baris.tanggal_keputusan)
                  : "-"}
              </Text>
              <Text style={[gaya.td, gaya.tengah, { width: "11%" }]}>
                {baris.jumlah_revisi > 0 ? `${baris.jumlah_revisi} kali` : "–"}
              </Text>
              <Text
                style={[
                  gaya.td,
                  gaya.status,
                  gaya.tdAkhir,
                  {
                    width: "25%",
                    color: WARNA_STATUS[baris.status] ?? "#555555",
                  },
                ]}
              >
                {LABEL_STATUS[baris.status] ?? baris.status}
              </Text>
            </View>
          ))
        )}
      </View>

      <Text style={gaya.subjudul}>B. PERNYATAAN</Text>
      <Text style={gaya.pernyataan}>
        1. Dokumen ini dihasilkan oleh Sistem Informasi Manajemen Pelaporan
        Penyuluh (SIMPEL) berdasarkan data yang diisi masing-masing penyuluh.
      </Text>
      <Text style={gaya.pernyataan}>
        2. Dokumen asli setiap penyuluh tetap menjadi arsip penyuluh yang
        bersangkutan pada Google Drive dan dapat diakses melalui tautan pada
        halaman rekapitulasi.
      </Text>
      <Text style={gaya.pernyataan}>
        3. Keabsahan dokumen ini dapat diperiksa melalui kode verifikasi{" "}
        {kode} yang tercantum pada setiap halaman.
      </Text>

      <View style={gaya.ttdArea}>
        <View style={gaya.kodeBlok}>
          <Text style={gaya.kode}>Kode Verifikasi</Text>
          <Text style={gaya.kode}>{kode}</Text>
          <Text style={gaya.kodeKecil}>
            Satker {labelSatker(data.periode.satker)}
          </Text>
        </View>
        <View style={{ width: 240 }}>
          <Text style={[gaya.kodeKecil, { textAlign: "center" }]}>
            Total {data.baris.length} penyuluh ·{" "}
            {NAMA_BULAN[data.periode.bulan - 1]} {data.periode.tahun}
          </Text>
        </View>
      </View>

      <BlokTandaTangan
        pembimas={{ ...data.pembimas, satker: data.periode.satker }}
        tanggal={tanggal}
        pernyataan="Dengan ditandatanganinya rekapitulasi ini, maka Pembimas menyetujui laporan bulanan penyuluh pada periode tersebut."
      />

      <View style={dasar.footer} fixed>
        <Text>Rekapitulasi Laporan Bulanan Penyuluh — Kementerian Agama RI</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Kode: ${kode}  ·  Halaman ${pageNumber} dari ${totalPages}`
          }
        />
      </View>
    </Page>
  );
}

function DokumenRekapitulasi({ data }: { data: DataRekapitulasi }) {
  return (
    <Document
      title={`Rekapitulasi ${labelPeriode(data.periode.bulan, data.periode.tahun)} - ${labelSatker(data.periode.satker)}`}
      author="Kementerian Agama Republik Indonesia"
      subject="Rekapitulasi Laporan Bulanan Penyuluh"
    >
      <HalamanRekap data={data} />
      <HalamanPengesahan data={data} />
    </Document>
  );
}

export async function renderRekapitulasi(data: DataRekapitulasi) {
  const namaSatker = labelSatker(data.periode.satker).replace(/\s+/g, "-");
  return {
    buffer: await renderToBuffer(<DokumenRekapitulasi data={data} />),
    namaBerkas: `Rekapitulasi-${NAMA_BULAN[data.periode.bulan - 1]}-${data.periode.tahun}-${namaSatker}.pdf`,
  };
}
