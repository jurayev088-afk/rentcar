import axios from "axios";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "../lib/auth-storage";

function resolveApiBaseURL() {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";
  const fallback = "http://localhost:3001/api/v1";
  if (typeof window === "undefined") return fromEnv || fallback;

  const host = window.location.hostname;
  const pageIsLocal = host === "localhost" || host === "127.0.0.1";
  if (!pageIsLocal && /localhost|127\.0\.0\.1/i.test(fromEnv || fallback)) {
    return (fromEnv || fallback)
      .replace(/localhost/gi, host)
      .replace(/127\.0\.0\.1/g, host);
  }
  return fromEnv || fallback;
}

const baseURL = resolveApiBaseURL();

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

function isPublicAuthUrl(url?: string) {
  return /\/auth\/(kirish|royxatdan-otish|yangilash|parolni-unutish|parolni-tiklash)/.test(
    url ?? "",
  );
}

function unwrapPayload<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

api.interceptors.request.use(
  (config) => {
    const accessToken = getAccessToken();
    if (accessToken && !isPublicAuthUrl(config.url)) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    // FormData uchun default application/json ni olib tashlash (boundary kerak)
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (typeof config.headers?.set === "function") {
        config.headers.set("Content-Type", false as unknown as string);
      } else if (config.headers) {
        delete (config.headers as Record<string, unknown>)["Content-Type"];
        delete (config.headers as Record<string, unknown>)["content-type"];
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post(`${baseURL}/auth/yangilash`, {
      refreshToken,
    });
    const tokens = unwrapPayload<{
      accessToken: string;
      refreshToken: string;
    }>(data);
    setTokens(tokens.accessToken, tokens.refreshToken);
    return tokens.accessToken;
  } catch {
    clearTokens();
    return null;
  }
}

api.interceptors.response.use(
  (response) => {
    response.data = unwrapPayload(response.data);
    return response;
  },
  async (error) => {
    const original = error.config as
      | (typeof error.config & { _retry?: boolean })
      | undefined;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isPublicAuthUrl(original.url)
    ) {
      original._retry = true;
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;
      if (newToken) {
        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

export default api;
