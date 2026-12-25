export type LastCarPlace = {
  regionId?: string;
  districtId?: string;
  address?: string;
  lat?: number;
  lng?: number;
  description?: string;
  rules?: string;
};

const PREFIX = "rento:last-car-place:";

function keyFor(ownerId: string) {
  return `${PREFIX}${ownerId}`;
}

export function loadLastCarPlace(ownerId?: string | null): LastCarPlace | null {
  if (!ownerId || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(keyFor(ownerId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastCarPlace;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLastCarPlace(
  ownerId: string | null | undefined,
  place: LastCarPlace,
) {
  if (!ownerId || typeof window === "undefined") return;
  try {
    const prev = loadLastCarPlace(ownerId) || {};
    window.localStorage.setItem(
      keyFor(ownerId),
      JSON.stringify({ ...prev, ...place }),
    );
  } catch {
    // quota / private mode
  }
}
