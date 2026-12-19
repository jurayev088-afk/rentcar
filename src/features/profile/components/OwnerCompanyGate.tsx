"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@/src/constants/UseMeContext";
import { useCompanyPending } from "@/src/hooks/use-company-pending";
import { isOwnerPendingAllowedPath } from "@/src/lib/company-pending";

export default function OwnerCompanyGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { loading } = useUser();
  const { pending, warnPending } = useCompanyPending();
  const warnedPath = useRef<string | null>(null);
  const isOwnerPath = pathname.startsWith("/profile/owner");
  const blocked = isOwnerPath && pending && !isOwnerPendingAllowedPath(pathname);

  useEffect(() => {
    if (loading || !blocked) return;
    if (warnedPath.current !== pathname) {
      warnedPath.current = pathname;
      warnPending();
    }
    router.replace("/profile/owner/profile");
  }, [loading, blocked, pathname, router, warnPending]);

  if (!isOwnerPath) return <>{children}</>;
  if (blocked) return null;
  return <>{children}</>;
}
