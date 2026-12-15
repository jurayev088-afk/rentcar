"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

import type LocationPickerContent from "./LocationPickerContent";

export type { LocationValue, ResolvedLocation } from "./LocationPickerContent";

const LocationPickerDynamic = dynamic(() => import("./LocationPickerContent"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-[#e6ebe8] bg-[#eef2f0] text-xs text-gray-500">
      Xarita yuklanmoqda...
    </div>
  ),
});

export default function LocationPicker(
  props: ComponentProps<typeof LocationPickerContent>,
) {
  return <LocationPickerDynamic {...props} />;
}
