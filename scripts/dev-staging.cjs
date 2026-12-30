const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.join(__dirname, "..");
const envPath = path.join(root, ".env.staging");
const STAGING_API = "http://localhost:3010/api/v1";
const STAGING_MEDIA = "http://127.0.0.1:9010/rentcar-staging";

function parseEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) {
    throw new Error(`Missing ${file}. Copy env.staging.example to .env.staging`);
  }
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

const loaded = parseEnv(envPath);
const api = (loaded.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
if (loaded.NEXT_PUBLIC_APP_ENV !== "staging") {
  throw new Error("[STAGING GUARD] NEXT_PUBLIC_APP_ENV must be staging.");
}
if (api !== STAGING_API) {
  throw new Error(`[STAGING GUARD] NEXT_PUBLIC_API_URL must be ${STAGING_API}.`);
}
const media = (loaded.NEXT_PUBLIC_MEDIA_URL || "").replace(/\/$/, "");
if (
  media &&
  media !== STAGING_MEDIA &&
  media !== "http://localhost:9010/rentcar-staging"
) {
  throw new Error("[STAGING GUARD] NEXT_PUBLIC_MEDIA_URL must be local MinIO.");
}

const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^NEXT_PUBLIC_/.test(key) || key === "APP_ENV") {
    const val = String(env[key] || "").toLowerCase();
    if (
      /onrender\.com|neon\.tech|vercel\.app|r2\.dev|cloudflare/.test(val) ||
      /^NEXT_PUBLIC_API_URL$|^NEXT_PUBLIC_MEDIA_URL$|^NEXT_PUBLIC_APP_ENV$/.test(
        key,
      )
    ) {
      delete env[key];
    }
  }
}

Object.assign(env, loaded, {
  APP_ENV: "staging",
  NEXT_PUBLIC_APP_ENV: "staging",
  NEXT_PUBLIC_API_URL: STAGING_API,
});

const child = spawn("npx", ["next", "dev", "-H", "127.0.0.1", "-p", "3001"], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: true,
});
child.on("exit", (code) => process.exit(code ?? 1));
