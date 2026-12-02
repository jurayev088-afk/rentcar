"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { message } from "antd";
import { ArrowRight } from "lucide-react";
import { useUser } from "../constants/UseMeContext";
import HeaderSearch from "./HeaderSearch";

export default function Header2() {
  const { user } = useUser();
  const router = useRouter();

  const onListCar = (e: React.MouseEvent) => {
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
    <>
      <div className="rent-hero-copy mx-auto w-[min(calc(100%-80px),944px)] pt-[35px] max-[860px]:w-[min(calc(100%-40px),760px)] max-[860px]:min-h-[220px] max-[860px]:pt-[24px] max-[600px]:min-h-0 max-[600px]:w-[calc(100%-32px)] max-[600px]:pt-3 max-[365px]:w-[calc(100%-24px)] lg:w-[min(calc(100%-8vw),1440px)] lg:pt-[clamp(35px,3.4vw,50px)]">
        <h1 className="mb-[11px] text-[36px] font-bold leading-[1.08] tracking-[-0.04em] max-[600px]:mb-2 max-[600px]:text-[clamp(26px,7vw,34px)] max-[600px]:leading-[1.08] max-[600px]:tracking-[-0.03em] lg:text-[clamp(36px,3.52vw,53px)]">
          Avtomobilingizni
          <br />
          tanlang.
          <br />
          <em className="rent-hero-accent not-italic">Safaringizni boshlang.</em>
        </h1>

        <p className="rent-hero-lead mb-[18px] max-w-[clamp(224px,20vw,300px)] text-[clamp(12px,1.02vw,15px)] font-medium leading-[1.45] max-[860px]:text-xs max-[600px]:mb-3 max-[600px]:max-w-[260px] max-[600px]:text-[12px] max-[600px]:leading-[1.4] lg:max-w-[clamp(178px,18vw,270px)]">
          O‘zingizga mos avtomobilni toping. Avtomobilni ijaraga oling yoki bir
          platformada ijaraga bering.
        </p>

        <div className="flex flex-wrap gap-[11px] max-[600px]:gap-2 max-[365px]:gap-1.5">
          <Link
            href="/cars"
            className="rent-hero-cta-primary inline-flex min-h-[30px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-transparent bg-gradient-to-r from-[#00813d] via-[#008a40] to-[#00813d] px-3.5 text-[clamp(12px,1.07vw,16px)] font-bold no-underline shadow-[0_3px_6px_rgba(0,105,46,0.21)] transition hover:bg-[#006f35] max-[860px]:min-h-10 max-[860px]:px-4 max-[600px]:min-h-9 max-[600px]:px-3.5 max-[600px]:text-[12px] max-[365px]:px-3 lg:min-h-[clamp(30px,3vw,44px)]"
          >
            Mashinalarni ko‘rish
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </Link>

          <Link
            href={
              user?.role === "OWNER"
                ? "/profile/owner/moshinalarim/qoshish"
                : "/register?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish"
            }
            onClick={onListCar}
            className="rent-hero-cta-secondary inline-flex min-h-[30px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#8e959a] bg-[#e3e6e8]/50 px-3.5 text-[clamp(12px,1.07vw,16px)] font-bold no-underline transition hover:bg-[#f5f6f7] max-[860px]:min-h-10 max-[860px]:px-4 max-[600px]:min-h-9 max-[600px]:px-3.5 max-[600px]:text-[12px] max-[365px]:px-3 lg:min-h-[clamp(30px,3vw,44px)]"
          >
            Ijaraga berish
          </Link>
        </div>
      </div>

      {/* Natural height — konteyner ichida bo‘sh joy qolmasin */}
      <div
        className="pointer-events-none relative mx-auto -mb-2 hidden w-[min(100%,440px)] max-[600px]:mt-1 max-[600px]:block"
        aria-hidden="true"
      >
        <Image
          src="/images/rent-home/hero-mobile.webp"
          alt=""
          width={880}
          height={520}
          priority
          sizes="(max-width: 600px) 100vw, 440px"
          className="h-auto w-full object-contain object-top [mask-image:linear-gradient(#000_0%,#000_78%,transparent_100%)]"
        />
      </div>

      <div
        id="booking"
        className="relative z-[2] mx-auto mt-2 w-[min(calc(100%-32px),1100px)] max-[600px]:-mt-8 max-[600px]:w-[calc(100%-20px)] max-[365px]:w-[calc(100%-16px)] sm:w-[min(calc(100%-40px),1100px)] lg:mt-6 lg:w-[min(calc(100%-48px),1240px)]"
      >
        <HeaderSearch />
      </div>
    </>
  );
}
