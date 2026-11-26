import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameDariEmail } from "@/lib/akun";
import { ambilProfil } from "@/lib/auth";
import { labelSatker } from "@/lib/format";

import { ubahKataSandi } from "./actions";

type Props = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<Memuat />}>
      <Konten searchParams={searchParams} />
    </Suspense>
  );
}

function Memuat() {
  return <p className="text-sm text-muted-foreground">Memuat akun…</p>;
}

async function Konten({ searchParams }: Props) {
  const sp = await searchParams;
  const { profil, email } = await ambilProfil();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Akun Saya</h1>
        <p className="text-sm text-muted-foreground">
          Ganti kata sandi akun Anda.
        </p>
      </div>

      {sp.error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {sp.error}
        </div>
      )}
      {sp.ok && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {sp.ok}
        </div>
      )}

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Identitas</CardTitle>
          <CardDescription>
            {profil?.nama ?? "Pengguna"} · {usernameDariEmail(email)}
            {profil?.peran ? ` · ${profil.peran}` : ""}
            {profil?.satker ? ` · ${labelSatker(profil.satker)}` : ""}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Ubah kata sandi</CardTitle>
          <CardDescription>
            Kata sandi awal akun baru adalah 12345678. Segera ganti dengan kata
            sandi pribadi minimal 8 karakter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={ubahKataSandi} className="space-y-4">
            <div className="grid gap-1.5">
              <Label htmlFor="kata_sandi_lama">Kata sandi saat ini</Label>
              <Input
                id="kata_sandi_lama"
                name="kata_sandi_lama"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kata_sandi_baru">Kata sandi baru</Label>
              <Input
                id="kata_sandi_baru"
                name="kata_sandi_baru"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <p className="text-xs text-muted-foreground">Minimal 8 karakter.</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ulangi_kata_sandi">Ulangi kata sandi baru</Label>
              <Input
                id="ulangi_kata_sandi"
                name="ulangi_kata_sandi"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            <Button type="submit">Simpan kata sandi</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
