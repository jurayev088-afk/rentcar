import { getYandexMapsApiKey, loadYandexMaps } from "./yandex-maps";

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

function adminFromText(text: string) {
  const parts = text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const region = parts.find((part) =>
    /viloyat|область|республика|toshkent shahri|город ташкент/i.test(part),
  );
  const district = parts.find((part) =>
    /tuman|туман|район|district|шахар|shahar/i.test(part),
  );
  const city = parts.find((part) =>
    /toshkent|olmaliq|samarqand|buxoro|andijon|namangan|farg|qarshi|nukus|termiz|jizzax|navoi|guliston|chirchiq|angren|bekobod/i.test(
      part,
    ),
  );
  return { region, district, city };
}

function fromYmapsSearch(
  item: {
    properties?: { name?: string; description?: string };
    geometry?: { type?: string; coordinates?: number[] };
  },
  index: number,
): YandexPlace | null {
  const coords = item.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const name = item.properties?.name?.trim() || "";
  const description = item.properties?.description?.trim() || "";
  const displayName = [name, description].filter(Boolean).join(", ");
  if (!displayName) return null;
  const admin = adminFromText(`${name}, ${description}`);
  return {
    id: `${lat.toFixed(6)},${lng.toFixed(6)}:${index}`,
    title: name || displayName.split(",")[0] || displayName,
    displayName,
    lat,
    lng,
    region: admin.region,
    district: admin.district,
    city: admin.city || name,
  };
}

async function searchViaMapsJs(
  query: string,
  limit: number,
  signal?: AbortSignal,
): Promise<YandexPlace[]> {
  if (typeof window === "undefined") return [];
  if (signal?.aborted) return [];
  const ymaps3 = await loadYandexMaps();
  if (signal?.aborted) return [];
  const results = await ymaps3.search({
    text: query,
    type: ["toponyms"],
    limit,
  });
  if (!Array.isArray(results)) return [];
  const places: YandexPlace[] = [];
  for (const item of results) {
    const raw = item.geometry?.coordinates;
    const coordinates = Array.isArray(raw)
      ? raw.map((value) => Number(value))
      : [];
    const place = fromYmapsSearch(
      {
        properties: item.properties,
        geometry: { coordinates },
      },
      places.length,
    );
    if (place) places.push(place);
  }
  return places;
}

type NominatimHit = {
  lat?: string;
  lon?: string;
  display_name?: string;
  name?: string;
  address?: {
    state?: string;
    region?: string;
    county?: string;
    city?: string;
    town?: string;
    village?: string;
    suburb?: string;
    municipality?: string;
    road?: string;
    neighbourhood?: string;
  };
};

function fromNominatim(hit: NominatimHit, index: number): YandexPlace | null {
  const lat = Number(hit.lat);
  const lng = Number(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const displayName = (hit.display_name || "").trim();
  if (!displayName) return null;
  const addr = hit.address;
  return {
    id: `${lat.toFixed(6)},${lng.toFixed(6)}:osm:${index}`,
    title: hit.name || addr?.road || displayName.split(",")[0] || displayName,
    displayName,
    lat,
    lng,
    region: addr?.state || addr?.region,
    district: addr?.county || addr?.municipality || addr?.suburb,
    city: addr?.city || addr?.town || addr?.village,
  };
}

async function searchViaNominatim(
  query: string,
  limit: number,
  signal?: AbortSignal,
): Promise<YandexPlace[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("countrycodes", "uz");
  url.searchParams.set("accept-language", "uz,ru");

  const response = await fetch(url.toString(), {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as NominatimHit[];
  if (!Array.isArray(data)) return [];
  const places: YandexPlace[] = [];
  for (const hit of data) {
    const place = fromNominatim(hit, places.length);
    if (place) places.push(place);
  }
  return places;
}

async function reverseViaNominatim(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<YandexPlace | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "uz,ru");

  const response = await fetch(url.toString(), {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;
  const hit = (await response.json()) as NominatimHit;
  return fromNominatim(hit, 0);
}

async function requestGeocode(params: {
  geocode: string;
  results: number;
  signal?: AbortSignal;
}): Promise<YandexPlace[]> {
  try {
    const viaMaps = await searchViaMapsJs(
      params.geocode,
      params.results,
      params.signal,
    );
    if (viaMaps.length) return viaMaps;
  } catch (error) {
    if (params.signal?.aborted) throw error;
  }

  const apiKey = getYandexMapsApiKey();
  if (apiKey) {
    const search = new URLSearchParams({
      apikey: apiKey,
      geocode: params.geocode,
      format: "json",
      lang: "ru_RU",
      results: String(params.results),
    });

    try {
      const response = await fetch(`${GEOCODER_URL}?${search.toString()}`, {
        signal: params.signal,
        headers: { Accept: "application/json" },
      });
      if (response.ok) {
        const data = (await response.json()) as GeocodeResponse;
        const members = data?.response?.GeoObjectCollection?.featureMember;
        if (Array.isArray(members)) {
          const places: YandexPlace[] = [];
          for (const member of members) {
            const geo = member?.GeoObject;
            if (!geo) continue;
            const place = parseGeoObject(geo, places.length);
            if (place) places.push(place);
          }
          if (places.length) return places;
        }
      }
    } catch (error) {
      if (params.signal?.aborted) throw error;
    }
  }

  try {
    return await searchViaNominatim(
      params.geocode,
      params.results,
      params.signal,
    );
  } catch (error) {
    if (params.signal?.aborted) throw error;
    throw new YandexGeocodeError(
      "network",
      "Manzil xizmatiga ulanib bo‘lmadi. Internet aloqasini tekshiring.",
    );
  }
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
    if (places[0]) return places[0];
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  try {
    return await reverseViaNominatim(lat, lng, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
}
