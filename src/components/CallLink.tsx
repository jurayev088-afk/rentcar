"use client";

import type { MouseEvent, PointerEvent, ReactNode } from "react";

import { dialPhoneNumber, telHref } from "../lib/input-masks";

function stopNav(e: MouseEvent | PointerEvent) {
  e.stopPropagation();
  e.nativeEvent.stopImmediatePropagation();
}

export default function CallLink({
  phone,
  className,
  ariaLabel,
  children,
}: {
  phone?: string | null;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const href = telHref(phone);
  if (!href) return null;

  return (
    <a
      href={href}
      className={className}
      aria-label={ariaLabel}
      onPointerDown={stopNav}
      onPointerUp={stopNav}
      onClick={(e) => {
        stopNav(e);
        dialPhoneNumber(phone, e);
      }}
    >
      {children}
    </a>
  );
}
