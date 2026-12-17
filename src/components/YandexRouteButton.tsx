"use client";

import { useState } from "react";

import { getCurrentPositionSafe } from "@/src/lib/geolocation";
import {
  buildYandexRouteUrl,
  closePreOpenedWindow,
  normalizePoint,
  openYandexRouteUrl,
  pickUsableAddress,
  preOpenRouteWindow,
} from "@/src/lib/yandex-navigation";

export function YandexMapsLogo({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 1C4.6862 1 2 3.6862 2 7C2 8.6563 2.6711 10.156 3.7565 11.2417C4.8422 12.328 7.4 13.9 7.55 15.55C7.57249 15.7974 7.7516 16 8 16C8.2484 16 8.42751 15.7974 8.45 15.55C8.6 13.9 11.1578 12.328 12.2435 11.2417C13.3289 10.156 14 8.6563 14 7C14 3.6862 11.3138 1 8 1Z"
        fill="#FF4433"
      />
      <path
        d="M8.00002 9.10015C9.15982 9.10015 10.1 8.15994 10.1 7.00015C10.1 5.84035 9.15982 4.90015 8.00002 4.90015C6.84023 4.90015 5.90002 5.84035 5.90002 7.00015C5.90002 8.15994 6.84023 9.10015 8.00002 9.10015Z"
        fill="white"
      />
    </svg>
  );
}

export interface YandexRouteButtonProps {
  lat?: number | null;
  lng?: number | null;
  /** Asosiy manzil matni (koordinata bo‘lmasa yoki GPS ishlamasa ishlatiladi) */
  address?: string | null;
  /** Qo‘shimcha zaxira manzil (masalan kompaniya manzili) */
  companyAddress?: string | null;
  label?: string;
  variant?: "card" | "pill";
  className?: string;
}

/**
 * Yandex Maps orqali yo‘nalish tugmasi:
 * GPS + avtomobil/kompaniya koordinatasi → Yandex Maps marshrut havolasi.
 * GPS ishlamasa foydalanuvchiga manzil bo‘yicha ochish imkoniyati beriladi.
 */
export default function YandexRouteButton({
  lat,
  lng,
  address,
  companyAddress,
  label = "Yandex Maps orqali yo‘nalish",
  variant = "card",
  className = "",
}: YandexRouteButtonProps) {
  const destination = normalizePoint({ lat, lng });
  const usableAddress = pickUsableAddress(address, companyAddress);
  const canRoute = Boolean(destination || usableAddress);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showFallback, setShowFallback] = useState(false);

  const handleFallback = () => {
    const url = buildYandexRouteUrl({
      destination: usableAddress ? null : destination,
      destinationAddress: usableAddress,
    });
    if (!url) return;
    openYandexRouteUrl(url);
    setError("");
    setShowFallback(false);
  };

  const handleClick = async () => {
    if (!canRoute || loading) return;
    setError("");
    setShowFallback(false);

    // Koordinata bo‘lmasa — faqat ishlatish mumkin bo‘lgan manzil bo‘yicha
    if (!destination) {
      const url = buildYandexRouteUrl({
        destinationAddress: usableAddress,
      });
      if (!url) {
        setError("Yo‘nalish uchun manzil yoki koordinata mavjud emas.");
        return;
      }
      openYandexRouteUrl(url);
      return;
    }

    setLoading(true);
    const preOpened = preOpenRouteWindow();
    try {
      const userPoint = await getCurrentPositionSafe({
        highAccuracyTimeout: 8000,
        lowAccuracyTimeout: 6000,
      });
      const url = buildYandexRouteUrl({
        origin: userPoint,
        destination,
      });
      if (!url) {
        closePreOpenedWindow(preOpened);
        setError("Yo‘nalish havolasini yasab bo‘lmadi.");
        return;
      }
      openYandexRouteUrl(url, { preOpenedWindow: preOpened });
    } catch (err) {
      closePreOpenedWindow(preOpened);
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Joylashuvni aniqlab bo‘lmadi.",
      );
      setShowFallback(true);
    } finally {
      setLoading(false);
    }
  };

  const baseClass =
    variant === "pill"
      ? "inline-flex items-center gap-1.5 rounded-full border border-[#d7e8dd] bg-white px-3 py-1.5 text-[11px] font-bold text-[#00863e] transition hover:border-[#b9dfc6] hover:bg-[#eaf6ef] disabled:cursor-not-allowed disabled:opacity-55"
      : "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d7e8dd] bg-[#f6faf7] px-4 text-[13px] font-extrabold text-[#17211c] transition hover:border-[#b9dfc6] hover:bg-[#eaf6ef] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm";

  return (
    <div
      className={`flex flex-col gap-1.5 ${
        variant === "pill" ? "items-start" : "w-full"
      } ${className}`}
    >
      <button
        type="button"
        onClick={handleClick}
        disabled={!canRoute || loading}
        title={
          !canRoute
            ? "Yo‘nalish uchun joylashuv koordinatalari yoki manzil mavjud emas"
            : undefined
        }
        className={baseClass}
      >
        {loading ? (
          <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#cfe3d7] border-t-[#00863e]" />
        ) : (
          <YandexMapsLogo
            className={
              variant === "pill"
                ? "h-3.5 w-3.5 shrink-0"
                : "h-[18px] w-[18px] shrink-0"
            }
          />
        )}
        <span>{loading ? "Joylashuv aniqlanmoqda..." : label}</span>
      </button>

      {error && (
        <div className="w-full max-w-[340px] rounded-lg border border-[#f6d5d2] bg-[#fff8f7] px-3 py-2 text-[11px] leading-snug text-[#b42318]">
          <p className="m-0">{error}</p>
          {showFallback && canRoute && (
            <button
              type="button"
              onClick={handleFallback}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#00863e] underline underline-offset-2"
            >
              {usableAddress
                ? "Kompaniya manzili bo‘yicha ochish"
                : "Xarita orqali ochish"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
