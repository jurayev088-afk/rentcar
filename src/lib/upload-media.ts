import { getApiErrorMessage } from "./api-error";
import api from "../services/api";

type MediaUploadResult = {
  id?: string;
  url?: string;
  thumbnailUrl?: string | null;
  data?: { url?: string };
};

function isLocalHostname(host: string) {
  return /^(localhost|127\.0\.0\.1)$/i.test(host);
}

function pageIsLocal() {
  if (typeof window === "undefined") return false;
  return isLocalHostname(window.location.hostname);
}

/** Staging RustFS (path-style): faqat loopback :9010 /rentcar-staging/uploads/ */
function isLocalRustFsUploadUrl(parsed: URL) {
  return (
    isLocalHostname(parsed.hostname) &&
    parsed.port === "9010" &&
    parsed.pathname.startsWith("/rentcar-staging/uploads/")
  );
}

function publicMediaUrl(url: string) {
  try {
    const apiOrigin = new URL(api.defaults.baseURL || "", "http://localhost")
      .origin;
    const parsed = new URL(url, apiOrigin);
    const path = parsed.pathname.startsWith("/uploads/")
      ? `${parsed.pathname}${parsed.search}`
      : "";
    const localHost = isLocalHostname(parsed.hostname);
    if (localHost && path) {
      return `${apiOrigin}${path}`;
    }
  } catch {
    // URL parse bo‘lmasa asl manzilni qaytaramiz
  }
  return url;
}

function urlFromUploadPayload(data: unknown): string {
  if (typeof data === "string" && data.trim()) return data.trim();
  if (!data || typeof data !== "object") return "";
  const row = data as MediaUploadResult;
  const nested = row.data?.url;
  const url = row.url || nested;
  return typeof url === "string" ? url.trim() : "";
}

/** Serverga yozilgan rasm (blob/data emas). Lokal /uploads localhostda ruxsat. */
export function isPersistedMediaUrl(value?: string | null): boolean {
  const v = value?.trim() ?? "";
  if (!v || v === "null" || v === "undefined") return false;
  if (v.startsWith("blob:") || v.startsWith("data:")) return false;
  if (v.startsWith("/uploads/")) return true;
  try {
    const parsed = new URL(v);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    const onUploads = parsed.pathname.startsWith("/uploads/");
    const hasImageExt = /\.(webp|jpe?g|png|avif|heic|heif)$/i.test(
      parsed.pathname,
    );
    if (pageIsLocal() && isLocalRustFsUploadUrl(parsed)) return true;
    if (!onUploads && !hasImageExt) return false;
    if (isLocalHostname(parsed.hostname)) return pageIsLocal() && onUploads;
    return true;
  } catch {
    return false;
  }
}

/** Local UploadFile → media/yuklash → public URL (disk/R2) */
export async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file, file.name || "image.jpg");
  let data: unknown;
  try {
    ({ data } = await api.post<MediaUploadResult>("/media/yuklash", form));
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Rasm CDN ga saqlanmadi"));
  }
  const url = publicMediaUrl(urlFromUploadPayload(data));
  if (!isPersistedMediaUrl(url)) {
    throw new Error("Rasm CDN ga saqlanmadi");
  }
  try {
    const host = new URL(url, "http://localhost").hostname;
    if (!pageIsLocal() && isLocalHostname(host)) {
      throw new Error("Rasm CDN ga saqlanmadi");
    }
  } catch (error) {
    if (error instanceof Error && error.message === "Rasm CDN ga saqlanmadi") {
      throw error;
    }
  }
  return url;
}
