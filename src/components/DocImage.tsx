"use client";

import { useEffect, useMemo, useState } from "react";
import { mediaUrlCandidates } from "../lib/media";

export function DocImage({
  src,
  alt,
  width = 64,
  height = 48,
  className,
}: {
  src?: string | null;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const candidates = useMemo(() => mediaUrlCandidates(src), [src]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const url = candidates[index];

  useEffect(() => {
    setIndex(0);
    setFailed(false);
  }, [src]);

  if (!url || failed) {
    return (
      <span className="mt-1 inline-flex min-h-12 min-w-16 items-center justify-center rounded-lg bg-[#eef2f0] px-2 text-[10px] text-[#8d9892]">
        Rasm yo‘q
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full overflow-hidden rounded-lg"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          width={width}
          height={height}
          referrerPolicy="no-referrer"
          decoding="async"
          className={className ?? "rounded-lg object-cover"}
          onLoad={() => setFailed(false)}
          onError={() => {
            if (index + 1 < candidates.length) setIndex((i) => i + 1);
            else setFailed(true);
          }}
        />
      </button>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-[4000] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
          aria-label="Yopish"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={alt}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        </button>
      ) : null}
    </>
  );
}
