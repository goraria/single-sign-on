"use client";

import { useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useProgress } from "@gorth-com/primitive/hooks/use-progress";
import { resolveInternalPath } from "@gorth-com/structure/utils/formatter";
import { Button } from "@gorth-com/primitive/custom/button";

export function LogoutButton() {
  const { logout } = useAuth();
  const { pending } = useProgress();

  const searchParams = useSearchParams();
  const redirect = searchParams.get("return_to") as string;

  return (
    <Button
      disabled={pending}
      aria-busy={pending}
      onClick={() => void logout(resolveInternalPath(redirect, "/"))}
    >
      Logout
    </Button>
  );
}
