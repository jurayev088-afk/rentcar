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

export type HomeTheme = "dark" | "light";

const STORAGE_KEY = "rento.homeTheme";

type HomeThemeContextValue = {
  theme: HomeTheme;
  toggle: () => void;
};

const HomeThemeContext = createContext<HomeThemeContextValue>({
  theme: "dark",
  toggle: () => {},
});

export function useHomeTheme() {
  return useContext(HomeThemeContext);
}

export default function HomeThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<HomeTheme>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);

  return (
    <HomeThemeContext.Provider value={value}>
      <div
        className={`home-shell min-h-dvh min-w-0 font-[family-name:var(--font-geist-sans)] ${
          theme === "dark" ? "home-dark" : "home-light"
        }`}
      >
        {children}
      </div>
    </HomeThemeContext.Provider>
  );
}
