"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

import type LocationPickerContent from "./LocationPickerContent";
import { useLocale } from "@/src/i18n/LocaleProvider";

export type { LocationValue, ResolvedLocation } from "./LocationPickerContent";

function MapLoading() {
  const { t } = useLocale();
  return (
    <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-[#e6ebe8] bg-[#eef2f0] text-xs text-gray-500">
      {t("add.mapLoading")}
    </div>
  );
}

const LocationPickerDynamic = dynamic(() => import("./LocationPickerContent"), {
  ssr: false,
  loading: () => <MapLoading />,
});

export default function LocationPicker(
  props: ComponentProps<typeof LocationPickerContent>,
) {
  return <LocationPickerDynamic {...props} />;
}
