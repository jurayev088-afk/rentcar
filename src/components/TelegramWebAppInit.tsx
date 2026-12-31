"use client";

import { useEffect } from "react";
import { reportTelegramMiniAppOpen } from "../lib/telegram-webapp";

type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  disableVerticalSwipes?: () => void;
  isVersionAtLeast?: (version: string) => boolean;
};

function getWebApp(): TelegramWebApp | undefined {
  return (
    window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }
  ).Telegram?.WebApp;
}

function setup(tg: TelegramWebApp) {
  document.documentElement.classList.add("telegram-webapp");
  try {
    tg.ready();
  } catch {
    /* ignore */
  }
  try {
    tg.expand();
  } catch {
    /* ignore */
  }
  try {
    if (!tg.isVersionAtLeast || tg.isVersionAtLeast("7.7")) {
      tg.disableVerticalSwipes?.();
    }
  } catch {
    /* ignore */
  }
  void reportTelegramMiniAppOpen();
}

/** Telegram Mini App: swipe bilan yopilishni o‘chiradi, WebApp ni expand qiladi. */
export default function TelegramWebAppInit() {
  useEffect(() => {
    const existing = getWebApp();
    if (existing) {
      setup(existing);
      return;
    }

    let ticks = 0;
    const id = window.setInterval(() => {
      ticks += 1;
      const tg = getWebApp();
      if (tg) {
        setup(tg);
        window.clearInterval(id);
      } else if (ticks > 40) {
        window.clearInterval(id);
      }
    }, 50);

    return () => window.clearInterval(id);
  }, []);

  return null;
}
