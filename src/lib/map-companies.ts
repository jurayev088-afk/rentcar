import type {
  CarCompanyInfo,
  CarMarkerItem,
  CompanyMapMarker,
} from "../types";
import { normalizePoint, pickUsableAddress } from "./yandex-navigation";

/**
 * Avtomobillarni kompaniya bo‘yicha guruhlaydi.
 * Anchor: `company.lat/lng` (valid bo‘lsa), aks holda birinchi avtomobil koordinatasi.
 */
export function groupCarsByCompany(
  cars: CarMarkerItem[],
): CompanyMapMarker[] {
  const groups = new Map<
    string,
    { company: CarCompanyInfo | null; cars: CarMarkerItem[] }
  >();

  for (const car of cars) {
    const info = car.company ?? null;
    const key = car.companyId || info?.id || `car:${car.id}`;
    let group = groups.get(key);
    if (!group) {
      group = { company: info, cars: [] };
      groups.set(key, group);
    } else if (!group.company && info) {
      group.company = info;
    }
    group.cars.push(car);
  }

  const markers: CompanyMapMarker[] = [];
  for (const [key, group] of groups) {
    const info = group.company;
    const firstCar = group.cars[0];
    if (!firstCar) continue;

    const companyPoint = normalizePoint({
      lat: info?.lat,
      lng: info?.lng,
    });
    const anchor = companyPoint ?? { lat: firstCar.lat, lng: firstCar.lng };

    const address =
      pickUsableAddress(info?.address) ??
      pickUsableAddress(...group.cars.map((car) => car.address)) ??
      "";

    const ratingAvg = Number(info?.ratingAvg);
    const ratingCount = Number(info?.ratingCount);

    markers.push({
      id: info?.id || key,
      name:
        info?.name?.trim() ||
        `${firstCar.brand} ${firstCar.model}`.trim() ||
        "RentoCar",
      logoUrl: info?.logoUrl ?? null,
      phone: info?.phone ?? null,
      address,
      lat: anchor.lat,
      lng: anchor.lng,
      ratingAvg: Number.isFinite(ratingAvg) ? ratingAvg : 0,
      ratingCount: Number.isFinite(ratingCount) ? ratingCount : 0,
      cars: group.cars,
    });
  }

  return markers.sort(
    (a, b) => b.cars.length - a.cars.length || a.name.localeCompare(b.name),
  );
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

/** Ikki nuqta orasidagi masofa (km, haversine) */
export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Foydalanuvchiga eng yaqin kompaniyani topadi */
export function findNearestCompany(
  companies: CompanyMapMarker[],
  origin: { lat: number; lng: number },
): { company: CompanyMapMarker; distanceKm: number } | null {
  let best: { company: CompanyMapMarker; distanceKm: number } | null = null;
  for (const company of companies) {
    const distanceKm = haversineKm(origin, company);
    if (!best || distanceKm < best.distanceKm) {
      best = { company, distanceKm };
    }
  }
  return best;
}
