"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { driveBukaUrl, drivePreviewUrl } from "@/lib/drive";

export function PratinjauDokumen({
  judul,
  url,
}: {
  judul: string;
  url: string | null | undefined;
}) {
  const [buka, setBuka] = useState(false);

  if (!url) {
    return (
      <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
        {judul}: belum diisi.
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-md border p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium">{judul}</p>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={() => setBuka((nilai) => !nilai)}
          >
            {buka ? "Tutup" : "Pratinjau"}
          </Button>
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
          >
            <a href={driveBukaUrl(url) ?? url} target="_blank" rel="noreferrer">
              Buka Drive
            </a>
          </Button>
        </div>
      </div>
      <p className="truncate font-mono text-[11px] text-muted-foreground">
        {url}
      </p>
      {buka && (
        <iframe
          src={drivePreviewUrl(url) ?? undefined}
          title={judul}
          className="h-[360px] w-full rounded border"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
