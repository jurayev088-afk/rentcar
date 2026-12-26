"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import MobileSnapRow, { SnapSlide } from "@/src/components/MobileSnapRow";
import { categoryImage } from "@/src/lib/media";
import type { Category, HomeData } from "@/src/types/api";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { localizedName } from "@/src/i18n/locales";
import type { MessageKey } from "@/src/i18n/dictionaries";

const shell =
  "mx-auto w-[min(calc(100%-80px),944px)] max-[860px]:w-[min(calc(100%-40px),760px)] max-[365px]:w-[calc(100%-28px)] lg:w-[min(calc(100%-8vw),1440px)]";

const cardThemes = [
  "from-[var(--h-green-soft)] via-[var(--h-card)] to-[var(--h-card)]",
];

function categoryHintKey(label: string): MessageKey {
  const key = label.toLowerCase();
  if (key.includes("premium") || key.includes("премиум"))
    return "home.hintPremium";
  if (key.includes("byudjet") || key.includes("бюджет"))
    return "home.hintByudjet";
  if (key.includes("krossover") || key.includes("кросс"))
    return "home.hintKrossover";
  if (key.includes("miniven") || key.includes("минивен"))
    return "home.hintMiniven";
  if (key.includes("kupe") || key.includes("купе")) return "home.hintKupe";
  if (key.includes("sedan") || key.includes("седан")) return "home.hintSedan";
  return "home.hintDefault";
}

