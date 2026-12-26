/**
 * Kam o‘zgaradigan kataloglar: brand, model, manzil.
 * Next Data Cache — force-cache + kunlik revalidate.
 */

import { serverApiBase } from "./api-base";

const API_BASE = serverApiBase();

/** 24 soat — brand/manzil deyarli o‘zgarmaydi */
export const STATIC_CATALOG_STALE_MS = 24 * 60 * 60_000;
export const STATIC_CATALOG_GC_MS = 7 * 24 * 60 * 60_000;

export const staticCatalogQueryOptions = {
  staleTime: STATIC_CATALOG_STALE_MS,
  gcTime: STATIC_CATALOG_GC_MS,
  refetchOnMount: false as const,
  refetchOnWindowFocus: false as const,
  refetchOnReconnect: false as const,
};

function unwrap<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

async function staticGet<T>(
  path: string,
  searchParams?: Record<string, string | number | undefined>,
  cacheOpts?: { revalidate?: number | false; tags?: string[] },
): Promise<T> {
  const url = new URL(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  if (searchParams) {
    for (const [k, v] of Object.entries(searchParams)) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
  }

  const init: RequestInit & {
    next?: { revalidate?: number | false; tags?: string[] };
  } = { cache: "force-cache" };
  if (typeof window === "undefined") {
    const revalidate = cacheOpts?.revalidate ?? 86_400;
    init.next = {
      ...(revalidate === false ? {} : { revalidate }),
      ...(cacheOpts?.tags ? { tags: cacheOpts.tags } : {}),
    };
  }

  const res = await fetch(url.toString(), init);

  if (!res.ok) {
    throw new Error(`Catalog fetch failed: ${res.status} ${path}`);
  }

  const json: unknown = await res.json();
  return unwrap<T>(json);
}

/** Kirill brand/model nomlari selectda ko‘rsatilmaydi */
const CYRILLIC_RE = /[\u0400-\u04FF]/;
const HIDDEN_BRANDS = new Set(["daewoo"]);

export function isLatinCatalogName(name: string): boolean {
  return Boolean(name?.trim()) && !CYRILLIC_RE.test(name);
}

export function isListedBrandName(name: string): boolean {
  return (
    isLatinCatalogName(name) && !HIDDEN_BRANDS.has(name.trim().toLowerCase())
  );
}

export type StaticBrand = {
  id: string;
  name: string;
  slug: string;
  country?: string | null;
  logo?: string | null;
  isActive?: boolean;
  modelsCount?: number;
};

export type StaticCarModel = {
  id: string;
  brandId: string;
  name: string;
  slug: string;
  isActive?: boolean;
};

type Paginated<T> = {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export async function fetchStaticBrands(params?: {
  page?: number;
  limit?: number;
  search?: string;
  revalidate?: number | false;
}) {
  const data = await staticGet<Paginated<StaticBrand>>(
    "/brands",
    {
      page: params?.page ?? 1,
      limit: params?.limit ?? 500,
      search: params?.search || undefined,
    },
    {
      revalidate: params?.revalidate,
      tags: ["brands"],
    },
  );
  const items = (data.items ?? []).filter((item) =>
    isListedBrandName(item.name),
  );
  return {
    ...data,
    items,
    meta: {
      ...data.meta,
      total: items.length,
      totalPages: Math.ceil(items.length / (data.meta?.limit || items.length || 1)),
    },
  };
}

export async function fetchStaticBrandModels(
  brandId: string,
  params?: { limit?: number; search?: string },
) {
  const data = await staticGet<Paginated<StaticCarModel>>(
    `/brands/${brandId}/models`,
    {
      page: 1,
      limit: params?.limit ?? 1000,
      search: params?.search || undefined,
    },
  );
  const items = (data.items ?? []).filter((item) =>
    isLatinCatalogName(item.name),
  );
  return {
    ...data,
    items,
    meta: {
      ...data.meta,
      total: items.length,
      totalPages: Math.ceil(items.length / (data.meta?.limit || items.length || 1)),
    },
  };
}

function looksLikeBrandCatalog(rows: unknown[]): boolean {
  const sample = rows.slice(0, 8);
  if (sample.length === 0) return false;
  return sample.every((row) => {
    if (!row || typeof row !== "object") return false;
    const item = row as Record<string, unknown>;
    return (
      typeof item.slug === "string" &&
      ("logo" in item || "modelsCount" in item)
    );
  });
}

export async function fetchStaticRegions<T = unknown>(): Promise<T[]> {
  const data = await staticGet<unknown>("/lokatsiyalar/viloyatlar");
  const rows = Array.isArray(data)
    ? data
    : data &&
        typeof data === "object" &&
        Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  if (looksLikeBrandCatalog(rows)) return [];
  return rows as T[];
}

export async function fetchStaticDistricts<T = unknown>(regionId: string) {
  return staticGet<T[]>(`/lokatsiyalar/viloyatlar/${regionId}/tumanlar`, {
    v: "full-1",
  });
}

export async function fetchStaticCategories<T = unknown>() {
  return staticGet<T[]>("/lokatsiyalar/kategoriyalar", { v: "no-ev-1" });
}
