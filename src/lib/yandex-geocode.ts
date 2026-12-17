import { getYandexMapsApiKey } from "./yandex-maps";

export type YandexPlace = {
  id: string;
  title: string;
  displayName: string;
  lat: number;
  lng: number;
  region?: string;
  district?: string;
  city?: string;
};

export type YandexGeocodeErrorReason =
  | "missing-key"
  | "forbidden"
  | "http"
  | "network";

export class YandexGeocodeError extends Error {
  readonly reason: YandexGeocodeErrorReason;
  readonly status?: number;

  constructor(
    reason: YandexGeocodeErrorReason,
    message: string,
    status?: number,
  ) {
    super(message);
    this.name = "YandexGeocodeError";
    this.reason = reason;
    this.status = status;
  }
}

type RawComponent = {
  kind?: string;
  name?: string;
};

type RawGeoObject = {
  name?: string;
  Point?: { pos?: string };
  metaDataProperty?: {
    GeocoderMetaData?: {
      text?: string;
      Address?: {
        formatted?: string;
        Components?: RawComponent[];
      };
    };
  };
};

type GeocodeResponse = {
  response?: {
    GeoObjectCollection?: {
      featureMember?: Array<{ GeoObject?: RawGeoObject }>;
    };
  };
};

const GEOCODER_URL = "https://geocode-maps.yandex.ru/v1/";

export function placeTitle(place: YandexPlace): string {
  return (
    place.title ||
    place.displayName.split(",")[0]?.trim() ||
    place.displayName
  );
}

function parseGeoObject(geo: RawGeoObject, index: number): YandexPlace | null {
  const pos = geo.Point?.pos;
  if (!pos) return null;

  const [lngRaw, latRaw] = pos.trim().split(/\s+/);
  const lng = Number(lngRaw);
  const lat = Number(latRaw);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }

  const meta = geo.metaDataProperty?.GeocoderMetaData;
  const components = meta?.Address?.Components ?? [];
  const componentName = (...kinds: string[]) => {
    for (const kind of kinds) {
      const found = components.find(
        (component) => component.kind === kind && component.name?.trim(),
      );
      if (found?.name) return found.name.trim();
    }
    return undefined;
  };

  const displayName = (
    meta?.text ||
    meta?.Address?.formatted ||
    geo.name ||
    ""
  ).trim();
  if (!displayName) return null;

  const title = (
    geo.name ||
    componentName("locality", "street", "district", "area") ||
    displayName.split(",")[0] ||
    displayName
  ).trim();

  return {
    id: `${lat.toFixed(6)},${lng.toFixed(6)}:${index}`,
    title,
    displayName,
    lat,
    lng,
    region: componentName("province", "region"),
    district: componentName("district", "area"),
    city: componentName("locality"),
  };
}

async function requestGeocode(params: {
  geocode: string;
  results: number;
  signal?: AbortSignal;
}): Promise<YandexPlace[]> {
  const apiKey = getYandexMapsApiKey();
  if (!apiKey) {
    throw new YandexGeocodeError(
      "missing-key",
      "Yandex geokoder kaliti sozlanmagan (NEXT_PUBLIC_YANDEX_MAPS_API_KEY).",
    );
  }

  const search = new URLSearchParams({
    apikey: apiKey,
    geocode: params.geocode,
    format: "json",
    lang: "ru_RU",
    results: String(params.results),
  });

  let response: Response;
  try {
    response = await fetch(`${GEOCODER_URL}?${search.toString()}`, {
      signal: params.signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (params.signal?.aborted) throw error;
    throw new YandexGeocodeError(
      "network",
      "Manzil xizmatiga ulanib bo‘lmadi. Internet aloqasini tekshiring.",
    );
  }

  if (response.status === 403) {
    throw new YandexGeocodeError(
      "forbidden",
      "Yandex Geocoder API kaliti rad etildi (403). Kalit sozlamalarini tekshiring.",
      403,
    );
  }
  if (!response.ok) {
    throw new YandexGeocodeError(
      "http",
      `Manzil xizmatida xatolik (${response.status}). Qayta urinib ko‘ring.`,
      response.status,
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new YandexGeocodeError(
      "http",
      "Manzil ma’lumotini o‘qib bo‘lmadi.",
    );
  }

  const members = (data as GeocodeResponse)?.response?.GeoObjectCollection
    ?.featureMember;
  if (!Array.isArray(members)) return [];

  const places: YandexPlace[] = [];
  for (const member of members) {
    const geo = member?.GeoObject;
    if (!geo) continue;
    const place = parseGeoObject(geo, places.length);
    if (place) places.push(place);
  }
  return places;
}

/** Manzilni oldinga geokodlash (qidiruv) */
export function searchYandexPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<YandexPlace[]> {
  return requestGeocode({ geocode: query, results: 7, signal });
}

/** Koordinatadan manzilni aniqlash. Xato bo‘lsa `null` qaytaradi. */
export async function reverseGeocodeYandex(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<YandexPlace | null> {
  try {
    const places = await requestGeocode({
      geocode: `${lng},${lat}`,
      results: 1,
      signal,
    });
    return places[0] ?? null;
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
}
