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

function publicMediaUrl(url: string) {
  try {
    const apiOrigin = new URL(api.defaults.baseURL || "", "http://localhost")
      .origin;
    const parsed = new URL(url, apiOrigin);
    const path = parsed.pathname.startsWith("/uploads/")
      ? `${parsed.pathname}${parsed.search}`
      : "";
    const localHost = /^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname);
    if (localHost && path && pageIsLocal()) {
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

/** Serverga yozilgan rasm (blob/data/localhost productionda emas) */
export function isPersistedMediaUrl(value?: string | null): boolean {
  const v = value?.trim() ?? "";
  if (!v || v === "null" || v === "undefined") return false;
  if (v.startsWith("blob:") || v.startsWith("data:")) return false;
  if (v.startsWith("/uploads/")) return pageIsLocal();
  try {
    const parsed = new URL(v);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    if (isLocalHostname(parsed.hostname)) return false;
    return parsed.pathname.startsWith("/uploads/") || /\.(webp|jpe?g|png|avif)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** Local UploadFile → media/yuklash → public URL (disk/R2) */
export async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file, file.name || "image.jpg");
  const { data } = await api.post<MediaUploadResult>("/media/yuklash", form);
  const url = publicMediaUrl(urlFromUploadPayload(data));
  if (!isPersistedMediaUrl(url) || /localhost|127\.0\.0\.1/i.test(url)) {
    throw new Error("Rasm CDN ga saqlanmadi");
  }
  return url;
}
