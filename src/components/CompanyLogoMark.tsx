"use client";

import { useEffect, useState } from "react";
import { companyLogo } from "../lib/media";

export default function CompanyLogoMark({
  logoUrl,
  name,
  variant = "mark",
}: {
  logoUrl?: string | null;
  name: string;
  sizes?: string;
  variant?: "mark" | "banner";
}) {
  const src = companyLogo(logoUrl);
  const [failed, setFailed] = useState(false);
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() || "K";
  const isBanner = variant === "banner";

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className={`company-logo-fallback flex h-full w-full items-center justify-center bg-[#eaf6ef] font-extrabold text-[#00863e] ${
          isBanner ? "text-5xl" : "text-[15px]"
        }`}
      >
        {initial}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      decoding="async"
      loading={isBanner ? "eager" : "lazy"}
      className={
        isBanner
          ? "company-logo-img box-border h-full w-full bg-white object-contain"
          : "company-logo-img box-border h-full w-full bg-white object-contain"
      }
      onLoad={() => setFailed(false)}
      onError={() => setFailed(true)}
    />
  );
}
