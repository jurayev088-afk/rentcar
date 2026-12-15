"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App } from "antd";

import logo from "../../public/logo.jpeg";
import { useUser } from "../constants/UseMeContext";
import HomeMap from "../features/home/components/HomeMap";
import { useCarMapMarkers } from "../hooks/use-car-map-markers";
import NavbarSearch from "./NavbarSearch";

export default function Header2() {
  const { message } = App.useApp();
  const { user } = useUser();
  const router = useRouter();
  const { data: mapCars = [] } = useCarMapMarkers();

  const onListCar = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (user?.role === "OWNER") return;

    e.preventDefault();

    if (user?.role === "RENTER") {
      message.warning(
        "Siz mijozsiz — mashina joylash uchun kompaniya nomidan kirishingiz kerak",
      );
      return;
    }

    router.push(
      "/login?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish",
    );
  };

  return (
    <div className="mx-auto w-[min(calc(100%-24px),1240px)] pt-1 sm:w-[min(calc(100%-10px),1240px)] sm:pt-2 lg:pt-3">
      <section className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#007335] via-[#00863e] to-[#009c49] p-2.5 shadow-[0_5px_28px_rgba(0,134,62,0.28)] sm:mt-5 sm:gap-5 sm:rounded-[26px] sm:p-4 lg:gap-6 lg:p-5">
        {/* Chap tomondagi dekorativ radar / to'lqin halqalari */}
        <div className="pointer-events-none absolute -left-8 top-1/2 h-[145px] w-[145px] -translate-y-1/2 rounded-full border border-white/10 sm:-left-6 sm:h-[185px] sm:w-[185px] lg:-left-4 lg:h-[215px] lg:w-[215px]" />
        <div className="pointer-events-none absolute -left-14 top-1/2 h-[195px] w-[195px] -translate-y-1/2 rounded-full border border-white/[0.06] sm:-left-12 sm:h-[245px] sm:w-[245px] lg:-left-10 lg:h-[285px] lg:w-[285px]" />

        {/* Chap tomon — Oq doira ichida logo va oq matnlar */}
        <div className="relative z-10 flex min-w-0 flex-1 items-center gap-3 pl-1 sm:gap-4 sm:pl-2 lg:gap-5">
          <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_16px_rgba(0,0,0,0.12)] sm:h-[72px] sm:w-[72px] lg:h-[84px] lg:w-[84px]">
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
              Xaritada ko‘rish
            </h2>

            <p className="mt-1 mb-0 text-[12px] font-medium leading-snug text-white/85 sm:text-[14px] lg:text-[16px]">
              Mashinalar xaritada
            </p>
          </div>
        </div>

        {/* O'ng tomon — xarita (compact rejimda) */}
        <Link
          href="/xarita"
          className="group relative z-10 block h-[88px] w-[42%] shrink-0 overflow-hidden rounded-[15px] border-2 border-white/85 bg-white shadow-[0_6px_18px_rgba(0,0,0,0.14)] transition-transform duration-200 hover:scale-[1.015] sm:h-[112px] sm:rounded-[18px] lg:h-[128px] lg:w-[44%]"
        >
          <HomeMap compact cars={mapCars} />

          <div className="pointer-events-none absolute inset-0 rounded-[13px] ring-1 ring-inset ring-black/5" />
        </Link>
      </section>

      <section className="relative z-[2] mt-4 sm:mt-5">
        <NavbarSearch />
      </section>
    </div>
  );
}