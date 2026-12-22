export function telegramInitData(): string {
  if (typeof window === "undefined") return "";
  const raw = (
    window as unknown as {
      Telegram?: { WebApp?: { initData?: string } };
    }
  ).Telegram?.WebApp?.initData;
  return typeof raw === "string" ? raw : "";
}
