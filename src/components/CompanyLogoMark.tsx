"use client";

import { useState } from "react";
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

  if (!src || failed) {
    return (
      <span
        className={`flex h-full w-full items-center justify-center bg-[#eaf6ef] font-extrabold text-[#00863e] ${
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
      src={src}
      alt={name}
      className={
        isBanner
          ? "h-full w-full object-cover"
          : "h-full w-full object-contain bg-white p-0.5"
      }
      onError={() => setFailed(true)}
    />
  );
}
