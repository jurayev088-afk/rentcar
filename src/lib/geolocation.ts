export type GeoErrorCode = 0 | 1 | 2 | 3;

export class GeoError extends Error {
  readonly code: GeoErrorCode;

  constructor(code: GeoErrorCode, message: string) {
    super(message);
    this.name = "GeoError";
    this.code = code;
  }
}

export function isEmbeddedBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Telegram|Instagram|FBAN|FBAV|OKApp|VKClient|Line\//i.test(ua);
}

export function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

export function isAndroidDevice() {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent || "");
}

export function geoErrorMessage(code: number) {
  if (code === 1) {
    if (isEmbeddedBrowser()) {
      return "Havola ilova ichida ochilgan — joylashuv bloklangan. Uni Chrome yoki Safari brauzerida oching.";
    }
    if (isIOSDevice()) {
      return "Joylashuv ruxsati bloklangan. Manzil satri yonidagi sozlamadan Location → Allow qiling (yoki iPhone Sozlamalar → Maxfiylik → Joylashuv xizmatlari → Safari).";
    }
    return "Joylashuv ruxsati berilmagan. Brauzer manzil satri yonidagi belgi orqali saytga joylashuv ruxsatini bering.";
  }
  if (code === 2) {
    return "Joylashuvni aniqlab bo‘lmadi. Telefonning joylashuv xizmati (GPS) yoqilganini tekshiring.";
  }
  if (code === 0) {
    return "Brauzeringiz geolokatsiyani qo‘llab-quvvatlamaydi.";
  }
  return "Joylashuvni aniqlash vaqti tugadi. Qayta urinib ko‘ring.";
}

export function geolocationSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "geolocation" in navigator &&
    Boolean(navigator.geolocation)
  );
}

function geoErrorCode(error: unknown): GeoErrorCode {
  if (error && typeof error === "object" && "code" in error) {
    const code = Number((error as { code: unknown }).code);
    if (code === 1 || code === 2 || code === 3) return code;
  }
  return 2;
}

function requestPosition(
  highAccuracy: boolean,
  timeout: number,
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: highAccuracy,
      timeout,
      maximumAge: 60000,
    });
  });
}

export type SafeGeolocationOptions = {
  highAccuracyTimeout?: number;
  lowAccuracyTimeout?: number;
};

/**
 * Foydalanuvchi joylashuvini xavfsiz oladi:
 * - qo‘llab-quvvatlash, ilova ichidagi brauzer va ruxsat holatini tekshiradi;
 * - yuqori aniqlikdagi urinish xato bo‘lsa (GPS zaif), past aniqlikda qayta urinadi.
 * Xato bo‘lsa tushunarli xabarlik `GeoError` tashlaydi.
 */
export async function getCurrentPositionSafe(
  options?: SafeGeolocationOptions,
): Promise<{ lat: number; lng: number }> {
  if (!geolocationSupported()) {
    throw new GeoError(0, geoErrorMessage(0));
  }

  if (isEmbeddedBrowser()) {
    throw new GeoError(1, geoErrorMessage(1));
  }

  if (navigator.permissions?.query) {
    try {
      const status = await navigator.permissions.query({ name: "geolocation" });
      if (status.state === "denied") {
        throw new GeoError(1, geoErrorMessage(1));
      }
    } catch (error) {
      if (error instanceof GeoError) throw error;
      // Ba’zi brauzerlarda permissions.query xato berishi mumkin — davom etamiz
    }
  }

  const highTimeout = options?.highAccuracyTimeout ?? 10000;
  const lowTimeout = options?.lowAccuracyTimeout ?? 10000;

  try {
    const position = await requestPosition(true, highTimeout);
    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  } catch (firstError) {
    const firstCode = geoErrorCode(firstError);
    if (firstCode === 1) {
      throw new GeoError(1, geoErrorMessage(1));
    }
    try {
      const position = await requestPosition(false, lowTimeout);
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    } catch (secondError) {
      const secondCode = geoErrorCode(secondError);
      throw new GeoError(secondCode, geoErrorMessage(secondCode));
    }
  }
}
