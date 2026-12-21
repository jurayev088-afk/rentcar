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
import { dictionaries, type MessageKey } from "./dictionaries";
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  htmlLangFor,
  isLocale,
  type Locale,
} from "./locales";
import { toNewUzbekLatin } from "./toNewUzbekLatin";

type Vars = Record<string, string | number>;

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Vars) => string;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key) => toNewUzbekLatin(dictionaries[DEFAULT_LOCALE][key]),
});

export function useLocale() {
  return useContext(LocaleContext);
}

function applyDomLocale(locale: Locale) {
  document.documentElement.lang = htmlLangFor(locale);
}

function interpolate(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] == null ? "" : String(vars[name]),
  );
}

export default function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(saved)) {
        setLocaleState(saved);
        applyDomLocale(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    applyDomLocale(next);
  }, []);

  const t = useCallback(
    (key: MessageKey, vars?: Vars) => {
      const raw =
        dictionaries[locale][key] ?? dictionaries[DEFAULT_LOCALE][key];
      const text = locale === "uz" ? toNewUzbekLatin(raw) : raw;
      return interpolate(text, vars);
    },
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
