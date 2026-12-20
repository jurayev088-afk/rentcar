import api from "../services/api";

type MediaUploadResult = {
  id?: string;
  url?: string;
  thumbnailUrl?: string | null;
  data?: { url?: string };
};

function publicMediaUrl(url: string) {
  try {
    const apiOrigin = new URL(api.defaults.baseURL || "", "http://localhost")
      .origin;
    const parsed = new URL(url, apiOrigin);
    const localHost = /^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname);
    if (localHost && parsed.pathname.startsWith("/uploads/")) {
      return `${apiOrigin}${parsed.pathname}`;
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

/** Serverga yozilgan rasm (blob/data emas) */
export function isPersistedMediaUrl(value?: string | null): boolean {
  const v = value?.trim() ?? "";
  if (!v || v === "null" || v === "undefined") return false;
  if (v.startsWith("blob:") || v.startsWith("data:")) return false;
  return v.startsWith("/uploads/") || /^https?:\/\//i.test(v);
}

/** Local UploadFile → media/yuklash → public URL (disk/R2) */
export async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file, file.name || "image.jpg");
  const { data } = await api.post<MediaUploadResult>("/media/yuklash", form);
  const url = publicMediaUrl(urlFromUploadPayload(data));
  if (!isPersistedMediaUrl(url)) {
    throw new Error("Rasm serverga saqlanmadi");
  }
  return url;
}
