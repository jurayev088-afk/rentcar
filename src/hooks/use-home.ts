"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import api from "../services/api";
import { emptyHome, isHomeEmpty, normalizeHome } from "../lib/home-data";
import type { HomeData } from "../types/api";

async function fetchHomeClient(): Promise<HomeData> {
  const { data } = await api.get("/bosh-sahifa", { timeout: 15_000 });
  const home = normalizeHome(data);
  const hasInventory =
    (home.stats?.carsCount ?? 0) > 0 || (home.stats?.companiesCount ?? 0) > 0;
  if (isHomeEmpty(home) && hasInventory) {
    throw new Error("HOME_EMPTY_WITH_STATS");
  }
  return home;
}

export function useHome(initialData?: HomeData) {
  const empty = isHomeEmpty(initialData);
  return useQuery({
    queryKey: ["home"],
    queryFn: fetchHomeClient,
    initialData: empty ? undefined : initialData,
    placeholderData: empty ? undefined : keepPreviousData,
    staleTime: empty ? 0 : 60_000,
    gcTime: 10 * 60_000,
    retry: 3,
    retryDelay: (n) => Math.min(1500 * (n + 1), 5000),
    refetchOnMount: empty ? "always" : false,
    refetchOnWindowFocus: empty,
    refetchOnReconnect: true,
  });
}

export { emptyHome, isHomeEmpty };
