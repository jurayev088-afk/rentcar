"use client";

import { useEffect } from "react";

/** Faqat home: dark fon rgb(26,27,30) + yashil aksent */
export default function HomeSoftDark() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("on-home");
    return () => root.classList.remove("on-home");
  }, []);

  return null;
}
