import type { ApiCar, ApiCarMarker } from "../types/api";
import type { Car, CarMarkerItem, CarStatus } from "../types";
import { toMoneyNumber } from "./format";
import { carPrimaryImage, resolveMediaUrl } from "./media";
import { pickUsableAddress } from "./yandex-navigation";

function mapStatus(status?: string): CarStatus {
  switch (status) {
    case "APPROVED":
    case "MAVJUD":
      return "MAVJUD";
    case "IJARADA":
      return "IJARADA";
    case "BRON_QILINGAN":
      return "BRON_QILINGAN";
    case "PENDING":
      return "PENDING";
    case "REJECTED":
      return "REJECTED";
    case "INACTIVE":
      return "INACTIVE";
    default:
      return "MAVJUD";
  }
}

function validCoordinate(value: unknown, limit: number) {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
}

/** Manzil matnida allaqachon bor bo‘lsa, tuman/viloyatni takrorlamaymiz */
const FUEL_LABEL: Record<string, string> = {
  BENZIN: "Benzin",
  METAN: "Metan",
  PROPAN: "Propan",
  DIZEL: "Dizel",
  GIBRID: "Gibrid",
  ELEKTRO: "Elektro",
};

function collectFuels(car: ApiCar): string[] {
  const codes = [...(car.fuelTypes ?? []), car.fuelType].filter(
    (v): v is string => Boolean(v),
  );
  const labels: string[] = [];
  for (const code of codes) {
    const label = FUEL_LABEL[code] || FUEL_LABEL[code.toUpperCase()] || code;
    if (!labels.includes(label)) labels.push(label);
    if (labels.length >= 3) break;
  }
  return labels;
}

function appendPlace(parts: string[], value?: string | null) {
  const text = value?.trim();
  if (!text) return;
  const joined = ` ${parts.join(" ").toLowerCase()} `;
  if (joined.includes(` ${text.toLowerCase()}`)) return;
  parts.push(text);
}

/** Xarita API payload → marker item (koordinatasi yo‘q mashina tashlab yuboriladi) */
export function mapApiCarMarkerToUi(car: ApiCarMarker): CarMarkerItem | null {
  const lat =
    validCoordinate(car.lat, 90) ?? validCoordinate(car.company?.lat, 90);
  const lng =
    validCoordinate(car.lng, 180) ?? validCoordinate(car.company?.lng, 180);
  if (lat === null || lng === null) return null;

  const parts: string[] = [];
  appendPlace(parts, pickUsableAddress(car.address));
  appendPlace(parts, car.district?.nameUz || car.district?.name);
  appendPlace(parts, car.region?.nameUz || car.region?.name);
  const address = parts.join(", ");

  const company = car.company
    ? {
        id: car.company.id,
        name: car.company.name,
        logoUrl: car.company.logoUrl ?? null,
        phone: car.company.phone ?? null,
        address: car.company.address ?? null,
        lat: car.company.lat ?? null,
        lng: car.company.lng ?? null,
        ratingAvg: car.company.ratingAvg,
        ratingCount: car.company.ratingCount,
      }
    : null;

  return {
    id: car.id,
    brand: car.brand,
    model: car.model,
    year: car.year,
    price: toMoneyNumber(car.dailyPrice),
    address,
    image: carPrimaryImage(car.images),
    lat,
    lng,
    companyId: car.companyId || company?.id,
    company,
  };
}

/** Backend ApiCar → UI Car (Filter / Cars / CarDetails) */
export function mapApiCarToUi(car: ApiCar): Car {
  const imageUrls = (car.images ?? [])
    .map((img) =>
      resolveMediaUrl(img.url || img.thumbnailUrl || ""),
    )
    .filter(Boolean);
  const primary = carPrimaryImage(car.images);
  const images =
    imageUrls.length > 0
      ? imageUrls.map((url) => ({ url, originalUrl: url, thumbUrl: url }))
      : [{ url: primary, originalUrl: primary, thumbUrl: primary }];

  const fuels = collectFuels(car);

  return {
    id: car.id,
    companyId: car.company?.id,
    companyName: car.company?.name,
    address: pickUsableAddress(car.address) || "",
    agreement: true,
    airCondition: Boolean(car.airCondition ?? true),
    brand: car.brand,
    category: car.category?.nameUz || car.category?.name || "",
    color: car.color || "",
    deposit: toMoneyNumber(car.deposit),
    regionPrice: toMoneyNumber(car.regionDailyPrice),
    hourlyPrice: toMoneyNumber(car.hourlyPrice),
    licenseRequired: car.licenseRequired !== false,
    deliveryAvailable: Boolean(car.deliveryAvailable),
    description: car.description || "",
    district: car.district?.nameUz || car.district?.name || "",
    engine: Number(car.engineCapacity ?? car.engineVolume ?? 0),
    fuel: fuels[0] || "",
    fuels,
    images,
    minDays: car.minDays ?? 1,
    dailyKmLimit: car.dailyKmLimit ?? null,
    model: car.model,
    number: car.plateNumber || "",
    oldPrice: toMoneyNumber(car.oldPrice),
    price: toMoneyNumber(car.dailyPrice),
    region: car.region?.nameUz || car.region?.name || "",
    rules: car.rules?.trim() || "",
    seats: car.seats ?? 5,
    transmission: car.transmission || "",
    year: car.year,
    status:
      car.status === "REJECTED"
        ? "REJECTED"
        : car.status === "INACTIVE"
          ? "INACTIVE"
          : car.status === "PENDING" || car.isUnderReview
            ? "PENDING"
            : car.isRented
              ? "IJARADA"
              : car.isBooked
                ? "PENDING"
                : mapStatus(car.status),
    phone: car.phone || car.company?.phone || "",
    bookingsCount: car.bookingsCount,
    rentedFrom: car.rentedFrom ?? null,
    rentedUntil: car.rentedUntil ?? null,
  };
}
