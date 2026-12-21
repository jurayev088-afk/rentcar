"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";

function pageTitle(pathname: string) {
  if (pathname.includes("/bronlarim") || pathname.endsWith("/bronlar")) {
    return pathname.includes("/owner") ? "Bronlar" : "Mening bronlarim";
  }
  if (pathname.includes("/xabarlar")) return "Xabarlar";
  if (pathname.includes("/shikoyatlar")) return "Shikoyatlar";
  if (pathname.includes("/yordam-markazi")) return "Yordam markazi";
  if (pathname.includes("/sozlamalar")) return "Sozlamalar";
  if (pathname.includes("/malumotlar")) return "Shaxsiy ma’lumotlar";
  if (pathname.includes("/moshinalarim/qoshish")) return "Mashina qo‘shish";
  if (pathname.includes("/moshinalarim")) return "Mening mashinalarim";
  return "Profil";
}

export default function ProfileSubHeader() {
  const pathname = usePathname() || "";
  const hub = pathname.startsWith("/profile/owner")
    ? "/profile/owner/profile"
    : "/profile/renter/profile";
  const title = pageTitle(pathname);

  return (
    <div className="sticky top-[68px] z-30 mb-3 flex items-center gap-2 lg:hidden">
      <Link
        href={hub}
        aria-label="Profilga qaytish"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--h-line)] bg-[var(--h-card)] text-[var(--h-ink)] shadow-[0_8px_20px_rgba(16,37,26,0.06)]"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
      </Link>
      <div className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full border border-[var(--h-line)] bg-[var(--h-card)] px-4 shadow-[0_8px_20px_rgba(16,37,26,0.06)]">
        <p className="truncate text-[15px] font-semibold text-[var(--h-ink)]">
          {title}
        </p>
      </div>
    </div>
  );
}
