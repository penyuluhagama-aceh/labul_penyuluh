"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
  };

  return (
    <Button onClick={logout} aria-label="Logout" title="Logout">
      <LogOut className="size-4 sm:hidden" aria-hidden />
      <span className="hidden sm:inline">Logout</span>
    </Button>
  );
}
