import { Suspense } from "react";
import { redirect } from "next/navigation";

import { ambilProfil } from "@/lib/auth";

export default function ProtectedPage() {
  return (
    <Suspense fallback={null}>
      <Pengalihan />
    </Suspense>
  );
}

async function Pengalihan() {
  const { profil, error } = await ambilProfil();

  if (error || !profil || !profil.aktif) {
    redirect("/dashboard");
  }

  if (profil.peran === "pembimas" || profil.peran === "admin") {
    redirect("/pembimas");
  }

  redirect("/dashboard");
  return null;
}
