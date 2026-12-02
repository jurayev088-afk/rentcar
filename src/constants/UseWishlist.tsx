"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { App } from "antd";
import type { Car } from "../types";
import { useUser } from "./UseMeContext";
import { getAccessToken } from "../lib/auth-storage";
import {
  readWishlist,
  writeWishlist,
  WISHLIST_CHANGED_EVENT,
} from "../lib/wishlist-storage";
import api from "../services/api";

interface WishlistContextType {
  wishlist: Car[];
  setWishlist: (cars: Car[]) => void;
  toggleWishlist: (car: Car) => void;
  isLoading: boolean;
  isToggling: boolean;
  pendingCarId: string | null;
}

export const WishlistContext = createContext<WishlistContextType | undefined>(
  undefined,
);

function syncFavoriteToBackend(carId: string, remove: boolean) {
  const req = remove
    ? api.delete(`/sevimlilar/${carId}`)
    : api.post(`/sevimlilar/${carId}`);
  void req.catch(() => {
    // tarmoq xatosi — localStorage saqlangan holda qoladi
  });
}

function WishlistProvider({ children }: { children: ReactNode }) {
  const { message } = App.useApp();
  const { user } = useUser();
  const userId = user?.id ?? null;
  const [wishlist, setWishlistState] = useState<Car[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [pendingCarId, setPendingCarId] = useState<string | null>(null);

  const setWishlist = useCallback(
    (cars: Car[]) => {
      setWishlistState(cars);
      if (userId) writeWishlist(userId, cars);
    },
    [userId],
  );

  // Akkount o‘zgarsa (kirish / chiqish) — shu user bucketini yuklash
  useEffect(() => {
    setWishlistState(readWishlist(userId));
    setHydrated(true);

    const reload = () => setWishlistState(readWishlist(userId));

    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== "rento_wishlist_by_user_v1") return;
      reload();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(WISHLIST_CHANGED_EVENT, reload);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(WISHLIST_CHANGED_EVENT, reload);
    };
  }, [userId]);

  const toggleWishlist = useCallback(
    (car: Car) => {
      if (!hydrated) return;

      if (!user || user.role !== "RENTER") {
        message.warning(
          user
            ? "Sevimlilar faqat ijarachi hisobi uchun. Ijarachi sifatida kiring."
            : "Sevimlilarga qo‘shish uchun tizimga kiring.",
        );
        return;
      }

      const id = String(car.id);
      const exists = wishlist.some((item) => String(item.id) === id);
      const next = exists
        ? wishlist.filter((item) => String(item.id) !== id)
        : [car, ...wishlist.filter((item) => String(item.id) !== id)];

      setPendingCarId(id);
      setWishlistState(next);
      writeWishlist(user.id, next);

      if (getAccessToken()) {
        syncFavoriteToBackend(id, exists);
      }

      message.success(
        exists ? "Sevimlilardan olib tashlandi" : "Sevimlilarga qo‘shildi",
      );

      window.setTimeout(() => setPendingCarId(null), 180);
    },
    [hydrated, user, message, wishlist],
  );

  const value = useMemo(
    () => ({
      wishlist: userId ? wishlist : [],
      setWishlist,
      toggleWishlist,
      isLoading: !hydrated,
      isToggling: Boolean(pendingCarId),
      pendingCarId,
    }),
    [wishlist, setWishlist, toggleWishlist, hydrated, pendingCarId, userId],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

/** Ichma-ich Provider bo‘lmasin — bir marta layout’da yetarli */
export default function UseWishlistContext({
  children,
}: {
  children: ReactNode;
}) {
  const existing = useContext(WishlistContext);
  if (existing) return <>{children}</>;
  return <WishlistProvider>{children}</WishlistProvider>;
}

export const UseWishlist = () => {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("UseWishlistContext Provider ichida ishlatilishi kerak");
  }

  return context;
};
