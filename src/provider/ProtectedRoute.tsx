"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "../constants/UseMeContext";
import { hasAccessToken } from "../lib/auth-storage";

type Role = "RENTER" | "OWNER" | "ADMIN";

export default function ProtectedRoute({
  children,
  allow,
}: {
  children: ReactNode;
  /** Bo‘sh bo‘lsa — faqat login talab qilinadi */
  allow?: Role[];
}) {
  const { user, loading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    if (!hasAccessToken() || !user) {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/login?next=${next}`);
      return;
    }

    if (allow && allow.length > 0 && !allow.includes(user.role)) {
      if (user.role === "OWNER" || user.role === "ADMIN") {
        router.replace("/profile/owner/profile");
      } else {
        router.replace("/profile/renter/profile");
      }
    }
  }, [user, loading, router, pathname, allow]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-[#2f3a34]">
        Kabinet yuklanmoqda...
      </div>
    );
  }

  if (!user) return null;

  if (allow && allow.length > 0 && !allow.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
