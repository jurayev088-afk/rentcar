"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchStaticCategories,
  staticCatalogQueryOptions,
} from "../lib/static-catalog";
import type { Category } from "../types/api";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const data = await fetchStaticCategories<Category>();
      const rows = Array.isArray(data) ? data : [];
      return rows.filter((c) => {
        const slug = (c.slug || "").toLowerCase();
        const label = `${c.nameUz || ""} ${c.name || ""}`.toLowerCase();
        if (["electric", "hybrid", "suv", "hatchback"].includes(slug)) {
          return false;
        }
        return !/elektro|электр|gibrid|гибрид/.test(label);
      });
    },
    ...staticCatalogQueryOptions,
  });
}
