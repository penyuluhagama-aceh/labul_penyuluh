import { ArrowLeftRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Petunjuk kecil di bawah tabel: hanya tampil di layar sempit (<640px),
 * karena di layar lebar tabel biasanya sudah muat seluruhnya.
 */
export function PetunjukGeser({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "mt-2 flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden",
        className,
      )}
    >
      <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden />
      Geser tabel ke samping untuk melihat kolom lainnya.
    </p>
  );
}
