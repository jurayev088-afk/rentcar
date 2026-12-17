export {};

declare global {
  interface Window {
    /** Yandex Maps JS API 3.0 — skript yuklangandan keyin mavjud bo‘ladi */
    ymaps3?: typeof import("@yandex/ymaps3-types");
  }
}
