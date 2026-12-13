"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { ArrowRight, CarFront, MapPin, Plus } from "lucide-react";

import { useUser } from "../constants/UseMeContext";
import HeaderSearch from "./HeaderSearch";
import HomeMap from "../features/home/components/HomeMap";
import malibu from "../../public/malibu.png";

export default function Header2() {
  const {message} = App.useApp()
  const { user } = useUser();
  const router = useRouter();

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
      "/register?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish",
    );
  };

  return (
    <div className="mx-auto w-[min(calc(100%-24px),1240px)] pt-3 sm:w-[min(calc(100%-40px),1240px)] sm:pt-5 lg:pt-6">
      <section className="relative overflow-hidden min-h-[200px] lg:min-h-[430px]">
        <Image
          src={malibu}
          alt="Oq Chevrolet Malibu"
          fill
          priority
          className=" w-full! h-50! rounded-2xl!"
        />

        <div className="pointer-events-none absolute bottom-0 right-0 top-0 z-0 hidden w-[72%] sm:block lg:w-[68%]">
          <Image
            src={malibu}
            alt="Oq Chevrolet Malibu"
            fill
            priority
            sizes="(max-width: 1200px) 72vw, 850px"
            className="object-cover object-[58%_center]"
          />
        </div>

        <div className="z-[2] max-w-[650px] px-2 py-2 sm:px-8 sm:py-9 lg:px-11 lg:py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#dcebe1] bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#00863e] backdrop-blur-sm sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-[#00863e]" />
            RentoCar — avtomobil ijara platformasi
          </div>

          <div className="absolute bottom-2 t-5 flex items-start gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              href="/cars"
              className="inline-flex py-2 items-center justify-center gap-2 rounded-xl bg-[#00863e] px-2 text-[12px] font-bold text-white no-underline shadow-[0_7px_20px_rgba(0,134,62,0.2)] transition hover:bg-[#006f35] sm:h-12 sm:px-2 sm:text-sm"
            >
              <CarFront size={17} />
              Mashinalar
              <ArrowRight size={15} />
            </Link>

            <Link
              href={
                user?.role === "OWNER"
                  ? "/profile/owner/moshinalarim/qoshish"
                  : "/register?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish"
              }
              onClick={onListCar}
              className="inline-flex py-2 items-center justify-center gap-1 rounded-xl border border-[#cdded2] bg-white/95 px-2 text-[12px] font-bold text-[#26332b] no-underline backdrop-blur-sm transition hover:border-[#00863e] hover:text-[#00863e] sm:h-12 sm:px-2 sm:text-sm"
            >
              <Plus size={16} />
              Ijaraga berish
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-4 overflow-hidden rounded-[20px] border border-[#e8ede9] bg-white p-2 shadow-[0_8px_30px_rgba(20,35,28,0.05)] sm:mt-5 sm:rounded-[24px] sm:p-4 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:p-5">
        <div className="flex flex-col justify-between lg:w-[36%] lg:pl-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#00863e] sm:h-9 sm:w-9">
                <MapPin size={18} />
              </div>

              <div>
                <h2 className="m-0 text-[14px] font-bold leading-snug text-[#17211c] sm:text-[17px]">
                  Xaritada ko'rish
                </h2>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-3 h-[135px] w-full overflow-hidden rounded-[14px] border border-[#eef2ef] sm:h-[165px] lg:mt-0 lg:h-[155px] lg:w-[64%] lg:rounded-[16px]">
          <HomeMap />
        </div>
      </section>

      <section className="relative z-[2] mt-4 sm:mt-5">
        <HeaderSearch />
      </section>
    </div>
  );
}
