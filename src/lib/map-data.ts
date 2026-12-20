import type { ApiCarMarker } from "../types/api";
import type { CarMarkerItem } from "../types";
import { mapApiCarMarkerToUi } from "./map-car";

import { serverApiBase } from "./api-base";

const API_BASE = serverApiBase();

type MarkerPayload = {
  items?: ApiCarMarker[];
};

function unwrap(payload: unknown): MarkerPayload {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as { data: MarkerPayload }).data;
  }
  return payload as MarkerPayload;
}

/** /xarita sahifasi uchun server-side markerlar (kompaniya ma’lumoti bilan) */
export async function fetchCarMapMarkers(): Promise<CarMarkerItem[]> {
  try {
    const res = await fetch(`${API_BASE}/mashinalar/xarita?limit=100`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return [];
    const json: unknown = await res.json();
    const items = unwrap(json).items;
    if (!Array.isArray(items)) return [];
    return items
      .map(mapApiCarMarkerToUi)
      .filter((item): item is CarMarkerItem => item !== null);
  } catch {
    return [];
  }
}
