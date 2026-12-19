"use client";

import dynamic from "next/dynamic";

import { useCarMapMarkers } from "@/src/hooks/use-car-map-markers";
import type { CarMarkerItem } from "@/src/types";

const HomeMapContent = dynamic(() => import("./HomeMapContent"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-500">
      Xarita yuklanmoqda...
    </div>
  ),
});

function HomeMapInner({
  compact,
  cars,
}: {
  compact: boolean;
  cars?: CarMarkerItem[];
}) {
  const needFetch = !cars?.length;
  const { data } = useCarMapMarkers(needFetch);
  const list = cars?.length ? cars : (data ?? []);
  return <HomeMapContent compact={compact} cars={list} />;
}

export default function HomeMap({
  compact = false,
  cars,
}: {
  compact?: boolean;
  cars?: CarMarkerItem[];
}) {
  return <HomeMapInner compact={compact} cars={cars} />;
}
