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

export type AppTheme = "dark" | "light";

const STORAGE_KEY = "rento.theme";
const LEGACY_KEY = "rento.homeTheme";

type ThemeContextValue = {
  theme: AppTheme;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggle: () => {},
});

export function useAppTheme() {
  return useContext(ThemeContext);
}

/** Home sahifadagi eski hook — xuddi shu theme */
export function useHomeTheme() {
  return useContext(ThemeContext);
}

function applyDomTheme(theme: AppTheme) {
  const root = document.documentElement;
  root.classList.toggle("theme-dark", theme === "dark");
  root.classList.toggle("theme-light", theme === "light");
  root.classList.toggle("home-dark", theme === "dark");
  root.classList.toggle("home-light", theme === "light");
  root.classList.add("on-home");
  root.style.colorScheme = theme;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>("dark");

  useEffect(() => {
    const saved =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_KEY);
    const next = saved === "light" || saved === "dark" ? saved : "dark";
    setTheme(next);
    applyDomTheme(next);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, theme);
    applyDomTheme(theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);

  return (
    <ThemeContext.Provider value={value}>
      <div
        className={`home-shell min-h-dvh min-w-0 ${
          theme === "dark" ? "home-dark" : "home-light"
        }`}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
