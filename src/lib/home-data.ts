import type { HomeData } from "../types/api";
import { apiBaseCandidates } from "./api-base";
import { toMoneyNumber } from "./format";
import { pickUsableAddress } from "./yandex-navigation";

/** Home ISR — fon yangilanish */
export const HOME_REVALIDATE_SECONDS = 40;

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

export function emptyHome(): HomeData {
  return {
    topCars: [],
    newestCars: [],
    categories: [],
    brands: [],
    brandCards: [],
    topCompanies: [],
    regions: [],
    stats: { companiesCount: 0, carsCount: 0 },
  };
}

export function isHomeEmpty(data?: HomeData | null) {
  if (!data) return true;
  return (
    (data.topCars?.length ?? 0) === 0 &&
    (data.topCompanies?.length ?? 0) === 0 &&
    (data.newestCars?.length ?? 0) === 0
  );
}

export function normalizeHome(data: HomeData | null | undefined): HomeData {
  const topCompanies = Array.isArray(data?.topCompanies)
    ? data.topCompanies.map((c) => ({
        ...c,
        address: pickUsableAddress(c.address) ?? null,
        ratingAvg: toMoneyNumber(c.ratingAvg, 0),
      }))
    : [];

  return {
    topCars: Array.isArray(data?.topCars) ? data.topCars : [],
    newestCars: Array.isArray(data?.newestCars) ? data.newestCars : [],
    categories: (Array.isArray(data?.categories) ? data.categories : []).filter(
      (c) => {
        const slug = (c.slug || "").toLowerCase();
        const label = `${c.nameUz || ""} ${c.name || ""}`.toLowerCase();
        if (["electric", "hybrid", "suv", "hatchback"].includes(slug)) {
          return false;
        }
        return !/elektro|электр|gibrid|гибрид/.test(label);
      },
    ),
    brands: Array.isArray(data?.brands) ? data.brands : [],
    brandCards: Array.isArray(data?.brandCards) ? data.brandCards : [],
    topCompanies,
    regions: Array.isArray(data?.regions) ? data.regions : [],
    stats: data?.stats ?? { companiesCount: 0, carsCount: 0 },
  };
}

async function fetchOnce(base: string, timeoutMs: number) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/bosh-sahifa`, {
      signal: ctrl.signal,
      next: { revalidate: HOME_REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    return normalizeHome(unwrap<HomeData>(json));
  } finally {
    clearTimeout(timer);
  }
}

/** Server Component / client refetch — xato yoki bo‘sh javobni 60s keshlamaydi */
export async function fetchHomeData(): Promise<HomeData> {
  const bases = apiBaseCandidates();
  let lastEmpty = emptyHome();

  for (let attempt = 0; attempt < 2; attempt++) {
    const timeoutMs = 20_000 + attempt * 10_000;
    for (const base of bases) {
      try {
        const data = await fetchOnce(base, timeoutMs);
        if (!data) continue;
        if (!isHomeEmpty(data)) return data;
        lastEmpty = data;
      } catch {
        /* keyingi host / urinish */
      }
    }
  }

  return lastEmpty;
}
