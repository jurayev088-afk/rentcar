import type { Car } from "../types";

/** Har bir akkaunt uchun alohida sevimlilar */
const STORAGE_KEY = "rento_wishlist_by_user_v1";
const LEGACY_KEY = "rento_wishlist_v1";

export const WISHLIST_CHANGED_EVENT = "rento-wishlist-changed";

type WishlistMap = Record<string, Car[]>;

function canUseStorage() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function readMap(): WishlistMap {
  if (!canUseStorage()) return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as WishlistMap;
  } catch {
    return {};
  }
}

function writeMap(map: WishlistMap) {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(WISHLIST_CHANGED_EVENT));
  } catch {
    // quota / private mode
  }
}

/** Chiqib ketganda UI bo‘sh — lekin akkaunt ma’lumoti saqlanib qoladi */
export function readWishlist(userId: string | null | undefined): Car[] {
  if (!userId) return [];
  const list = readMap()[userId];
  return Array.isArray(list) ? list : [];
}

export function writeWishlist(
  userId: string | null | undefined,
  cars: Car[],
) {
  if (!userId) return;
  const map = readMap();
  map[userId] = cars;
  writeMap(map);
}

/** Faqat UI yangilash — akkaunt bucketini o‘chirmaydi */
export function notifyWishlistChanged() {
  if (!canUseStorage()) return;
  window.dispatchEvent(new Event(WISHLIST_CHANGED_EVENT));
}

export function clearWishlistStorage(userId?: string | null) {
  if (!canUseStorage()) return;
  try {
    if (userId) {
      const map = readMap();
      delete map[userId];
      writeMap(map);
    } else {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_KEY);
      notifyWishlistChanged();
    }
  } catch {
    // ignore
  }
}
