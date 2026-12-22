"use client";

import {
  Children,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";

type Props = {
  children: ReactNode;
  /** 1 = bitta to‘liq slide; 2 = bir sahifada 2 ta */
  perPage?: 1 | 2;
  className?: string;
  gapClassName?: string;
  /** Pastida pagination nuqtalar (scroll borligini bildiradi) */
  showDots?: boolean;
  dotsClassName?: string;
};

/**
 * Mobile horizontal snap — faqat native scroll (JS drag yo‘q → qotib qolmaydi).
 */
export default function MobileSnapRow({
  children,
  className = "",
  gapClassName = "gap-2.5",
  showDots = false,
  dotsClassName = "",
}: Props) {
  const moved = useRef(false);
  const startX = useRef(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = Children.count(children);

  useEffect(() => {
    if (!showDots || count <= 1) return;
    const el = scrollerRef.current;
    if (!el) return;

    const sync = () => {
      const w = el.clientWidth || 1;
      const idx = Math.round(el.scrollLeft / w);
      setActive(Math.max(0, Math.min(count - 1, idx)));
    };

    el.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => el.removeEventListener("scroll", sync);
  }, [showDots, count]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    moved.current = false;
    startX.current = e.clientX;
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (Math.abs(e.clientX - startX.current) > 10) moved.current = true;
  };

  return (
    <div>
      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onClickCapture={(e) => {
          // Swipe bo‘lsa — link ochilmasin
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
        className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain overscroll-y-none scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${gapClassName} ${className}`}
        style={{
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "none",
          overscrollBehaviorX: "contain",
          overscrollBehaviorY: "none",
          touchAction: "pan-x pan-y pinch-zoom",
        }}
      >
        {children}
      </div>

      {showDots && count > 1 ? (
        <div
          className={`mt-3 flex items-center justify-center gap-1.5 ${dotsClassName}`}
          role="tablist"
          aria-label="Slaydlar"
        >
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}-slayd`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => {
                const el = scrollerRef.current;
                if (!el) return;
                el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
              }}
              className={`rounded-full transition-all ${
                i === active
                  ? "h-2 w-2 bg-[#00863e]"
                  : "h-1.5 w-1.5 bg-[#c8d0cb]"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Slide wrapper — perPage ga qarab kenglik */
export function SnapSlide({
  children,
  perPage = 2,
  className = "",
}: {
  children: ReactNode;
  perPage?: 1 | 2;
  className?: string;
}) {
  const width =
    perPage === 1
      ? "w-full min-w-full"
      : "w-[calc(50%-0.3125rem)] min-w-[calc(50%-0.3125rem)]";

  return (
    <div className={`shrink-0 snap-start ${width} ${className}`}>{children}</div>
  );
}

/** 2 tadan sahifa (scroll bir marta = keyingi juftlik) */
export function SnapPage({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex w-full min-w-full shrink-0 snap-start gap-2.5 ${className}`}
    >
      {children}
    </div>
  );
}
