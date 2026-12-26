"use client";

import {
  Children,
  useEffect,
  useRef,
  useState,
  type ReactNode,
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
 * Mobile horizontal snap.
 * Android: overflow-x scroller vertikal gesture ni yutib qo‘yadi —
 * touch-action: pan-y + faqat X o‘qida JS surish.
 */
export default function MobileSnapRow({
  children,
  className = "",
  gapClassName = "gap-2.5",
  showDots = false,
  dotsClassName = "",
}: Props) {
  const moved = useRef(false);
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

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let startScroll = 0;
    let axis: "undecided" | "x" | "y" = "undecided";
    let dragging = false;

    const snapToNearest = () => {
      const w = el.clientWidth || 1;
      const page = Math.round(el.scrollLeft / w);
      el.style.scrollSnapType = "";
      el.scrollTo({ left: page * w, behavior: "smooth" });
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      startScroll = el.scrollLeft;
      axis = "undecided";
      dragging = false;
      moved.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (axis === "undecided") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axis === "x") {
          dragging = true;
          moved.current = true;
          el.style.scrollSnapType = "none";
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            /* Android WebView */
          }
        }
      }

      if (axis !== "x") return;
      e.preventDefault();
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      el.scrollLeft = Math.min(max, Math.max(0, startScroll - dx));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (el.hasPointerCapture(e.pointerId)) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      if (dragging) snapToNearest();
      dragging = false;
      axis = "undecided";
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  return (
    <div>
      <div
        ref={scrollerRef}
        onClickCapture={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
        className={`flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${gapClassName} ${className}`}
        style={{
          WebkitOverflowScrolling: "touch",
          overscrollBehaviorX: "contain",
          touchAction: "pan-y",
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
