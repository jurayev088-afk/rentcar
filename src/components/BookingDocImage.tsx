"use client";

import { useEffect, useState } from "react";
import api from "../services/api";

type Kind = "pasport" | "guvohnoma";

export function BookingDocImage({
  bookingId,
  kind,
  alt,
  width = 64,
  height = 48,
  className,
}: {
  bookingId: string;
  kind: Kind;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    setStatus("loading");
    setObjectUrl(null);

    void (async () => {
      try {
        const { data } = await api.get<Blob>(
          `/bronlar/${bookingId}/hujjat/${kind}`,
          { responseType: "blob" },
        );
        if (cancelled) return;
        if (!(data instanceof Blob) || data.size === 0) {
          setStatus("error");
          return;
        }
        created = URL.createObjectURL(data);
        setObjectUrl(created);
        setStatus("ok");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [bookingId, kind]);

  if (status === "loading") {
    return (
      <span className="mt-1 inline-flex min-h-12 min-w-16 items-center justify-center rounded-lg bg-[#eef2f0] px-2 text-[10px] text-[#8d9892]">
        Yuklanmoqda
      </span>
    );
  }

  if (status === "error" || !objectUrl) {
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
          src={objectUrl}
          alt={alt}
          width={width}
          height={height}
          className={className ?? "rounded-lg object-cover"}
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
            src={objectUrl}
            alt={alt}
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        </button>
      ) : null}
    </>
  );
}
