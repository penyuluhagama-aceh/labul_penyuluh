import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SkemaBelumSiap({ pesan }: { pesan: string }) {
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Database belum siap</CardTitle>
        <CardDescription>
          Skema Supabase belum dibuat atau akses ditolak. Halaman ini akan
          berfungsi setelah migrasi dijalankan.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="rounded-md bg-muted p-3 font-mono text-xs break-words">
          {pesan}
        </p>
        <p>
          Jalankan{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            supabase/migrations/20261126000000_skema_awal_laporan_bulanan.sql
          </code>{" "}
          di Supabase SQL Editor, lalu muat ulang halaman ini.
        </p>
      </CardContent>
    </Card>
  );
}
