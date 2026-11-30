"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function TombolRekapitulasi({ periodeId }: { periodeId: string }) {
  const [mencetak, setMencetak] = useState(false);
  const dasar = `/api/rekapitulasi/${periodeId}`;

  function cetak() {
    setMencetak(true);

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "1px";
    iframe.style.height = "1px";
    iframe.style.opacity = "0";
    iframe.src = `${dasar}?mode=pratinjau&cetak=${Date.now()}`;

    iframe.onload = () => {
      window.setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setMencetak(false);
        }
      }, 600);
    };

    document.body.appendChild(iframe);
    // Jangan biarkan tombol tertahan bila penampil PDF tidak memicu onload.
    window.setTimeout(() => setMencetak(false), 5_000);
    window.setTimeout(() => iframe.remove(), 60_000);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline">
        <a href={`${dasar}?mode=pratinjau`} target="_blank" rel="noreferrer">
          Pratinjau Rekapitulasi
        </a>
      </Button>
      <Button asChild size="sm">
        <a href={`${dasar}?mode=unduh`}>Unduh PDF</a>
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={cetak}
        disabled={mencetak}
      >
        {mencetak ? "Menyiapkan…" : "Cetak PDF"}
      </Button>
    </div>
  );
}
