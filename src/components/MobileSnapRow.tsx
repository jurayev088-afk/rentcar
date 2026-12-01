"use client";

import {
  Children,
  useCallback,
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

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/**
 * Mobile horizontal snap — bir swipe = bitta sahifa (inertia 2–3 ta o‘tkazib yubormasin).
 */
export default function MobileSnapRow({
  children,
  className = "",
  gapClassName = "gap-2.5",
  showDots = false,
  dotsClassName = "",
}: Props) {
  const moved = useRef(false);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startScroll = useRef(0);
  const startIndex = useRef(0);
  const lastX = useRef(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = Children.count(children);

  const pageWidth = useCallback(() => {
    const el = scrollerRef.current;
    return el?.clientWidth || 1;
  }, []);

  const indexFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return 0;
    return clamp(Math.round(el.scrollLeft / pageWidth()), 0, Math.max(0, count - 1));
  }, [count, pageWidth]);

  const goTo = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const el = scrollerRef.current;
      if (!el) return;
      const target = clamp(index, 0, Math.max(0, count - 1));
      setActive(target);
      el.scrollTo({ left: target * pageWidth(), behavior });
    },
    [count, pageWidth],
  );

  /** Inertia’ni to‘xtatib, aniq indeksga qo‘yish */
  const settleTo = useCallback(
    (index: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      const target = clamp(index, 0, Math.max(0, count - 1));
      const left = target * pageWidth();

      // Momentum’ni o‘chirish
      const prevSnap = el.style.scrollSnapType;
      el.style.scrollSnapType = "none";
      el.scrollTo({ left: el.scrollLeft, behavior: "auto" });
      requestAnimationFrame(() => {
        el.scrollTo({ left, behavior: "smooth" });
        setActive(target);
        window.setTimeout(() => {
          el.style.scrollSnapType = prevSnap || "x mandatory";
          el.scrollTo({ left, behavior: "auto" });
        }, 320);
      });
    },
    [count, pageWidth],
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const sync = () => {
      if (dragging.current) return;
      setActive(indexFromScroll());
    };

    el.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => el.removeEventListener("scroll", sync);
  }, [indexFromScroll]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    moved.current = false;
    dragging.current = true;
    startX.current = e.clientX;
    lastX.current = e.clientX;
    startScroll.current = scrollerRef.current?.scrollLeft ?? 0;
    startIndex.current = indexFromScroll();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    lastX.current = e.clientX;
    if (Math.abs(e.clientX - startX.current) > 8) moved.current = true;
  };

  const finishPointer = () => {
    if (!dragging.current) return;
    dragging.current = false;

    const el = scrollerRef.current;
    if (!el || count <= 1) return;

    // Vertikal scroll / oddiy tap — joyini o‘zgartirmaymiz
    if (!moved.current) return;

    const dx = startX.current - lastX.current; // >0 → keyingi sahifa
    const scrolled = el.scrollLeft - startScroll.current;
    const w = pageWidth();
    const threshold = Math.min(48, w * 0.15);

    let target = startIndex.current;
    if (dx > threshold || scrolled > threshold) {
      target = startIndex.current + 1;
    } else if (dx < -threshold || scrolled < -threshold) {
      target = startIndex.current - 1;
    }

    settleTo(target);
  };

  return (
    <div>
      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onPointerLeave={(e) => {
          // Mouse drag tugashi
          if (e.pointerType === "mouse") finishPointer();
        }}
        onClickCapture={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
        className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${gapClassName} ${className}`}
        style={{
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-x pan-y pinch-zoom",
          scrollSnapType: "x mandatory",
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
              onClick={() => goTo(i)}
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
    <div
      className={`shrink-0 snap-start snap-always ${width} ${className}`}
    >
      {children}
    </div>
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
      className={`flex w-full min-w-full shrink-0 snap-start snap-always gap-2.5 ${className}`}
    >
      {children}
    </div>
  );
}
