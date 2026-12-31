export function telegramInitData(): string {
  if (typeof window === "undefined") return "";
  const raw = (
    window as unknown as {
      Telegram?: { WebApp?: { initData?: string } };
    }
  ).Telegram?.WebApp?.initData;
  return typeof raw === "string" ? raw : "";
}

const OPEN_SENT_KEY = "rento.tgMiniAppOpenSent";

/** Mini App ochilishini backendga bir marta (shu sessiyada) yozadi. */
export async function reportTelegramMiniAppOpen() {
  if (typeof window === "undefined") return;
  const initData = telegramInitData();
  if (!initData) return;
  try {
    if (window.sessionStorage.getItem(OPEN_SENT_KEY) === "1") return;
  } catch {
    /* ignore */
  }

  const { default: api } = await import("../services/api");
  try {
    await api.post("/telegram/mini-app-open", { initData });
    try {
      window.sessionStorage.setItem(OPEN_SENT_KEY, "1");
    } catch {
      /* ignore */
    }
  } catch {
    /* noto‘g‘ri initData yoki tarmoq — UI ni to‘xtatmaymiz */
  }
}
