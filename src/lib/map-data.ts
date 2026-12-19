import type { ApiCarMarker } from "../types/api";
import type { CarMarkerItem } from "../types";
import { mapApiCarMarkerToUi } from "./map-car";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:3000/api/v1";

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
