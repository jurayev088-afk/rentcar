"use client";

import Link from "next/link";
import {
  ArrowRight,
  CarFront,
  Search,
  ShieldCheck,
  CalendarCheck,
  CheckCircle2,
  Handshake,
} from "lucide-react";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

const services: {
  icon: typeof Search;
  number: string;
  title: MessageKey;
  description: MessageKey;
}[] = [
  { icon: Search, number: "01", title: "about.s1t", description: "about.s1d" },
  { icon: CarFront, number: "02", title: "about.s2t", description: "about.s2d" },
  {
    icon: CalendarCheck,
    number: "03",
    title: "about.s3t",
    description: "about.s3d",
  },
  {
    icon: ShieldCheck,
    number: "04",
    title: "about.s4t",
    description: "about.s4d",
  },
];

const benefits: MessageKey[] = [
  "about.b1",
  "about.b2",
  "about.b3",
  "about.b4",
];

export default function About() {
  const { t } = useLocale();

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-[var(--h-bg)] py-16 sm:py-20 lg:py-28"
    >
      <div className="pointer-events-none absolute -right-40 top-0 h-[420px] w-[420px] rounded-full bg-[#00863e]/[0.05] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[420px] w-[420px] rounded-full bg-[#00863e]/[0.04] blur-3xl" />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-[760px] text-center sm:mb-20">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#00863e]/20 bg-[var(--h-card)] px-4 py-2 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#00863e]" />
            <span className="text-[11px] font-bold uppercase tracking-[2px] text-[#00863e]">
              {t("nav.about")}
            </span>
          </div>

          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-[var(--h-ink)] sm:text-4xl lg:text-[52px]">
            {t("about.hero1")}{" "}
            <span className="text-[#00863e]">{t("about.hero2")}</span>
          </h2>

          <p className="mx-auto mt-5 max-w-[650px] text-sm leading-7 text-[var(--h-muted)] sm:text-base sm:leading-8">
            {t("about.heroLead")}
          </p>
        </div>

        <div className="mb-20 grid items-center gap-10 overflow-hidden rounded-[28px] border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_20px_60px_rgba(16,37,26,0.05)] sm:p-8 lg:grid-cols-2 lg:gap-14 lg:p-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-[2px] text-[#00863e]">
              {t("about.goalKicker")}
            </span>

            <h3 className="mt-4 text-2xl font-extrabold leading-snug text-[var(--h-ink)] sm:text-3xl lg:text-[38px]">
              {t("about.goalTitle")}
            </h3>

            <p className="mt-5 text-sm leading-7 text-[var(--h-muted)] sm:text-base sm:leading-8">
              {t("about.goalBody")}
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {benefits.map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#00863e]" />
                  <span className="text-[13px] font-semibold text-[var(--h-ink)]">
                    {t(item)}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="/cars"
              className="mt-9 inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-[#00863e] px-6 text-sm font-bold text-white no-underline shadow-lg shadow-[#00863e]/15 transition-all hover:-translate-y-0.5 hover:bg-[#006f35]"
            >
              {t("about.seeCars")}
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="relative">
            <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-[22px] bg-[#10251a] p-6 sm:min-h-[410px] sm:p-10">
              <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
              <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
              <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#00863e]/20 blur-2xl" />

              <div className="relative z-10 w-full max-w-[380px]">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-white/50">RENTCAR</p>
                    <p className="mt-1 text-xl font-bold text-white">
                      {t("about.platform")}
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00863e] text-white">
                    <CarFront size={26} />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-md">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#6de09a]">
                      <Search size={21} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {t("about.vRent")}
                      </p>
                      <p className="mt-1 text-xs text-white/50">
                        {t("about.vRentHint")}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="my-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#6de09a]">
                      <Handshake size={21} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {t("about.vList")}
                      </p>
                      <p className="mt-1 text-xs text-white/50">
                        {t("about.vListHint")}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#6de09a]">
                      <CalendarCheck size={21} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {t("about.vBook")}
                      </p>
                      <p className="mt-1 text-xs text-white/50">
                        {t("about.vBookHint")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-[#00863e]/30 bg-[#00863e]/15 px-4 py-3">
                  <span className="text-xs font-semibold text-white/80">
                    {t("about.vFooter")}
                  </span>
                  <CheckCircle2 className="text-[#6de09a]" size={19} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[2px] text-[#00863e]">
              {t("about.servicesKicker")}
            </span>

            <h3 className="mt-3 text-2xl font-extrabold text-[var(--h-ink)] sm:text-3xl lg:text-4xl">
              {t("about.servicesTitle")}
            </h3>
          </div>

          <p className="max-w-[400px] text-sm leading-7 text-[var(--h-muted)]">
            {t("about.servicesLead")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div
                key={service.number}
                className="group relative overflow-hidden rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#00863e]/30 hover:shadow-[0_16px_40px_rgba(0,134,62,0.08)] sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#00863e] transition-all duration-300 group-hover:bg-[#00863e] group-hover:text-white">
                    <Icon size={23} />
                  </div>

                  <span className="text-sm font-bold text-[var(--h-muted)]">
                    {service.number}
                  </span>
                </div>

                <h4 className="mt-7 text-lg font-bold text-[var(--h-ink)]">
                  {t(service.title)}
                </h4>

                <p className="mt-3 text-[13px] leading-7 text-[var(--h-muted)]">
                  {t(service.description)}
                </p>

                <div className="absolute bottom-0 left-0 h-[3px] w-0 bg-[#00863e] transition-all duration-300 group-hover:w-full" />
              </div>
            );
          })}
        </div>

        <div className="relative mt-16 overflow-hidden rounded-[26px] bg-[#00863e] px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -right-2 -top-16 h-48 w-48 rounded-full border border-white/10" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div>
              <h3 className="max-w-[650px] text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-[38px]">
                {t("about.ctaTitle")}
              </h3>

              <p className="mt-3 max-w-[550px] text-sm leading-7 text-white/75">
                {t("about.ctaBody")}
              </p>
            </div>

            <Link
              href="/cars"
              className="home-keep-white inline-flex h-12 shrink-0 items-center justify-center gap-3 rounded-xl bg-white px-6 text-sm font-bold text-[#00863e] no-underline transition-all hover:-translate-y-0.5 hover:bg-[#f0f7f2]"
            >
              {t("about.ctaBtn")}
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
