import {
  assertFrontendStagingConfig,
  isFrontendStaging,
  STAGING_API_URL,
} from "./staging";

/** Nest API. Serverda localhost va 127.0.0.1 ikkalasini sinaymiz (IPv4/IPv6). */

const DEFAULT_API = "http://localhost:3001/api/v1";

export function envApiBase() {
  if (isFrontendStaging()) {
    assertFrontendStagingConfig();
    return STAGING_API_URL;
  }
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";
}

export function serverApiBase() {
  if (isFrontendStaging()) {
    assertFrontendStagingConfig();
    return STAGING_API_URL;
  }
  return envApiBase() || DEFAULT_API;
}

export function clientApiBase() {
  if (isFrontendStaging()) {
    assertFrontendStagingConfig();
    return STAGING_API_URL;
  }
  const fromEnv = envApiBase();
  const fallback = fromEnv || DEFAULT_API;
  if (typeof window === "undefined") return serverApiBase();
  const host = window.location.hostname;
  const pageIsLocal = host === "localhost" || host === "127.0.0.1";
  if (!pageIsLocal && /localhost|127\.0\.0\.1/i.test(fallback)) {
    return fallback
      .replace(/localhost/gi, host)
      .replace(/127\.0\.0\.1/g, host);
  }
  return fallback;
}

export function apiBaseCandidates() {
  const primary = typeof window === "undefined" ? serverApiBase() : clientApiBase();
  const extras: string[] = [];
  if (primary.includes("127.0.0.1")) {
    extras.push(primary.replace(/127\.0\.0\.1/g, "localhost"));
  } else if (primary.includes("localhost")) {
    extras.push(primary.replace(/localhost/gi, "127.0.0.1"));
  }
  return [...new Set([primary, ...extras])];
}
