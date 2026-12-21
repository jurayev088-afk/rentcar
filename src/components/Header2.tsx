"use client";

import Image from "next/image";

import logo from "../../public/logo.jpeg";
import HomeMapPreview from "../features/home/components/HomeMapPreview";
import NavbarSearch from "./NavbarSearch";
import { useLocale } from "../i18n/LocaleProvider";

export default function Header2() {
  const { t } = useLocale();
  return (
    <div className="mx-auto w-[min(calc(100%-24px),1240px)] pt-1 sm:w-[min(calc(100%-10px),1240px)] sm:pt-2 lg:pt-3">
      <section className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#007335] via-[#00863e] to-[#009c49] p-2.5 shadow-[0_5px_28px_rgba(0,134,62,0.28)] sm:mt-5 sm:gap-5 sm:rounded-[26px] sm:p-4 lg:gap-6 lg:p-5">
        <div className="pointer-events-none absolute -left-8 top-1/2 h-[145px] w-[145px] -translate-y-1/2 rounded-full border border-white/10 sm:-left-6 sm:h-[185px] sm:w-[185px] lg:-left-4 lg:h-[215px] lg:w-[215px]" />
        <div className="pointer-events-none absolute -left-14 top-1/2 h-[195px] w-[195px] -translate-y-1/2 rounded-full border border-white/[0.06] sm:-left-12 sm:h-[245px] sm:w-[245px] lg:-left-10 lg:h-[285px] lg:w-[285px]" />

        <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3 pl-1 sm:gap-4 sm:pl-2 lg:gap-5">
          <div className="home-keep-white flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_16px_rgba(0,0,0,0.12)] sm:h-[72px] sm:w-[72px] lg:h-[84px] lg:w-[84px]">
            <Image
              src={logo}
              alt="RentoCar"
              width={64}
              height={64}
              className="h-9 w-9 object-contain sm:h-12 sm:w-12 lg:h-14 lg:w-14"
            />
          </div>

          <div className="min-w-0">
            <h2 className="m-0 text-[16px] font-extrabold leading-tight tracking-[-0.3px] text-white sm:text-[21px] lg:text-[25px]">
              {t("home.mapTitle")}
            </h2>

            <p className="mt-1 mb-0 text-[12px] font-medium leading-snug text-white/85 sm:text-[14px] lg:text-[16px]">
              {t("home.mapSubtitle")}
            </p>
          </div>
        </div>

        <HomeMapPreview />
      </section>

      <section className="relative z-50 mt-4 sm:mt-5 lg:hidden">
        <NavbarSearch />
      </section>
    </div>
  );
}
