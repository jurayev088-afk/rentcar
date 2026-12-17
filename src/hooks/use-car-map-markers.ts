"use client";

import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import type { ApiCarMarker } from "../types/api";
import type { CarMarkerItem } from "../types";
import { mapApiCarMarkerToUi } from "../lib/map-car";

/** Bosh sahifadagi ixcham xarita uchun markerlar */
export function useCarMapMarkers() {
  return useQuery({
    queryKey: ["car-map-markers"],
    queryFn: async () => {
      const { data } = await api.get<{ items: ApiCarMarker[] }>(
        "/mashinalar",
        { params: { limit: 50 } },
      );
      const items = Array.isArray(data?.items) ? data.items : [];
      return items
        .map(mapApiCarMarkerToUi)
        .filter((item): item is CarMarkerItem => item !== null);
    },
    staleTime: 60_000,
  });
}
