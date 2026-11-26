import { Badge } from "@/components/ui/badge";
import type { StatusLaporan } from "@/lib/types";

const GAYA: Record<StatusLaporan | "belum", { label: string; kelas: string }> =
  {
    belum: {
      label: "Belum kirim",
      kelas: "border-transparent bg-muted text-muted-foreground",
    },
    draf: {
      label: "Draf",
      kelas: "border-transparent bg-secondary text-secondary-foreground",
    },
    dikirim: {
      label: "Dikirim",
      kelas:
        "border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
    },
    diterima: {
      label: "Diterima",
      kelas:
        "border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
    },
    perlu_perbaikan: {
      label: "Perlu Perbaikan",
      kelas:
        "border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    },
  };

export function StatusBadge({
  status,
}: {
  status: StatusLaporan | "belum";
}) {
  const gaya = GAYA[status] ?? GAYA.belum;
  return <Badge className={gaya.kelas}>{gaya.label}</Badge>;
}
