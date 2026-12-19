"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchStaticRegions } from "../lib/static-catalog";
import type { Region } from "../types/api";

function isRegionRow(value: unknown): value is Region {
  if (!value || typeof value !== "object") return false;
  const row = value as Region;
  if (!row.id || !row.name) return false;
  const label = `${row.nameUz ?? ""} ${row.name}`;
  return /viloyat|shahri|toshkent|andijon|farg|namangan|samarqand|buxoro|xorazm|qashqa|surxon|jizzax|sirdaryo|navoiy|qoraqalp|nukus/i.test(
    label,
  );
}

export function useRegions() {
  return useQuery({
    queryKey: ["lokatsiyalar-viloyatlar-v2"],
    queryFn: async () => {
      const data = await fetchStaticRegions<Region>();
      return data.filter(isRegionRow);
    },
    staleTime: 60_000,
    gcTime: 30 * 60_000,
  });
}
