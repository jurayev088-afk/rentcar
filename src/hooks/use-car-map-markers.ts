"use client";

import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import type { ApiCarMarker } from "../types/api";
import type { CarMarkerItem } from "../types";
import { mapApiCarMarkerToUi } from "../lib/map-car";

/** Bosh sahifadagi ixcham xarita uchun markerlar */
export function useCarMapMarkers(enabled = true) {
  return useQuery({
    queryKey: ["car-map-markers"],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ items: ApiCarMarker[] }>(
        "/mashinalar/xarita",
        { params: { limit: 100 } },
      );
      const items = Array.isArray(data?.items) ? data.items : [];
      return items
        .map(mapApiCarMarkerToUi)
        .filter((item): item is CarMarkerItem => item !== null);
    },
    staleTime: 60_000,
  });
}
