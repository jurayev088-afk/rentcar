"use client";

import { Image } from "antd";
import { resolveMediaUrl } from "../lib/media";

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
  const url = resolveMediaUrl(src);
  if (!url) return null;

  return (
    <Image
      src={url}
      alt={alt}
      width={width}
      height={height}
      className={className ?? "rounded-lg object-cover"}
    />
  );
}