function CategoryCard({
  category,
  index,
}: {
  category: Category;
  index: number;
}) {
  const { t, locale } = useLocale();
  const label = localizedName(category, locale);
  const hintSource = `${category.nameUz || ""} ${category.name || ""}`;
  const img = `${categoryImage({
    name: category.name,
    nameUz: category.nameUz,
    slug: category.slug,
  })}?v=4`;
  const theme = cardThemes[0];

  return (
    <Link
      href={`/cars?categoryId=${encodeURIComponent(category.id)}`}
      prefetch
      className={`relative flex h-[128px] w-full overflow-hidden rounded-[20px] bg-gradient-to-r ${theme} no-underline ring-1 ring-[var(--h-line)] active:opacity-95 sm:h-[148px] sm:rounded-[22px] sm:transition sm:hover:ring-[#00863e]/50`}
    >
      <div className="relative z-[2] flex w-[38%] min-w-0 flex-col justify-between py-3.5 pl-3.5 pr-1 sm:w-[36%] sm:py-4 sm:pl-4">
        <div>
          <h3 className="m-0 text-[14px] font-extrabold leading-tight tracking-tight text-[var(--h-ink)] sm:text-[16px]">
            {label}
          </h3>
          <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[var(--h-muted)] sm:mt-1.5 sm:text-[11px]">
            {t(categoryHintKey(hintSource))}
          </p>
        </div>

        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--h-green-text)] sm:text-[12px]">
          {t("home.view")}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </span>
      </div>

      <div className="relative z-[1] w-[62%] self-stretch sm:w-[64%]">
        <div className="absolute inset-y-1 right-0 left-0 flex items-center justify-center sm:inset-y-2">
          <div className="relative h-full w-[108%] max-w-none translate-x-[2%] sm:w-[112%]">
            <Image
              src={img}
              alt={label}
              fill
              unoptimized
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 30vw, 280px"
              className="object-contain object-center drop-shadow-[0_8px_14px_rgba(16,37,26,0.14)]"
              priority={index < 2}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CategoryNavStrip({ data }: { data: HomeData }) {
  const { t } = useLocale();
  const categories = (data.categories ?? []).filter((c) => {
    const slug = (c.slug || "").toLowerCase();
    const label = `${c.nameUz || ""} ${c.name || ""}`.toLowerCase();
    if (["electric", "hybrid", "suv", "hatchback"].includes(slug)) return false;
    return !/elektro|электр|gibrid|гибрид/.test(label);
  });
  const scrollerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const [pages, setPages] = useState(1);
  const [active, setActive] = useState(0);

  const syncScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const pageCount = Math.max(
      1,
      Math.ceil((el.scrollWidth - 1) / Math.max(el.clientWidth, 1)),
    );
    const pageIndex = Math.min(
      pageCount - 1,
      Math.max(0, Math.round(el.scrollLeft / Math.max(el.clientWidth, 1))),
    );
    setPages(pageCount);
    setActive(pageIndex);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    syncScroll();
    el.addEventListener("scroll", syncScroll, { passive: true });
    window.addEventListener("resize", syncScroll);

    return () => {
      el.removeEventListener("scroll", syncScroll);
      window.removeEventListener("resize", syncScroll);
    };
  }, [syncScroll, categories.length]);

  useEffect(() => {
    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  if (categories.length === 0) return null;

  /** 300ms davomida silliq (ease-in-out) siljitish */
  const animateTo = (target: number, duration = 500) => {
    const el = scrollerRef.current;
    if (!el) return;

    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
    }

    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const dest = Math.min(Math.max(target, 0), max);
    const start = el.scrollLeft;
    const begin = performance.now();

    // snap-mandatory animatsiya paytida har bir qadamni orqaga qaytaradi —
    // shuning uchun animatsiya davomida vaqtincha o‘chiramiz
    el.style.scrollSnapType = "none";

    const ease = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - begin) / duration);
      el.scrollLeft = start + (dest - start) * ease(progress);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(tick);
      } else {
        el.scrollLeft = dest;
        el.style.scrollSnapType = "";
        animationRef.current = null;
      }
    };

    animationRef.current = requestAnimationFrame(tick);
  };

  const scrollByCard = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.getBoundingClientRect().width + 12 : el.clientWidth;
    animateTo(el.scrollLeft + direction * step);
  };

  return (
    <section
      id="categories"
      aria-label={t("home.categories")}
      className={`${shell} scroll-mt-24 py-[clamp(10px,2.4vw,32px)]`}
    >
      <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4">
        <h2 className="m-0 text-[22px] font-bold leading-[1.15] tracking-[-0.03em] text-[#1f2d25] sm:text-[25px]">
          {t("home.categories")}
        </h2>
        <Link
          href="/cars"
          className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-[#00863e] no-underline hover:underline"
        >
          {t("home.all")}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {/* Mobile: 1 tadan snap + nuqtalar (o‘zgarmagan) */}
      <div className="sm:hidden">
        <MobileSnapRow perPage={1} gapClassName="gap-0" showDots>
          {categories.map((category, index) => (
            <SnapSlide key={category.id} perPage={1} className="px-0.5">
              <CategoryCard category={category} index={index} />
            </SnapSlide>
          ))}
        </MobileSnapRow>
      </div>

      {/* Desktop: eski kartalar, faqat karusel ko‘rinishida */}
      <div className="relative hidden sm:block">
        <button
          type="button"
          aria-label="Oldingi kategoriyalar"
          onClick={() => scrollByCard(-1)}
          className="absolute -left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#1f2d25] shadow-[0_6px_20px_rgba(16,37,26,0.18)] ring-1 ring-black/5 transition hover:bg-[#f3f9f5] active:scale-95 lg:-left-5"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>

        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            WebkitOverflowScrolling: "touch",
            touchAction: "pan-x pan-y pinch-zoom",
          }}
        >
          {categories.map((category, index) => (
            <div
              key={category.id}
              className="w-[calc((100%-0.75rem)/2)] shrink-0 snap-start lg:w-[calc((100%-2.25rem)/4)]"
            >
              <CategoryCard category={category} index={index} />
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Keyingi kategoriyalar"
          onClick={() => scrollByCard(1)}
          className="absolute -right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#1f2d25] shadow-[0_6px_20px_rgba(16,37,26,0.18)] ring-1 ring-black/5 transition hover:bg-[#f3f9f5] active:scale-95 lg:-right-5"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {pages > 1 ? (
        <div
          className="mt-4 hidden items-center justify-center gap-1.5 sm:flex"
          role="tablist"
          aria-label={t("home.categoryPages")}
        >
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}-sahifa`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => animateTo(i * (scrollerRef.current?.clientWidth ?? 0))}
              className={`rounded-full transition-all ${
                i === active
                  ? "h-2 w-2 bg-[#00863e]"
                  : "h-1.5 w-1.5 bg-[#c8d0cb]"
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
