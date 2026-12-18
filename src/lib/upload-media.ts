import api from "../services/api";

type MediaUploadResult = {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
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

/** Local UploadFile → media/yuklash → public URL */
export async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<MediaUploadResult>("/media/yuklash", form);
  return publicMediaUrl(data.url);
}
