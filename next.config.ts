import type { NextConfig } from "next";
import { assertFrontendStagingConfig } from "./src/lib/staging";

assertFrontendStagingConfig();

/** NEXT_PUBLIC_API_URL dan host (masalan Render) */
function apiImageHosts() {
  const raw = process.env.NEXT_PUBLIC_API_URL || "";
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname;
    if (!host) return [];
    if (host === "localhost" || host === "127.0.0.1") {
      return [
        {
          protocol: (parsed.protocol.replace(":", "") || "http") as
            | "http"
            | "https",
          hostname: host,
          port: parsed.port || "80",
          pathname: "/**",
        },
      ];
    }
    return [
      {
        protocol: "https" as const,
        hostname: host,
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },

  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "3000",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "3010",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "3010",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "9010",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "9010",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "3001",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "3001",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "9000",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "9000",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.onrender.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "rentcar-backend-sljb.onrender.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "pub-0e57bd25c54a49e4a4b705109fa2a9c2.r2.dev",
        pathname: "/**",
      },
      ...apiImageHosts(),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.simpleicons.org",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
