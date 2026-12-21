"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";
import { mediaUrlCandidates, resolveMediaUrl } from "../lib/media";

const FALLBACK =
  "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=800&q=80";

/** Backend upload (localhost / Render /uploads) — next optimize kerak emas */
function isBackendUpload(src: ImageProps["src"]) {
  if (typeof src !== "string") return false;
  if (src.startsWith("/uploads/")) return true;
  try {
    const u = new URL(src);
    return (
      u.pathname.startsWith("/uploads/") ||
      u.hostname === "localhost" ||
      u.hostname === "127.0.0.1" ||
      u.hostname.endsWith(".onrender.com") ||
      u.hostname.endsWith(".r2.dev") ||
      u.hostname.endsWith(".r2.cloudflarestorage.com")
    );
  } catch {
    return false;
  }
}

/** Lokal API/uploads va remote rasmlar; 404 bo‘lsa fallback (broken icon chiqmasin) */
export default function SafeImage({ src, alt, ...rest }: ImageProps) {
  const candidates =
    typeof src === "string" ? mediaUrlCandidates(src) : [];
  const normalized =
    typeof src === "string"
      ? candidates[0] || resolveMediaUrl(src) || src
      : src;
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFailed(false);
  }, [normalized]);

  const current =
    typeof src === "string"
      ? candidates[index] || normalized
      : normalized;
  const resolved = failed || !current ? FALLBACK : current;
  const backendUpload = isBackendUpload(resolved);

  return (
    <Image
      {...rest}
      src={resolved}
      alt={alt}
      unoptimized={backendUpload || rest.unoptimized || failed}
      onError={() => {
        if (typeof src === "string" && index < candidates.length - 1) {
          setIndex((i) => i + 1);
          return;
        }
        if (!failed) setFailed(true);
      }}
    />
  );
}
