"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import { hasAccessToken } from "../lib/auth-storage";
import type { ApiUser } from "../types/api";

export const meQueryKey = ["me"] as const;

export function useMe() {
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(hasAccessToken());
    setReady(true);
  }, []);

  const query = useQuery({
    queryKey: meQueryKey,
    enabled: ready && enabled,
    queryFn: async ({ signal }) => {
      const controller = new AbortController();
      const onAbort = () => controller.abort();
      signal.addEventListener("abort", onAbort);
      const timer = window.setTimeout(() => controller.abort(), 4000);
      try {
        const { data } = await api.get<ApiUser>("/auth/men", {
          signal: controller.signal,
        });
        return data;
      } finally {
        window.clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const authPending = enabled && (query.isLoading || query.isFetching);
  // Xato / timeout bo‘lsa ham loadingda qotib qolmasin
  const isLoading =
    !ready || (authPending && !query.isError && !query.isFetched);

  return {
    user: enabled && !query.isError ? query.data ?? null : null,
    isLoading,
    isError: query.isError,
    refetch: query.refetch,
    isLoggedIn: Boolean(enabled && query.data && !query.isError),
  };
}
