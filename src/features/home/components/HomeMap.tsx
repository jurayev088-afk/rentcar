"use client";

import dynamic from "next/dynamic";

import type { CarMarkerItem } from "@/src/types";

const HomeMapContent = dynamic(() => import("./HomeMapContent"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-500">
      Xarita yuklanmoqda...
    </div>
  ),
});

export default function HomeMap({
  compact = false,
  cars = [],
}: {
  compact?: boolean;
  cars?: CarMarkerItem[];
}) {
  return <HomeMapContent compact={compact} cars={cars} />;
}
