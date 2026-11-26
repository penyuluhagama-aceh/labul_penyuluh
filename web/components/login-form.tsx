"use client";

import { cn } from "@/lib/utils";
import { emailDariUsername } from "@/lib/akun";
import { createClient } from "@/lib/supabase/client";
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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

function pesanGalat(pesan: string) {
  const teks = pesan.toLowerCase();
  if (teks.includes("invalid login credentials")) {
    return "Nama pengguna atau kata sandi salah.";
  }
  if (teks.includes("email not confirmed")) {
    return "Akun belum dikonfirmasi. Hubungi admin.";
  }
  if (teks.includes("too many requests") || teks.includes("rate limit")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  }
  return pesan;
}

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailDariUsername(username),
        password,
      });
      if (error) throw error;
      // /protected mengarahkan ke dashboard atau halaman penilaian sesuai peran.
      router.push("/protected");
    } catch (error: unknown) {
      setError(
        pesanGalat(
          error instanceof Error ? error.message : "Terjadi kesalahan.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Masuk</CardTitle>
          <CardDescription>
            Gunakan nama pengguna dan kata sandi akun Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="username">Nama pengguna</Label>
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="NIP atau nama pengguna"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Kata sandi</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Memproses…" : "Masuk"}
              </Button>
            </div>
            <div className="mt-4 space-y-1 text-center text-sm">
              <p className="text-muted-foreground">
                Lupa kata sandi? Hubungi admin untuk diatur ulang.
              </p>
              <p className="text-muted-foreground">
                Belum punya akun?{" "}
                <Link
                  href="/auth/sign-up"
                  className="underline underline-offset-4"
                >
                  Daftar
                </Link>
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
