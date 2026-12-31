import axios from "axios";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "../lib/auth-storage";
import { clientApiBase } from "../lib/api-base";

const baseURL = clientApiBase();

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

function isPublicAuthUrl(url?: string) {
  return /\/auth\/(kirish|royxatdan-otish|yangilash|parolni-unutish|parolni-tiklash)|\/telegram\/mini-app-open/.test(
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
    // FormData: browser/axios boundary qo‘ysin — application/json yozilmasin
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      const headers = config.headers as {
        delete?: (name: string) => void;
        set?: (name: string, value: unknown) => void;
      } & Record<string, unknown>;
      headers.delete?.("Content-Type");
      headers.delete?.("content-type");
      delete headers["Content-Type"];
      delete headers["content-type"];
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
