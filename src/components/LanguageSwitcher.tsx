"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "../i18n/LocaleProvider";
import { LOCALE_OPTIONS } from "../i18n/locales";

export default function LanguageSwitcher({ dark }: { dark: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const current =
    LOCALE_OPTIONS.find((item) => item.id === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = rootRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos({
        top: r.bottom + 8,
        right: Math.max(8, window.innerWidth - r.right),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const menu = open ? (
    <div
      ref={menuRef}
      style={{ top: pos.top, right: pos.right }}
      className={`fixed z-[200] min-w-[168px] overflow-hidden rounded-2xl border py-1 shadow-[0_16px_40px_rgba(16,37,26,0.18)] ${
        dark ? "border-[#2a3a32] bg-[#1a1b1e]" : "border-[#e5e9e7] bg-white"
      }`}
    >
      {LOCALE_OPTIONS.map((item) => {
        const active = item.id === locale;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setLocale(item.id);
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[13px] font-semibold ${
              active
                ? "bg-[#eaf6ef] text-[#00863e]"
                : dark
                  ? "text-[#d5e0da] hover:bg-[#163226]"
                  : "text-[#29362f] hover:bg-[#f3f6f4]"
            }`}
          >
            <span>{item.native}</span>
            <span className="text-[11px] font-extrabold opacity-70">
              {item.short}
            </span>
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("nav.language")}
        aria-expanded={open}
        title={current.native}
        className={`relative z-[90] inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2 text-[11px] font-extrabold tracking-wide transition-all sm:h-11 sm:min-w-11 ${
          dark
            ? "border-[#2a3a32] bg-[#151e19] text-[#3dcf7a] hover:border-[#00863e]/40 hover:bg-[#163226]"
            : "border-[#e5e9e7] bg-white text-[#00863e] hover:border-[#b9dfc6] hover:bg-[#eaf6ef]"
        }`}
      >
        {current.short}
      </button>
      {mounted && menu ? createPortal(menu, document.body) : null}
    </div>
  );
}
