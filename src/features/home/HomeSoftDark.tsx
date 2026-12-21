"use client";

import { useEffect } from "react";

/** Faqat home: dark fonni biroz ochadi */
export default function HomeSoftDark() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("on-home");
    return () => root.classList.remove("on-home");
  }, []);

  return null;
}
