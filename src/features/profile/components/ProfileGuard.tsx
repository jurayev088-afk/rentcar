"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import ProtectedRoute from "@/src/provider/ProtectedRoute";

export default function ProfileGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const isOwner = pathname.startsWith("/profile/owner");
  const isRenter = pathname.startsWith("/profile/renter");

  const allow = isOwner
    ? (["OWNER", "ADMIN"] as const)
    : isRenter
      ? (["RENTER"] as const)
      : undefined;

  return (
    <ProtectedRoute allow={allow ? [...allow] : undefined}>
      {children}
    </ProtectedRoute>
  );
}
