"use client";

import {
  Children,
  useCallback,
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
 * Mobile qator: vertikal — native sahifa scroll.
 * Gorizontal — translateX (overflow-x yo‘q, Android/iOS qotib qolmaydi).
 */
export default function MobileSnapRow({
  children,
  className = "",
  gapClassName = "gap-0",
  showDots = false,
  dotsClassName = "",
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const xRef = useRef(0);
  const movedRef = useRef(false);
  const [active, setActive] = useState(0);
  const count = Children.count(children);

  const pageWidth = useCallback(
    () => wrapRef.current?.getBoundingClientRect().width || 1,
    [],
  );

  const applyX = useCallback((x: number, animate: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transition = animate
      ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "none";
    track.style.transform = `translate3d(${x}px,0,0)`;
  }, []);

  const goTo = useCallback(
    (next: number, animate: boolean) => {
      const idx = Math.max(0, Math.min(count - 1, next));
      indexRef.current = idx;
      setActive(idx);
      const x = -idx * pageWidth();
      xRef.current = x;
      applyX(x, animate);
    },
    [applyX, count, pageWidth],
  );

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track || count <= 0) return;

    let startX = 0;
    let startY = 0;
    let startTranslate = 0;
    let axis: "undecided" | "x" | "y" = "undecided";
    let dragging = false;

    const onStart = (clientX: number, clientY: number) => {
      startX = clientX;
      startY = clientY;
      startTranslate = xRef.current;
      axis = "undecided";
      dragging = false;
      movedRef.current = false;
      track.style.transition = "none";
    };

    const onMove = (
      clientX: number,
      clientY: number,
      prevent: () => void,
    ) => {
      const dx = clientX - startX;
      const dy = clientY - startY;

      if (axis === "undecided") {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (axis !== "x") return;

      prevent();
      dragging = true;
      movedRef.current = true;

      const w = pageWidth();
      const minX = -Math.max(0, count - 1) * w;
      let next = startTranslate + dx;
      if (next > 0) next *= 0.32;
      else if (next < minX) next = minX + (next - minX) * 0.32;
      xRef.current = next;
      applyX(next, false);
    };

    const onEnd = () => {
      if (!dragging) {
        applyX(xRef.current, false);
        return;
      }
      const w = pageWidth();
      const dx = xRef.current - startTranslate;
      let idx = indexRef.current;
      if (dx <= -w * 0.16) idx += 1;
      else if (dx >= w * 0.16) idx -= 1;
      else idx = Math.round(-xRef.current / w);
      goTo(idx, true);
      dragging = false;
      axis = "undecided";
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY, () => {
        if (e.cancelable) e.preventDefault();
      });
    };
    const onTouchEnd = () => onEnd();

    wrap.addEventListener("touchstart", onTouchStart, { passive: true });
    wrap.addEventListener("touchmove", onTouchMove, { passive: false });
    wrap.addEventListener("touchend", onTouchEnd);
    wrap.addEventListener("touchcancel", onTouchEnd);

    const onResize = () => goTo(indexRef.current, false);
    window.addEventListener("resize", onResize);

    goTo(indexRef.current, false);

    return () => {
      wrap.removeEventListener("touchstart", onTouchStart);
      wrap.removeEventListener("touchmove", onTouchMove);
      wrap.removeEventListener("touchend", onTouchEnd);
      wrap.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", onResize);
    };
  }, [applyX, count, goTo, pageWidth]);

  return (
    <div>
      <div
        ref={wrapRef}
        onClickCapture={(e) => {
          if (!movedRef.current) return;
          e.preventDefault();
          e.stopPropagation();
          movedRef.current = false;
        }}
        className={`overflow-hidden pb-1 [touch-action:pan-y] [-webkit-user-select:none] [&_img]:pointer-events-none [&_img]:[-webkit-user-drag:none] ${className}`}
      >
        <div
          ref={trackRef}
          className={`flex will-change-transform ${gapClassName}`}
          style={{ transform: "translate3d(0,0,0)" }}
        >
          {children}
        </div>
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
              onClick={() => goTo(i, true)}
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
      ? "w-full min-w-full shrink-0 basis-full"
      : "w-[calc(50%-0.3125rem)] min-w-[calc(50%-0.3125rem)] shrink-0";

  return <div className={`${width} ${className}`}>{children}</div>;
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
      className={`flex w-full min-w-full shrink-0 basis-full gap-2.5 ${className}`}
    >
      {children}
    </div>
  );
}
