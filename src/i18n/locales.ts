import { toNewUzbekLatin } from "./toNewUzbekLatin";

export const LOCALES = ["uz", "uz-cyrl", "ru"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "uz";

export const LOCALE_STORAGE_KEY = "rento.locale";

export const LOCALE_OPTIONS: {
  id: Locale;
  native: string;
  short: string;
  htmlLang: string;
}[] = [
  { id: "uz", native: "Özbekça", short: "ÖZ", htmlLang: "uz" },
  { id: "uz-cyrl", native: "Ўзбекча", short: "ЎЗ", htmlLang: "uz-Cyrl" },
  { id: "ru", native: "Русский", short: "RU", htmlLang: "ru" },
];

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function htmlLangFor(locale: Locale) {
  return LOCALE_OPTIONS.find((item) => item.id === locale)?.htmlLang ?? "uz";
}

export function localizedName(
  item: { name?: string | null; nameUz?: string | null },
  locale: Locale,
) {
  const raw =
    locale === "uz"
      ? item.nameUz || item.name || ""
      : item.name || item.nameUz || "";
  return locale === "uz" ? toNewUzbekLatin(raw) : raw;
}
