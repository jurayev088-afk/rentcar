"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchStaticRegions } from "../lib/static-catalog";
import type { Region } from "../types/api";

const UZ_REGION_HINT =
  /viloyat|shahri|toshkent|andijon|farg|namangan|samarqand|buxoro|xorazm|qashqa|surxon|jizzax|sirdaryo|navoiy|qoraqalp|nukus/i;

function isBrandShaped(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.slug === "string" &&
    ("logo" in row || "modelsCount" in row || "country" in row)
  );
}

function isRegionRow(value: unknown): value is Region {
  if (!value || typeof value !== "object") return false;
  if (isBrandShaped(value)) return false;
  const row = value as Region;
  if (!row.id || !row.name) return false;
  const label = `${row.nameUz ?? ""} ${row.name}`;
  return UZ_REGION_HINT.test(label);
}

export function useRegions() {
  return useQuery({
    queryKey: ["uz-viloyatlar-v3"],
    queryFn: async () => {
      const data = await fetchStaticRegions<Region>();
      return data.filter(isRegionRow);
    },
    staleTime: 60_000,
    gcTime: 30 * 60_000,
  });
}
