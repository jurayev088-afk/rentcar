"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/src/i18n/LocaleProvider";

const MOBILE_SRC = "/images/rent-home/map-mobile.png";
const DESKTOP_SRC = "/images/rent-home/map-desktop.png";

export default function HomeMapPreview() {
  const { t } = useLocale();
  return (
    <Link
      href="/xarita"
      aria-label={t("home.mapOpen")}
      className="group relative z-10 block h-[88px] w-[42%] shrink-0 overflow-hidden rounded-[15px] border-[3px] border-white bg-[#efe9dc] shadow-[0_6px_18px_rgba(0,0,0,0.14)] transition-transform duration-200 hover:scale-[1.015] sm:h-[112px] sm:rounded-[18px] lg:h-[128px] lg:w-[44%]"
    >
      <Image
        src={MOBILE_SRC}
        alt={t("home.mapSubtitle")}
        fill
        sizes="42vw"
        className="scale-[1.04] object-cover sm:hidden"
        priority
      />
      <Image
        src={DESKTOP_SRC}
        alt={t("home.mapSubtitle")}
        fill
        sizes="(min-width: 640px) 44vw, 42vw"
        className="hidden scale-[1.03] object-cover sm:block"
        priority
      />
    </Link>
  );
}
