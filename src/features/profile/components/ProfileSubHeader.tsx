"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

function pageTitleKey(pathname: string): MessageKey {
  if (pathname.includes("/bronlarim")) return "sidebar.myBookings";
  if (pathname.endsWith("/bronlar") || pathname.includes("/bronlar")) {
    return "sidebar.bookings";
  }
  if (pathname.includes("/xabarlar")) return "sidebar.messages";
  if (pathname.includes("/shikoyatlar")) return "sidebar.complaints";
  if (pathname.includes("/yordam-markazi")) return "sidebar.help";
  if (pathname.includes("/sozlamalar")) return "page.settings";
  if (pathname.includes("/malumotlar")) return "sidebar.personal";
  if (pathname.includes("/moshinalarim/qoshish")) return "page.addCar";
  if (pathname.includes("/moshinalarim")) return "sidebar.myCars";
  return "page.profile";
}

export default function ProfileSubHeader() {
  const { t } = useLocale();
  const pathname = usePathname() || "";
  const hub = pathname.startsWith("/profile/owner")
    ? "/profile/owner/profile"
    : "/profile/renter/profile";
  const title = t(pageTitleKey(pathname));

  return (
    <div className="flex items-center gap-2">
      <Link
        href={hub}
        aria-label={t("page.backProfile")}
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
