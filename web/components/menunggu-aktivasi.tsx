import { LogoutButton } from "@/components/logout-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function MenungguAktivasi({
  nama,
  email,
  pesan,
}: {
  nama?: string | null;
  email?: string | null;
  pesan?: string;
}) {
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>Akun menunggu aktivasi</CardTitle>
        <CardDescription>
          {pesan ??
            "Akun Anda sudah terdaftar, tetapi belum diaktifkan oleh admin. Hubungi admin untuk mengatur satker dan mengaktifkan akun."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {nama && (
          <p>
            Nama: <span className="font-medium">{nama}</span>
          </p>
        )}
        {email && (
          <p>
            Email: <span className="font-medium">{email}</span>
          </p>
        )}
        <LogoutButton />
      </CardContent>
    </Card>
  );
}
