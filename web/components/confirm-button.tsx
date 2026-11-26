"use client";

import { Button } from "@/components/ui/button";

export function ConfirmButton({
  pesan,
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & { pesan: string }) {
  return (
    <Button
      {...props}
      onClick={(event) => {
        if (!window.confirm(pesan)) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {children}
    </Button>
  );
}
