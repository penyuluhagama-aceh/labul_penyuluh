"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { driveBukaUrl, driveFileId, drivePreviewUrl } from "@/lib/drive";

type Hasil = {
  jenis: "idle" | "memeriksa" | "berhasil" | "gagal";
  pesan?: string;
};

export function KartuDokumen({
  judul,
  deskripsi,
  name,
  defaultValue,
  terkunci = false,
}: {
  judul: string;
  deskripsi: string;
  name: string;
  defaultValue?: string | null;
  terkunci?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [hasil, setHasil] = useState<Hasil>({ jenis: "idle" });
  const [pratinjau, setPratinjau] = useState(false);

  const id = driveFileId(url);
  const kosong = url.trim().length === 0;

  async function periksaTautan() {
    if (kosong) {
      setHasil({ jenis: "gagal", pesan: "Isi tautan terlebih dahulu." });
      return;
    }

    setHasil({ jenis: "memeriksa" });
    try {
      const respons = await fetch(
        `/api/periksa-drive?url=${encodeURIComponent(url.trim())}`,
        { cache: "no-store" },
      );
      const data = (await respons.json()) as { ok: boolean; pesan: string };
      setHasil({
        jenis: data.ok ? "berhasil" : "gagal",
        pesan: data.pesan,
      });
    } catch {
      setHasil({
        jenis: "gagal",
        pesan: "Pemeriksaan gagal. Periksa koneksi lalu coba lagi.",
      });
    }
  }

  const warna =
    hasil.jenis === "berhasil"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : hasil.jenis === "gagal"
        ? "border-destructive/40 bg-destructive/10 text-destructive"
        : "border-border bg-muted/40 text-muted-foreground";

  return (
    <div className="flex h-full flex-col rounded-lg border bg-card p-4">
      <div className="space-y-1">
        <Label htmlFor={name} className="text-base font-semibold">
          {judul}
        </Label>
        <p className="text-xs text-muted-foreground">{deskripsi}</p>
      </div>

      <div className="mt-3 space-y-2">
        <Input
          id={name}
          name={name}
          type="url"
          inputMode="url"
          value={url}
          readOnly={terkunci}
          onChange={(event) => {
            setUrl(event.target.value);
            setHasil({ jenis: "idle" });
            setPratinjau(false);
          }}
          placeholder="https://drive.google.com/file/d/..."
          className="font-mono text-xs"
        />

        <div
          className={`rounded-md border px-3 py-2 text-xs ${warna}`}
          aria-live="polite"
        >
          {hasil.jenis === "memeriksa"
            ? "Memeriksa tautan…"
            : hasil.pesan
              ? hasil.pesan
              : kosong
                ? "Belum diisi."
                : "Tautan terisi · belum diperiksa."}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={periksaTautan}
            disabled={kosong || hasil.jenis === "memeriksa"}
          >
            Periksa Tautan
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPratinjau((nilai) => !nilai)}
            disabled={!id}
          >
            {pratinjau ? "Tutup Pratinjau" : "Pratinjau PDF"}
          </Button>
          {id && (
            <Button asChild type="button" size="sm" variant="ghost">
              <a
                href={driveBukaUrl(url) ?? url}
                target="_blank"
                rel="noreferrer"
              >
                Buka di Drive
              </a>
            </Button>
          )}
        </div>
      </div>

      {pratinjau && id && (
        <div className="mt-3 overflow-hidden rounded-md border bg-muted">
          <iframe
            src={drivePreviewUrl(url) ?? undefined}
            title={`Pratinjau ${judul}`}
            className="h-[420px] w-full"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <p className="px-3 py-2 text-[11px] text-muted-foreground">
            Pratinjau memakai penampil Google Drive. Bila kosong, buka dokumen
            langsung di Drive untuk memeriksa izin berbagi.
          </p>
        </div>
      )}
    </div>
  );
}
